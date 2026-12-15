import { suitLengths, type Card } from '../../domain/cards';
import { dealWith, type Hands } from '../../domain/dealer';
import { patternOf } from '../../domain/patterns';
import { mulberry32, type Rng } from '../../engine/rng';
import { chooseCall, hcpOf } from '../../system/interpreter';
import { makeDdTask } from './ddfacit';
import { makeOpenTask } from './aabning';
import { makeInviteTask } from './makker';
import { NORMAL_LIMITS, normalPoints, type Model } from './normalmodel';
import {
  contractFor,
  gameThreshold,
  LIMITS,
  majorFit,
  P_MODEL,
  P_RANGE,
  pOf,
  rightDecisions,
  stoppedSuits,
  zarPoints,
  type Decision,
  type Form,
  type Limits,
} from './pmodel';

export { P_RANGE };
export type { Model };

/**
 * Generatoren (SPEC-haandevaluering.md, Generator): fordelinger fra motorens kortgiver med en seedbar PRNG. Du er Syd,
 * makker er Nord, og begge hænder er synlige i første version. Øvelserne viser ingen hyppigheder, så fordelingerne må
 * udvælges. Facit regnes af modellen (`training/scoring.ts`), aldrig her. Samme seed og øvelse giver samme opgave.
 */

/** Opgave 1–9 i specens rækkefølge. */
export type Exercise =
  | 'honors'
  | 'distribution'
  | 'add'
  | 'decision'
  | 'partner'
  | 'strain'
  | 'wasted'
  | 'compare'
  | 'form'
  | 'invite'
  | 'open';

export const EXERCISES: readonly Exercise[] = [
  'honors',
  'distribution',
  'add',
  'decision',
  'partner',
  'strain',
  'wasted',
  'compare',
  'form',
];

/** Alle ni opgaver laves af generatoren (opgave 8 og 9 fra leverancetrin 4). */
export const GENERATED: readonly Exercise[] = EXERCISES;

/** Alle opgaver, også opgave 10 (G2), der kun er med den normale model og derfor ikke står i `EXERCISES` (P er uændret). */
export const ALL_EXERCISES: readonly Exercise[] = [...EXERCISES, 'invite', 'open'];

export type Level = 1 | 2 | 3 | 4 | 5;

/** Niveauerne (SPEC, Øvelser og niveauer). Niveau 5 har opgave 9 og blandede opgaver fra alle niveauer. */
export const LEVEL_EXERCISES: Record<Level, readonly Exercise[]> = {
  1: ['honors', 'partner'],
  2: ['distribution', 'add'],
  3: ['decision', 'wasted'],
  4: ['strain', 'compare'],
  5: EXERCISES,
};

/**
 * Med den normale model trækkes opgave 7 (Spildte værdier) og 9 (Turneringsform) aldrig (SPEC-modelvalg.md): niveau 3
 * er kun opgave 4, og niveau 5 kun blandede opgaver.
 */
export const NORMAL_EXERCISES: readonly Exercise[] = EXERCISES.filter((e) => e !== 'wasted' && e !== 'form');

/** De øvelser, niveauet giver nu med modellen (uden model: P-modellen). */
export function exercisesFor(level: Level, model: Model = 'p'): Exercise[] {
  const all = LEVEL_EXERCISES[level].filter((e) => GENERATED.includes(e));
  if (model === 'p') return all;
  // Opgave 10 (makkers styrke fra meldingerne) er med den normale model fra niveau 4.
  // Opgave 11 (20-reglen) er med den normale model på niveau 2.
  return [
    ...all.filter((e) => NORMAL_EXERCISES.includes(e)),
    ...(level >= 4 ? (['invite'] as const) : []),
    ...(level === 2 ? (['open'] as const) : []),
  ];
}

interface Base {
  seed: number;
  /** Alle fire hænder fra kortgiveren; Syd er dig, Nord er makker. */
  hands: Hands;
  /**
   * Opgaven er lavet med den normale model (SPEC-modelvalg.md). Uden feltet er den lavet med P-modellen, så P's opgaver
   * og gemte seeds er de samme som før modelvalget.
   */
  model?: 'normal';
  /** Nøglen i `content/dd-pulje.json`, når opgaven er en fordeling fra puljen (G1); uden feltet kommer den fra kortgiveren. */
  pool?: string;
}

