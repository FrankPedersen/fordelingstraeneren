// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { chooseCall } from '../../system/interpreter';
import { setLang } from '../../i18n';
import { defaultSpSaved } from '../storage';
import { FARVER, SPIL, XP_LOEST, chance, kanRegnes, kortAf, mangler, stikket, vestLaengde, type TaelSpil } from './optaelling';
import { Optaelling, OT } from './ui/Optaelling';

const RAEKKE = ['N', 'E', 'S', 'W'] as const;
const RANG = '23456789TJQKA';
const vinder = (p: TaelSpil, nr: number) => {
  const trumf = p.kontrakt.endsWith('NT') ? null : p.kontrakt[1];
  const s = stikket(p, nr);
  const vaerdi = (k: string) => (k[0] === trumf ? 200 : k[0] === s[0].kort[0] ? 100 : 0) + RANG.indexOf(k[1]);
  return s.reduce((a, b) => (vaerdi(b.kort) > vaerdi(a.kort) ? b : a)).spiller;
};

afterEach(() => {
  cleanup();
  setLang('da');
});

describe('spillene i Tæl modspillerne ud', () => {
  it('er 12 spil, fire på hvert niveau', () => {
    expect(SPIL).toHaveLength(12);
    for (const n of [1, 2, 3]) expect(SPIL.filter((p) => p.niveau === n)).toHaveLength(4);
    expect(new Set(SPIL.map((p) => p.id)).size).toBe(12);
  });

  it.each(SPIL)('$id: alle kort er lovlige, og stikkene hænger sammen', (p) => {
    const alle = RAEKKE.flatMap((h) => kortAf(p.haender[h]));
    expect(new Set(alle).size).toBe(52);
    for (const h of RAEKKE) expect(kortAf(p.haender[h])).toHaveLength(13);
    const haender = Object.fromEntries(RAEKKE.map((h) => [h, new Set(kortAf(p.haender[h]))]));
    for (let nr = 1; nr <= p.stik.length; nr++) {
      const s = stikket(p, nr);
      for (const { spiller, kort } of s) {
        expect(haender[spiller].has(kort)).toBe(true);
        if (kort[0] !== s[0].kort[0]) expect([...haender[spiller]].filter((k) => k[0] === s[0].kort[0])).toHaveLength(0);
        haender[spiller].delete(kort);
      }
      expect(nr < p.stik.length ? p.udspillere[nr] : p.inde).toBe(vinder(p, nr));
    }
    // Ingen kort i den afgørende farve er spillet før stoppet.
    expect(p.stik.flat().filter((k) => k[0] === p.krit)).toHaveLength(0);
  });

  it.each(SPIL)('$id: længderne kan regnes ved stoppet, og svaret følger af dem', (p) => {
    // Hvad der er set: hvor mange kort Vest kan have haft i hver farve, ud fra de viste stik.
    for (const f of FARVER) {
      const kendtEfter = [...Array(p.stik.length + 1).keys()].find((k) => muligeVest(p, f, k).length === 1);
      expect(kendtEfter).toBeDefined();
      expect(kanRegnes(p, f, p.stik.length)).toBe(true);
      expect(muligeVest(p, f, p.kendt[f])).toEqual([vestLaengde(p, f)]);
    }
    const [v, o] = p.laengder;
    expect(v).toBe(vestLaengde(p, p.krit));
    expect(o).toBe(mangler(p, p.krit) - v);
    const dame = (h: 'W' | 'E') => kortAf(p.haender[h]).includes(`${p.krit}Q`);
    expect(p.svar).toBe(v === o ? 'top' : v > o ? 'vest' : 'oest');
    if (p.svar === 'vest') expect(dame('W')).toBe(true);
    if (p.svar === 'oest') expect(dame('E')).toBe(true);
    const c = chance(p);
    expect(c.procent).toBeGreaterThanOrEqual(60);
    if (p.svar !== 'top') expect(2 * c.procent - 100).toBeGreaterThanOrEqual(15);
  });

  it.each(SPIL)('$id: modparten melder ikke andet end det viste', (p) => {
    for (const h of ['W', 'E'] as const) {
      const cards = kortAf(p.haender[h]).map((k) => 'SHDC'.indexOf(k[0]) * 13 + RANG.indexOf(k[1]));
      if (p.markant && h === 'W') expect(chooseCall('opening', cards)?.call).toBe(p.meldinger[0]);
      if (!p.markant) expect(chooseCall(`over-${p.meldinger[0]}` as never, cards)?.call ?? 'P').toBe('P');
    }
  });

  it('mindst 8 har neutrale meldinger, og svarene er blandet', () => {
    expect(SPIL.filter((p) => !p.markant).length).toBeGreaterThanOrEqual(8);
    expect(SPIL.filter((p) => p.svar === 'vest').length).toBeGreaterThanOrEqual(4);
    expect(SPIL.filter((p) => p.svar === 'oest').length).toBeGreaterThanOrEqual(4);
    expect(SPIL.filter((p) => p.svar === 'top').length).toBeGreaterThanOrEqual(2);
    // Modeksempler: Vest har den lange farve i udspil eller melding, men også flest i den afgørende.
    expect(SPIL.filter((p) => p.svar !== 'oest').length).toBeGreaterThanOrEqual(4);
  });
});

