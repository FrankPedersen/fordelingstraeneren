import { hcpOf } from '../../system/interpreter';
import type { Exercise, HandTask, Method, MethodCount } from '../model/generator';
import { openCount, type AabningSvar, type OpenCount } from '../model/aabning';
import { makkerFacit, type MakkerFacit, type MakkerSvar } from '../model/makker';
import { ddFacit, type DdFacit } from '../model/ddfacit';
import { compareMethods, pairP } from '../model/generator';
import {
  NORMAL_LIMITS,
  normalChance,
  normalContract,
  normalPoints,
  normalRightDecisions,
  type NormalBreakdown,
  type NormalChance,
} from '../model/normalmodel';
import {
  chances,
  contractFor,
  controlsOf,
  expectedTricks,
  fitLength,
  formLimits,
  gameChance,
  partnerNeeds,
  pOf,
  rightDecisions,
  shortcut,
  stoppedSuits,
  strainFor,
  trumpGain,
  zarPoints,
  LIMITS,
  type Chances,
  type Controls,
  type Limits,
  type Decision,
  type Form,
  type PBreakdown,
  type Shortcut,
  type Strain,
} from '../model/pmodel';

/**
 * Facit og scoring (SPEC-haandevaluering.md, Session, scoring og data): rigtigt 10 XP, rigtigt over tidsgrænsen 5 XP,
 * forkert 0. Tidsgrænserne er 8 s for honnørpoint og 20 s for de øvrige. Facit regnes altid af modellen.
 */

/** Opgave 3: hvilke led gælder? */
export type Terms = 'honors' | 'distribution' | 'notrump';

export type HandAnswer =
  /** Opgave 1, 2, 5 og 7: et tal i kvarte point. */
  | { exercise: 'honors' | 'distribution' | 'partner' | 'wasted'; points: number }
  | { exercise: 'add'; terms: Terms }
  | { exercise: 'decision'; decision: Decision }
  | { exercise: 'strain'; strain: Strain }
  | { exercise: 'compare'; method: Method }
  | { exercise: 'form'; decision: Decision }
  | { exercise: 'invite'; call: MakkerSvar }
  | { exercise: 'open'; call: AabningSvar };

/** Niveaubeslutningens facit; opgave 9 har også turneringsformen. */
interface DecisionFacit {
  P: number;
  you: PBreakdown;
  partner: PBreakdown;
  tricks: number;
  chances: Chances;
  controls: Controls;
  contract: Decision;
  /** De rigtige svar: modellens valg og nabovalget inden for ½ point af en grænse. */
  right: Decision[];
}

/** Facit med P-modellen; uændret af modelvalget (SPEC-modelvalg.md, accepttest 6). */
export type PFacit =
  | { exercise: 'honors'; points: number; shortcut: Shortcut }
  | { exercise: 'distribution' | 'wasted'; points: number; you: PBreakdown }
  | { exercise: 'partner'; you: number; points: number }
  | { exercise: 'add'; terms: Terms }
  | ({ exercise: 'decision' } & DecisionFacit)
  | ({
      exercise: 'form';
      form: Form;
      /** Formens udgangsgrænse og chancen for 4M, den svarer til. */
      gameLimit: number;
      gameChance: number;
    } & DecisionFacit)
  | {
      exercise: 'compare';
      hcp: MethodCount;
      zar: MethodCount;
      /** Zars point for længde (a + b og a − d) og kontroller, summeret over begge hænder. */
      zarLength: number;
      zarControls: number;
      P: number;
      you: PBreakdown;
      partner: PBreakdown;
      tricks: number;
      decision: Decision;
      right: Method;
      /** Facit fra dobbeltdummy, når opgaven er en fordeling fra puljen (G1); ellers udeladt. */
      dd?: DdFacit;
    }
  | {
      exercise: 'strain';
      strain: Strain;
      /** De stoppede farver (0–3). */
      stopped: number[];
      /** Antal trumf og hvor mange stik farvekontrakten giver mere end sans; null uden major-fit. */
      trumps: number | null;
      gain: number | null;
    };

/**
 * Facit med den normale model (SPEC-modelvalg.md, Opgaverne med den normale model): hp, plus bordets støttepoint, når
 * det har mindst 3 trumf. Opgave 3, 6 og 8 har P-modellens facit (sansmodellen, "Fit først" og hp, Zar og P), og opgave
 * 7 og 9 trækkes ikke med den normale model.
 */