/** Opgave 1: hvor mange honnørpoint har du? */
export interface HonorsTask extends Base {
  exercise: 'honors';
}

/** Opgave 2: fitten er bekræftet; hvad er din p nu? */
export interface DistributionTask extends Base {
  exercise: 'distribution';
  /** Fittets farve: 0 = ♠, 1 = ♥. */
  trump: number;
}

/**
 * Opgave 3: makker har åbnet; hvilke led gælder?
 * - `no-fit`: makker åbner i farve, og der er ingen kendt major-fit (kun honnørpoint);
 * - `fit`: makker åbner 1♥ eller 1♠, og du har mindst 3 kort i farven (honnørpoint + fordeling);
 * - `notrump`: makker åbner 1NT, og du er balanceret uden firekortsmajor (sansmodellen).
 */
export type AddScenario = 'no-fit' | 'fit' | 'notrump';

export interface AddTask extends Base {
  exercise: 'add';
  scenario: AddScenario;
  /** Makkers åbning efter systemfilen, fx "1S" eller "1NT". */
  opening: string;
}

/**
 * Opgave 4: delkontrakt, udgang, lilleslem eller storeslem? P ligger inden for ±2 af udgangs- eller lilleslemsgrænsen,
 * altså højst 37; storeslem er et svarvalg, men aldrig det rigtige i første version (Franks afgørelse).
 */
export interface DecisionTask extends Base {
  exercise: 'decision';
  trump: number;
  /** Grænsen, opgaven er valgt omkring: udgang (28½) eller lilleslem (35); med den normale model 25 eller 31. */
  limit: number;
}

/** Opgave 5: du har p; hvad skal makker have til udgang? */
export interface PartnerTask extends Base {
  exercise: 'partner';
  trump: number;
}

/** Opgave 6: 4M eller 3NT? Med et major-fit er `trump` fittets farve, ellers null. */
export interface StrainTask extends Base {
  exercise: 'strain';
  trump: number | null;
}

/** Opgave 7: makker har vist korthed i `short`; hvad er din p nu? */
export interface WastedTask extends Base {
  exercise: 'wasted';
  trump: number;
  short: number;
}

/**
 * Opgave 8: HCP og Zar er uenige om udgang eller delkontrakt; hvem har ret? Den rigtige kontrakt er P-modellens
 * beslutning, og P vises først i facit (Franks svar, 21. oktober 2026).
 */
export interface CompareTask extends Base {
  exercise: 'compare';
  trump: number;
}

/** Opgave 9: som opgave 4, men med turneringsformen; P ligger inden for ±2 af formens udgangsgrænse. */
export interface FormTask extends Base {
  exercise: 'form';
  trump: number;
  form: Form;
}

/** Opgave 10: du åbner, og makker har meldt en række med et hp-interval (trumf `null` i sans). Fra puljen; `pool` har nøglen. */
export interface InviteTask extends Base {
  exercise: 'invite';
  trump: number | null;
  raekke: '1M-2M' | '1M-3M' | '1NT-2NT';
}

/** Opgave 11: skal du åbne i 1. eller 2. hånd? 20-reglen er facit (SPEC-20-reglen.md). */
export interface OpenTask extends Base {
  exercise: 'open';
  seat: 1 | 2;
}

export type HandTask =
  | OpenTask
  | InviteTask
  | HonorsTask
  | DistributionTask
  | AddTask
  | DecisionTask
  | PartnerTask
  | StrainTask
  | WastedTask
  | CompareTask
  | FormTask;

/** Metoderne i opgave 8. */
export type Method = 'hcp' | 'zar';

/** En metodes regnestykke for parret: dine og makkers point, summen, udgangsgrænsen og beslutningen. */
export interface MethodCount {
  you: number;
  partner: number;
  total: number;
  limit: number;
  decision: Decision;
}

export interface MethodComparison {
  hcp: MethodCount;
  zar: MethodCount;
  P: number;
  /** P-modellens beslutning, som er den rigtige kontrakt i første version. */
  decision: Decision;
  /** Metoden, der rammer P's beslutning, når HCP og Zar er uenige, og kun ét svar er rigtigt; ellers null. */
  right: Method | null;
}

const methodCount = (you: number, partner: number, limit: number): MethodCount => {
  const total = you + partner;
  return { you, partner, total, limit, decision: total >= limit ? 'game' : 'partscore' };
};

