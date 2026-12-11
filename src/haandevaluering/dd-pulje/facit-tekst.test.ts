import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../../i18n';
import { ddFacit, makeDdTask } from '../model/ddfacit';
import { normalContract, normalPoints } from '../model/normalmodel';
import { controlsOf } from '../model/pmodel';
import { facitSentences } from '../ui/Facit';

/** G1: teksten i facit for en opgave fra puljen, på begge sprog. */
afterEach(() => setLang('da'));

describe('G1 facit-teksten for en fordeling fra puljen', () => {
  for (const lang of ['da', 'en'] as const) {
    it(`har frekvensen med forbeholdet om dobbeltdummy og ved uenighed mindst regnestykket, frekvensen og uenigheden (${lang})`, () => {
      setLang(lang);
      let disagreements = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const task = makeDdTask('decision', seed);
        const f = ddFacit(task)!;
        const text = facitSentences(task).join('\n');
        expect(text, `seed ${seed}`).toMatch(lang === 'da' ? /Dobbeltdummy \(perfekt spil[^)]*optimistisk\)/ : /Double dummy \(perfect play[^)]*optimistic\)/);
        expect(text).toContain(`${f.game} af 50`.replace('af', lang === 'da' ? 'af' : 'of'));
        expect(text).not.toMatch(/undefined|NaN|\[object/);
        const t = (task as { trump: number }).trump;
        const model = normalContract(normalPoints(task.hands.N, task.hands.S, t).total, controlsOf(task.hands.S, task.hands.N, t));
        if (model !== f.kontrakt) {
          disagreements++;
          const lines = facitSentences(task);
          // regnestykket, frekvensen og uenigheden (iagttagelser kommer til, når hænderne har nogen)
          expect(lines.length, `seed ${seed}`).toBeGreaterThanOrEqual(3);
        }
      }
      expect(disagreements).toBeGreaterThan(30);
    });
  }
});
