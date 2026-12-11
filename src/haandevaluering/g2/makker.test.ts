import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../../i18n';
import { hcpOf } from '../../system/interpreter';
import { exercisesFor, makeTaskFor } from '../model/generator';
import { makeInviteTask, makkerFacit, makkerPulje, RAEKKER, type Raekke } from '../model/makker';
import { parseHand } from '../model/hand';
import { facitOf, grade, isRight } from '../training/scoring';
import { facitSentences } from '../ui/Facit';

/** G2 (SPEC-haandevaluering-v2-g2.md): opgave 10, makkers styrke ud fra meldingerne, med en pulje fra DDS. */
afterEach(() => setLang('da'));
const pulje = makkerPulje();
const lengths = (h: number[]) => [0, 1, 2, 3].map((s) => h.filter((c) => Math.floor(c / 13) === s).length);
const balanced = (h: number[]) => ['4333', '4432', '5332'].includes(lengths(h).sort((a, b) => b - a).join(''));

describe('G2 accepttest 1: puljen', () => {
  it('har 12 poster pr. klasse og række, og invit kun efter 1M-2M', () => {
    const count = (r: Raekke, k: string) => pulje.filter((p) => p.raekke === r && p.klasse === k).length;
    for (const [r, def] of Object.entries(RAEKKER) as [Raekke, (typeof RAEKKER)[Raekke]][]) {
      for (const k of def.svar) expect(count(r, k), `${r} ${k}`).toBe(12);
    }
    expect(pulje.filter((p) => p.klasse === 'invit').every((p) => p.raekke === '1M-2M')).toBe(true);
    expect(pulje).toHaveLength(84);
    expect(new Set(pulje.map((p) => p.id)).size).toBe(84);
  });
  it('åbnerens hånd passer til åbningen, og makkers gennemsnit ligger i det viste interval', () => {
    for (const p of pulje) {
      const h = parseHand(p.aabner);
      expect(h, p.id).toHaveLength(13);
      const hp = hcpOf(h);
      if (p.raekke === '1NT-2NT') {
        expect(hp >= 15 && hp <= 17 && balanced(h), p.id).toBe(true);
        expect(p.trumf).toBe('NT');
      } else {
        expect(hp >= 12 && hp <= 19, p.id).toBe(true);
        expect(lengths(h)[p.trumf === 'S' ? 0 : 1], p.id).toBeGreaterThanOrEqual(5);
      }
      const [lo, hi] = RAEKKER[p.raekke].hp;
      expect(p.makkerHpSnit, p.id).toBeGreaterThanOrEqual(lo);
      expect(p.makkerHpSnit, p.id).toBeLessThanOrEqual(hi);
    }
  });
  it('fordelingen har 100 stik, og klassen følger reglen 35 % og 65 %', () => {
    for (const p of pulje) {
      expect(p.fordeling).toHaveLength(14);
      expect(p.fordeling.reduce((a, b) => a + b, 0), p.id).toBe(100);
      const krav = p.trumf === 'NT' ? 9 : 10;
      const game = p.fordeling.slice(krav).reduce((a, b) => a + b, 0);
      expect(p.klasse, p.id).toBe(game < 35 ? 'pas' : game > 65 ? 'udgang' : 'invit');
    }
  });
  it('kontrolkørslen med en anden DDS-indgang har ingen afvigelser', async () => {
    const k = (await import('../../../tools/haandevaluering/raa/kontrol-g2.json')).default as { kontrolleret: string[]; afvigelser: string[] };
    expect(k.kontrolleret).toEqual(pulje.filter((_, i) => i % 6 === 0).map((p) => p.id));
    expect(k.afvigelser).toEqual([]);
  });
});

describe('G2 accepttest 2: opgaven og facit', () => {
  it('opgave 10 findes med den normale model fra niveau 4, aldrig med P-modellen', () => {
    for (const level of [1, 2, 3] as const) expect(exercisesFor(level, 'normal')).not.toContain('invite');
    for (const level of [4, 5] as const) expect(exercisesFor(level, 'normal')).toContain('invite');
    for (const level of [1, 2, 3, 4, 5] as const) expect(exercisesFor(level, 'p')).not.toContain('invite');
    expect(() => makeTaskFor('p', 'invite', 1)).not.toThrow(); // trækkes ikke af P, men giver ingen fejl her
  });
  it('samme seed giver samme opgave, og det rigtige svar er det, frekvensen siger', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const task = makeTaskFor('normal', 'invite', seed);
      expect(task).toEqual(makeInviteTask(seed));
      const f = makkerFacit(task);
      const facit = facitOf(task);
      if (facit.exercise !== 'invite') throw new Error('forventede opgave 10');
      expect(facit.makker.right).toBe(f.deal.klasse);
      expect(isRight(task, { exercise: 'invite', call: f.right })).toBe(true);
      for (const call of RAEKKER[f.deal.raekke].svar.filter((c) => c !== f.right)) expect(isRight(task, { exercise: 'invite', call })).toBe(false);
      expect(grade(task, { exercise: 'invite', call: f.right }, 1000).right).toBe(true);
    }
  });
  for (const lang of ['da', 'en'] as const) {
    it(`facit har tallene og forbeholdet om dobbeltdummy (${lang})`, () => {
      setLang(lang);
      for (let seed = 1; seed <= 100; seed++) {
        const task = makeTaskFor('normal', 'invite', seed);
        const text = facitSentences(task).join('\n');
        expect(text, `seed ${seed}`).toMatch(lang === 'da' ? /Dobbeltdummy \(perfekt spil[^)]*optimistisk\)/ : /Double dummy \(perfect play[^)]*optimistic\)/);
        expect(text).toContain(String(makkerFacit(task).game));
        expect(text).not.toMatch(/undefined|NaN|\[object/);
      }
    });
  }
});