/**
 * Opgave 8: HCP (udgang fra 23 HCP), Zar (udgang fra 52 ZP) og P for parret med fitten. Kun udgang eller
 * delkontrakt; ligger P inden for ½ point af udgangsgrænsen, er begge svar rigtige, og fordelingen bruges ikke.
 */
export function compareMethods(hands: Hands, trump: number): MethodComparison {
  const hcp = methodCount(hcpOf(hands.S), hcpOf(hands.N), P_MODEL.hcpMetode.udgang);
  const zar = methodCount(zarPoints(hands.S).zp, zarPoints(hands.N).zp, P_MODEL.zar.udgang);
  const P = pairP(hands, trump);
  const decision = contractFor(P);
  const single = rightDecisions(P).length === 1 && (decision === 'partscore' || decision === 'game');
  const right = !single || hcp.decision === zar.decision ? null : hcp.decision === decision ? 'hcp' : 'zar';
  return { hcp, zar, P, decision, right };
}

/** Kvalitetskravet i opgave 4: P højst så langt fra grænsen (SPEC, Generator 3). */
export const DECISION_WINDOW = 2;

/** Opgave 5: dine point ligger i MODEL.md-tabellens område (12–24) med lidt luft, så makker skal have noget. */
export const PARTNER_RANGE = { min: 10, max: 24 } as const;

/** Sansopgaverne i opgave 6 har 24–26 HCP i alt, hvor MODEL.md 2 har tallene for stoppere. */
export const NOTRUMP_HCP = P_MODEL.sans.stoppere.hcp as [number, number];

/** Højst så mange fordelinger pr. opgave; findes ingen, er der en fejl i kravene. */
const MAX_DEALS = 500_000;

const BALANCED = new Set(['4-3-3-3', '4-4-3-2', '5-3-3-2']);
const isBalanced = (hand: readonly Card[]) => BALANCED.has(patternOf(suitLengths(hand)).id);

/** Parrets P med fitten. */
export function pairP(hands: Hands, trump: number, partnerShort: readonly number[] = []): number {
  return pOf(hands.S, { trump, partnerShort }).p + pOf(hands.N, { trump }).p;
}

function find<T>(rng: Rng, accept: (hands: Hands) => T | null): { hands: Hands; value: T } {
  for (let i = 0; i < MAX_DEALS; i++) {
    const hands = dealWith(rng);
    const value = accept(hands);
    if (value !== null) return { hands, value };
  }
  throw new Error('Generatoren fandt ingen fordeling');
}

const hasRank = (hand: readonly Card[], suit: number, ranks: readonly number[]) =>
  hand.some((c) => Math.floor(c / 13) === suit && ranks.includes(c % 13));

/** Sanshænderne i opgave 6: intet majorfit, to balancerede hænder med 24–26 hp i alt og alle fire farver stoppede. */
function isNotrumpPair(h: Hands): boolean {
  if (majorFit(h.S, h.N) !== null || !isBalanced(h.S) || !isBalanced(h.N)) return false;
  const hcp = hcpOf(h.S) + hcpOf(h.N);
  return hcp >= NOTRUMP_HCP[0] && hcp <= NOTRUMP_HCP[1] && stoppedSuits(h.S, h.N).length === 4;
}

/**
 * Opgave 3: makkers åbning og situationen. I situationen `fit` åbner makker 1♥ eller 1♠ (5+), og du har mindst 3 og
 * højst `fitMax` kort i farven (med den normale model 3–4, så du altid er bordet med mindst 3 trumf).
 */
function addTask(rng: Rng, seed: number, fitMax: number): AddTask {
  const scenario = (['no-fit', 'fit', 'notrump'] as const)[rng.int(3)];
  const { hands, value } = find(rng, (h) => {
    const opening = chooseCall('opening', h.N)?.call;
    const lengths = suitLengths(h.S);
    const major = opening === '1S' ? 0 : opening === '1H' ? 1 : null;
    if (scenario === 'no-fit') {
      if (!opening || !/^1[SHDC]$/.test(opening)) return null;
      return major === null || lengths[major] <= 2 ? opening : null;
    }
    if (scenario === 'fit') return major !== null && lengths[major] >= 3 && lengths[major] <= fitMax ? opening! : null;
    return opening === '1NT' && isBalanced(h.S) && lengths[0] <= 3 && lengths[1] <= 3 ? opening : null;
  });
  return { exercise: 'add', seed, hands, scenario, opening: value };
}

