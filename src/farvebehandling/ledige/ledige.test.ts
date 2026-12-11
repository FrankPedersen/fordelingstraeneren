import { describe, expect, it, vi } from 'vitest';
import { mulberry32 } from '../../engine/rng';
import { makeSudoku } from '../../modes/sudoku/task';
import type { BankItem } from '../analysis';
import { defaultFbSaved, parseFbImport, readFbSaved, TASK_TYPES, type FbSaved, type PracticeEntry } from '../storage';
import { TEST_BANK as bank } from '../testBank';
import { introduce } from '../training/progression';
import { answerFb, finishFbSession, introduceFb, nextFbStep, startFbSession, type FbPhase } from '../training/session';
import { taskStats } from '../training/stats';
import { LEDIGE_LEVELS, answerLedige, ledigeFacit, ledigeLevel, makeLedigeTask, makeVaelgSelv, type LedigeLevel } from '../training/ledige';
import type { FbAnswer, FbTask } from '../training/tasks';

/**
 * Accepttest for Ledige pladser (SPEC-ledige-pladser.md, Accepttest 1–5 og 8), skrevet før byggeriet og rød, indtil
 * `training/ledige.ts` findes. Grænsefladen, byggeriet skal give:
 *
 * `src/farvebehandling/training/ledige.ts`:
 * - `LEDIGE_LEVELS: readonly LedigeLevel[]` = [1, 2, 3, 4] og `type LedigeLevel = 1 | 2 | 3 | 4`.
 * - `makeLedigeTask(level, rng): LedigeQuestion`. Samme seed giver samme opgave. `LedigeQuestion`:
 *   - `level`, `sudokuSeed: number`: seedet til `makeSudoku(seed)` (13-sudokuens generator), som tallene kommer fra;
 *   - `suit: 0 | 1 | 2 | 3` (♠♥♦♣): farven, der spørges om; `n: number`: kort ude i farven (4–9);
 *   - `shown: { suits: number[]; west: number[]; east: number[] }`: de tre andre farver og Vests og Østs længder i dem;
 *   - `vacant: { west: number; east: number }`: 13 minus de viste kort; `west + east = n`;
 *   - `honors: ('E' | 'K' | 'D' | 'B')[]`: niveau 1 ingen, niveau 2–3 én, niveau 4 to; `seat: 'W' | 'E'`: hånden, spørgsmålet gælder;
 *   - `value: number`: det rigtige tal. Niveau 1: antal ledige pladser hos `seat`. Niveau 2: chancen for den mest
 *     sandsynlige side (0,5 ved lige mange). Niveau 3: chancen for, at honnøren sidder hos `seat` (0–1). Niveau 4: chancen
 *     for, at begge honnører sidder hos `seat` (0–1);
 *   - `options: { value?: number; label?: 'W' | 'E' | 'lige'; correct: boolean }[]`: niveau 1 fire tal (`value`), niveau 2 altid
 *     tre knapper `W`, `E` og `lige`, niveau 3–4 fire procenter (`value` 0–1, knappen viser hele procent).
 * - `ledigeFacit(q)`: `{ west: Side; east: Side; both?: { west: number; east: number; oneEach: number } }` med
 *   `Side = { shown: number; vacant: number; chance: number }` (chancen for, at ét bestemt kort sidder dér; `both` kun på
 *   niveau 4 med chancerne for begge hos Vest, begge hos Øst og ét hos hver).
 * - `ledigeLevel(saved): LedigeLevel`: det tilpassede niveau til dagens session. Start 1. Det går én op, når de tre
 *   seneste svar i `training` på det nuværende niveau (opgavetype 'ledige-pladser', `item` = `ledige:<niveau>`) alle er
 *   rigtige, og ét ned (mindst 1), når de to seneste er forkerte. Svar i Vælg selv (`item` = `ledige:<niveau>:selv`) tæller ikke.
 * - `makeVaelgSelv(level, seed): LedigeQuestion[]`: Vælg selv, fire opgaver af netop det niveau, alle med forskellige `sudokuSeed`.
 * - `answerLedige(saved, q, choice, day, ms, mode: 'session' | 'selv'): { saved: FbSaved; score: 0 | 1 }`: bedømmer svaret
 *   (1 for den rigtige knap, ellers 0) og logger det: 'session' i `training`, 'selv' i `practice` (som Selvvalgt; ingen XP).
 *
 * `FbTask` får varianten `TaskBase & { type: 'ledige-pladser'; ledige: LedigeQuestion }` med `item` = `ledige:<niveau>`, og
 * `FbAnswer.choice` er indekset i `ledige.options`. `TaskType` og `TASK_TYPES` får 'ledige-pladser'.
 *
 * Facit regnes uafhængigt af koden: de n ukendte kort placeres på alle måder (bitmasker) med netop `vacant.west` hos Vest.
 */

