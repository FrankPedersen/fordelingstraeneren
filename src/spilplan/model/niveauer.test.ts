import { describe, expect, it } from 'vitest';
import { bedoem } from './dom';
import { datasaet } from './hjaelp';
import { lavOpgave, NIVEAUER, type Niveau, type SpilplanOpgave } from './opgaver';

/*
 * Accepttest 7 i SPEC-spilplan.md, trin 2: niveauerne trækker kun deres opgaver (1000 seeds pr. niveau), og dommen i
 * opgave 3 giver rigtigt, halvt og forkert som beskrevet.
 *
 * | Niveau | Opgaver |
 * | 1 | 0 (én farve, sikre stik og tabere) |
 * | 2 | 1 (3NT) |
 * | 3 | 2 (4M) |
 * | 4 | 3 i 3NT |
 * | 5 | 3 i 4M og blandet 1–3 |
 *
 * Opgave 0 spørger om sikre stik i en farve fra en 3NT-opgave eller tabere i en farve fra en 4M-opgave. Opgave 3 har
 * underskud 1 og mindst én kilde. Samme niveau og seed giver samme opgave. Dommen: opgave 0–2 rigtigt ved det rigtige
 * tal, ellers forkert; opgave 3 rigtigt, når valget er præcis kilderne, halvt, når valget er en del af kilderne og intet
 * forkert, ellers forkert (også når intet er valgt).
 */

const SEEDS = 1000;
const TUNG = { timeout: 120_000 };
const data = (() => {
  try {
    return datasaet();
  } catch (e) {
    return e as Error;
  }
})();
const hent = () => {
  if (data instanceof Error) throw data;
  return data;
};

const opgaver = new Map<Niveau, SpilplanOpgave[]>();
function paaNiveau(n: Niveau): SpilplanOpgave[] {
  if (!opgaver.has(n)) opgaver.set(n, Array.from({ length: SEEDS }, (_, i) => lavOpgave(n, i + 1, hent())));
  return opgaver.get(n)!;
}

/** Opgavens art: nummeret og kontrakttypen. */
const art = (o: SpilplanOpgave) => `${o.nr}/${o.ref.type}`;

describe('Niveauerne (accepttest 7)', () => {
  it.each(NIVEAUER.map((n) => [n]))('niveau %i trækker kun sine opgaver', TUNG, (n) => {
    const alle = paaNiveau(n as Niveau);
    const arter = new Set(alle.map(art));
    const tilladt: Record<Niveau, string[]> = {
      1: ['0/3NT', '0/4M'],
      2: ['1/3NT'],
      3: ['2/4M'],
      4: ['3/3NT'],
      5: ['1/3NT', '2/4M', '3/3NT', '3/4M'],
    };
    expect([...arter].filter((a) => !tilladt[n as Niveau].includes(a))).toEqual([]);
    for (const o of alle) {
      expect(o.niveau).toBe(n);
      if (o.nr === 0) {
        expect(o.farve !== null && o.spoergsmaal === (o.ref.type === '3NT' ? 'sikre' : 'tabere'), `opgave 0: farven og spørgsmålet (seed ${o.seed})`).toBe(true);
        const r = o.facit.regnskab;
        expect(o.svar).toBe(r.art === 'sans' ? r.sikre[o.farve!] : r.tabere[o.farve!]);
      } else {
        expect([o.farve, o.spoergsmaal]).toEqual([null, null]);
        if (o.nr === 1 || o.nr === 2) expect(o.svar).toBe(o.facit.regnskab.iAlt);
        if (o.nr === 3) {
          expect(o.facit.regnskab.underskud, `opgave 3 har underskud 1 (seed ${o.seed})`).toBe(1);
          expect(o.facit.kilder.length, `opgave 3 har en kilde (seed ${o.seed})`).toBeGreaterThan(0);
          expect(o.svar).toEqual(o.facit.kilder.map((k) => k.farve).sort((a, b) => a - b));
        }
      }
      expect(o.kontrakt.startsWith(o.ref.type === '3NT' ? '3NT' : '4')).toBe(true);
    }
    // Hvert niveau bruger alle sine opgavearter, og niveau 1 spørger om både sikre stik og tabere.
    expect([...arter].sort()).toEqual([...tilladt[n as Niveau]].sort());
  });

  it('samme niveau og seed giver samme opgave', TUNG, () => {
    for (const n of NIVEAUER) {
      for (const seed of [1, 7, 500]) {
        const a = lavOpgave(n, seed, hent());
        const b = lavOpgave(n, seed, hent());
        expect(JSON.stringify(b)).toBe(JSON.stringify(a));
      }
    }
  });
});

describe('Dommen (accepttest 7)', () => {
  it('opgave 0–2: rigtigt ved det rigtige tal, ellers forkert', TUNG, () => {
    for (const n of [1, 2, 3] as const) {
      for (const o of paaNiveau(n).slice(0, 50)) {
        expect(bedoem(o, { tal: o.svar as number }).dom).toBe('rigtigt');
        expect(bedoem(o, { tal: (o.svar as number) + 1 }).dom).toBe('forkert');
      }
    }
  });

  it('opgave 3: rigtigt, halvt og forkert', TUNG, () => {
    let halve = 0;
    for (const n of [4, 5] as const) {
      for (const o of paaNiveau(n).filter((x) => x.nr === 3).slice(0, 100)) {
        const rigtige = o.svar as number[];
        const forkerte = [0, 1, 2, 3].filter((f) => !rigtige.includes(f));
        expect(bedoem(o, { farver: [...rigtige] }).dom, 'præcis kilderne').toBe('rigtigt');
        expect(bedoem(o, { farver: [...rigtige].reverse() }).dom, 'rækkefølgen er ligegyldig').toBe('rigtigt');
        expect(bedoem(o, { farver: [] }).dom, 'intet valgt').toBe('forkert');
        if (forkerte.length) {
          expect(bedoem(o, { farver: [...rigtige, forkerte[0]] }).dom, 'kilderne og en forkert').toBe('forkert');
          expect(bedoem(o, { farver: [forkerte[0]] }).dom, 'kun en forkert').toBe('forkert');
        }
        if (rigtige.length >= 2) {
          halve++;
          expect(bedoem(o, { farver: rigtige.slice(1) }).dom, 'en del af kilderne').toBe('halvt');
          if (forkerte.length) expect(bedoem(o, { farver: [rigtige[0], forkerte[0]] }).dom, 'en del af kilderne og en forkert').toBe('forkert');
        }
      }
    }
    expect(halve, 'opgaver med mindst to kilder').toBeGreaterThan(10);
  });
});