/** De længder, Vest kan have haft i farven, når de første `antal` stik er set (egen optælling, ikke scriptets). */
function muligeVest(p: TaelSpil, f: (typeof FARVER)[number], antal: number): number[] {
  const mulige = (farve: (typeof FARVER)[number]) => {
    let spilletV = 0;
    let spilletO = 0;
    let udeV = false;
    let udeO = false;
    for (let nr = 1; nr <= antal; nr++) {
      const s = stikket(p, nr);
      for (const x of s) {
        if (x.kort[0] === farve && x.spiller === 'W') spilletV++;
        if (x.kort[0] === farve && x.spiller === 'E') spilletO++;
        if (s[0].kort[0] === farve && x.kort[0] !== farve && x.spiller === 'W') udeV = true;
        if (s[0].kort[0] === farve && x.kort[0] !== farve && x.spiller === 'E') udeO = true;
      }
    }
    const alle = mangler(p, farve);
    const ud: number[] = [];
    for (let n = 0; n <= alle; n++) {
      if (n < spilletV || alle - n < spilletO) continue;
      if (udeV && n !== spilletV) continue;
      if (udeO && alle - n !== spilletO) continue;
      ud.push(n);
    }
    return ud;
  };
  // Vest har 13 kort: en længde er kun mulig, hvis de andre farver kan give resten.
  const andre = FARVER.filter((x) => x !== f).map(mulige);
  const summer = andre.reduce((acc, m) => [...new Set(acc.flatMap((a) => m.map((b) => a + b)))], [0]);
  return mulige(f).filter((n) => summer.includes(13 - n));
}

const skaerm = (id: string) => {
  let saved = defaultSpSaved();
  const i = SPIL.findIndex((p) => p.id === id);
  const view = render(<Optaelling saved={saved} update={(n) => (saved = n)} start={i} onTilbage={() => {}} />);
  return { view, gemt: () => saved };
};

const skjulte = (p: TaelSpil) => (['W', 'E'] as const).map((h) => p.haender[h]);

