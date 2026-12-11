import { describe, expect, it } from 'vitest';
import { parseHand } from '../model/hand';
import { makeNormalTask } from '../model/generator';
import { ddContract, ddFacit, ddPulje, makeDdTask } from '../model/ddfacit';

/**
 * G1, accepttest 5 og 6: opgave 4 og 8 fra puljen har fordelingens eget resultat som facit. Røde, indtil session 1b har
 * bygget `makeDdTask` og `ddFacit`.
 */
describe('G1 accepttest 5: facit er fordelingens eget resultat', () => {
  for (const exercise of ['decision', 'compare'] as const) {
    it(`opgave ${exercise === 'decision' ? 4 : 8} fra puljen har dobbeltdummy-kontrakten som facit`, () => {
      for (let seed = 1; seed <= 20; seed++) {
        const task = makeDdTask(exercise, seed);
        const f = ddFacit(task)!;
        expect(f, `seed ${seed}`).not.toBeNull();
        expect(ddPulje()).toContain(f.deal);
        expect(task.hands.N).toEqual(parseHand(f.deal.nord));
        expect(task.hands.S).toEqual(parseHand(f.deal.syd));
        expect(f.stik).toBe(f.deal.stik);
        expect(f.kontrakt).toBe(ddContract(f.deal.stik));
      }
    });
  }
  it('en opgave fra kortgiveren har ingen dobbeltdummy-facit, så modellens facit gælder', () => {
    expect(ddFacit(makeNormalTask('decision', 1))).toBeNull();
  });
});

describe('G1 accepttest 6: samme seed giver samme opgave', () => {
  it('to kald med samme seed giver samme fordeling', () => {
    for (const exercise of ['decision', 'compare'] as const) {
      expect(makeDdTask(exercise, 7)).toEqual(makeDdTask(exercise, 7));
    }
  });
});
