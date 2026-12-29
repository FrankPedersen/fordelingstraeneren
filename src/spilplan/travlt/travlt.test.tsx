// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { solveBoard } from '../dds/dds';
import { ddsNode } from '../dds/node';
import { kortVaerdier, lovlige, tur, type Loeser } from '../spil/spil';
import { defaultSpSaved, readSpSaved, type SpSaved } from '../storage';
import { SPIL, alleHaender, begyndStilling, essetHos, forloeb, hvorfor, sikreStik, vaelgRunde, type TravltSpil } from './travlt';
import { Travlt } from './ui/Travlt';

/**
 * Hvem har travlt? (docs/specs/SPEC-hvem-har-travlt.md). Planernes tal genregnes af `tools/spilplan/travlt.py --tjek`
 * (Python med endplay); her kontrolleres resten uafhængigt: hænderne, udspillet, de viste stik, facit og skærmen.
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

describe('spillene', () => {
  it('der er 24 spil, 6 af hver slags og mindst 2 modeksempler af hver', () => {
    expect(SPIL).toHaveLength(24);
    expect(new Set(SPIL.map((p) => p.id)).size).toBe(24);
    for (const type of ['farlig', 'holdup', 'tempo', 'raekkefoelge'] as const) {
      const af = SPIL.filter((p) => p.type === type);
      expect(af).toHaveLength(6);
      expect(af.filter((p) => p.negativ).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('hænderne er hele, Syd passer til 1NT, og udspillet følger reglen fra Vests længste farve', () => {
    for (const p of SPIL) {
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

  it('de viste stik er lovlige, og kontrakten kan stadig vindes bagefter', async () => {
    const l = await loeser();
    for (const p of SPIL) {
      const s = begyndStilling(p);
      expect(lovlige(s).length, p.id).toBeGreaterThan(0);
      if (p.type === 'holdup') {
        expect(tur(s), p.id).toBe('S');
        expect(p.stik[0][3], p.id).toBeNull();
      }
      const v = await kortVaerdier(s, l);
      const bedst = Math.max(...v.map((x) => x.stik));
      const tilbage = 13 - Math.floor(s.historik.length / 4);
      const ns = s.ns + (tur(s) === 'N' || tur(s) === 'S' ? bedst : tilbage - bedst);
      expect(ns, p.id).toBeGreaterThanOrEqual(9);
    }
  }, 30_000);

  it('hvert spil har præcis ét rigtigt svar: den anbefalede plan er klart bedst', () => {
    for (const p of SPIL) {
      const holdt = p.planer.map((x) => x.holdt);
      const bedst = Math.max(...holdt);
      expect(holdt[p.plan], p.id).toBe(bedst);
      expect(p.planer[p.plan].vist, p.id).toBeGreaterThanOrEqual(9);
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
      expect(sikreStik(p), p.id).toBeLessThan(9);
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
