import { shuffle, mulberry32, type Rng } from '../../engine/rng';
import { makeSudoku } from '../../modes/sudoku/task';
import type { FbSaved, PracticeEntry } from '../storage';

/**
 * Ledige pladser (SPEC-ledige-pladser.md): princippet om ledige pladser trænet direkte. Tallene kommer fra en ny
 * 13-sudoku (`makeSudoku`), som i "Med optælling": Vest og Øst har 13 minus de viste kort tilbage i den spurgte farve, og
 * de to tal summer til antallet af kort ude. Alle chancer regnes af de ledige pladser; der står ingen tal i hånden.
 */

export type LedigeLevel = 1 | 2 | 3 | 4;
export const LEDIGE_LEVELS: readonly LedigeLevel[] = [1, 2, 3, 4];
export type LedigeHonor = 'E' | 'K' | 'D' | 'B';
export type LedigeSeat = 'W' | 'E';

export interface LedigeOption {
  /** Niveau 1: antal ledige pladser. Niveau 3–4: chancen 0–1 (knappen viser hele procent). */
  value?: number;
  /** Niveau 2: Vest, Øst eller lige ofte. */
  label?: 'W' | 'E' | 'lige';
  correct: boolean;
}

export interface LedigeQuestion {
  level: LedigeLevel;
  /** Seedet til 13-sudokuens generator, som tallene kommer fra. */
  sudokuSeed: number;
  /** Den spurgte farve (♠♥♦♣ = 0–3). */
  suit: 0 | 1 | 2 | 3;
  /** Kort ude i farven. */
  n: number;
  /** Vests og Østs længder i de tre andre farver. */
  shown: { suits: number[]; west: number[]; east: number[] };
  vacant: { west: number; east: number };
  honors: LedigeHonor[];
  seat: LedigeSeat;
  value: number;
  options: LedigeOption[];
}

export interface LedigeSide {
  shown: number;
  vacant: number;
  /** Chancen for, at ét bestemt kort sidder hos hånden. */
  chance: number;
}

/** Facit: chancen for ét kort hos hver og, på niveau 4, for to bestemte kort. */
export function ledigeFacit(q: LedigeQuestion): { west: LedigeSide; east: LedigeSide; both?: { west: number; east: number; oneEach: number } } {
  const { west: vw, east: ve } = q.vacant;
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const result = {
    west: { shown: sum(q.shown.west), vacant: vw, chance: vw / q.n },
    east: { shown: sum(q.shown.east), vacant: ve, chance: ve / q.n },
  };
  if (q.level !== 4) return result;
  const pair = (v: number) => (v * (v - 1)) / (q.n * (q.n - 1));
  return { ...result, both: { west: pair(vw), east: pair(ve), oneEach: 1 - pair(vw) - pair(ve) } };
}

/** Selvvalgts svarlog (samme tal som `PRACTICE_LOG_SIZE` i practice.ts). */
const PRACTICE_LOG_SIZE = 500;
const whole = (v: number) => Math.round(100 * v);
const HONORS: readonly LedigeHonor[] = ['E', 'K', 'D', 'B'];

