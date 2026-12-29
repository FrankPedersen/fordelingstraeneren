import { describe, expect, it } from 'vitest';
import { defaultMsSaved, readMsSaved } from '../storage';
import { ddsNode } from '../../spilplan/dds/node';
import { solveBoard } from '../../spilplan/dds/dds';
import { kortVaerdier, nyttSpil, spilKort, trumfFra, tur } from '../../spilplan/spil/spil';
import { eksemplet, erRigtig, forloebet, kortene, makkerAf, OPGAVER, opgaverI, raekker, situationen, TEMAER, type Opgave } from './kortfoering';

const HP: Record<string, number> = { A: 4, K: 3, Q: 2, J: 1 };
const hp = (h: string) => [...h].reduce((n, c) => n + (HP[c] ?? 0), 0);
const pbn = (o: Opgave) => {
  const e = eksemplet(o);
  const haand = (k: string[]) => [...'SHDC'].map((f) => k.filter((x) => x[0] === f).map((x) => x[1]).join('')).join('.');
  return `N:${haand(e.N)} ${haand(e.E)} ${haand(e.S)} ${haand(e.W)}`;
};

/** Opgaverne, hvor der vælges et kort (Tæl spilføreren ned har sin egen test). */
const KORT = OPGAVER.filter((o) => !o.optael);

describe('Kortføring: opgaverne', () => {
  it('har alle temaer med mindst tre opgaver, og alle undtagen Aktivt eller passivt har et modeksempel', () => {
    expect(OPGAVER).toHaveLength(58);
    expect(new Set(OPGAVER.map((o) => o.id)).size).toBe(OPGAVER.length);
    // "Næste opgave" følger temaernes rækkefølge på skærmen
    expect(TEMAER.flatMap((t) => opgaverI(t.id))).toEqual(OPGAVER);
    // Planlægning i stik 1: i mindst fire opgaver er tommelfingerreglen forkert
    expect(opgaverI('stik1').filter((o) => o.nej).length).toBeGreaterThanOrEqual(4);
    for (const t of TEMAER) expect(opgaverI(t.id).length, t.id).toBeGreaterThanOrEqual(3);
    for (const t of TEMAER.filter((x) => x.id !== 'aktivt')) expect(opgaverI(t.id).some((o) => o.nej), t.id).toBe(true);
  });

  it('har lovlige forløb: 26 forskellige kort, brugeren er i tur, og kortene følger farven', () => {
    for (const o of OPGAVER) {
      expect(new Set([...kortene(o.nord), ...kortene(o.dig)]).size, o.id).toBe(26);
      const s = situationen(o);
      if (!o.optael) expect(s.tur, o.id).toBe(o.plads);
      expect(s.dig.length, o.id).toBe(s.antal[o.plads]);
      expect(s.nord.length, o.id).toBe(s.antal.N);
      expect(new Set(o.spillet).size, o.id).toBe(o.spillet.length);
      const e = eksemplet(o);
      for (const stik of [...s.stik, s.igang])
        stik.forEach((x, i) => {
          expect(e[x.spiller], `${o.id} ${x.kort}`).toContain(x.kort);
          const foer = o.spillet.slice(0, o.spillet.indexOf(x.kort));
          if (i && x.kort[0] !== stik[0].kort[0]) expect(e[x.spiller].some((k) => k[0] === stik[0].kort[0] && !foer.includes(k)), `${o.id} ${x.kort}`).toBe(false);
        });
      expect(s.modspil, o.id).toBeLessThan(s.krav);
    }
  });

  it('har tal for alle lovlige kort, mindst ét rigtigt og mindst ét forkert, og de rigtige er de bedste', () => {
    for (const o of KORT) {
      expect(o.tal.map((t) => t.kort).sort(), o.id).toEqual([...situationen(o).lovlige].sort());
      const rigtige = o.tal.filter((t) => t.rigtig);
      const forkerte = o.tal.filter((t) => !t.rigtig);
      expect(rigtige.length, o.id).toBeGreaterThan(0);
      expect(forkerte.length, o.id).toBeGreaterThan(0);
      expect(Math.min(...rigtige.map((t) => t.stik)), o.id).toBeGreaterThan(Math.max(...forkerte.map((t) => t.stik)));
      const r = raekker(o);
      expect(r[0].rigtig, o.id).toBe(true);
      expect(r.flatMap((x) => x.kort), o.id).toHaveLength(o.tal.length);
      expect(o.forklaring.da && o.forklaring.en, o.id).toBeTruthy();
    }
  });

  it('har eksempler med 52 kort og 40 hp, hvor et rigtigt kort er bedst med åbne kort (DDS)', async () => {
    const instans = await ddsNode();
    for (const o of KORT) {
      const e = eksemplet(o);
      expect(new Set(Object.values(e).flat()).size, o.id).toBe(52);
      expect(hp(o.nord + o.dig + o.eksempel.syd + o.eksempel.makker), o.id).toBe(40);
      let s = nyttSpil(pbn(o), trumfFra(forloebet(o).kontrakt), 'W');
      for (const k of o.spillet) s = spilKort(s, k);
      expect(tur(s), o.id).toBe(o.plads);
      const v = await kortVaerdier(s, async (sp) => solveBoard(instans, sp));
      const bedst = Math.max(...v.map((x) => x.stik));
      expect(v.some((x) => x.stik === bedst && erRigtig(o, x.kort)), o.id).toBe(true);
    }
  }, 60_000);

  it('har et meldeforløb, der slutter i kontrakten med Syd som spilfører', () => {
    for (const o of OPGAVER) {
      const f = forloebet(o);
      expect(f.meldinger.slice(-3), o.id).toEqual(['P', 'P', 'P']);
      const sidste = [...f.meldinger].reverse().find((m) => m !== 'P')!;
      expect(sidste, o.id).toBe(f.kontrakt.endsWith('NT') ? f.kontrakt : `${f.kontrakt[0]}${'♠♥♦♣'['SHDC'.indexOf(f.kontrakt[1])]}`);
      expect(makkerAf(o.plads)).not.toBe(o.plads);
    }
  });
});

describe('Kortføring: lagringen', () => {
  it('læser gamle data uden feltet, beholder løste opgaver og kasserer andet end tekst', () => {
    const gammel = JSON.parse(JSON.stringify(defaultMsSaved()));
    expect(readMsSaved(gammel)).toEqual({ saved: gammel, problems: [] });
    expect('kortfoering' in readMsSaved(gammel).saved).toBe(false);
    expect(readMsSaved({ ...gammel, kortfoering: ['ap1', 'tf2'] })).toEqual({ saved: { ...gammel, kortfoering: ['ap1', 'tf2'] }, problems: [] });
    const daarlig = readMsSaved({ ...gammel, kortfoering: ['ap1', 7] });
    expect(daarlig.saved.kortfoering).toEqual(['ap1']);
    expect(daarlig.problems.length).toBeGreaterThan(0);
  });
});
