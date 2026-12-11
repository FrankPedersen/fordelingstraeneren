import { describe, expect, it } from 'vitest';
import type { Level } from '../model/generator';
import { defaultHeSaved, type HeSaved } from '../storage';
import { CHOSEN_TASKS, answerHeTask, nextHeStep, startHeSession, type HeSession } from './session';

/** Vælg niveau (SPEC-vaelg-niveau.md): fire opgaver af ét niveau, og kun svarloggen ændres. */
function spil(level: Level, saved0: HeSaved) {
  const now = 3_000_000;
  let saved = saved0;
  let r = nextHeStep(startHeSession(saved, now, 11, level), saved, now);
  let session: HeSession = r.session;
  saved = r.saved;
  let antal = 0;
  while (session.step!.kind !== 'status' && antal < 20) {
    const step = session.step;
    if (step?.kind !== 'task') throw new Error('kun opgaver');
    const a = answerHeTask(session, saved, { exercise: step.task.exercise } as never, now + 1000);
    expect(a.graded.xp).toBe(0);
    session = a.session;
    saved = a.saved;
    antal++;
    r = nextHeStep(session, saved, now + 2000);
    session = r.session;
    saved = r.saved;
  }
  return { saved, session, antal };
}

describe('Vælg niveau i Håndevaluering', () => {
  for (const model of ['normal', 'p'] as const) {
    for (const level of [1, 2, 3, 4, 5] as Level[]) {
      it(`${model}-modellen, niveau ${level}: fire opgaver, og kun svarloggen ændres`, () => {
        const saved0: HeSaved = { ...defaultHeSaved(), level: 2, settings: { ...defaultHeSaved().settings, model } };
        const { saved, session, antal } = spil(level, saved0);
        expect(antal).toBe(CHOSEN_TASKS);
        expect(session.total).toBe(CHOSEN_TASKS);
        expect(saved.level).toBe(saved0.level);
        expect(saved.levelLog).toEqual(saved0.levelLog);
        expect(saved.xp).toBe(saved0.xp);
        expect(saved.streak).toEqual(saved0.streak);
        expect(saved.sessions).toEqual(saved0.sessions);
        expect(saved.items).toEqual(saved0.items);
        expect(saved.accuracy).toEqual(saved0.accuracy);
        const log = saved.answers ?? [];
        expect(log.length).toBe(CHOSEN_TASKS);
        expect(log.every((e) => e.level === level)).toBe(true);
      });
    }
  }
});