vi.setConfig({ testTimeout: 60_000 });

const T0 = new Date(2026, 11, 11, 12, 0).getTime();
const DAY = 24 * 3600_000;
const SEEDS = Array.from({ length: 120 }, (_, i) => i + 1);
const whole = (v: number) => Math.round(100 * v);

/** Uafhængig optælling: ukendte kort 0..n-1; Vest får `vw` af dem. Honnørerne er kortene 0 (og 1). */
function brute(n: number, vw: number) {
  let total = 0;
  const count = { one: 0, both: { W: 0, E: 0 }, mixed: 0 };
  for (let mask = 0; mask < 1 << n; mask++) {
    let bits = 0;
    for (let i = 0; i < n; i++) bits += (mask >> i) & 1;
    if (bits !== vw) continue;
    total++;
    const a = mask & 1;
    const b = (mask >> 1) & 1;
    if (a) count.one++;
    if (a && b) count.both.W++;
    if (!a && !b) count.both.E++;
    if (a !== b) count.mixed++;
  }
  return { total, west: count.one / total, bothWest: count.both.W / total, bothEast: count.both.E / total, oneEach: count.mixed / total };
}

const tasks = (level: LedigeLevel) => SEEDS.map((seed) => makeLedigeTask(level, mulberry32(seed)));

