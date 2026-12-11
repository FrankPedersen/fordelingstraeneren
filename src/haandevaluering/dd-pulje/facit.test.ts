import { describe, expect, it } from 'vitest';
import { parseHand } from '../model/hand';
import { makeNormalTask, makeTaskFor } from '../model/generator';
import { ddContract, ddFacit, ddPulje, holder, makeDdTask } from '../model/ddfacit';
import { facitOf, isRight } from '../training/scoring';

/** G1, accepttest 5 og 6: opgave 4 fra puljen har fordelingens eget resultat som facit. */
describe('G1 accepttest 5: facit er fordelingens eget resultat', () => {
  it('opgave 4 fra puljen har dobbeltdummy-kontrakten som facit', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const task = makeDdTask('decision', seed);
      const f = ddFacit(task)!;
      expect(f, `seed ${seed}`).not.toBeNull();
      expect(ddPulje()).toContain(f.deal);
      expect(task.hands.N).toEqual(parseHand(f.deal.nord));
      expect(task.hands.S).toEqual(parseHand(f.deal.syd));
      expect(f.antal).toBe(50);
      expect(f.game).toBe(holder(f.deal.fordeling, 10));
      expect(f.slam).toBe(holder(f.deal.fordeling, 12));
      expect(f.kontrakt).toBe(ddContract(f.deal.fordeling));
      expect(f.right).toContain(f.kontrakt);
    }
  });
  it('kontrakten er den højeste, der holder i mindst halvdelen af fordelingerne', () => {
    expect(ddContract([0, 0, 0, 0, 0, 0, 0, 0, 0, 25, 25, 0, 0, 0])).toBe('game'); // 25 af 50 giver 10+ stik
    expect(ddContract([0, 0, 0, 0, 0, 0, 0, 0, 0, 26, 24, 0, 0, 0])).toBe('partscore');
    expect(ddContract([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 25, 0, 25, 0])).toBe('slam');
  });
  it('en opgave fra kortgiveren har ingen dobbeltdummy-facit, så modellens facit gælder', () => {
    const t = makeNormalTask('decision', 1);
    expect(ddFacit(t)).toBeNull();
    const f = facitOf(t);
    expect('dd' in f && f.dd).toBeNull();
  });
  it('med den normale model kommer opgave 4 fra puljen, og svaret bedømmes mod dobbeltdummy', () => {
    const t = makeTaskFor('normal', 'decision', 3);
    expect(t.pool).toBeTruthy();
    const f = ddFacit(t)!;
    for (const d of ['partscore', 'game', 'slam', 'grand'] as const) {
      expect(isRight(t, { exercise: 'decision', decision: d })).toBe(f.right.includes(d));
    }
  });
});

describe('G1 accepttest 6: samme seed giver samme opgave', () => {
  it('to kald med samme seed giver samme fordeling, og udgang og lilleslem kommer lige ofte', () => {
    expect(makeDdTask('decision', 7)).toEqual(makeDdTask('decision', 7));
    const limits = Array.from({ length: 400 }, (_, i) => makeDdTask('decision', i + 1)).map((t) => (t.exercise === 'decision' ? t.limit : 0));
    const slam = limits.filter((l) => l === 31).length;
    expect(slam).toBeGreaterThan(160);
    expect(slam).toBeLessThan(240);
  });
});
