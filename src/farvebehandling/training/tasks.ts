import { binomial } from '../../domain/combinatorics';
import type { Outcome } from '../../engine/leitner';
import { shuffle, type Rng } from '../../engine/rng';
import { makeSudoku } from '../../modes/sudoku/task';
import { bandFields, linesForGoal, NEAR_BEST, pairsLines, type BandField, type BankItem, type LineView } from '../analysis';
import { guessInterval } from '../model/guess';
import type { Vacant } from '../model/layouts';
import { plausible, type WhatNowSituation } from '../model/whatnow';
import { followsBestLine, type PlayState } from '../play/play';
import type { TaskType } from '../storage';
import { LEDIGE_LEVELS, makeLedigeTask, type LedigeQuestion } from './ledige';
import { makeSplitTask, splitCounts, type SplitLevel, type SplitQuestion } from './split';

export {
  answerLedige,
  ledigeFacit,
  ledigeLevel,
  LEDIGE_LEVELS,
  makeLedigeTask,
  makeVaelgSelv,
  type LedigeLevel,
  type LedigeOption,
  type LedigeQuestion,
} from './ledige';

export {
  makeSplitCardTask,
  makeSplitTask,
  nextSplitCard,
  SPLIT_CARDS,
  SPLIT_COUNTS,
  splitRows,
  type SplitLevel,
  type SplitOption,
  type SplitQuestion,
  type SplitRow,
} from './split';

/**
 * Opgavetyperne i Træning og Selvvalgt (SPEC-farvebehandling.md). Et emne er en kombination × et mål.
 */

export interface TaskBase {
  /** Emnet: `${kombination}:${mål}`. */
  item: string;
  bank: BankItem;
  goal: number;
}

/** En linje som svarmulighed. `correct` = den bedste eller inden for 0,5 procentpoint af den. */
export interface LineOption {
  line: LineView;
  value: number;
  correct: boolean;
}

export type FbTask =
  | (TaskBase & { type: 'vælg-linjen'; options: LineOption[] })
  | (TaskBase & { type: 'chancen'; line: LineOption })
  | (TaskBase & { type: 'linje-mod-linje'; options: [LineOption, LineOption] })
  | (TaskBase & { type: 'nyt-mål'; previousGoal: number; options: LineOption[] })
  | (TaskBase & { type: 'hvad-nu'; situation: WhatNowSituation; options: LineOption[] })
  /** Spil den selv: kortene gives ud fra `seed`, og modspillet er normalt. */
  | (TaskBase & { type: 'spil-selv'; seed: number })
  | (TaskBase & { type: 'find-hullet'; line: LineOption; fields: BandField[] })
  | (TaskBase & { type: 'optælling'; vacant: Vacant; shown: Counting; options: LineOption[] })
  /** Hold eller par: målets bedste linje og linjen med flest stik i gennemsnit; hvilken spilles hvor? */
  | (TaskBase & { type: 'hold-eller-par'; options: [PairsOption, PairsOption] })
  /**
   * Splitprocenter (SPEC-splitprocenter.md): `item` er kortet i bunken (`split.card`), og `bank` og `goal` er
   * kombinationen, opgaven stilles ved.
   */
  | (TaskBase & { type: 'splitprocenter'; split: SplitQuestion })
  /** Ledige pladser (SPEC-ledige-pladser.md): `item` er `ledige:<niveau>`, `bank` og `goal` er kun en kombination at stille den ved. */
  | (TaskBase & { type: 'ledige-pladser'; ledige: LedigeQuestion });

/** En opgavetype med linjer (alle undtagen Splitprocenter og Ledige pladser). */
export type LineTask = Exclude<FbTask, { type: 'splitprocenter' | 'ledige-pladser' }>;

/** En linje i Hold eller par: `value` er chancen for målet; `correct` = den bedste i holdkamp. */
export interface PairsOption extends LineOption {
  /** Stik i gennemsnit. */
  tricks: number;
  bestFor: 'hold' | 'par';
}

/** Optællingen fra 13-sudokuen: Vests og Østs længder i de tre andre farver (♠ ♥ ♦ ♣ = 0–3). */
export interface Counting {
  suits: number[];
  west: number[];
  east: number[];
}

export interface FbAnswer {
  /** Indeks i opgavens linjer. */
  line?: number;
  /** Gætteinterval (0–3). */
  guess?: number;
  /** Den valgte sidning (feltets id). */
  field?: string;
  /** Spil den selv: spillet, som det endte. */
  play?: PlayState;
  /** Hold eller par: den valgte linje (indeks) i holdkamp og i parturnering. */
  forms?: { hold: number; par: number };
  /** Splitprocenter og Ledige pladser: indekset i `split.options` eller `ledige.options`. */
  choice?: number;
  ms: number;
}

