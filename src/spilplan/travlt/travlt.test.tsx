// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { solveBoard } from '../dds/dds';
import { ddsNode } from '../dds/node';
import type { Kort } from '../dds/dds';
import { kortVaerdier, kravStik, lovlige, tur, type Loeser } from '../spil/spil';
import { defaultSpSaved, readSpSaved, type SpSaved } from '../storage';
import { SPIL, alleHaender, begyndStilling, erFarvekontrakt, essetHos, forloeb, hvorfor, sikreStik, vaelgRunde, type TravltSpil } from './travlt';
import { Travlt } from './ui/Travlt';

/**
 * Hvem har travlt? (docs/specs/SPEC-hvem-har-travlt.md). Planernes tal genregnes af `tools/spilplan/travlt.py --tjek`
 * og `travlt_farve.py` (Python med endplay); her kontrolleres resten uafhængigt: hænderne, udspillet, de viste stik, facit og skærmen.
 */

afterEach(cleanup);

async function loeser(): Promise<Loeser> {
  const dds = await ddsNode();
  return async (sp) => solveBoard(dds, sp);
}

const RANG = '23456789TJQKA';
const r = (k: string) => RANG.indexOf(k[1]) + 2;
const hp = (kort: string[]) => kort.reduce((a, k) => a + Math.max(0, r(k) - 10), 0);
const farven = (kort: string[], f: string) => kort.filter((k) => k[0] === f).sort((a, b) => r(b) - r(a));

const SANS = SPIL.filter((p) => !erFarvekontrakt(p));
const FARVE = SPIL.filter(erFarvekontrakt);

