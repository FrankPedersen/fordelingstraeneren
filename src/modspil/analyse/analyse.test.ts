import { describe, expect, it } from 'vitest';
import { deal } from '../../domain/dealer';
import { mulberry32, shuffle } from '../../engine/rng';
import situationsfil from '../content/udspil/situationer.json';
import { hpAf, lavAnalyse, makkersFarve, makkersHp, hpMuligheder, UDSAGN } from '../model/analyse';
import { hentDatasaet, SITUATIONER, type SituationId } from '../model/findUdspil';

/* Kontrollen i SPEC-analysetrin-og-taet-paa.md, afsnit 3. Fordelingerne genskabes her uafhængigt af Python-scriptet. */

const raa = import.meta.glob<{ opgaver: { seed: number; vest: number[]; fordelinger: number[] }[] }>('../../../tools/udspil/raa/*.json', { import: 'default' });

const oestAf = (vest: readonly number[], seed: number) => {
  const vests = new Set(vest);
  const resten = shuffle(Array.from({ length: 52 }, (_, c) => c).filter((c) => !vests.has(c)), mulberry32(seed));
  return { N: resten.slice(0, 13), E: resten.slice(13, 26), S: resten.slice(26, 39) };
};
const antal = (kort: readonly number[], farve: number) => kort.filter((c) => Math.floor(c / 13) === farve).length;
const esser = (kort: readonly number[]) => kort.filter((c) => c % 13 === 12).length;

type Haender = { N: number[]; S: number[] };
const S = 0;
const H = 1;
const C = 3;
const maj = (h: number[]) => [antal(h, S), antal(h, H)];

/** Udsagnene som prædikater på Nord og Syd, i samme rækkefølge som UDSAGN. */
const PRAEDIKAT: Record<SituationId, ((h: Haender) => boolean)[]> = {
  'S1-1nt-3nt': [(h) => maj(h.N).every((n) => n <= 3), (h) => hpAf(h.S) <= 17, (h) => maj(h.N).includes(4)],
  'S2-stayman': [(h) => maj(h.S).includes(4), (h) => maj(h.N).includes(4), (h) => antal(h.S, C) >= 4],
  'S3-transfer': [(h) => antal(h.N, H) === 5, (h) => antal(h.S, H) >= 3, (h) => antal(h.N, S) === 4],
  'S4-kun-en-farve': [(h) => antal(h.S, H) >= 5, (h) => antal(h.N, H) === 4, (h) => hpAf(h.N) >= 10],
  'S5-sidefarve': [(h) => antal(h.S, H) >= 3, (h) => antal(h.S, S) + antal(h.N, S) >= 8, (h) => antal(h.N, S) === 4],
  'S6-trumf': [(h) => antal(h.S, C) >= 4, (h) => antal(h.S, C) + antal(h.N, C) >= 7, (h) => antal(h.S, S) >= 4],
  'S7-makker-aabnet': [(h) => [12, 11, 10].some((r) => h.S.includes(13 + r)) || antal(h.S, H) >= 2, (h) => antal(h.N, S) === 4, (h) => antal(h.S, S) === 4],
  'S8-delkontrakt': [(h) => antal(h.N, S) >= 4, (h) => antal(h.N, S) + antal(h.S, S) <= 8, (h) => antal(h.S, S) >= 6],
  'S9-slem-farve': [(h) => esser(h.N) + esser(h.S) === 4, (h) => antal(h.N, H) + antal(h.S, H) >= 9, (h) => antal(h.N, H) >= 5],
  'S10-slem-sidefarve': [(h) => antal(h.N, H) >= 5, (h) => antal(h.N, S) + antal(h.S, S) >= 8, (h) => antal(h.N, S) <= 2],
};