export function makeTask(exercise: Exercise, seed: number, limits: Limits = LIMITS): HandTask {
  const rng = mulberry32(seed);
  switch (exercise) {
    case 'invite':
      throw new Error('Opgave 10 findes kun med den normale model');
    case 'open':
      throw new Error('Opgave 11 findes kun med den normale model');
    case 'honors':
      return { exercise, seed, hands: dealWith(rng) };
    case 'distribution': {
      const { hands, value } = find(rng, (h) => majorFit(h.S, h.N));
      return { exercise, seed, hands, trump: value };
    }
    case 'add':
      return addTask(rng, seed, 13);
    case 'decision': {
      // Grænserne udgang og lilleslem vælges lige ofte; P bliver dermed højst 35 + 2 = 37.
      const allowed = [limits.game, limits.slam];
      const limit = allowed[rng.int(allowed.length)];
      const { hands, value } = find(rng, (h) => {
        const fit = majorFit(h.S, h.N);
        if (fit === null) return null;
        const P = pairP(h, fit);
        return Math.abs(P - limit) <= DECISION_WINDOW && P >= P_RANGE.min && P <= P_RANGE.max ? fit : null;
      });
      return { exercise, seed, hands, trump: value, limit };
    }
    case 'partner': {
      const { hands, value } = find(rng, (h) => {
        const fit = majorFit(h.S, h.N);
        if (fit === null) return null;
        const p = pOf(h.S, { trump: fit }).p;
        return p >= PARTNER_RANGE.min && p <= PARTNER_RANGE.max ? fit : null;
      });
      return { exercise, seed, hands, trump: value };
    }
    case 'strain': {
      const major = rng.int(2) === 0;
      const { hands, value } = find(rng, (h) => {
        const fit = majorFit(h.S, h.N);
        if (major) {
          if (fit === null) return null;
          const P = pairP(h, fit);
          return P >= limits.game && P < limits.slam ? fit : null;
        }
        return isNotrumpPair(h) ? -1 : null;
      });
      return { exercise, seed, hands, trump: value < 0 ? null : value };
    }
    case 'wasted': {
      // En tredjedel med en konge i makkers korte farve, en tredjedel med dame eller knægt uden kongen, resten frit.
      const variant = rng.int(3);
      const { hands, value } = find(rng, (h) => {
        const fit = majorFit(h.S, h.N);
        if (fit === null || suitLengths(h.N)[fit] < 4) return null;
        const lengths = suitLengths(h.N);
        const sides = [0, 1, 2, 3].filter((s) => s !== fit && lengths[s] <= 1);
        if (!sides.length) return null;
        const short = sides.reduce((a, b) => (lengths[b] < lengths[a] ? b : a));
        const king = hasRank(h.S, short, [11]);
        if (variant === 0 && !king) return null;
        if (variant === 1 && (king || !hasRank(h.S, short, [10, 9]))) return null;
        return { trump: fit, short };
      });
      return { exercise, seed, hands, ...value };
    }
    case 'compare': {
      // Metoden, der skal have ret, vælges med lige stor chance, så HCP og Zar har ret lige ofte.
      const target: Method = rng.int(2) === 0 ? 'hcp' : 'zar';
      const { hands, value } = find(rng, (h) => {
        const fit = majorFit(h.S, h.N);
        if (fit === null) return null;
        const m = compareMethods(h, fit);
        return m.right === target && m.P >= P_RANGE.min && m.P <= P_RANGE.max ? fit : null;
      });
      return { exercise, seed, hands, trump: value };
    }
    case 'form': {
      const form = (['impVulnerable', 'impNotVulnerable', 'pairs'] as const)[rng.int(3)];
      const limit = gameThreshold(form);
      const { hands, value } = find(rng, (h) => {
        const fit = majorFit(h.S, h.N);
        if (fit === null) return null;
        const P = pairP(h, fit);
        return Math.abs(P - limit) <= DECISION_WINDOW && P >= P_RANGE.min && P <= P_RANGE.max ? fit : null;
      });
      return { exercise, seed, hands, trump: value, form };
    }
  }
}