/** Trykker sig frem til stoppet og svarer på spørgsmålene undervejs. */
function tilStop(p: TaelSpil) {
  for (let i = 0; i < 40; i++) {
    if (screen.queryByRole('heading', { name: OT.stop() })) return;
    const naeste = screen.queryByRole('button', { name: OT.naesteStik() });
    if (naeste) fireEvent.click(naeste);
    else if (screen.queryByRole('heading', { name: OT.manglerSpm() })) {
      for (const f of FARVER) fireEvent.change(screen.getByLabelText(navnAfFarve(f)), { target: { value: String(mangler(p, f)) } });
      fireEvent.click(screen.getByRole('button', { name: OT.tjek() }));
      fireEvent.click(screen.getByRole('button', { name: OT.fortsaet() }));
    } else if (screen.queryByRole('button', { name: OT.kanIkke() })) {
      fireEvent.click(screen.getByRole('button', { name: OT.kanIkke() }));
      fireEvent.click(screen.getByRole('button', { name: OT.fortsaet() }));
    } else {
      const straks = kanRegnes(p, p.krit, p.valg!.efter);
      fireEvent.click(screen.getByRole('button', { name: straks ? OT.knibStraks() : OT.sidefarve() }));
    }
  }
  throw new Error('kom ikke til stoppet');
}

const navnAfFarve = (f: string) => ({ S: 'spar', H: 'hjerter', D: 'ruder', C: 'klør' })[f]!;

function svar(laengder: Record<string, number>, metode: string) {
  for (const [f, n] of Object.entries(laengder)) fireEvent.change(screen.getByLabelText(navnAfFarve(f)), { target: { value: String(n) } });
  fireEvent.click(document.querySelector(`[data-metode="${metode}"]`)!);
  fireEvent.click(screen.getByRole('button', { name: OT.tjek() }));
}

const rigtige = (p: TaelSpil) => Object.fromEntries((p.niveau === 1 ? [p.krit] : FARVER).map((f) => [f, vestLaengde(p, f)]));

describe('skærmen', () => {
  it.each(SPIL)('$id: kan løses, og intet skjult vises før facit', (p) => {
    const { gemt } = skaerm(p.id);
    const uden = () => {
      const haand = [...document.querySelectorAll('.sp-haand')];
      expect(haand).toHaveLength(2);
      for (const s of skjulte(p)) expect(document.body.textContent).not.toContain(s);
    };
    uden();
    tilStop(p);
    uden();
    expect(screen.queryByRole('heading', { name: OT.alle() })).toBeNull();
    svar(rigtige(p), p.svar);
    expect(screen.getByRole('heading', { name: OT.loest() })).toBeTruthy();
    expect(gemt().optaelling).toEqual([p.id]);
    expect(gemt().xp).toBe(XP_LOEST);
  });

  it('advarer, når de fire tal ikke giver 13, og giver intet for en forkert spillemåde', () => {
    const p = SPIL.find((x) => x.niveau === 2)!;
    const { gemt } = skaerm(p.id);
    tilStop(p);
    svar({ ...rigtige(p), S: vestLaengde(p, 'S') + 1 }, p.svar);
    expect(screen.getByRole('alert').textContent).toContain(OT.sum(14));
    svar(rigtige(p), p.svar === 'vest' ? 'oest' : 'vest');
    expect(screen.getByRole('heading', { name: OT.ikkeLoest() })).toBeTruthy();
    expect(gemt().optaelling).toBeUndefined();
  });

  it('et forkert valg undervejs tæller ikke som løst', () => {
    const p = SPIL.find((x) => x.valg && !kanRegnes(x, x.krit, x.valg.efter))!;
    const { gemt } = skaerm(p.id);
    for (let i = 0; i < p.valg!.efter - 1; i++) fireEvent.click(screen.getByRole('button', { name: OT.naesteStik() }));
    fireEvent.click(screen.getByRole('button', { name: OT.knibStraks() }));
    tilStop({ ...p, valg: undefined });
    svar(rigtige(p), p.svar);
    expect(screen.getByRole('heading', { name: OT.ikkeLoest() })).toBeTruthy();
    expect(gemt().optaelling).toBeUndefined();
  });
});

describe('facit siger, hvordan farven spilles', () => {
  it.each(SPIL.map((p) => [p.id, p] as const))('%s: honnøren passer til retningen', (_, p) => {
    const foerste = p.svar === 'oest' ? 'E tages først' : p.svar === 'vest' ? 'K tages først' : 'E og ';
    expect(OT.hvordan(p)).toContain(foerste);
  });
});