/** Én opgave ud fra et seed; null, hvis tallene ikke passer til niveauets krav. */
function attempt(level: LedigeLevel, rng: Rng, wantEqual: boolean): LedigeQuestion | null {
  const sudokuSeed = rng.uint32();
  const s = makeSudoku(sudokuSeed);
  const valid = ([0, 1, 2, 3] as const).filter((x) => {
    const n = 13 - s.lengths.N[x] - s.lengths.S[x];
    return n >= 4 && n <= 9;
  });
  if (!valid.length) return null;
  const suit = valid[rng.int(valid.length)];
  const others = [0, 1, 2, 3].filter((x) => x !== suit);
  const west = others.map((x) => s.lengths.W[x]);
  const east = others.map((x) => s.lengths.E[x]);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const vacant = { west: 13 - sum(west), east: 13 - sum(east) };
  const n = vacant.west + vacant.east;
  const equal = vacant.west === vacant.east;
  const seat: LedigeSeat = rng.next() < 0.5 ? 'W' : 'E';
  const mine = seat === 'W' ? vacant.west : vacant.east;
  const base = { level, sudokuSeed, suit, n, shown: { suits: others, west, east }, vacant, seat };
  const honors = level === 1 ? [] : shuffle([...HONORS], rng).slice(0, level === 4 ? 2 : 1);

  if (level === 1) {
    if (mine < 1) return null;
    const wrong = shuffle([mine - 2, mine - 1, mine + 1, mine + 2].filter((v) => v >= 0), rng).slice(0, 3);
    const options = shuffle([{ value: mine, correct: true }, ...wrong.map((value) => ({ value, correct: false }))], rng);
    return { ...base, honors, value: mine, options };
  }
  if (level === 2) {
    if (equal !== wantEqual) return null;
    const best = equal ? 'lige' : vacant.west > vacant.east ? 'W' : 'E';
    const options = (['W', 'E', 'lige'] as const).map((label) => ({ label, correct: label === best }));
    return { ...base, honors, value: equal ? 0.5 : Math.max(vacant.west, vacant.east) / n, options };
  }
  if (equal) return null;
  if (level === 3) {
    const value = mine / n;
    const reverse = (100 - whole(value)) / 100;
    const shown = new Set([whole(value), 50, whole(reverse)]);
    const extra = [0.1, -0.1, 0.15, -0.15, 0.2, -0.2].map((d) => Math.round(100 * value + 100 * d) / 100).find((v) => v > 0.02 && v < 0.98 && !shown.has(whole(v)) && Math.abs(whole(v) - whole(value)) >= 5);
    if (extra === undefined) return null;
    const wrong = [0.5, reverse, extra];
    if (wrong.some((v) => Math.abs(whole(v) - whole(value)) < 5) || new Set([...wrong.map(whole), whole(value)]).size < 4) return null;
    const options = shuffle([{ value, correct: true }, ...wrong.map((v) => ({ value: v, correct: false }))], rng);
    return { ...base, honors, value, options };
  }
  // Niveau 4: begge honnører hos hånden.
  if (Math.min(vacant.west, vacant.east) < 2) return null;
  const pair = (v: number) => (v * (v - 1)) / (n * (n - 1));
  const value = pair(mine);
  const other = pair(seat === 'W' ? vacant.east : vacant.west);
  const oneEach = 1 - pair(vacant.west) - pair(vacant.east);
  const wrong = [0.25, other, oneEach];
  if (new Set([whole(value), ...wrong.map(whole)]).size < 4 || value <= 0) return null;
  const options = shuffle([{ value, correct: true }, ...wrong.map((v) => ({ value: v, correct: false }))], rng);
  return { ...base, honors, value, options };
}

/** En opgave på niveauet; samme seed giver samme opgave. */
export function makeLedigeTask(level: LedigeLevel, rng: Rng): LedigeQuestion {
  // Niveau 2: ca. hver tredje opgave har lige mange ledige pladser, så "Lige ofte" ikke kan udelukkes.
  const wantEqual = level === 2 && rng.next() < 0.3;
  for (let i = 0; i < 2000; i++) {
    const q = attempt(level, rng, wantEqual);
    if (q) return q;
  }
  throw new Error(`Ingen opgave på niveau ${level}`);
}

/** Vælg selv: fire opgaver af ét niveau (eller blandet), alle med forskellige tal. */
export function makeVaelgSelv(level: LedigeLevel | 'blandet', seed: number): LedigeQuestion[] {
  const rng = mulberry32(seed);
  const out: LedigeQuestion[] = [];
  while (out.length < 4) {
    const q = makeLedigeTask(level === 'blandet' ? LEDIGE_LEVELS[rng.int(4)] : level, rng);
    if (!out.some((o) => o.sudokuSeed === q.sudokuSeed)) out.push(q);
  }
  return out;
}

const ITEM = /^ledige:([1-4])$/;
const isTrained = (e: PracticeEntry) => e.task === 'ledige-pladser' && ITEM.test(e.item);

/**
 * Dagens sessions niveau: start 1; ét op efter tre rigtige i træk på niveauet og ét ned efter to forkerte (mindst 1).
 * Kun svar i Træning tæller (Vælg selv har `ledige:<niveau>:selv`).
 */
export function ledigeLevel(saved: FbSaved): LedigeLevel {
  let level = 1;
  let run: number[] = [];
  for (const e of (saved.training ?? []).filter(isTrained)) {
    if (Number(ITEM.exec(e.item)![1]) !== level) continue;
    run.push(e.score === 1 ? 1 : 0);
    if (run.length >= 3 && run.slice(-3).every((x) => x === 1)) [level, run] = [Math.min(4, level + 1), []];
    else if (run.length >= 2 && run.slice(-2).every((x) => x === 0)) [level, run] = [Math.max(1, level - 1), []];
  }
  return level as LedigeLevel;
}

/** Bedømmer og logger svaret: 'session' i `training`, 'selv' i `practice` som Selvvalgt (ingen XP). */
export function answerLedige(saved: FbSaved, q: LedigeQuestion, choice: number, day: string, ms: number, mode: 'session' | 'selv'): { saved: FbSaved; score: 0 | 1 } {
  const score = q.options[choice]?.correct ? 1 : 0;
  const entry: PracticeEntry = { day, item: `ledige:${q.level}${mode === 'selv' ? ':selv' : ''}`, task: 'ledige-pladser', score, ms };
  if (mode === 'selv') return { saved: { ...saved, practice: [...saved.practice, entry].slice(-PRACTICE_LOG_SIZE) }, score };
  return { saved: { ...saved, training: [...(saved.training ?? []), entry].slice(-2000) }, score };
}
