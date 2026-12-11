import { describe, expect, it } from 'vitest';
import { defaultPrSaved, type PrSaved } from '../storage';
import type { Level } from '../model/generator';
import { answerPrTask, CHOSEN_TASKS, nextPrStep, startPrSession, type PrSession } from './session';
import { correctAnswer } from './scoring';

/** Vælg niveau (SPEC-vaelg-niveau.md): fire opgaver af ét niveau, og intet andet ændres end svarloggen. */
function play(level: Level, saved0: PrSaved, rightAnswers: boolean) {
  const now = 1_000_000;
  let saved = saved0;
  let r = nextPrStep(startPrSession(saved, now, 7, level), saved, now);
  let session: PrSession = r.session;
  const levels: number[] = [];
  let guard = 0;
  while (session.step!.kind !== 'status' && guard++ < 20) {
    const step = session.step!;
    if (step.kind !== 'task') throw new Error('kun opgaver i en valgt session');
    levels.push(step.task.level);
    const answer = correctAnswer(step.task);
    const a = answerPrTask(session, saved, rightAnswers ? answer : ({ exercise: step.task.exercise } as never), now + 1000);
    saved = a.saved;
    r = nextPrStep({ ...a.session }, saved, now + 2000);
    saved = r.saved;
    session = r.session;
  }
  return { saved, session, levels };
}

describe('Vælg niveau i Pointregnskab', () => {
  for (const level of [1, 2, 3, 4, 5] as Level[]) {
    it(`niveau ${level}: fire opgaver af præcis niveauet, og kun svarloggen ændres`, () => {
      const saved0: PrSaved = { ...defaultPrSaved(), level: 2 };
      const { saved, session, levels } = play(level, saved0, true);
      expect(levels).toEqual(Array(CHOSEN_TASKS).fill(level));
      expect(session.total).toBe(CHOSEN_TASKS);
      expect(saved.level).toBe(saved0.level);
      expect(saved.levelLog).toEqual(saved0.levelLog);
      expect(saved.xp).toBe(saved0.xp);
      expect(saved.streak).toEqual(saved0.streak);
      expect(saved.sessions).toEqual(saved0.sessions);
      expect(saved.items).toEqual(saved0.items);
      expect(saved.accuracy).toEqual(saved0.accuracy);
      expect((saved.answers ?? []).length).toBe(CHOSEN_TASKS);
    });
  }
});
