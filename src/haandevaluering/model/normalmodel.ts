import { suitLengths, type Card } from '../../domain/cards';
import { hcpOf } from '../../system/interpreter';
import data from '../content/normal-model.json';
import { ALL_CONTROLS, DECISIONS, missingKeyCards, type Controls, type Decision, type Limits } from './pmodel';

/**
 * Den normale model (SPEC-modelvalg.md; `sp_bord3` fra opgave E, `../bridge-model/SPEC-normal-model.md`): point = hp +
 * støttepoint. Kun bordet tæller støttepoint, og kun med mindst 3 trumf: renonce 5, singleton 3, doubleton 1, kun i
 * sidefarverne. Bordet er hånden med færrest trumf; har begge lige mange, er bordet den hånd, der giver flest
 * støttepoint (ved lighed Nord). Den lange hånd tæller kun hp, og der er ingen længdepoint.
 *
 * Tallene ligger i `content/normal-model.json`, skrevet af `normal_model.py --app` i bridge-model og aldrig tastet i
 * hånden; her udføres regnereglerne. Alle point er heltal.
 */

/** Modellerne i Håndevaluering: den normale model (hp og støttepoint) og P-modellen. */
export type Model = 'normal' | 'p';

/** Standardvalget (beslutning 4): uden `settings.model` er modellen den normale. */
export const STANDARD_MODEL: Model = 'normal';

export const NORMAL_MODEL = data;

/** Grænserne: udgang 25, lilleslem 31 og storeslem 35 (Franks valg efter opgave E). Delkontrakt er under 25. */
export const NORMAL_LIMITS: Limits = {
  game: data.graenser['4M'],
  slam: data.graenser.lilleslem,
  grand: data.graenser.storeslem,
};

/** Hvem tæller støttepoint, når det er bordet? Den normale models regel er det tredje valg. */
export const SUPPORT_RULE = { minTrumps: data.stoettepoint.mindstTrumf } as const;

/** Støttepoint for én farvelængde i en sidefarve: renonce 5, singleton 3, doubleton 1. */
export function supportOfLength(length: number): number {
  const s = data.stoettepoint;
  return length === 0 ? s.renonce : length === 1 ? s.singleton : length === 2 ? s.doubleton : 0;
}

export interface HandCount {
  hp: number;
  /** Antal trumf. */
  trumps: number;
  /** Støttepoint i sidefarverne, som de ville være, hvis hånden tæller dem. */
  shortness: number;
}

export interface NormalBreakdown {
  N: HandCount;
  S: HandCount;
  /** Bordet: hånden med færrest trumf; ved lige mange den med flest støttepoint, ved lighed Nord. */
  dummy: 'N' | 'S';
  /** Bordet har mindst 3 trumf, så dets støttepoint tæller. */
  counts: boolean;
  /** Parrets støttepoint: bordets, når de tæller, ellers 0. */
  support: number;
  /** Parrets point: hp + støttepoint. */
  total: number;
  /** Din (Syds) del af parrets point: hp, plus støttepoint når du er bordet med mindst 3 trumf. */
  you: number;
}

function handCount(hand: readonly Card[], trump: number): HandCount {
  const lengths = suitLengths(hand);
  const shortness = lengths.reduce((sum, l, suit) => (suit === trump ? sum : sum + supportOfLength(l)), 0);
  return { hp: hcpOf(hand), trumps: lengths[trump], shortness };
}

/** Parrets point med den normale model, når fittet i `trump` er fundet. Nord er makker, Syd er dig. */
export function normalPoints(north: readonly Card[], south: readonly Card[], trump: number): NormalBreakdown {
  const N = handCount(north, trump);
  const S = handCount(south, trump);
  const dummy = N.trumps < S.trumps ? 'N' : S.trumps < N.trumps ? 'S' : N.shortness >= S.shortness ? 'N' : 'S';
  const d = dummy === 'N' ? N : S;
  const counts = d.trumps >= SUPPORT_RULE.minTrumps;
  const support = counts ? d.shortness : 0;
  return { N, S, dummy, counts, support, total: N.hp + S.hp + support, you: S.hp + (dummy === 'S' ? support : 0) };
}

/** Lilleslem kræver, at parret højst mangler ét nøglekort (de fire es og trumfkongen); storeslem alle fem. */
export const normalSlamAllowed = (c: Controls) => missingKeyCards(c) <= data.kontroltjek.lilleslem.hoejstManglendeNoeglekort;
export const normalGrandAllowed = (c: Controls) => missingKeyCards(c) <= data.kontroltjek.storeslem.hoejstManglendeNoeglekort;