export type NormalFacit =
  | { exercise: 'honors'; model: 'normal'; points: number }
  /** Opgave 2: dine point, din del af parrets point. */
  | { exercise: 'distribution'; model: 'normal'; points: number; count: NormalBreakdown }
  /** Opgave 5: dine point og makkers krav, 25 − dine point. */
  | { exercise: 'partner'; model: 'normal'; you: number; points: number; count: NormalBreakdown }
  | {
      exercise: 'decision';
      model: 'normal';
      /** Parrets point. */
      points: number;
      count: NormalBreakdown;
      controls: Controls;
      contract: Decision;
      /** De rigtige svar: kontrakten og, præcis én værdi under en grænse, også valget på grænsen. */
      right: Decision[];
      /** Chancen for kontrakten fra tabellerne pr. værdi; ingen ved storeslem. */
      chance: NormalChance | null;
      /** Facit fra dobbeltdummy, når opgaven er en fordeling fra puljen (G1); ellers null. */
      dd: DdFacit | null;
    }
  /** Opgave 10: frekvensen over de fordelinger, der passer til makkers meldinger (G2). */
  | { exercise: 'invite'; model: 'normal'; makker: MakkerFacit }
  /** Opgave 11: 20-reglen (SPEC-20-reglen.md). */
  | { exercise: 'open'; model: 'normal'; count: OpenCount; right: AabningSvar };

export type Facit = PFacit | NormalFacit;

export function facitOf(task: HandTask): Facit {
  return task.model === 'normal' ? normalFacitOf(task) : pFacitOf(task);
}

function normalFacitOf(task: HandTask): Facit {
  const { S, N } = task.hands;
  switch (task.exercise) {
    case 'honors':
      return { exercise: 'honors', model: 'normal', points: hcpOf(S) };
    case 'distribution': {
      const count = normalPoints(N, S, task.trump);
      return { exercise: 'distribution', model: 'normal', points: count.you, count };
    }
    case 'partner': {
      const count = normalPoints(N, S, task.trump);
      return { exercise: 'partner', model: 'normal', you: count.you, points: NORMAL_LIMITS.game - count.you, count };
    }
    case 'decision': {
      const count = normalPoints(N, S, task.trump);
      const controls = controlsOf(S, N, task.trump);
      const contract = normalContract(count.total, controls);
      const chance = contract === 'grand' ? null : normalChance(count.total, contract === 'partscore' ? 'game' : contract);
      const dd = ddFacit(task);
      return { exercise: 'decision', model: 'normal', points: count.total, count, controls, contract, right: dd ? dd.right : normalRightDecisions(count.total, controls), chance, dd };
    }
    case 'invite':
      return { exercise: 'invite', model: 'normal', makker: makkerFacit(task) };
    case 'open': {
      const count = openCount(S);
      return { exercise: 'open', model: 'normal', count, right: count.open ? 'open' : 'pass' };
    }
    case 'wasted':
    case 'form':
      throw new Error(`Opgave ${task.exercise} trækkes ikke med den normale model`);
    default:
      return pFacitOf(task);
  }
}