export interface Graded {
  /** 1 = rigtigt, 0,5 = halvt (rigtig linje, forkert interval), 0 = forkert. */
  score: 0 | 0.5 | 1;
  lineCorrect: boolean | null;
  guessCorrect: boolean | null;
  fast: boolean;
}

/** "Vælg linjen" viser 2–4 linjer: den bedste og op til tre, der er dårligere. */
export const MAX_OPTIONS = 4;

export const itemKey = (id: string, goal: number) => `${id}:${goal}`;

function options(lines: readonly LineView[], value: (l: LineView) => number = (l) => l.value): LineOption[] {
  const best = Math.max(...lines.map(value));
  return lines
    .map((line) => ({ line, value: value(line), correct: best - value(line) <= NEAR_BEST }))
    .sort((a, b) => b.value - a.value);
}

/** Den bedste linje og op til tre forkerte; ligeværdige linjer udelades, så der kun er ét rigtigt svar. */
function choice(opts: readonly LineOption[]): LineOption[] {
  return [opts[0], ...opts.filter((o) => !o.correct).slice(0, MAX_OPTIONS - 1)];
}

/** Kan opgavetypen stilles for emnet? */
export function possibleTypes(bank: BankItem, goal: number): TaskType[] {
  const lines = linesForGoal(bank, goal);
  if (!lines.length) return [];
  const opts = options(lines);
  const types: TaskType[] = ['chancen'];
  const wrong = opts.some((o) => !o.correct);
  if (wrong) types.push('vælg-linjen', 'linje-mod-linje', 'optælling', 'spil-selv');
  if (wrong && bank.combination.goals.length > 1) types.push('nyt-mål');
  if (bank.whatNow[String(goal)]?.length) types.push('hvad-nu');
  // Find hullet: én sidning, hvor linjen taber, mod mindst to, hvor den vinder.
  const fields = bandFields(bank, lines);
  if (fields.some((f) => f.outcomes[0] === 0) && fields.filter((f) => f.outcomes[0] > 0).length >= 2) types.push('find-hullet');
  if (pairsLines(bank, goal)) types.push('hold-eller-par');
  // Splitprocenter kan stilles ved alle emner; motoren vælger den aldrig (ingen vægt i session.ts).
  types.push('splitprocenter', 'ledige-pladser');
  return types;
}

/** En Splitprocenter-opgave ved kombinationen og målet. */
export function splitTask(split: SplitQuestion, bank: BankItem, goal: number): FbTask {
  return { type: 'splitprocenter', item: split.card, bank, goal, split };
}

/** En Ledige pladser-opgave ved kombinationen og målet. */
export function ledigeTask(ledige: LedigeQuestion, bank: BankItem, goal: number): FbTask {
  return { type: 'ledige-pladser', item: `ledige:${ledige.level}`, bank, goal, ledige };
}

const sameLine = (a: LineView | undefined, b: LineView | undefined) =>
  !!a && !!b && a.lead.hand === b.lead.hand && a.lead.high === b.lead.high && a.lead.steps.join(' ') === b.lead.steps.join(' ');

