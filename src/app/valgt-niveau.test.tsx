// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSaved, STORAGE_KEY, type Saved } from '../engine/storage';
import { GRADES, patternById } from '../domain/patterns';
import { setLang } from '../i18n';
import App from './App';
import { introduce } from './progression';
import { VALGT_OPGAVER, finishSession, nextStep, startValgt, submitAnswer, type TaskStep } from './session';

// Vælg niveau i Fordeling: to sideordnede indgange og en valgt session uden XP, Leitner, streak og sessionspost.

const T0 = new Date(2026, 11, 15, 12).getTime();
const seeds = () => {
  let n = 0;
  return () => ++n;
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(T0);
  window.scrollTo = vi.fn();
  window.history.replaceState(null, '', '/#fordeling');
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  setLang('da');
});

describe('valgt session (motoren)', () => {
  it.each(GRADES)('har præcis fire opgaver af graden %s og ændrer intet gemt', (grade) => {
    const saved: Saved = introduce(defaultSaved(), '4-3-3-3', '2026-12-15');
    const before = JSON.stringify(saved);
    const seed = seeds();
    let state = startValgt(saved, T0, grade);
    let cur = saved;
    let tasks = 0;
    for (let i = 0; i < 10; i++) {
      const r = nextStep(state, cur, T0, seed);
      state = r.state;
      if (r.step.type === 'status') break;
      const step: TaskStep = r.step.type === 'present' ? r.step.next : (r.step as TaskStep);
      expect(patternById(step.task.patternId).grade === grade || step.task.kind === 'higher-lower').toBe(true);
      const answer =
        step.task.kind === 'higher-lower'
          ? ({ kind: 'higher-lower', choice: 'a' } as never)
          : step.task.kind === 'complete'
            ? ({ kind: 'complete', patterns: [] } as never)
            : step.task.kind === 'palace'
              ? ({ kind: 'palace', answer: '' } as never)
              : null;
      if (!answer) throw new Error('uventet opgavetype');
      const res = submitAnswer(state, cur, step, answer, { shownAt: T0, answeredAt: T0 + 3000 });
      expect(res.feedback.xp).toBe(0);
      state = res.state;
      cur = res.saved;
      tasks++;
    }
    expect(tasks).toBe(VALGT_OPGAVER);
    expect(finishSession(state, cur, T0)).toBe(cur);
    expect(JSON.stringify(cur)).toBe(before);
  });
});

describe('forsiden', () => {
  it('har to indgange og alle fem niveauer med Start-knapper', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultSaved()));
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Dagens træning' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Vælg et bestemt niveau' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Start dagens træning/ })).toBeTruthy();
    for (let i = 1; i <= 5; i++) expect(screen.getByRole('button', { name: new RegExp(`Start Niveau ${i}`) })).toBeTruthy();
    // Undertitler på de fire værktøjskort
    for (const t of ['Din rute af rum og stationer', 'De hænder, du har fundet', 'Hvor ofte hvert mønster kommer', 'Din udvikling uge for uge']) {
      expect(screen.getByText(t)).toBeTruthy();
    }
  });

  it('Start Niveau 3 åbner en session uden at skrive i lagringen', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultSaved()));
    const before = localStorage.getItem(STORAGE_KEY);
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Start Niveau 3/ }));
    expect(screen.getByText(/Niveau 3 · sjælden/i)).toBeTruthy();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(before);
  });
});