function pFacitOf(task: HandTask): PFacit {
  const { S, N } = task.hands;
  switch (task.exercise) {
    case 'invite':
      throw new Error('Opgave 10 findes kun med den normale model');
    case 'open':
      throw new Error('Opgave 11 findes kun med den normale model');
    case 'honors': {
      const s = shortcut(S);
      return { exercise: 'honors', points: s.total, shortcut: s };
    }
    case 'distribution': {
      const you = pOf(S, { trump: task.trump });
      return { exercise: 'distribution', points: you.p, you };
    }
    case 'wasted': {
      const you = pOf(S, { trump: task.trump, partnerShort: [task.short] });
      return { exercise: 'wasted', points: you.p, you };
    }
    case 'partner': {
      const you = pOf(S, { trump: task.trump }).p;
      return { exercise: 'partner', you, points: partnerNeeds(you) };
    }
    case 'add':
      return { exercise: 'add', terms: task.scenario === 'no-fit' ? 'honors' : task.scenario === 'fit' ? 'distribution' : 'notrump' };
    case 'decision':
      return { exercise: 'decision', ...decisionFacit(task.hands, task.trump) };
    case 'form': {
      const limits = formLimits(task.form);
      return {
        exercise: 'form',
        form: task.form,
        gameLimit: limits.game,
        gameChance: gameChance(task.form),
        ...decisionFacit(task.hands, task.trump, limits),
      };
    }
    case 'compare': {
      const m = compareMethods(task.hands, task.trump);
      const dd = ddFacit(task);
      // Fra puljen er den rigtige metode den, der rammer dobbeltdummy-kontrakten; ellers P-modellens beslutning.
      const right: Method | null = dd ? (m.hcp.decision === dd.kontrakt ? 'hcp' : 'zar') : m.right;
      if (right === null) throw new Error(`Opgave 8 uden facit (seed ${task.seed})`);
      const zar = [zarPoints(S), zarPoints(N)];
      return {
        exercise: 'compare',
        hcp: m.hcp,
        zar: m.zar,
        zarLength: zar.reduce((a, z) => a + z.long + z.spread, 0),
        zarControls: zar.reduce((a, z) => a + z.controls, 0),
        P: m.P,
        you: pOf(S, { trump: task.trump }),
        partner: pOf(N, { trump: task.trump }),
        tricks: expectedTricks(m.P),
        decision: dd ? dd.kontrakt : m.decision,
        right,
        ...(dd ? { dd } : {}),
      };
    }
    case 'strain': {
      const strain = strainFor(S, N);
      if (strain === null) throw new Error(`Opgave 6 uden facit (seed ${task.seed})`);
      const trumps = task.trump === null ? null : fitLength(S, N, task.trump);
      return { exercise: 'strain', strain, stopped: stoppedSuits(S, N), trumps, gain: trumps === null ? null : trumpGain(trumps) };
    }
  }
}

/** Niveaubeslutningen for parret med fitten efter grænserne (opgave 4 med de faste, opgave 9 med formens). */
function decisionFacit(hands: HandTask['hands'], trump: number, limits: Limits = LIMITS): DecisionFacit {
  const P = pairP(hands, trump);
  const controls = controlsOf(hands.S, hands.N, trump);
  return {
    P,
    you: pOf(hands.S, { trump }),
    partner: pOf(hands.N, { trump }),
    tricks: expectedTricks(P),
    chances: chances(P),
    controls,
    contract: contractFor(P, controls, limits),
    right: rightDecisions(P, controls, limits),
  };
}

export function isRight(task: HandTask, answer: HandAnswer): boolean {
  const facit = facitOf(task);
  if (facit.exercise !== answer.exercise) throw new Error('Svaret passer ikke til opgaven');
  switch (facit.exercise) {
    case 'honors':
    case 'distribution':
    case 'wasted':
    case 'partner':
      return (answer as { points: number }).points === facit.points;
    case 'add':
      return (answer as { terms: Terms }).terms === facit.terms;
    case 'decision':
    case 'form':
      return facit.right.includes((answer as { decision: Decision }).decision);
    case 'compare':
      return (answer as { method: Method }).method === facit.right;
    case 'strain':
      return (answer as { strain: Strain }).strain === facit.strain;
    case 'invite':
      return (answer as { call: MakkerSvar }).call === facit.makker.right;
    case 'open':
      return (answer as { call: AabningSvar }).call === facit.right;
  }
}

/** Tidsgrænserne: 8 s for honnørpoint og 20 s for de øvrige. */
export const TIME_LIMIT_MS = { honors: 8_000, other: 20_000 } as const;

export const timeLimit = (exercise: Exercise): number => (exercise === 'honors' ? TIME_LIMIT_MS.honors : TIME_LIMIT_MS.other);

export const XP = { right: 10, slow: 5, wrong: 0 } as const;

export interface Graded {
  right: boolean;
  /** 1 eller 0. */
  score: number;
  inTime: boolean;
  xp: number;
}

export function grade(task: HandTask, answer: HandAnswer, ms: number): Graded {
  const right = isRight(task, answer);
  const inTime = ms <= timeLimit(task.exercise);
  return { right, score: right ? 1 : 0, inTime, xp: right ? (inTime ? XP.right : XP.slow) : XP.wrong };
}
