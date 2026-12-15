// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '../../i18n';
import { exercisesFor, makeTaskFor, type HandTask } from '../model/generator';
import * as storage from '../storage';
import { defaultHeSaved, HE_STORAGE_KEY, parseHeImport, type HeAnswerEntry, type HeSaved } from '../storage';
import { answerDeck, answerHeTask, nextHeStep, startHeSession } from '../training/session';
import { facitOf, grade, type HandAnswer } from '../training/scoring';
import { Facit } from './Facit';
import HaandevalueringScreen from './HaandevalueringScreen';
import { Opgave } from './Opgave';
import { knapEllerSporkort } from '../../app/info-og-knapper/klik';

/*
 * Accepttest 4, 7 og 8 i SPEC-modelvalg.md. De er røde efter session 1 og bliver grønne i session 2 (lagringen,
 * Indstillinger, facit og skærmen "Hvilken model?"). Test 1–3, 5 og 6 står i ../model/normalmodel.test.ts, og test 9 er
 * `node scripts/tjek-bred-layout.mjs --modelvalg`.
 *
 * Grænsefladen, testene forudsætter (så filen kan oversættes før session 2):
 * - `settings.model?: 'normal' | 'p'` i haandevaluering:v1; uden feltet er modellen 'normal'. Svarloggens poster får
 *   `model`, og `answerModel(entry)` i ../storage giver 'p' for en post uden feltet.
 * - Indstillinger har kortet Model med to radioknapper, "hp og støttepoint (standard)" og "P-modellen", og knappen
 *   eller linket "Hvilken model?". Facit i opgave 4 har samme knap eller link.
 * - Skærmen "Hvilken model?" har overskriften "Hvilken model?" ("Which model?") og knapperne "hp og støttepoint" og
 *   "P-modellen" ("HCP and support points" og "The P model") med `aria-pressed` på den valgte.
 */

const TUNG = { timeout: 30_000 };
type Model = 'normal' | 'p';

const click = (name: string | RegExp) => fireEvent.click(knapEllerSporkort(name));
const button = (name: string | RegExp) => screen.queryByRole('button', { name });
/** "Hvilken model?" kan være en knap eller et link. */
const linkOrButton = (name: string | RegExp) => screen.queryByRole('link', { name }) ?? screen.queryByRole('button', { name });

const withModel = (saved: HeSaved, model: Model): HeSaved => ({ ...saved, settings: { ...saved.settings, model } }) as HeSaved;
const modelIn = (saved: HeSaved): unknown => (saved.settings as Record<string, unknown>).model;
const stored = (): HeSaved => JSON.parse(localStorage.getItem(HE_STORAGE_KEY)!) as HeSaved;

/** En funktion fra ../storage, som session 2 tilføjer; findes den ikke, fejler testen med en tydelig besked. */
function fromStorage<F>(name: string): F {
  const f = (storage as unknown as Record<string, unknown>)[name];
  if (typeof f !== 'function') throw new Error(`../storage har endnu ingen ${name} (session 2)`);
  return f as F;
}

/** Gemte data fra før F: niveau 3, XP, streak, træfsikkerhed, en session og to svar, alt uden modelfelt. */
function beforeF(): HeSaved {
  return {
    ...defaultHeSaved(),
    level: 3,
    levelLog: [1, 1, 0, 1],
    accuracy: { decision: [1, 0, 1], honors: [1, 1] },
    xp: 420,
    streak: { current: 4, best: 9, lastDay: '2026-11-25' },
    sessions: [{ day: '2026-11-25', ms: 290_000, correct: 12, total: 15, xp: 110, level: 3 }],
    answers: [
      { day: '2026-11-25', exercise: 'decision', level: 3, score: 1, ms: 9_000, seed: 17, phase: 'level' },
      { day: '2026-11-25', exercise: 'honors', level: 3, score: 0, ms: 4_000, seed: 18, phase: 'lightning' },
    ],
  };
}

