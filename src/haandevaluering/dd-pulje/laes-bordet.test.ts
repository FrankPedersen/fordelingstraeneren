import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { observations, type Observation } from '../model/laesBordet';
import { parseHand } from '../model/hand';
import { normalPoints } from '../model/normalmodel';

/**
 * G1, læs bordet: iagttagelserne i facit er kontrolleret på alle 11.168 par. Ved samme point (afvigelsen fra rækkens
 * gennemsnit) har par med "spildte honnører", "svage trumfer" og "kun 8 trumf" færre stik, og par med "stærke trumfer" og
 * "ekstra trumf" flere stik end parrene uden.
 */
const rows = readFileSync('tools/haandevaluering/raa/fit_deals.csv', 'utf-8').trim().split('\n').slice(1).map((l) => l.split(','));
const data = rows.map(([nord, syd, trumf, dd]) => {
  const N = parseHand(nord), S = parseHand(syd), t = trumf === 'S' ? 0 : 1;
  return { obs: observations({ N, S }, t), points: normalPoints(N, S, t).total, stik: Number(dd) };
});
const sum = new Map<number, { n: number; total: number }>();
for (const d of data) {
  const s = sum.get(d.points) ?? { n: 0, total: 0 };
  s.n++; s.total += d.stik; sum.set(d.points, s);
}
const residual = (d: (typeof data)[number]) => d.stik - sum.get(d.points)!.total / sum.get(d.points)!.n;
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const kindOf = (kind: Observation['kind']) => (d: (typeof data)[number]) => d.obs.some((o) => o.kind === kind);

describe('G1 læs bordet: iagttagelserne passer med dobbeltdummy', () => {
  const cases: [Observation['kind'], 'lavere' | 'højere'][] = [
    ['wasted', 'lavere'],
    ['weakTrumps', 'lavere'],
    ['eightTrumps', 'lavere'],
    ['strongTrumps', 'højere'],
    ['extraTrumps', 'højere'],
  ];
  for (const [kind, direction] of cases) {
    it(`${kind}: stikkene er ${direction} end hos par uden, ved samme point`, () => {
      const has = data.filter(kindOf(kind)), not = data.filter((d) => !kindOf(kind)(d));
      expect(has.length).toBeGreaterThan(300);
      const diff = mean(has.map(residual)) - mean(not.map(residual));
      if (direction === 'lavere') expect(diff).toBeLessThan(-0.1);
      else expect(diff).toBeGreaterThan(0.1);
    });
  }
  it('iagttagelserne er udledt af kortene', () => {
    // ♠ K43 over makkers 52 og ♣ K i Syds hånd over Nords 2 kort er spildte honnører; ♥ er trumf med A J og K: 3 øverste kort.
    const obs = observations({ N: parseHand('K43.AJ632.A42.Q6'), S: parseHand('52.K5.KJ7.KT9432') }, 1);
    expect(obs.find((o) => o.kind === 'wasted')).toEqual({
      kind: 'wasted',
      suits: [
        { suit: 0, honors: [11], opposite: 2 },
        { suit: 3, honors: [11], opposite: 2 },
      ],
    });
    expect(obs.some((o) => o.kind === 'eightTrumps')).toBe(false);
    expect(obs.some((o) => o.kind === 'extraTrumps')).toBe(false); // 5 + 2 = 7 trumf: ikke et fit, men tallet bruges kun i facit
    expect(obs.some((o) => o.kind === 'weakTrumps' || o.kind === 'strongTrumps')).toBe(false);
  });
});
