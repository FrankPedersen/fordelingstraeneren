import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { oestVest, seedRaekke, fraPbn } from '../data/hjaelp';
import type { DataFil } from '../model/datasaet';
import { haender, solveBoard, sydsStik, type Trumf } from './dds';
import { ddsNode } from './node';
import stillinger from './endplay-stillinger.json';

/**
 * Accepttest 1–3 i SPEC-spilplan-v2.md (trin 1): wasm-DDS giver de samme tal som endplay (DDS i Python), som skrev
 * datasættet og facit i `endplay-stillinger.json` (`tools/spilplan/dds_stillinger.py`).
 */

const TRUMF: Record<string, Trumf> = { '3NT': 'NT', '4H': 'H', '4S': 'S' };
const FARVE = 'SHDC';
const RANG = '23456789TJQKA';
/** Et nyt spil med 52 kort tager ca. 0,1–0,3 s i wasm, så standardkørslen tager stikprøver; SPILPLAN_DDS_ALT=1 tager alle. */
const ALT = process.env.SPILPLAN_DDS_ALT === '1';
const hver = <T,>(liste: T[], n: number) => (ALT ? liste : liste.filter((_, i) => i % n === 0));
const fil = (n: string) => JSON.parse(readFileSync(new URL(`../content/${n}.json`, import.meta.url), 'utf8')) as DataFil;
const pbn = (h: { N: number[]; E: number[]; S: number[]; W: number[] }) =>
  'N:' + (['N', 'E', 'S', 'W'] as const)
    .map((p) =>
      [0, 1, 2, 3].map((s) => [...h[p]].filter((c) => Math.floor(c / 13) === s).sort((a, b) => b - a).map((c) => RANG[c % 13]).join('')).join('.'),
    ).join(' ');

describe('DDS som wasm', () => {
  it('1: Syds stik i den faktiske fordeling er opgavens dd.faktisk (hver 6. opgave og bogens spil; alle 600 med SPILPLAN_DDS_ALT=1)', async () => {
    const dds = await ddsNode();
    let n = 0;
    for (const type of ['3NT', '4M']) {
      const f = fil(type);
      for (const o of [...hver(f.opgaver, 6), ...f.faste]) {
        expect(sydsStik(dds, o.pbn, TRUMF[o.kontrakt]), `${o.kontrakt} seed ${o.seed}`).toBe(o.dd.faktisk);
        n++;
      }
    }
    expect(n).toBeGreaterThanOrEqual(ALT ? 600 : 100);
  }, 900_000);

  it('2: de 50 fordelinger af Øst–Vests kort giver datasættets tal (2 opgaver pr. kontrakttype; 60 med SPILPLAN_DDS_ALT=1)', async () => {
    const dds = await ddsNode();
    for (const type of ['3NT', '4M']) {
      const f = fil(type);
      (ALT ? f.opgaver.filter((_, i) => i % 10 === 0) : [f.opgaver[0], f.opgaver[150]]).forEach((o) => {
        const h = fraPbn(o.pbn);
        const seeds = seedRaekke(o.seed, f.fordelinger);
        const tal = seeds.map((s) => sydsStik(dds, pbn(oestVest(h.N, h.S, s)), TRUMF[o.kontrakt]));
        expect(tal, `${o.kontrakt} seed ${o.seed}`).toEqual(o.dd.fordelinger);
      });
    }
  }, 900_000);

  it('3: 200 stillinger midt i spillet giver endplays tal for hvert lovligt kort', async () => {
    const dds = await ddsNode();
    expect(stillinger).toHaveLength(200);
    for (const s of stillinger) {
      const ud = solveBoard(dds, { pbn: s.pbn, trumf: s.trumf as Trumf, udspiller: s.udspiller as 'N', stik: s.stik });
      const map = Object.fromEntries(ud.map((v) => [v.kort, v.stik]));
      expect(map, JSON.stringify(s)).toEqual(s.vaerdier);
    }
  }, 900_000);

  it('hjælperne: hænderne læses fra PBN, og et fuldt stik afvises', async () => {
    const dds = await ddsNode();
    const h = haender('N:Q6.432.Q986.AK92 AT74.K7.KJT74.76 KJ8.AJ86.A52.QJT 9532.QT95.3.8543');
    expect(h.N).toHaveLength(13);
    expect(h.S[0]).toBe('SK');
    expect(FARVE).toBe('SHDC');
    expect(() => solveBoard(dds, { pbn: 'N:Q6.432.Q986.AK92 AT74.K7.KJT74.76 KJ8.AJ86.A52.QJT 9532.QT95.3.8543', trumf: 'NT', udspiller: 'W', stik: ['S2', 'S3', 'S4', 'S5'] })).toThrow('fuldt');
  });
});