describe('spillene', () => {
  it('der er 24 spil i 3NT, 6 af hver slags og mindst 2 modeksempler af hver, og 15 i farvekontrakt', () => {
    expect(SANS).toHaveLength(24);
    expect(FARVE.map((p) => p.id)).toEqual(['f7', 'f8', 'f9', 'f10', 'h7', 'h8', 'h9', 'h10', 'h11', 'r7', 'r8', 'r9', 't7', 't8', 't9']);
    expect(new Set(SPIL.map((p) => p.id)).size).toBe(39);
    for (const type of ['farlig', 'holdup', 'tempo', 'raekkefoelge'] as const) {
      const af = SANS.filter((p) => p.type === type);
      expect(af).toHaveLength(6);
      expect(af.filter((p) => p.negativ).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('hænderne er hele, Syd passer til 1NT, og udspillet følger reglen fra Vests længste farve', () => {
    for (const p of SANS) {
      const h = alleHaender(p);
      expect(new Set([...h.N, ...h.E, ...h.S, ...h.W]).size, p.id).toBe(52);
      for (const x of [h.N, h.E, h.S, h.W]) expect(x, p.id).toHaveLength(13);
      expect(hp(h.S), p.id).toBeGreaterThanOrEqual(15);
      expect(hp(h.S), p.id).toBeLessThanOrEqual(17);
      const l = farven(h.W, p.udspil[0]);
      expect(l.length, p.id).toBeGreaterThanOrEqual(4);
      expect(Math.max(...['S', 'H', 'D', 'C'].map((f) => farven(h.W, f).length)), p.id).toBe(l.length);
      if (p.sekvens) {
        expect(p.udspil, p.id).toBe(l[0]);
        expect(r(l[0]) - r(l[1]), p.id).toBe(1);
      } else {
        expect(p.udspil, p.id).toBe(l[3]);
      }
      expect(p.stik[0][0], p.id).toBe(p.udspil);
    }
  });

  it('i farvekontrakt er hænderne hele, udspillet er toppen af en sekvens, og det oplyste passer', () => {
    for (const p of FARVE) {
      const h = alleHaender(p);
      expect(new Set([...h.N, ...h.E, ...h.S, ...h.W]).size, p.id).toBe(52);
      const l = farven(h.W, p.udspil[0]);
      expect(p.udspil, p.id).toBe(l[0]);
      expect(r(l[0]) - r(l[1]), p.id).toBe(1);
      if (p.type !== 'raekkefoelge') expect(p.stik, p.id).toEqual([[p.udspil, null, null, null]]);
      expect(p.farver.C, p.id).toBe(p.kontrakt[1]);
      expect([...'SHDC'].sort(), p.id).toEqual(Object.values(p.farver).sort());
      const trumf = farven([...h.N, ...h.S], p.farver.C);
      expect(trumf.length, p.id).toBeGreaterThanOrEqual(8);
      if (p.type === 'holdup') {
        expect(p.spm.da, p.id).toContain('Vest har fem');
        expect(l, p.id).toHaveLength(5);
        // Forklaringen siger, at Øst har to, og at Øst kan trumfe tredje gang.
        if (p.facit === 1) expect(farven(h.E, p.farver.L), p.id).toHaveLength(2);
        continue;
      }
      if (p.type === 'tempo') {
        // Farven, der etableres, mangler esset (og kongen, når modparten må få stikket to gange); i knibningsfarven sidder E D samlet.
        const vore = [...h.N, ...h.S];
        expect(vore, p.id).not.toContain(`${p.farver.B}A`);
        expect(vore.includes(`${p.farver.B}K` as Kort), p.id).toBe(p.facit < 2);
        expect([h.N, h.S].some((x) => ['A', 'Q'].every((k) => x.includes((p.farver.A + k) as Kort))), p.id).toBe(true);
        expect(vore, p.id).not.toContain(`${p.farver.A}K`);
        continue;
      }
      if (p.type === 'raekkefoelge') {
        const [a, b, c, d] = p.stik;
        expect([a[0], b[0], c[0]], p.id).toEqual(['A', 'K', 'Q'].map((k) => p.farver.L + k));
        // "Øst bekender alle tre gange", og Vest skifter til trumf.
        for (const stik of [a, b, c]) expect(stik.map((k) => k![0]), p.id).toEqual(Array(4).fill(p.farver.L));
        expect(d[0]![0], p.id).toBe(p.farver.C);
        expect(d.slice(1), p.id).toEqual([null, null, null]);
        for (const k of ['A', 'K']) expect(h.N, p.id).toContain(p.farver.B + k);
        for (const k of ['A', 'Q']) expect(h.S, p.id).toContain(p.farver.A + k);
        // Forklaringen siger ni sikre stik: Syds seks trumfer (de fire højeste trækker modpartens fire), E og K i B og esset i A.
        expect(farven(h.S, p.farver.C), p.id).toHaveLength(6);
        expect(trumf, p.id).toHaveLength(9);
        for (const k of ['A', 'K', 'Q', 'J']) expect(trumf, p.id).toContain(p.farver.C + k);
        continue;
      }
      const es = p.facit === 1 ? h.W : h.E;
      const symbol = { S: '♠', H: '♥', D: '♦', C: '♣' }[p.farver.A];
      expect(es, p.id).toContain(`${p.farver.A}A`);
      expect(p.spm.da, p.id).toBe(`${p.facit === 1 ? 'Vest' : 'Øst'} har ${symbol}E. Hvilken modspiller må ikke komme ind?`);
      expect(p.facit === 1 ? h.S : h.N, p.id).toContain(`${p.farver.A}K`);
      for (const k of ['A', 'J']) expect(h.N, p.id).toContain(p.farver.B + k);
      for (const k of ['K', 'T']) expect(h.S, p.id).toContain(p.farver.B + k);
    }
  });

  it('de viste stik er lovlige, og kontrakten kan stadig vindes bagefter', async () => {
    const l = await loeser();
    for (const p of SPIL) {
      const s = begyndStilling(p);
      expect(lovlige(s).length, p.id).toBeGreaterThan(0);
      if (erFarvekontrakt(p)) {
        expect(tur(s), p.id).toBe('N');
      } else if (p.type === 'holdup') {
        expect(tur(s), p.id).toBe('S');
        expect(p.stik[0][3], p.id).toBeNull();
      }
      const v = await kortVaerdier(s, l);
      const bedst = Math.max(...v.map((x) => x.stik));
      const tilbage = 13 - Math.floor(s.historik.length / 4);
      const ns = s.ns + (tur(s) === 'N' || tur(s) === 'S' ? bedst : tilbage - bedst);
      expect(ns, p.id).toBeGreaterThanOrEqual(kravStik(p.kontrakt));
    }
  }, 30_000);

  it('hvert spil har præcis ét rigtigt svar: den anbefalede plan er klart bedst', () => {
    for (const p of SPIL) {
      const holdt = p.planer.map((x) => x.holdt);
      const bedst = Math.max(...holdt);
      expect(holdt[p.plan], p.id).toBe(bedst);
      expect(p.planer[p.plan].vist, p.id).toBeGreaterThanOrEqual(kravStik(p.kontrakt));
      // Som i 3NT gælder de 75 % ikke rækkefølge af chancer og modeksempler, hvor en knibning er den eneste chance.
      if (erFarvekontrakt(p) && p.type !== 'raekkefoelge' && !(p.type === 'tempo' && p.negativ)) expect(holdt[p.plan], p.id).toBeGreaterThanOrEqual(0.75 * p.antal);
      if (p.type === 'farlig' && p.facit === 2) {
        expect(holdt, p.id).toEqual([p.antal, p.antal]);
      } else {
        const naestbedst = Math.max(...holdt.filter((_, i) => i !== p.plan));
        expect(bedst - naestbedst, p.id).toBeGreaterThanOrEqual((p.type === 'raekkefoelge' ? 0.08 : 0.15) * p.antal);
      }
      expect(p.svar[p.facit], p.id).toBeDefined();
      if (p.type === 'holdup') expect(p.plan, p.id).toBe(p.facit);
      if (p.type === 'farlig' && p.facit !== 2) expect(p.plan, p.id).toBe(1 - p.facit);
    }
  });

  it('forklaringerne passer til hænderne', () => {
    for (const p of SPIL) {
      if (!erFarvekontrakt(p)) expect(sikreStik(p), p.id).toBeLessThan(9);
      expect(forloeb(p).da, p.id).toContain('Vest');
      expect(hvorfor(p).length, p.id).toBeGreaterThanOrEqual(2);
      const regel = essetHos(p)?.[1];
      if (regel) {
        const h = alleHaender(p);
        const over = farven(h.E, p.udspil[0]).filter((k) => r(k) > r(p.udspil)).length;
        expect(regel.da, p.id).toContain(`så Øst har ${over}.`);
      }
    }
  });
});

describe('runden og gemningen', () => {
  it('har fire forskellige spil, ét af hver slags, og de uløste først', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const runde = vaelgRunde([], seed);
      expect(new Set(runde.map((p) => p.id)).size).toBe(4);
      for (const type of ['farlig', 'holdup', 'tempo', 'raekkefoelge']) expect(runde.filter((p) => p.type === type)).toHaveLength(1);
    }
    const uloeste = ['f1', 'h1', 'r1', 't1'];
    const loest = SPIL.map((p) => p.id).filter((id) => !uloeste.includes(id));
    expect(vaelgRunde(loest, 7).map((p) => p.id).sort()).toEqual(uloeste);
  });

  it('det valgfrie felt travlt læses, og ugyldige id\'er smides væk', () => {
    const r = readSpSaved({ ...defaultSpSaved(), travlt: ['f1', 'h6', 'r1', 'x9', 'f1'] });
    expect(r.saved.travlt).toEqual(['f1', 'h6', 'r1']);
    // Alle spillene i øvelsen skal overleve en indlæsning (r1–r6 blev glemt indtil 29. december 2026).
    const alle = SPIL.map((p) => p.id);
    expect(readSpSaved({ ...defaultSpSaved(), travlt: alle }).saved.travlt).toEqual(alle);
  });
});

function Ramme({ runde, gemt, l }: { runde: TravltSpil[]; gemt: SpSaved[]; l?: Loeser }) {
  return <Travlt saved={gemt[gemt.length - 1]} update={(n) => gemt.push(n)} onTilbage={() => {}} runde={runde} loeser={l} fordelinger={1} />;
}

describe('skærmen', () => {
  it('skjuler modhænderne til svaret, giver 10 XP for det rigtige og viser planerne', async () => {
    const p = SPIL.find((x) => x.id === 'f1')!;
    const gemt = [defaultSpSaved()];
    render(<Ramme runde={[p]} gemt={gemt} />);
    expect(screen.getAllByText('?')).toHaveLength(2);
    expect(screen.queryByRole('table')).toBeNull();
    fireEvent.click(within(screen.getByRole('group', { name: 'Svar' })).getByRole('button', { name: p.svar[p.facit].da }));
    expect(screen.queryByText('?')).toBeNull();
    expect(screen.getByText(/✓ Rigtigt/)).toBeTruthy();
    expect(gemt[gemt.length - 1].xp).toBe(10);
    expect(gemt[gemt.length - 1].travlt).toEqual(['f1']);
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(3);
    fireEvent.click(screen.getByRole('button', { name: 'Afslut runden' }));
    expect(screen.getByText('1 af 1 rigtige')).toBeTruthy();
  });

  it('viser farvekontrakten uden meldeforløbet i 3NT, og facit tæller fordelingerne med det oplyste', () => {
    const p = SPIL.find((x) => x.id === 'f7')!;
    render(<Ramme runde={[p]} gemt={[defaultSpSaved()]} />);
    expect(within(screen.getByRole('figure', { name: 'Spillet' })).getByText('4♠')).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Meldeforløbet' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Øst' }));
    expect(screen.getByText(/✓ Rigtigt: Øst må ikke komme ind/)).toBeTruthy();
    expect(screen.getByText(/passer til udspillet og det, opgaven oplyser/)).toBeTruthy();
  });

  it('viser Vests tre stik og skiftet til trumf ved rækkefølge af chancer i farvekontrakt', () => {
    const p = SPIL.find((x) => x.id === 'r7')!;
    render(<Ramme runde={[p]} gemt={[defaultSpSaved()]} />);
    expect(document.body.textContent).toContain('Vest tager ♥E, ♥K og ♥D, og Øst bekender alle tre gange. Så skifter Vest til ♠2. Det er din tur.');
    fireEvent.click(within(screen.getByRole('group', { name: 'Svar' })).getAllByRole('button')[p.facit]);
    expect(screen.getByText(/✓ Rigtigt/)).toBeTruthy();
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(4);
  });

  it('giver ingen XP for et forkert svar', async () => {
    const p = SPIL.find((x) => x.id === 'h1')!;
    const gemt = [defaultSpSaved()];
    render(<Ramme runde={[p]} gemt={gemt} />);
    fireEvent.click(screen.getByRole('button', { name: 'Første gang' }));
    expect(screen.getByText(/✗ Forkert/)).toBeTruthy();
    expect(gemt).toHaveLength(1);
  });

  it('"Spil planen" begynder efter de viste stik med Syd ved hånden', async () => {
    const p = SPIL.find((x) => x.id === 'h1')!;
    render(<Ramme runde={[p]} gemt={[defaultSpSaved()]} l={await loeser()} />);
    fireEvent.click(screen.getByRole('button', { name: p.svar[p.facit].da }));
    fireEvent.click(screen.getByRole('button', { name: 'Spil planen' }));
    expect(screen.getByRole('heading', { name: /Syd/ })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Tilbage til facit' }));
    expect(screen.getByRole('table')).toBeTruthy();
  }, 30_000);
});
