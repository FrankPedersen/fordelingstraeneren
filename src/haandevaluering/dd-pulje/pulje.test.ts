import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseHand } from '../model/hand';
import { controlsOf, fitLength } from '../model/pmodel';
import { normalContract, normalPoints } from '../model/normalmodel';
import { ddContract, ddPulje, ddSammenlign } from '../model/ddfacit';

/**
 * G1, accepttest 1–4 (SPEC-haandevaluering-v2.md): puljen med dobbeltdummy-facit pr. fordeling. Hver test kontrollerer
 * puljen uafhængigt af Python-scriptet, der skrev den: hænderne parses med appens kode, og point og kontrakter regnes
 * med appens normale model.
 */
const pulje = ddPulje();
const SUITS = { S: 0, H: 1 } as const;
const csv = readFileSync('tools/haandevaluering/raa/fit_deals.csv', 'utf-8').trim().split('\n').slice(1).map((l) => l.split(','));

describe('G1 accepttest 1: puljen er gyldig', () => {
  it('har 300 par pr. grænse og unikke nøgler', () => {
    expect(pulje).toHaveLength(600);
    expect(new Set(pulje.map((p) => p.id)).size).toBe(600);
    for (const g of [25, 31]) expect(pulje.filter((p) => p.gruppe === g)).toHaveLength(300);
    for (const p of pulje) {
      expect(p.id).toMatch(/^fit:\d+$/);
      expect(['S', 'H']).toContain(p.trumf);
      expect(p.fordeling).toHaveLength(14);
      expect(p.fordeling.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
      expect(p.fordeling.reduce((a, b) => a + b, 0), p.id).toBe(50);
    }
  });
});

describe('G1 accepttest 2: Nord og Syd har hver 13 forskellige kort', () => {
  it('de to hænder er 26 forskellige kort', () => {
    for (const p of pulje) {
      const all = [p.nord, p.syd].flatMap(parseHand);
      expect(all, p.id).toHaveLength(26);
      expect(new Set(all).size, p.id).toBe(26);
    }
  });
});

describe('G1 accepttest 3: nøgle og tal stemmer med kilden og med DDS', () => {
  it('Nord og Syd er rækken i fit_deals.csv, og trumffarven har mindst 8 kort', () => {
    for (const p of pulje) {
      const row = csv[Number(p.id.split(':')[1])];
      expect(row[0], p.id).toBe(p.nord);
      expect(row[1], p.id).toBe(p.syd);
      expect(row[2], p.id).toBe(p.trumf);
      expect(fitLength(parseHand(p.syd), parseHand(p.nord), SUITS[p.trumf]), p.id).toBeGreaterThanOrEqual(8);
    }
  });
  it('kontrol.py har regnet hvert sjette par igen med calc_dd_table uden afvigelser', () => {
    const k = JSON.parse(readFileSync('tools/haandevaluering/raa/kontrol.json', 'utf-8'));
    expect(k.pulje.pulje).toBe(600);
    expect(k.pulje.kontrolleret).toEqual(pulje.filter((_, i) => i % 6 === 0).map((p) => p.id));
    expect(k.pulje.afvigelser).toEqual([]);
    expect(k.sammenlign.pulje).toBe(ddSammenlign().length);
    expect(k.sammenlign.kontrolleret).toEqual(ddSammenlign().filter((_, i) => i % 6 === 0).map((p) => p.id));
    expect(k.sammenlign.afvigelser).toEqual([]);
  });
});

describe('G1 accepttest 4: udvalget og modellen', () => {
  const rows = pulje.map((p) => {
    const n = parseHand(p.nord), s = parseHand(p.syd), t = SUITS[p.trumf];
    const points = normalPoints(n, s, t).total;
    return { p, points, model: normalContract(points, controlsOf(n, s, t)), dd: ddContract(p.fordeling) };
  });
  it('parrets point ligger inden for ±2 af gruppens grænse', () => {
    for (const r of rows) expect(Math.abs(r.points - (r.p.gruppe as number)), r.p.id).toBeLessThanOrEqual(2);
  });
  it('en femtedel af hver gruppe er par, hvor modellens kontrakt ikke er facit-kontrakten (højeste kontrakt, der holder i halvdelen)', () => {
    for (const g of [25, 31]) {
      const wrong = rows.filter((r) => r.p.gruppe === g && r.model !== r.dd).length;
      expect(wrong).toBe(60);
    }
  });
  it('opgave E: 25 som udgangsgrænse giver 83,0 % rigtige på alle 11.168 par (resultater-normal-model.md)', () => {
    let right = 0;
    for (const [nord, syd, trumf, dd] of csv) {
      const t = SUITS[trumf as 'S' | 'H'];
      const points = normalPoints(parseHand(nord), parseHand(syd), t).total;
      if ((points >= 25) === (Number(dd) >= 10)) right++;
    }
    expect(csv).toHaveLength(11168);
    expect(Math.round((1000 * right) / csv.length) / 10).toBe(83.0);
  });
});