export function makeTask(type: TaskType, bank: BankItem, goal: number, rng: Rng): FbTask {
  const base = { item: itemKey(bank.combination.id, goal), bank, goal };
  const lines = linesForGoal(bank, goal);
  const opts = options(lines);
  switch (type) {
    case 'vælg-linjen':
      return { ...base, type, options: shuffle(choice(opts), rng) };
    case 'chancen':
      return { ...base, type, line: opts[0] };
    case 'linje-mod-linje': {
      const wrong = opts.filter((o) => !o.correct);
      const pair: [LineOption, LineOption] = [opts[0], wrong[rng.int(wrong.length)]];
      return { ...base, type, options: rng.next() < 0.5 ? pair : [pair[1], pair[0]] };
    }
    case 'nyt-mål': {
      // Helst et mål, hvor den bedste linje er en anden: så skifter linjen med målet.
      const others = bank.combination.goals.filter((g) => g !== goal);
      const differs = others.filter((g) => !sameLine(linesForGoal(bank, g)[0], lines[0]));
      const pool = differs.length ? differs : others;
      return { ...base, type, previousGoal: pool[rng.int(pool.length)], options: shuffle(choice(opts), rng) };
    }
    case 'find-hullet': {
      const fields = bandFields(bank, lines);
      const failing = fields.filter((f) => f.outcomes[0] === 0).sort((a, b) => b.probability - a.probability);
      const passing = fields.filter((f) => f.outcomes[0] > 0).sort((a, b) => b.probability - a.probability);
      return { ...base, type, line: opts[0], fields: shuffle([failing[0], ...passing.slice(0, 3)], rng) };
    }
    case 'optælling':
      return countingTask(base, bank, lines, rng) ?? makeTask('vælg-linjen', bank, goal, rng);
    case 'spil-selv':
      return { ...base, type, seed: rng.uint32() };
    case 'hold-eller-par': {
      const [hold, par] = pairsLines(bank, goal) ?? [];
      if (!hold || !par) return makeTask('vælg-linjen', bank, goal, rng);
      const option = (p: typeof hold): PairsOption => ({ line: p.line, value: p.chance, correct: p.bestFor === 'hold', tricks: p.tricks, bestFor: p.bestFor });
      const pair: [PairsOption, PairsOption] = [option(hold), option(par)];
      return { ...base, type, options: rng.next() < 0.5 ? pair : [pair[1], pair[0]] };
    }
    case 'hvad-nu': {
      const situations = bank.whatNow[String(goal)] ?? [];
      const situation = situations[rng.int(situations.length)];
      return { ...base, type, situation, options: shuffle(whatNowOptions(situation), rng) };
    }
    case 'splitprocenter': {
      // Et tilfældigt niveau, med kombinationens antal kort ude, når niveauet kan stille det.
      const level = (1 + rng.int(4)) as SplitLevel;
      const out = 13 - bank.north.length - bank.south.length;
      const n = splitCounts(level).includes(out) ? out : undefined;
      return splitTask(makeSplitTask(level, rng, n), bank, goal);
    }
    case 'ledige-pladser': {
      const level = LEDIGE_LEVELS[rng.int(LEDIGE_LEVELS.length)];
      return ledigeTask(makeLedigeTask(level, rng), bank, goal);
    }
    default:
      throw new Error(`Opgavetypen ${type} er ikke bygget endnu`);
  }
}

/** Hvad nu?: fortsættelserne som linjer, den bedste og op til tre rimelige, der er mere end 0,5 procentpoint dårligere. */
export function whatNowOptions(situation: WhatNowSituation): LineOption[] {
  const best = situation.options[0].value;
  const all = situation.options.map((o) => ({
    line: {
      letter: '',
      lead: { hand: o.hand, high: o.high, low: o.low, value: o.value, exact: '', upper: o.value, certified: o.certified, layouts: o.layouts, steps: o.steps, line: [] },
      value: o.value,
      best: false,
      nearBest: false,
      mixed: !o.certified,
    },
    value: o.value,
    correct: best - o.value <= NEAR_BEST,
    plausible: plausible(o, best),
  }));
  return [all[0], ...all.filter((o) => !o.correct && o.plausible).slice(0, MAX_OPTIONS - 1)].map(({ plausible: _, ...o }) => o);
}

/**
 * Med optælling: en ny 13-sudoku fra generatoren, hvor Nord og Syd har lige så mange kort i én farve som
 * kombinationen. Vests og Østs længder i de tre andre farver giver de ledige pladser, og chancerne regnes om.
 * Dagens sudoku og fordelingssporets data røres ikke.
 */
function countingTask(base: TaskBase, bank: BankItem, lines: readonly LineView[], rng: Rng): FbTask | null {
  const total = bank.north.length + bank.south.length;
  for (let attempt = 0; attempt < 200; attempt++) {
    const sudoku = makeSudoku(rng.uint32());
    const suit = [0, 1, 2, 3].find((s) => sudoku.lengths.N[s] + sudoku.lengths.S[s] === total);
    if (suit === undefined) continue;
    const suits = [0, 1, 2, 3].filter((s) => s !== suit);
    const west = suits.map((s) => sudoku.lengths.W[s]);
    const east = suits.map((s) => sudoku.lengths.E[s]);
    const vacant = { west: 13 - west.reduce((a, b) => a + b, 0), east: 13 - east.reduce((a, b) => a + b, 0) };
    const weights = vacantWeights(bank, vacant);
    const opts = options(lines, (l) => l.lead.layouts.reduce((s, o, L) => s + o * weights[L], 0));
    if (!opts.some((o) => !o.correct)) continue;
    return { ...base, type: 'optælling', vacant, shown: { suits, west, east }, options: shuffle(choice(opts), rng) };
  }
  return null;
}

