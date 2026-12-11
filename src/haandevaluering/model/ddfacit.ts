import type { Hands } from '../../domain/dealer';
import { mulberry32 } from '../../engine/rng';
import pulje from '../content/dd-pulje.json';
import sammenlign from '../content/dd-sammenlign.json';
import type { HandTask } from './generator';
import { NORMAL_LIMITS } from './normalmodel';
import { parseHand } from './hand';
import { type Decision } from './pmodel';

/**
 * Dobbeltdummy-facit pr. fordeling (SPEC-haandevaluering-v2.md, G1). Puljen `content/dd-pulje.json` er skrevet af
 * `tools/haandevaluering/byg_dd_pulje.py` med DDS og rettes aldrig i hånden. Hvert par har Nord–Syds stik i 50
 * Øst–Vest-fordelinger; facit er den højeste kontrakt, der holder i mindst halvdelen af dem (som 50 %-punktet i opgave E).
 */

export interface DdDeal {
  /** Rækken i bridge-models `fit_deals.csv`, fx "fit:123". */
  id: string;
  /** Grænsen, parret er valgt omkring: 25 (udgang) eller 31 (lilleslem). */
  gruppe: 25 | 31 | 'sammenlign';
  /** Trumffarven: S eller H. */
  trumf: 'S' | 'H';
  nord: string;
  syd: string;
  /** `fordeling[s]`: antal Øst–Vest-fordelinger, hvor Nord–Syd får s stik (14 felter, summen er 50). */
  fordeling: number[];
}

export const ddPulje = (): readonly DdDeal[] => pulje.fordelinger as DdDeal[];

/** Puljen til opgave 8: par, hvor hp og Zar er uenige om udgang, med et klart svar (højst 20 eller mindst 30 af 50). */
export const ddSammenlign = (): readonly DdDeal[] => sammenlign.fordelinger as DdDeal[];

/** Nøglen i en opgave fra den anden pulje begynder med dette, fordi samme række kan stå i begge. */
const SAMMENLIGN_PREFIX = 's:';

/** Antal fordelinger, hvor Nord–Syd får mindst `stik` stik. */
export const holder = (fordeling: readonly number[], stik: number) => fordeling.slice(stik).reduce((a, b) => a + b, 0);
const total = (fordeling: readonly number[]) => fordeling.reduce((a, b) => a + b, 0);

/** Kontrakten, fordelingen giver: den højeste, der holder i mindst halvdelen: udgang 10 stik, lilleslem 12, storeslem 13. */
export function ddContract(fordeling: readonly number[]): Decision {
  const half = (stik: number) => 2 * holder(fordeling, stik) >= total(fordeling);
  return half(13) ? 'grand' : half(12) ? 'slam' : half(10) ? 'game' : 'partscore';
}

/** Facit fra dobbeltdummy for en opgave fra puljen. */
export interface DdFacit {
  deal: DdDeal;
  /** Antal Øst–Vest-fordelinger (50). */
  antal: number;
  /** Antal fordelinger, hvor 4M, 6M og 7M holder. */
  game: number;
  slam: number;
  grand: number;
  kontrakt: Decision;
  /** De rigtige svar: kontrakten og kontrakten lige over, når den holder i mindst 40 % af fordelingerne. */
  right: Decision[];
}

const ORDER: readonly Decision[] = ['partscore', 'game', 'slam', 'grand'];
const NEED: Record<Decision, number> = { partscore: 0, game: 10, slam: 12, grand: 13 };

export function ddFacitOf(deal: DdDeal): DdFacit {
  const kontrakt = ddContract(deal.fordeling);
  const next = ORDER[ORDER.indexOf(kontrakt) + 1];
  const right = next && 10 * holder(deal.fordeling, NEED[next]) >= 4 * total(deal.fordeling) ? [kontrakt, next] : [kontrakt];
  return {
    deal,
    antal: total(deal.fordeling),
    game: holder(deal.fordeling, 10),
    slam: holder(deal.fordeling, 12),
    grand: holder(deal.fordeling, 13),
    kontrakt,
    right,
  };
}

/**
 * Opgave 4 eller 8 med en fordeling fra puljen; samme seed giver samme opgave. Opgave 4 har udgang og lilleslem lige ofte.
 * Øst og Vest er ikke en del af opgaven (facit gælder alle 50 fordelinger af dem); `hands` har resten af kortene delt i to,
 * så typen er hel.
 */
export function makeDdTask(exercise: 'decision' | 'compare', seed: number, model?: 'normal'): HandTask {
  const rng = mulberry32(seed);
  const limit = exercise === 'decision' ? [NORMAL_LIMITS.game, NORMAL_LIMITS.slam][rng.int(2)] : 0;
  const group = exercise === 'decision' ? ddPulje().filter((d) => d.gruppe === limit) : ddSammenlign();
  const deal = group[rng.int(group.length)];
  const N = parseHand(deal.nord), S = parseHand(deal.syd);
  const rest = Array.from({ length: 52 }, (_, c) => c).filter((c) => !N.includes(c) && !S.includes(c));
  const hands: Hands = { N, S, E: rest.slice(0, 13), W: rest.slice(13) };
  const trump = deal.trumf === 'S' ? 0 : 1;
  const extra = model ? { model } : {};
  if (exercise === 'compare') return { exercise, seed, hands, trump, pool: SAMMENLIGN_PREFIX + deal.id, ...extra };
  return { exercise, seed, hands, trump, limit, pool: deal.id, ...extra, model: 'normal' };
}

/** Facit fra dobbeltdummy; null for en opgave fra kortgiveren, så gælder modellens facit. */
export function ddFacit(task: HandTask): DdFacit | null {
  if (!task.pool) return null;
  const sam = task.pool.startsWith(SAMMENLIGN_PREFIX);
  const id = sam ? task.pool.slice(SAMMENLIGN_PREFIX.length) : task.pool;
  const deal = (sam ? ddSammenlign() : ddPulje()).find((d) => d.id === id);
  if (!deal) throw new Error(`Fordelingen ${task.pool} findes ikke i puljen`);
  return ddFacitOf(deal);
}
