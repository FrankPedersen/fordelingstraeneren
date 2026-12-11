import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hcpOf } from '../../system/interpreter';
import { ddContract, ddFacit, ddSammenlign, holder, makeDdTask } from '../model/ddfacit';
import { makeTaskFor } from '../model/generator';
import { parseHand } from '../model/hand';
import { fitLength, P_MODEL, zarPoints } from '../model/pmodel';
import { facitOf, isRight } from '../training/scoring';
import { facitSentences } from '../ui/Facit';

/** G1, opgave 8 (Sammenlign metoder): puljen med par, hvor hp og Zar er uenige, og facit fra dobbeltdummy. */
const pulje = ddSammenlign();
const csv = readFileSync('tools/haandevaluering/raa/fit_deals.csv', 'utf-8').trim().split('\n').slice(1).map((l) => l.split(','));
const SUITS = { S: 0, H: 1 } as const;

describe('G1 opgave 8: puljen', () => {
  it('har 200 par, halvdelen med udgang og halvdelen med delkontrakt som facit, og et klart svar', () => {
    expect(pulje).toHaveLength(200);
    expect(new Set(pulje.map((p) => p.id)).size).toBe(200);
    let game = 0;
    for (const p of pulje) {
      expect(p.gruppe).toBe('sammenlign');
      expect(p.fordeling.reduce((a, b) => a + b, 0), p.id).toBe(50);
      const g = holder(p.fordeling, 10);
      expect(g <= 20 || g >= 30, p.id).toBe(true);
      expect(holder(p.fordeling, 12), p.id).toBeLessThan(25);
      expect(ddContract(p.fordeling), p.id).toBe(g >= 30 ? 'game' : 'partscore');
      if (g >= 30) game++;
    }
    expect(game).toBe(100);
  });
  it('Nord og Syd er rækken i fit_deals.csv, trumffarven har mindst 8 kort, og hp og Zar er uenige om udgang', () => {
    for (const p of pulje) {
      const row = csv[Number(p.id.split(':')[1])];
      expect([row[0], row[1], row[2]], p.id).toEqual([p.nord, p.syd, p.trumf]);
      const N = parseHand(p.nord), S = parseHand(p.syd);
      expect(fitLength(S, N, SUITS[p.trumf])).toBeGreaterThanOrEqual(8);
      const hcp = hcpOf(N) + hcpOf(S) >= P_MODEL.hcpMetode.udgang;
      const zar = zarPoints(N).zp + zarPoints(S).zp >= P_MODEL.zar.udgang;
      expect(hcp, p.id).not.toBe(zar);
    }
  });
});

describe('G1 opgave 8: opgaven og facit', () => {
  it('opgave 8 kommer fra puljen med den normale model, og den rigtige metode rammer dobbeltdummy-kontrakten', () => {
    for (const model of ['normal'] as const) {
      for (let seed = 1; seed <= 60; seed++) {
        const task = makeTaskFor(model, 'compare', seed);
        expect(task).toEqual(makeTaskFor(model, 'compare', seed));
        const dd = ddFacit(task)!;
        expect(dd).not.toBeNull();
        const f = facitOf(task);
        if (f.exercise !== 'compare') throw new Error('forventede opgave 8');
        expect(f.decision).toBe(dd.kontrakt);
        const right = f.right === 'hcp' ? f.hcp : f.zar, wrong = f.right === 'hcp' ? f.zar : f.hcp;
        expect(right.decision).toBe(dd.kontrakt);
        expect(wrong.decision).not.toBe(dd.kontrakt);
        expect(isRight(task, { exercise: 'compare', method: f.right })).toBe(true);
        expect(isRight(task, { exercise: 'compare', method: f.right === 'hcp' ? 'zar' : 'hcp' })).toBe(false);
      }
    }
  });
  it('facit har frekvensen med forbeholdet og hvem der har ret', () => {
    const task = makeDdTask('compare', 5);
    const text = facitSentences(task).join('\n');
    expect(text).toMatch(/Dobbeltdummy \(perfekt spil[^)]*optimistisk\)/);
    expect(text).toMatch(/af 50 fordelinger/);
    expect(text).toMatch(/har ret\./);
    expect(text).not.toMatch(/undefined|NaN/);
  });
});