/** Danske bogstaver og ord, som ikke må stå på en engelsk skærm (som i ./i18n.test.tsx). */
const DANISH =
  /[æøåÆØÅ]|\b(og|af|til|med|ikke|eller|kort|ingen|hvor|hvad|næste|svar|hp|dig|makker|udgang|delkontrakt|lilleslem|storeslem|trumf|korthed|spildte|niveau|rigtigt|forkert|opvarmning|lynrunde|gange|stik|holder|sans|grænsen|tier|dame|knægt|es|bordet|støttepoint|nøglekort)\b|[♠♥♦♣][EDB](?![a-z])/i;

function expectEnglish(where: string) {
  for (const b of screen.queryAllByRole('button', { name: /^Help: / })) if (b.getAttribute('aria-expanded') !== 'true') fireEvent.click(b);
  const text = (document.body.textContent ?? '').replace(/Fordelingstræneren/g, '');
  const found = text.match(DANISH);
  expect(found?.[0], `${where}: ${found ? text.slice(Math.max(0, (found.index ?? 0) - 60), (found.index ?? 0) + 60) : ''}`).toBeUndefined();
}

/** Facits rigtige svar, så facit og regnskabet vises. */
function rightAnswer(task: HandTask): HandAnswer {
  const facit = facitOf(task);
  if (facit.exercise === 'open') return { exercise: 'open', call: facit.right };
  if (facit.exercise === 'invite') return { exercise: 'invite', call: facit.makker.right };
  if (facit.exercise === 'add') return { exercise: 'add', terms: facit.terms };
  if (facit.exercise === 'decision' || facit.exercise === 'form') return { exercise: facit.exercise, decision: facit.right[0] };
  if (facit.exercise === 'compare') return { exercise: 'compare', method: facit.right };
  if (facit.exercise === 'strain') return { exercise: 'strain', strain: facit.strain };
  return { exercise: facit.exercise, points: facit.points };
}

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  window.scrollTo = vi.fn();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  setLang('da');
});

