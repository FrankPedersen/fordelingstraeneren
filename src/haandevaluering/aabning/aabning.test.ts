import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../../i18n';
import { hcpOf } from '../../system/interpreter';
import { exercisesFor, makeTaskFor } from '../model/generator';
import { makeOpenTask, openCount } from '../model/aabning';
import { parseHand } from '../model/hand';
import { facitOf, grade, isRight } from '../training/scoring';
import { facitSentences } from '../ui/Facit';

/** 20-reglen (SPEC-20-reglen.md): opgave 11 "Skal du åbne?", kun 1. og 2. hånd og kun med den normale model. */
afterEach(() => setLang('da'));

describe('20-reglen accepttest 1: summen', () => {
  it('regner hp + de to længste farver, og ved lige lange farver tæller den højeste sum', () => {
    const c = (pbn: string) => openCount(parseHand(pbn));
    expect(c('AK752.QJ63.K4.86')).toMatchObject({ hp: 13, lengths: [5, 4], sum: 22, open: true });
    expect(c('KQ952.Q863.A4.86')).toMatchObject({ hp: 11, lengths: [5, 4], sum: 20, open: true });
    expect(c('AKQ.KQJ.QJ4.J932')).toMatchObject({ hp: 19, lengths: [4, 3], sum: 26, open: true });
    expect(c('AQ4.K32.QJ43.T32')).toMatchObject({ hp: 12, lengths: [4, 3], sum: 19, open: false });
    expect(c('K9542.Q8732.4.82')).toMatchObject({ hp: 5, lengths: [5, 5], sum: 15, open: false });
    expect(c('QJ9852.KJ73.4.82')).toMatchObject({ hp: 7, lengths: [6, 4], sum: 17, open: false });
  });
  it('stemmer med hcpOf og med de to længste farver for 1000 seedede hænder', () => {
    for (let seed = 1; seed <= 1000; seed++) {
      const task = makeOpenTask(seed);
      const hand = task.hands.S;
      const lens = [0, 1, 2, 3].map((s) => hand.filter((x) => Math.floor(x / 13) === s).length).sort((a, b) => b - a);
      const n = openCount(hand);
      expect(n.hp).toBe(hcpOf(hand));
      expect(n.lengths).toEqual([lens[0], lens[1]]);
      expect(n.sum).toBe(n.hp + lens[0] + lens[1]);
    }
  });
});

describe('20-reglen accepttest 2: facit og seeds', () => {
  it('Åbn ved 20 eller mere, Pas ved 19 eller mindre, og samme seed giver samme opgave', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const task = makeTaskFor('normal', 'open', seed);
      expect(task).toEqual(makeOpenTask(seed));
      expect(task.model).toBe('normal');
      expect(task.exercise === 'open' && [1, 2].includes(task.seat)).toBe(true);
      const f = facitOf(task);
      if (f.exercise !== 'open') throw new Error('forventede opgave 11');
      const right = openCount(task.hands.S).sum >= 20 ? 'open' : 'pass';
      expect(f.right).toBe(right);
      expect(isRight(task, { exercise: 'open', call: right })).toBe(true);
      expect(isRight(task, { exercise: 'open', call: right === 'open' ? 'pass' : 'open' })).toBe(false);
      expect(grade(task, { exercise: 'open', call: right }, 1000).right).toBe(true);
    }
  });
});

describe('20-reglen accepttest 3: udvalget', () => {
  const tasks = Array.from({ length: 1000 }, (_, i) => makeOpenTask(i + 1));
  it('mindst en tredjedel har summen 18–22, og begge pladser og begge svar forekommer', () => {
    const near = tasks.filter((t) => { const s = openCount(t.hands.S).sum; return s >= 18 && s <= 22; });
    expect(near.length).toBeGreaterThanOrEqual(334);
    expect(new Set(tasks.map((t) => t.exercise === 'open' && t.seat)).size).toBe(2);
    const opens = tasks.filter((t) => openCount(t.hands.S).open).length;
    expect(opens).toBeGreaterThan(300);
    expect(opens).toBeLessThan(700);
  });
  it('de uenige hænder (hp-grænsen 12 mod 20-reglen) forekommer i mindst en femtedel', () => {
    const uenige = tasks.filter((t) => { const n = openCount(t.hands.S); return n.open !== n.hp >= 12; });
    expect(uenige.length).toBeGreaterThanOrEqual(200);
  });
});

describe('20-reglen accepttest 4: modellen og niveauet', () => {
  it('opgaven er kun med den normale model og kun på niveau 2', () => {
    expect(exercisesFor(2, 'normal')).toContain('open');
    for (const level of [1, 3, 4, 5] as const) expect(exercisesFor(level, 'normal')).not.toContain('open');
    for (const level of [1, 2, 3, 4, 5] as const) expect(exercisesFor(level, 'p')).not.toContain('open');
    expect(() => makeTaskFor('p', 'open', 1)).not.toThrow(); // trækkes ikke af P, men giver ingen fejl her (som opgave 10)
  });
});

describe('20-reglen accepttest 5: facit i teksten', () => {
  for (const lang of ['da', 'en'] as const) {
    it(`har regnestykket, forbeholdet og ingen tomme tal (${lang})`, () => {
      setLang(lang);
      for (let seed = 1; seed <= 200; seed++) {
        const task = makeOpenTask(seed);
        const n = openCount(task.hands.S);
        const text = facitSentences(task).join('\n');
        expect(text, `seed ${seed}`).toContain(`${n.hp} + ${n.lengths[0]} + ${n.lengths[1]} = ${n.sum}`);
        expect(text).toMatch(lang === 'da' ? /tommelfingerregel/ : /rule of thumb/);
        expect(text).not.toMatch(/undefined|NaN|\[object/);
      }
    });
  }
});