describe('analysetrinene i Find udspillet', () => {
  it('hvert udsagn passer med alle fordelinger: Ja altid sandt, Nej altid falsk, Kan ikke vides begge dele', async () => {
    let antalSvar = { ja: 0, nej: 0, 'ved-ikke': 0 };
    for (const id of SITUATIONER) {
      const fil = await raa[`../../../tools/udspil/raa/${id}.json`]();
      const sande = [0, 0, 0];
      let ialt = 0;
      for (const o of fil.opgaver) {
        for (const seed of o.fordelinger) {
          const h = oestAf(o.vest, seed);
          PRAEDIKAT[id].forEach((p, i) => p(h) && sande[i]++);
          ialt++;
        }
      }
      expect(ialt).toBeGreaterThanOrEqual(2000);
      UDSAGN[id].forEach(({ udsagn, facit }, i) => {
        const tekst = udsagn.da;
        antalSvar = { ...antalSvar, [facit]: antalSvar[facit] + 1 };
        if (id === 'S7-makker-aabnet' && i === 0) return; // hold i ♥ er et krav i situationsfilen (tjekket af generatoren)
        if (facit === 'ja') expect(sande[i], `${id}: ${tekst}`).toBe(ialt);
        else if (facit === 'nej') expect(sande[i], `${id}: ${tekst}`).toBe(0);
        else {
          expect(sande[i], `${id}: ${tekst}`).toBeGreaterThan(0);
          expect(sande[i], `${id}: ${tekst}`).toBeLessThan(ialt);
        }
      });
    }
    expect(Math.max(...Object.values(antalSvar))).toBeLessThanOrEqual(15);
  }, 120_000);

  it('makkers højeste hp er aldrig lavere end makkers hp og aldrig negativ; længderne passer med seeds; 583 får farvespørgsmålet', async () => {
    const data = await hentDatasaet();
    let medFarve = 0;
    for (const id of SITUATIONER) {
      const fil = await raa[`../../../tools/udspil/raa/${id}.json`]();
      fil.opgaver.forEach((o, i) => {
        expect(o.seed).toBe(data[id].opgaver[i].seed);
        const { facit } = makkersHp(id, o.vest);
        expect(facit, `${id} nr. ${i}`).toBeGreaterThanOrEqual(0);
        const sum = [0, 0, 0, 0];
        for (const seed of o.fordelinger) {
          const h = oestAf(o.vest, seed);
          expect(hpAf(h.E), `${id} nr. ${i}`).toBeLessThanOrEqual(facit);
          for (let f = 0; f < 4; f++) sum[f] += antal(h.E, f);
        }
        const svar = makkersFarve(id, i);
        if ('snit' in svar) {
          medFarve++;
          expect(svar.snit).toEqual(sum.map((n) => n / o.fordelinger.length));
          expect(svar.snit[svar.facit]).toBe(Math.max(...svar.snit));
        }
      });
    }
    expect(medFarve).toBe(583);
  }, 300_000);

  it('fire stigende hp-tal uden negative, med tallet for de højeste point, og facit på forskellige pladser', () => {
    const pladser = new Set<number>();
    for (let seed = 1; seed < 200; seed++) {
      for (let facit = 0; facit <= 15; facit++) {
        const medMax = facit - 7;
        const m = hpMuligheder(facit, medMax, seed);
        expect(new Set(m).size).toBe(4);
        expect([...m].sort((a, b) => a - b)).toEqual(m);
        expect(m[0]).toBeGreaterThanOrEqual(0);
        expect(m).toContain(facit);
        if (medMax >= 0) expect(m).toContain(medMax);
        pladser.add(m.indexOf(facit));
      }
    }
    expect(pladser.size).toBe(4);
  });

  it('S7 spørger ikke om farven, og udsagnet skifter med seedet', () => {
    const vest = deal(1).W;
    expect(lavAnalyse({ situation: 'S7-makker-aabnet', seed: 1, vest, indeks: 0 })).toMatchObject({ udeladt: 'meldt' });
    const set = new Set(Array.from({ length: 30 }, (_, seed) => (lavAnalyse({ situation: 'S1-1nt-3nt', seed, vest, indeks: 0 }).trin[0] as { udsagn: { da: string } }).udsagn.da));
    expect(set.size).toBe(3);
    expect((situationsfil as unknown as { situationer: unknown[] }).situationer).toHaveLength(Object.keys(UDSAGN).length);
  });
});
