import { describe, expect, it } from 'vitest';
import type { Niveau } from '../model/generator';
import { defaultMsSaved, type MsSaved } from '../storage';
import { ANTAL_OPGAVER, answerMsTask, answerUdspilTask, nextMsStep, startMsSession, type MsSession } from './session';

/** Vælg niveau (SPEC-vaelg-niveau.md): fire opgaver af ét niveau, og kun svarloggen ændres. */
function spil(valgt: Niveau, saved0: MsSaved, seed: number) {
  const now = 2_000_000;
  let saved = saved0;
  let r = nextMsStep(startMsSession(saved, now, seed, valgt), saved, now);
  let session: MsSession = r.session;
  saved = r.saved;
  const niveauer: number[] = [];
  let logget = 0;
  for (let i = 0; i < 10 && !session.done; i++) {
    if (session.opgave) {
      niveauer.push(session.opgave.niveau);
      const a = answerMsTask(session, saved, { type: 'kan-ikke-afgoeres' }, now + 1000);
      expect(a.xp).toBe(0);
      session = a.session;
      saved = a.saved;
      logget++;
    } else if (session.udspil) {
      niveauer.push(session.udspil.niveau);
      const a = answerUdspilTask(session, saved, true, now + 1000);
      expect(a.xp).toBe(0);
      session = a.session;
      saved = a.saved;
    }
    r = nextMsStep(session, saved, now + 2000);
    session = r.session;
    saved = r.saved;
  }
  return { saved, session, niveauer, logget };
}

describe('Vælg niveau i Modspil', () => {
  for (const valgt of [1, 2, 3, 4, 5] as Niveau[]) {
    it(`niveau ${valgt}: fire opgaver af præcis niveauet, og intet andet end svarloggen ændres`, () => {
      const saved0: MsSaved = { ...defaultMsSaved(), level: 2 };
      for (const seed of [1, 2, 3]) {
        const { saved, session, niveauer, logget } = spil(valgt, saved0, seed);
        expect(niveauer).toEqual(Array(ANTAL_OPGAVER).fill(valgt));
        expect(session.done).toBe(true);
        expect(session.total).toBe(ANTAL_OPGAVER);
        expect(saved.level).toBe(saved0.level);
        expect(saved.levelLog).toEqual(saved0.levelLog);
        expect(saved.xp).toBe(saved0.xp);
        expect(saved.streak).toEqual(saved0.streak);
        expect(saved.sessions).toEqual(saved0.sessions);
        expect(saved.items).toEqual(saved0.items);
        expect((saved.answers ?? []).length).toBe(logget);
      }
    });
  }
});