/** Sidningernes chance med ledige pladser: C(U − n, v_V − k) · ∏ C(hul, w) / C(U, v_V). */
export function vacantWeights(bank: BankItem, vacant: Vacant): number[] {
  const { gaps, layouts } = bank.solution;
  const n = gaps.reduce((a, g) => a + g.size, 0);
  const u = vacant.west + vacant.east;
  const den = binomial(u, vacant.west);
  return layouts.map((l) => {
    const k = l.west.reduce((a, b) => a + b, 0);
    let num = binomial(u - n, vacant.west - k);
    l.west.forEach((w, g) => (num *= binomial(gaps[g].size, w)));
    return Number(num) / Number(den);
  });
}

/**
 * Pointtabellen: rigtig linje og rigtigt interval = rigtigt; rigtig linje og forkert interval = halvt;
 * forkert linje = forkert. Opgaver uden gæt eller uden linje bedømmes på det ene. I Selvvalgt kan gættet
 * udelades (`optionalGuess`); så bedømmes linjen alene.
 */
export function grade(task: FbTask, answer: FbAnswer, fastMs: number, { optionalGuess = false } = {}): Graded {
  const fast = answer.ms < fastMs;
  const intervalOf = (o: LineOption) => guessInterval(100 * o.value);
  switch (task.type) {
    case 'vælg-linjen':
    case 'nyt-mål':
    case 'hvad-nu':
    case 'optælling': {
      const chosen = task.options[answer.line ?? -1];
      const lineCorrect = !!chosen?.correct;
      if (optionalGuess && answer.guess === undefined) {
        return { score: lineCorrect ? 1 : 0, lineCorrect, guessCorrect: null, fast };
      }
      const guessCorrect = chosen ? answer.guess === intervalOf(chosen) : false;
      return { score: lineCorrect ? (guessCorrect ? 1 : 0.5) : 0, lineCorrect, guessCorrect: lineCorrect ? guessCorrect : null, fast };
    }
    case 'chancen': {
      const guessCorrect = answer.guess === intervalOf(task.line);
      return { score: guessCorrect ? 1 : 0, lineCorrect: null, guessCorrect, fast };
    }
    case 'linje-mod-linje': {
      const lineCorrect = !!task.options[answer.line ?? -1]?.correct;
      return { score: lineCorrect ? 1 : 0, lineCorrect, guessCorrect: null, fast };
    }
    case 'find-hullet': {
      const field = task.fields.find((f) => f.id === answer.field);
      const lineCorrect = field ? field.outcomes[0] === 0 : false;
      return { score: lineCorrect ? 1 : 0, lineCorrect, guessCorrect: null, fast };
    }
    case 'hold-eller-par': {
      // Begge valg skal være rigtige: holdkampens linje og parturneringens linje er forskellige.
      const hold = task.options[answer.forms?.hold ?? -1]?.bestFor === 'hold';
      const par = task.options[answer.forms?.par ?? -1]?.bestFor === 'par';
      return { score: hold && par ? 1 : 0, lineCorrect: hold && par, guessCorrect: null, fast };
    }
    case 'spil-selv': {
      // Beslutningen bedømmes, ikke resultatet: fulgte spillet en af de bedste linjer?
      const lineCorrect = !!answer.play && followsBestLine(task.bank, task.goal, answer.play);
      return { score: lineCorrect ? 1 : 0, lineCorrect, guessCorrect: null, fast };
    }
    case 'splitprocenter': {
      const lineCorrect = !!task.split.options[answer.choice ?? -1]?.correct;
      return { score: lineCorrect ? 1 : 0, lineCorrect, guessCorrect: null, fast };
    }
    case 'ledige-pladser': {
      const lineCorrect = !!task.ledige.options[answer.choice ?? -1]?.correct;
      return { score: lineCorrect ? 1 : 0, lineCorrect, guessCorrect: null, fast };
    }
  }
}

/** Leitner: rigtigt og hurtigt = én kasse op; rigtigt men langsomt eller halvt = bliver stående; forkert = kasse 1. */
export function outcomeOf(g: Graded): Outcome {
  if (g.score === 0) return 'wrong';
  return g.score === 1 && g.fast ? 'fast' : 'slow';
}

/** Den linje i opgaven, der er bedst (til facit). */
export function bestOption(task: LineTask): LineOption {
  switch (task.type) {
    case 'chancen':
    case 'find-hullet':
      return task.line;
    case 'spil-selv': {
      const best = linesForGoal(task.bank, task.goal)[0];
      return { line: best, value: best.value, correct: true };
    }
    default:
      return [...task.options].sort((a, b) => b.value - a.value)[0];
  }
}