/** Opgaven med modellen: P-modellens opgaver er præcis `makeTask`'s, den normale models er `makeNormalTask`'s. */
export function makeTaskFor(model: Model, exercise: Exercise, seed: number): HandTask {
  // Opgave 4 med den normale model er en fordeling fra puljen med dobbeltdummy-facit (SPEC-haandevaluering-v2.md, G1).
  if (model === 'normal' && exercise === 'decision') return makeDdTask('decision', seed);
  // Opgave 8 med den normale model kommer fra puljen med dobbeltdummy-facit; P-modellens er uændret.
  if (exercise === 'compare' && model === 'normal') return makeDdTask('compare', seed, 'normal');
  if (exercise === 'invite') return makeInviteTask(seed);
  if (exercise === 'open') return makeOpenTask(seed);
  return model === 'p' ? makeTask(exercise, seed) : makeNormalTask(exercise, seed);
}

/**
 * Opgaverne med den normale model (SPEC-modelvalg.md, Opgaverne med den normale model). Pointene er parrets hp +
 * støttepoint (`normalPoints`), og opgaven har `model: 'normal'`. Opgave 7 og 9 trækkes ikke med den normale model.
 */
export function makeNormalTask(exercise: Exercise, seed: number): HandTask {
  const rng = mulberry32(seed);
  const model = 'normal' as const;
  const points = (h: Hands, trump: number) => normalPoints(h.N, h.S, trump);
  switch (exercise) {
    case 'honors':
      return { exercise, seed, hands: dealWith(rng), model };
    case 'distribution': {
      // "Du har færrest" og "du har flest" trumf lige ofte; lige mange springes over, så antallet afgør, hvem der er
      // bordet. 6-2 er med: har du 2 trumf, er svaret kun hp.
      const fewest = rng.int(2) === 0;
      const { hands, value } = find(rng, (h) => {
        const fit = majorFit(h.S, h.N);
        if (fit === null) return null;
        const you = suitLengths(h.S)[fit];
        const partner = suitLengths(h.N)[fit];
        return you !== partner && (you < partner) === fewest ? fit : null;
      });
      return { exercise, seed, hands, trump: value, model };
    }
    case 'add':
      return { ...addTask(rng, seed, 4), model };
    case 'decision': {
      // Grænsen vælges først (25 eller 31 lige ofte), og parrets point ligger inden for ±2 af den: 23–27 eller 29–33.
      const allowed = [NORMAL_LIMITS.game, NORMAL_LIMITS.slam];
      const limit = allowed[rng.int(allowed.length)];
      const { hands, value } = find(rng, (h) => {
        const fit = majorFit(h.S, h.N);
        if (fit === null) return null;
        return Math.abs(points(h, fit).total - limit) <= DECISION_WINDOW ? fit : null;
      });
      return { exercise, seed, hands, trump: value, limit, model };
    }
    case 'partner': {
      // Dine point er din del af parrets point (hp, plus støttepoint når du er bordet med mindst 3 trumf), 10–24.
      const { hands, value } = find(rng, (h) => {
        const fit = majorFit(h.S, h.N);
        if (fit === null) return null;
        const you = points(h, fit).you;
        return you >= PARTNER_RANGE.min && you <= PARTNER_RANGE.max ? fit : null;
      });
      return { exercise, seed, hands, trump: value, model };
    }
    case 'strain': {
      // Farvehænderne i den normale models udgangszone (25 ≤ point < 31); sanshænderne som med P.
      const major = rng.int(2) === 0;
      const { hands, value } = find(rng, (h) => {
        if (!major) return isNotrumpPair(h) ? -1 : null;
        const fit = majorFit(h.S, h.N);
        if (fit === null) return null;
        const p = points(h, fit).total;
        return p >= NORMAL_LIMITS.game && p < NORMAL_LIMITS.slam ? fit : null;
      });
      return { exercise, seed, hands, trump: value < 0 ? null : value, model };
    }
    case 'compare':
      // Sammenlign metoder er uændret (hp, Zar og P), uanset modelvalget.
      return { ...makeTask('compare', seed), model };
    case 'wasted':
    case 'form':
      throw new Error(`Opgave ${EXERCISES.indexOf(exercise) + 1} trækkes ikke med den normale model`);
    case 'invite':
      return makeInviteTask(seed);
    case 'open':
      return makeOpenTask(seed);
  }
}