/** Kontrakten efter grænserne 25 – 31 – 35, slem kun med nøglekortene. */
export function normalContract(points: number, controls: Controls = ALL_CONTROLS): Decision {
  if (points >= NORMAL_LIMITS.grand && normalGrandAllowed(controls)) return 'grand';
  if (points >= NORMAL_LIMITS.slam && normalSlamAllowed(controls)) return 'slam';
  if (points >= NORMAL_LIMITS.game) return 'game';
  return 'partscore';
}

/**
 * De rigtige svar i Niveaubeslutningen med den normale model: kontrakten og, præcis én værdi under en grænse (24 og 30,
 * og 34 ved storeslem), også valget på grænsen. Point er heltal, så P's regel om ½ point gælder ikke. Slem som nabovalg
 * kræver nøglekortene: 30 giver udgang og lilleslem, når højst ét mangler, ellers kun udgang.
 */
export function normalRightDecisions(points: number, controls: Controls = ALL_CONTROLS): Decision[] {
  const at = (x: number) => normalContract(x, controls);
  const set = new Set([at(points)]);
  for (const limit of [NORMAL_LIMITS.game, NORMAL_LIMITS.slam, NORMAL_LIMITS.grand]) {
    if (points === limit - 1) set.add(at(limit));
  }
  return DECISIONS.filter((d) => set.has(d));
}

/** Mindst så mange fordelinger skal en række have, før dens chance bruges (som E's 50 %-punkt). */
export const MIN_DEALS = 50;

export interface NormalChance {
  /** Rækken i tabellen, chancen er læst fra. */
  value: number;
  /** Fordelinger med værdien, og hvor mange af dem kontrakten holder i. */
  n: number;
  holds: number;
  /** Chancen i procent (ikke afrundet). */
  percent: number;
}

type Row = (typeof data.prVaerdi)['4M'][number];

/**
 * Chancen for kontrakten ved parrets point ud fra tabellerne pr. værdi i normal-model.json (dobbeltdummy, uden
 * nøglekort): 4M til delkontrakt og udgang, lilleslem til lilleslem. Over tabellens højeste værdi med mindst 50
 * fordelinger bruges den række, og under tabellen den første. Ved storeslem er der for få fordelinger til en chance.
 */
export function normalChance(points: number, contract: 'game' | 'slam' | 'grand'): NormalChance | null {
  if (contract === 'grand') return null;
  const rows: readonly Row[] = data.prVaerdi[contract === 'game' ? '4M' : 'lilleslem'];
  const enough = rows.filter((r) => r.fordelinger >= MIN_DEALS);
  const last = enough[enough.length - 1];
  const row = points >= last.vaerdi ? last : (rows.find((r) => r.vaerdi === points) ?? rows[0]);
  return { value: row.vaerdi, n: row.fordelinger, holds: row.holder, percent: (100 * row.holder) / row.fordelinger };
}

export interface Share {
  /** Tæller og nævner fra normal-model.json. */
  k: number;
  n: number;
  /** Modellens grænse for tallet. */
  limit: number;
  /** 100 · k / n afrundet til én decimal (halve op), regnet med heltal. */
  percent: number;
}

const share = (k: number, n: number, limit: number): Share => ({ k, n, limit, percent: Math.floor((2000 * k + n) / (2 * n)) / 10 });

export interface ModelComparison {
  /** Rigtige udgangsbeslutninger (4M) ved grænsen: 25 mod 28½. */
  game: { normal: Share; p: Share };
  /** Lilleslem holder, når modellen melder den (over grænsen 31 mod 35). */
  slamPrecision: { normal: Share; p: Share };
  /** Andelen af de lilleslemmer, der holder, som modellen finder. */
  slamCoverage: { normal: Share; p: Share };
  /** Storeslem over grænsen (35 mod 41): k af n, ikke en chance. */
  grand: { normal: Share; p: Share };
}

/**
 * Tallene til skærmen "Hvilken model?" (SPEC-modelvalg.md): E's rå regning på fit_deals.csv uden nøglekortreglen, læst
 * som antal fra normal-model.json og regnet om til procent med én decimal.
 */
export function modelComparison(): ModelComparison {
  const c = data.sammenligning;
  const { udgang: g, lilleslem: l, storeslem: s } = c;
  return {
    game: { normal: share(g.normal.rigtige, c.fordelinger, g.normal.graense), p: share(g.P.rigtige, c.fordelinger, g.P.graense) },
    slamPrecision: { normal: share(l.normal.holder, l.normal.over, l.normal.graense), p: share(l.P.holder, l.P.over, l.P.graense) },
    slamCoverage: { normal: share(l.normal.holder, l.holder, l.normal.graense), p: share(l.P.holder, l.holder, l.P.graense) },
    grand: { normal: share(s.normal.holder, s.normal.over, s.normal.graense), p: share(s.P.holder, s.P.over, s.P.graense) },
  };
}