describe('Accepttest 4: lagringen', () => {
  it("data uden settings.model læses som 'normal': Indstillinger viser hp og støttepoint som valgt", () => {
    localStorage.setItem(HE_STORAGE_KEY, JSON.stringify(beforeF()));
    render(<HaandevalueringScreen onBack={() => {}} />);
    click('Indstillinger');
    const normal = screen.getByRole('radio', { name: /hp og støttepoint \(standard\)/ }) as HTMLInputElement;
    const p = screen.getByRole('radio', { name: /P-modellen/ }) as HTMLInputElement;
    expect([normal.checked, p.checked]).toEqual([true, false]);
  });

  it('skift til P og tilbage bevarer niveau, XP, streak, sessioner og træfsikkerhed; gamle svar ændres ikke', () => {
    const before = beforeF();
    localStorage.setItem(HE_STORAGE_KEY, JSON.stringify(before));
    render(<HaandevalueringScreen onBack={() => {}} />);
    click('Indstillinger');
    fireEvent.click(screen.getByRole('radio', { name: /P-modellen/ }));
    expect(modelIn(stored())).toBe('p');
    fireEvent.click(screen.getByRole('radio', { name: /hp og støttepoint \(standard\)/ }));
    const after = stored();
    expect(modelIn(after)).toBe('normal');
    for (const key of ['level', 'levelLog', 'xp', 'streak', 'sessions', 'accuracy', 'items', 'answers'] as const) {
      expect(after[key], key).toEqual(before[key]);
    }
  });

  it('gemte svar uden model læses som P; nye svar får modellen', () => {
    const answerModel = fromStorage<(e: HeAnswerEntry) => Model>('answerModel');
    for (const entry of beforeF().answers!) expect(answerModel(entry)).toBe('p');
    // Et svar i lynrunden med den normale model (standardvalget, da feltet mangler) får model: 'normal' i loggen.
    const saved = beforeF();
    const start = Date.UTC(2026, 10, 27, 10);
    // Opvarmningens tid er gået, så første trin er lynrundens honnørpoint.
    const { session } = nextHeStep(startHeSession(saved, start, 1), saved, start + 50_000);
    expect(session.step?.kind).toBe('task');
    if (session.step?.kind !== 'task') return;
    expect(session.step.task.model, 'opgaven er lavet med den normale model').toBe('normal');
    const r = answerHeTask(session, saved, { exercise: 'honors', points: 0 }, start + 51_000);
    expect((r.saved.answers!.at(-1) as unknown as Record<string, unknown>).model).toBe('normal');
    expect(r.saved.answers!.slice(0, 2)).toEqual(saved.answers);
  });

  it('emner med præfikset normal: oprettes kun med den normale model', () => {
    const run = (model: Model | undefined) => {
      let saved = model ? withModel(defaultHeSaved(), model) : defaultHeSaved();
      const now = Date.UTC(2026, 10, 27, 10);
      let s = startHeSession(saved, now, 5);
      const queue = [...s.queue];
      for (let i = 0; i < queue.length; i++) {
        const step = nextHeStep(s, saved, now + i);
        s = step.session;
        if (s.step?.kind !== 'deck') break;
        const r = answerDeck(s, saved, s.step.task.answer as number, now + i + 1);
        s = r.session;
        saved = r.saved;
      }
      return { queue, items: Object.keys(saved.items) };
    };
    const p = run('p');
    expect(p.queue.length).toBeGreaterThan(0);
    expect([...p.queue, ...p.items].some((k) => k.startsWith('normal:'))).toBe(false);
    for (const model of ['normal', undefined] as const) {
      const n = run(model);
      expect(n.queue.length, String(model)).toBeGreaterThan(0);
      expect(n.queue.some((k) => k.startsWith('normal:')), String(model)).toBe(true);
      expect(n.items.every((k) => /^(normal:|korthed:|moenster:)/.test(k)), String(model)).toBe(true);
    }
  });

  it('eksport og import bevarer settings.model og svarenes model', () => {
    const saved = withModel(beforeF(), 'p');
    const withAnswer = { ...saved, answers: [...saved.answers!, { ...saved.answers![0], model: 'normal' }] } as HeSaved;
    const result = parseHeImport(JSON.stringify(withAnswer, null, 2));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(modelIn(result.saved)).toBe('p');
    expect(result.saved.answers!.map((a) => (a as unknown as Record<string, unknown>).model)).toEqual([undefined, undefined, 'normal']);
    // Et ukendt modelnavn er ugyldigt.
    expect(parseHeImport(JSON.stringify(withModel(beforeF(), 'x' as Model))).ok).toBe(false);
  });
});

/** Går gennem en session med den normale model på niveau 3 (kun opgave 4) til facit i opgave 4. */
function toDecisionFacit() {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 27, 12));
  localStorage.setItem(HE_STORAGE_KEY, JSON.stringify({ ...defaultHeSaved(), level: 3 }));
  render(<HaandevalueringScreen onBack={() => {}} />);
  click('Start dagens session');
  for (let i = 0; i < 400; i++) {
    const group = screen.queryByRole('group', { name: 'Svar' });
    const game = group && [...group.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Udgang');
    if (game) {
      fireEvent.click(game);
      return;
    }
    act(() => vi.advanceTimersByTime(4_000));
    if (button('Næste')) click('Næste');
    else if (button('OK')) {
      click('1');
      click('OK');
    } else if (group) fireEvent.click(group.querySelector('button')!);
  }
  throw new Error('Kom ikke frem til opgave 4');
}

const SCREEN_NUMBERS_DA = ['83,0 %', '87,5 %', '73,9 %', '72,9 %', '32,9 %', '57,1 %', '25 af 34', '31 af 47'];
const SCREEN_NUMBERS_EN = ['83.0', '87.5', '73.9', '72.9', '32.9', '57.1', '25 of 34', '31 of 47'];

