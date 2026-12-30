// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { dayOf } from '../engine/dates';
import { newItem, type Item } from '../engine/leitner';
import { defaultMsSaved } from '../modspil/storage';
import { startMsBlanding, nextMsStep } from '../modspil/training/session';
import { defaultSpSaved } from '../spilplan/storage';
import { startSpBlanding } from '../spilplan/training/session';
import BlandingScreen from './BlandingScreen';
import { BL_STORAGE_KEY, blandingKoe, klaret, laesPlan, naesteStop, type BlPlan } from './plan';

const NU = new Date(2027, 0, 5, 12).getTime();
const I_DAG = dayOf(NU, 4);
const post = (ok: boolean, due = I_DAG): Item => ({ ...newItem(due), due, log: [{ t: 1, ok, ms: 1 }] });

const lager = (plan: unknown) => ({ getItem: (k: string) => (k === BL_STORAGE_KEY ? JSON.stringify(plan) : null), setItem: () => {} });

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('dagens plan', () => {
  const plan: BlPlan = { v: 1, dag: I_DAG, stop: [{ id: 'haand', n: 4, fejl: 1 }, { id: 'modspil', n: 4, fejl: 0 }] };

  it('læses kun samme dag, og ulæselige data tæller som ingen plan', () => {
    expect(laesPlan(lager(plan), NU)).toEqual(plan);
    expect(laesPlan(lager(plan), NU + 864e5)).toBeNull();
    expect(laesPlan(lager({ v: 1, dag: I_DAG, stop: [{ id: 'andet', n: 1 }] }), NU)).toBeNull();
    expect(laesPlan({ getItem: () => 'ikke json' }, NU)).toBeNull();
  });

  it('går videre til det næste stop, når et er klaret', () => {
    expect(naesteStop(plan)).toBe(0);
    expect(naesteStop(klaret(plan, 0, 3, 4))).toBe(1);
    expect(naesteStop(klaret(klaret(plan, 0, 3, 4), 1, 4, 4))).toBe(-1);
  });

  it('tager forfaldne fejlede kort først og har altid det aftalte antal', () => {
    const items = { a: post(true), b: post(false), c: post(true, '2027-02-01') };
    expect(blandingKoe(items, ['a', 'b', 'c', 'd'], 4, I_DAG)).toEqual(['b', 'a', 'd', 'c']);
    expect(blandingKoe(items, ['a', 'b', 'c', 'd'], 1, I_DAG)).toEqual(['b']);
  });
});

describe('stoppene', () => {
  it('Modspil: fejlede øvelser først, fire opgaver og hverken niveau eller sessionspost', () => {
    const saved = { ...defaultMsSaved(), items: { 'ovelse:point': post(true), 'ovelse:regel11': post(false) } };
    const s = startMsBlanding(saved, NU, 1, 4);
    expect(s.queue).toEqual(['ovelse:regel11', 'ovelse:point']);
    expect(s.antal).toBe(4);
    const slut = nextMsStep({ ...s, count: 4 }, saved, NU);
    expect(slut.session.done).toBe(true);
    expect(slut.saved.sessions).toEqual([]);
    expect(slut.saved.streak.lastDay).toBe(I_DAG);
    expect(slut.saved.level).toBe(saved.level);
  });

  it('Spilplan: kun forfaldne poster, ældste først', () => {
    const saved = { ...defaultSpSaved(), items: { '2:4M:3': post(false), '1:3NT:1': post(false, '2027-01-01'), '3:4M:1': post(false, '2027-02-01') } };
    const s = startSpBlanding(saved, NU, 1, 2);
    expect(s.typer).toEqual([1, 2]);
    expect(s.antal).toBe(2);
  });

  it('uden en plan henvises der til forsiden', () => {
    render(<BlandingScreen />);
    expect(screen.getByText('Dagens blanding startes på forsiden.')).toBeTruthy();
  });

  it('en plan med Håndevaluering åbner opvarmningen som stop 1', () => {
    const now = Date.now();
    localStorage.setItem(BL_STORAGE_KEY, JSON.stringify({ v: 1, dag: dayOf(now, 4), stop: [{ id: 'haand', n: 4, fejl: 0 }] }));
    render(<BlandingScreen />);
    expect(screen.getByText(/Dagens blanding · stop 1 af 1/)).toBeTruthy();
    expect(screen.getByText('Opvarmning')).toBeTruthy();
  });
});