describe('1. Tallene: facit mod uafhængig optælling og mod sudokuen', () => {
  it('for alle (Vest, Øst) med 4–9 ledige pladser i alt er facit lig med optællingen af alle placeringer', () => {
    let checked = 0;
    for (const q of SEEDS.flatMap((seed) => LEDIGE_LEVELS.map((l) => makeLedigeTask(l, mulberry32(seed))))) {
      const b = brute(q.n, q.vacant.west);
      const f = ledigeFacit(q);
      expect(f.west.chance, JSON.stringify(q)).toBeCloseTo(b.west, 12);
      expect(f.east.chance, JSON.stringify(q)).toBeCloseTo(1 - b.west, 12);
      expect(f.west.chance + f.east.chance).toBeCloseTo(1, 12);
      if (q.level === 4) {
        expect(f.both!.west, JSON.stringify(q)).toBeCloseTo(b.bothWest, 12);
        expect(f.both!.east, JSON.stringify(q)).toBeCloseTo(b.bothEast, 12);
        expect(f.both!.oneEach, JSON.stringify(q)).toBeCloseTo(b.oneEach, 12);
        expect(f.both!.west + f.both!.east + f.both!.oneEach).toBeCloseTo(1, 12);
      }
      checked++;
    }
    expect(checked).toBe(SEEDS.length * 4);
  });

  it('chancen for ét kort er ledige pladser delt med alle ledige pladser (eksempel: 3 og 4 ledige giver 4/7 = 57,1 % hos Øst)', () => {
    const q = tasks(3).find((t) => t.vacant.west === 3 && t.vacant.east === 4);
    expect(q, 'ingen opgave med 3 og 4 ledige pladser').toBeDefined();
    const f = ledigeFacit(q!);
    expect(f.east.chance).toBeCloseTo(4 / 7, 12);
    expect((100 * f.east.chance).toFixed(1)).toBe('57.1');
  });

  it('simulering: 200.000 seedede fordelinger af de n kort mellem Vest og Øst ligger inden for 0,5 procentpoint af facit', () => {
    const seen = new Set<string>();
    for (const q of SEEDS.flatMap((s) => makeLedigeTask(3, mulberry32(s)))) {
      const key = `${q.vacant.west}-${q.vacant.east}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const rng = mulberry32(900 + q.n);
      const trials = 200_000;
      let hit = 0;
      for (let i = 0; i < trials; i++) {
        // Vest får vacant.west af de n kort: træk uden tilbagelægning (delvis Fisher–Yates), kort 0 er honnøren.
        const cards = Array.from({ length: q.n }, (_, k) => k);
        let west0 = false;
        for (let j = 0; j < q.vacant.west; j++) {
          const pick = j + Math.floor(rng.next() * (q.n - j));
          [cards[j], cards[pick]] = [cards[pick], cards[j]];
          if (cards[j] === 0) west0 = true;
        }
        if (west0) hit++;
      }
      expect(Math.abs(hit / trials - ledigeFacit(q).west.chance), key).toBeLessThan(0.005);
    }
    expect(seen.size).toBeGreaterThan(3);
  });

  it('de viste længder og de ledige pladser er sudokuens: n = 13 − Nord − Syd, og Vest og Øst har netop de ledige pladser i farven', () => {
    for (const level of LEDIGE_LEVELS) {
      for (const q of tasks(level)) {
        const where = `niveau ${level}: ${JSON.stringify(q)}`;
        const s = makeSudoku(q.sudokuSeed);
        const others = [0, 1, 2, 3].filter((x) => x !== q.suit);
        expect(q.shown.suits, where).toEqual(others);
        expect(q.shown.west, where).toEqual(others.map((x) => s.lengths.W[x]));
        expect(q.shown.east, where).toEqual(others.map((x) => s.lengths.E[x]));
        expect(q.vacant.west, where).toBe(13 - q.shown.west.reduce((a, b) => a + b, 0));
        expect(q.vacant.east, where).toBe(13 - q.shown.east.reduce((a, b) => a + b, 0));
        expect(q.vacant.west, where).toBe(s.lengths.W[q.suit]);
        expect(q.vacant.east, where).toBe(s.lengths.E[q.suit]);
        expect(q.n, where).toBe(q.vacant.west + q.vacant.east);
        expect(q.n, where).toBe(13 - s.lengths.N[q.suit] - s.lengths.S[q.suit]);
        expect(q.n, where).toBeGreaterThanOrEqual(4);
        expect(q.n, where).toBeLessThanOrEqual(9);
      }
    }
  });
});

describe('2. Opgaverne', () => {
  it('niveau 1–4 genereres fra et seed og kan genskabes, og seedet bestemmer opgaven', () => {
    for (const level of LEDIGE_LEVELS) {
      for (const seed of SEEDS) {
        const q = makeLedigeTask(level, mulberry32(seed));
        expect(makeLedigeTask(level, mulberry32(seed)), `niveau ${level}, seed ${seed}`).toEqual(q);
        expect(q.level).toBe(level);
      }
      expect(new Set(tasks(level).map((q) => JSON.stringify(q))).size, `niveau ${level}`).toBeGreaterThan(20);
    }
  });

  it('præcis én knap er rigtig, og honnørerne følger niveauet', () => {
    for (const level of LEDIGE_LEVELS) {
      for (const q of tasks(level)) {
        const where = `niveau ${level}: ${JSON.stringify(q)}`;
        expect(q.options.filter((o) => o.correct), where).toHaveLength(1);
        expect(q.honors, where).toHaveLength(level === 1 ? 0 : level === 4 ? 2 : 1);
        expect(new Set(q.honors).size, where).toBe(q.honors.length);
        expect(['W', 'E'], where).toContain(q.seat);
      }
    }
    // Farven og honnørerne skifter med seedet, også de røde farver.
    expect(new Set(tasks(3).map((q) => q.suit)).size).toBe(4);
    expect(new Set(tasks(3).map((q) => q.honors[0])).size).toBeGreaterThan(1);
    expect(new Set(tasks(3).map((q) => q.seat)).size).toBe(2);
  });

  it('niveau 1: fire tal, det rigtige er antallet af ledige pladser hos hånden, de forkerte er ±1 og ±2 fra det', () => {
    for (const q of tasks(1)) {
      const where = JSON.stringify(q);
      const right = q.seat === 'W' ? q.vacant.west : q.vacant.east;
      expect(q.value, where).toBe(right);
      expect(q.options, where).toHaveLength(4);
      expect(new Set(q.options.map((o) => o.value)).size, where).toBe(4);
      expect(q.options.find((o) => o.correct)!.value, where).toBe(right);
      for (const o of q.options.filter((x) => !x.correct)) {
        expect([1, 2], where).toContain(Math.abs(o.value! - right));
        expect(o.value!, where).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('niveau 2: knapperne er Vest, Øst og Lige ofte; Lige ofte er rigtig, når (og kun når) pladserne er lige mange; mindst en af fem og højst to af fem er lige', () => {
    const all = SEEDS.map((seed) => makeLedigeTask(2, mulberry32(seed)));
    let equal = 0;
    for (const q of all) {
      const where = JSON.stringify(q);
      expect(q.options.map((o) => o.label), where).toEqual(['W', 'E', 'lige']);
      const right = q.options.find((o) => o.correct)!.label;
      if (q.vacant.west === q.vacant.east) {
        equal++;
        expect(right, where).toBe('lige');
        expect(q.value, where).toBe(0.5);
      } else {
        expect(right, where).toBe(q.vacant.west > q.vacant.east ? 'W' : 'E');
      }
    }
    expect(equal / all.length).toBeGreaterThanOrEqual(0.2);
    expect(equal / all.length).toBeLessThanOrEqual(0.4);
  });

  it('niveau 3: fire hele procenter, hvor de forkerte er mindst 5 procentpoint fra det rigtige og inkluderer 50 % og det omvendte; aldrig lige mange pladser', () => {
    for (const q of tasks(3)) {
      const where = JSON.stringify(q);
      expect(q.vacant.west, where).not.toBe(q.vacant.east);
      const mine = q.seat === 'W' ? q.vacant.west : q.vacant.east;
      expect(q.value, where).toBeCloseTo(mine / q.n, 12);
      expect(q.options, where).toHaveLength(4);
      const shown = q.options.map((o) => whole(o.value!));
      expect(new Set(shown).size, where).toBe(4);
      expect(shown, where).toContain(whole(q.value));
      expect(shown, where).toContain(50);
      expect(shown, where).toContain(100 - whole(q.value));
      for (const o of q.options.filter((x) => !x.correct)) expect(Math.abs(whole(o.value!) - whole(q.value)), where).toBeGreaterThanOrEqual(5);
    }
  });

  it('niveau 4: begge honnører hos hånden = v(v−1)/(n(n−1)); fire forskellige procenter med det rigtige, uden optælling, det omvendte og ét hos hver; mindst 2 ledige pladser hos hver', () => {
    for (const q of tasks(4)) {
      const where = JSON.stringify(q);
      const v = q.seat === 'W' ? q.vacant.west : q.vacant.east;
      expect(Math.min(q.vacant.west, q.vacant.east), where).toBeGreaterThanOrEqual(2);
      expect(q.vacant.west, where).not.toBe(q.vacant.east);
      expect(q.value, where).toBeCloseTo((v * (v - 1)) / (q.n * (q.n - 1)), 12);
      expect(q.value, where).toBeGreaterThan(0);
      const f = ledigeFacit(q);
      const shown = q.options.map((o) => whole(o.value!));
      expect(new Set(shown).size, where).toBe(4);
      expect(shown, where).toContain(whole(q.value));
      const other = q.seat === 'W' ? f.both!.east : f.both!.west;
      expect(shown, where).toContain(whole(other));
      expect(shown, where).toContain(whole(f.both!.oneEach));
      expect(shown, where).toContain(25);
    }
  });
});

describe('3. Vælg selv: brugeren vælger niveau', () => {
  it('giver fire opgaver af netop det valgte niveau, med forskellige tal, og kan genskabes', () => {
    for (const level of LEDIGE_LEVELS) {
      const four = makeVaelgSelv(level, 7);
      expect(four).toHaveLength(4);
      expect(four.every((q) => q.level === level)).toBe(true);
      expect(new Set(four.map((q) => q.sudokuSeed)).size).toBe(4);
      expect(makeVaelgSelv(level, 7)).toEqual(four);
      expect(makeVaelgSelv(level, 8)).not.toEqual(four);
    }
  });

  it('svar i Vælg selv logges i practice som Selvvalgt, uden XP, og rører ikke niveauet til dagens session', () => {
    const before = defaultFbSaved();
    let saved = before;
    for (const q of makeVaelgSelv(3, 11)) {
      const right = q.options.findIndex((o) => o.correct);
      ({ saved } = answerLedige(saved, q, right, '2026-12-11', 4000, 'selv'));
    }
    expect(saved.practice.map((p) => [p.task, p.score])).toEqual([1, 2, 3, 4].map(() => ['ledige-pladser', 1]));
    expect(saved.practice.every((p) => p.item === 'ledige:3:selv')).toBe(true);
    expect(saved.xp).toBe(before.xp);
    expect(saved.training ?? []).toEqual([]);
    expect(ledigeLevel(saved)).toBe(1);
  });
});

describe('4. Det tilpassede niveau og lagringen', () => {
  const log = (level: number, scores: number[]): PracticeEntry[] => scores.map((score) => ({ day: '2026-12-10', item: `ledige:${level}`, task: 'ledige-pladser', score, ms: 4000 }));

  it('niveauet starter på 1, går op efter tre rigtige i træk og ned efter to forkerte (mindst 1)', () => {
    const at = (entries: PracticeEntry[]): FbSaved => ({ ...defaultFbSaved(), training: entries });
    expect(ledigeLevel(defaultFbSaved())).toBe(1);
    expect(ledigeLevel(at(log(1, [1, 1])))).toBe(1);
    expect(ledigeLevel(at(log(1, [1, 1, 1])))).toBe(2);
    expect(ledigeLevel(at([...log(1, [1, 1, 1]), ...log(2, [1, 1])]))).toBe(2);
    expect(ledigeLevel(at([...log(1, [1, 1, 1]), ...log(2, [0, 0])]))).toBe(1);
    expect(ledigeLevel(at(log(1, [0, 0])))).toBe(1);
    expect(ledigeLevel(at([...log(1, [1, 1, 1]), ...log(2, [1, 1, 1]), ...log(3, [1, 1, 1])]))).toBe(4);
    expect(ledigeLevel(at([...log(1, [1, 1, 1]), ...log(2, [1, 1, 1]), ...log(3, [1, 1, 1]), ...log(4, [1, 1, 1])]))).toBe(4);
  });

  it('typen gemmes i TaskType, og gamle data uden typen indlæses uændret', () => {
    expect(TASK_TYPES).toContain('ledige-pladser');
    const entry: PracticeEntry = { day: '2026-12-10', item: 'ledige:2', task: 'ledige-pladser', score: 1, ms: 4000 };
    const withType = { ...defaultFbSaved(), practice: [entry], training: [entry] };
    const read = readFbSaved(JSON.parse(JSON.stringify(withType)));
    expect(read.problems).toEqual([]);
    expect(read.saved.practice).toEqual([entry]);
    expect(read.saved.training).toEqual([entry]);
    expect(parseFbImport(JSON.stringify(withType)).ok).toBe(true);

    const old: FbSaved & { ukendt: unknown } = {
      ...[...bank.slice(0, 3)].reduce((s, item: BankItem) => introduce(s, item, '2026-12-01'), defaultFbSaved()),
      practice: [{ day: '2026-12-02', item: `${bank[0].combination.id}:${bank[0].combination.goals[0]}`, task: 'vælg-linjen', score: 0.5, ms: 9000 }],
      training: [{ day: '2026-12-03', item: 'split:5:3-2', task: 'splitprocenter', score: 1, ms: 7000 }],
      lastExport: '2026-12-03',
      streak: { current: 3, best: 5, lastDay: '2026-12-03' },
      xp: 120,
      sessions: [{ day: '2026-12-03', ms: 300_000, correct: 4.5, total: 6, xp: 40 }],
      ukendt: { bevares: true },
    };
    const again = readFbSaved(JSON.parse(JSON.stringify(old)));
    expect(again.problems).toEqual([]);
    expect(again.saved).toEqual(old);
  });
});

function introduceAll(saved: FbSaved, items: BankItem[], day: string): FbSaved {
  return items.reduce((s, item) => introduce(s, item, day), saved);
}

/** Kører en hel session med 5 s pr. opgave; Ledige pladser besvares rigtigt, de andre med et tomt svar. */
function runSession(saved: FbSaved, start: number, seed: number) {
  let s = startFbSession(saved, bank, start, seed);
  const found: { phase: FbPhase; task: FbTask & { type: 'ledige-pladser' } }[] = [];
  let t = start;
  for (let i = 0; i < 400; i++) {
    s = nextFbStep(s, saved, bank, t);
    const step = s.step!;
    if (step.kind === 'status') return { saved: finishFbSession(s, saved, t), found };
    if (step.kind === 'intro') {
      ({ session: s, saved } = introduceFb(s, saved, bank, step.combination, t));
      continue;
    }
    let answer: Omit<FbAnswer, 'ms'> = {};
    const task = step.task;
    if (task.type === 'ledige-pladser') {
      found.push({ phase: step.phase, task });
      answer = { choice: task.ledige.options.findIndex((o) => o.correct) };
    }
    ({ session: s, saved } = answerFb(s, saved, answer, t + 3000));
    t += 5000;
  }
  throw new Error('Sessionen sluttede ikke');
}

describe('5. Sessionen og statistikken', () => {
  it('typen trækkes kun efter 4 introducerede kombinationer, aldrig i lynrunden, og højst to af samme type i træk', () => {
    const four = introduceAll(defaultFbSaved(), bank.slice(0, 4), '2026-12-10');
    const hits: { phase: FbPhase; task: FbTask & { type: 'ledige-pladser' } }[] = [];
    for (let seed = 1; seed <= 30; seed++) hits.push(...runSession(four, T0, seed).found);
    expect(hits.length, 'typen kommer aldrig i sessionen').toBeGreaterThan(0);
    for (const h of hits) {
      expect(h.phase).not.toBe('lynrunde');
      expect(h.task.item).toBe(`ledige:${h.task.ledige.level}`);
    }
    const fresh: typeof hits = [];
    for (let seed = 1; seed <= 12; seed++) fresh.push(...runSession(defaultFbSaved(), T0, seed).found);
    expect(fresh).toHaveLength(0);
  }, 120_000);

  it('svaret logges i training med typen og indgår i statistikken; niveauet i sessionen er det tilpassede', () => {
    const four = introduceAll(defaultFbSaved(), bank.slice(0, 4), '2026-12-10');
    let hit: ReturnType<typeof runSession> | undefined;
    for (let seed = 1; seed <= 30 && !hit?.found.length; seed++) hit = runSession(four, T0, seed);
    expect(hit!.found.length).toBeGreaterThan(0);
    expect(hit!.found[0].task.ledige.level).toBe(1);
    const entries = hit!.saved.training!.filter((e) => e.task === 'ledige-pladser');
    expect(entries.length).toBe(hit!.found.length);
    expect(entries.every((e) => e.score === 1 && /^ledige:1$/.test(e.item))).toBe(true);
    const row = taskStats(hit!.saved, '2026-12-11').find((r) => r.key === 'ledige-pladser');
    expect(row?.all).toEqual({ answers: entries.length, score: entries.length });

    const next = runSession({ ...hit!.saved, training: [...entries, ...entries, ...entries].slice(0, 3) }, T0 + DAY, 5);
    for (const f of next.found) expect(f.task.ledige.level).toBeGreaterThanOrEqual(2);
  }, 120_000);
});