describe('Accepttest 7: skærmen "Hvilken model?"', () => {
  it('nås fra Indstillinger og viser tallene fra normal-model.json, linjen om nøglekortreglen og de to knapper', () => {
    render(<HaandevalueringScreen onBack={() => {}} />);
    click('Indstillinger');
    fireEvent.click(linkOrButton('Hvilken model?')!);
    expect(screen.getByRole('heading', { name: 'Hvilken model?' })).toBeTruthy();
    const text = document.body.textContent ?? '';
    for (const n of SCREEN_NUMBERS_DA) expect(text, n).toContain(n);
    expect(text).toMatch(/25 – 31 – 35/);
    expect(text).toMatch(/28½ – 35 – 41/);
    expect(text).toMatch(/uden nøglekortreglen/);
    const normal = screen.getByRole('button', { name: 'hp og støttepoint' });
    const p = screen.getByRole('button', { name: 'P-modellen' });
    expect([normal.getAttribute('aria-pressed'), p.getAttribute('aria-pressed')]).toEqual(['true', 'false']);
    fireEvent.click(p);
    expect(modelIn(stored())).toBe('p');
    expect(screen.getByRole('button', { name: 'P-modellen' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('har adressen #haandevaluering/hvilken-model og findes på engelsk med de samme tal', () => {
    setLang('en');
    render(<HaandevalueringScreen onBack={() => {}} />);
    click('Settings');
    fireEvent.click(linkOrButton('Which model?')!);
    expect(screen.getByRole('heading', { name: 'Which model?' })).toBeTruthy();
    expect(window.location.hash).toBe('#haandevaluering/hvilken-model');
    const text = document.body.textContent ?? '';
    for (const n of SCREEN_NUMBERS_EN) expect(text, n).toContain(n);
    expect(text).toMatch(/key ?card/i);
    expect(screen.getByRole('button', { name: 'HCP and support points' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'The P model' })).toBeTruthy();
  });

  it('nås fra facit i opgave 4 med den normale model', TUNG, () => {
    toDecisionFacit();
    const link = linkOrButton('Hvilken model?');
    expect(link, 'facit i opgave 4 har "Hvilken model?"').toBeTruthy();
    fireEvent.click(link!);
    expect(screen.getByRole('heading', { name: 'Hvilken model?' })).toBeTruthy();
  });
});

describe('Accepttest 8: sproget', () => {
  it('skærmen "Hvilken model?" og kortet Model i Indstillinger har ingen dansk tekst på engelsk', () => {
    setLang('en');
    render(<HaandevalueringScreen onBack={() => {}} />);
    click('Settings');
    expect(screen.getByRole('radio', { name: /HCP and support points/ })).toBeTruthy();
    expectEnglish('Indstillinger med kortet Model');
    fireEvent.click(linkOrButton('Which model?')!);
    expect(screen.getByRole('heading', { name: 'Which model?' })).toBeTruthy();
    expectEnglish('skærmen "Hvilken model?"');
  });

  it('opgaverne og facit med den normale model er på engelsk og regner med hp og støttepoint', TUNG, () => {
    setLang('en');
    for (const exercise of exercisesFor(5, 'normal')) {
      for (const seed of [1, 2, 3]) {
        const task = makeTaskFor('normal', exercise, seed);
        render(<Opgave task={task} onAnswer={() => {}} />);
        expectEnglish(`${exercise} ${seed}: opgaven`);
        cleanup();
        const answer = rightAnswer(task);
        render(<Facit task={task} answer={answer} graded={grade(task, answer, 1_000)} onNext={() => {}} />);
        expectEnglish(`${exercise} ${seed}: facit`);
        if (exercise === 'decision') expect(document.body.textContent, `${seed}: facit nævner støttepoint`).toMatch(/support points/i);
        cleanup();
      }
    }
  });
});
