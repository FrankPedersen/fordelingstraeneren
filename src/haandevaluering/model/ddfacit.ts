import pulje from '../content/dd-pulje.json';
import type { Decision } from './pmodel';
import type { HandTask } from './generator';

/**
 * Dobbeltdummy-facit pr. fordeling (SPEC-haandevaluering-v2.md, G1). Puljen `content/dd-pulje.json` er skrevet af
 * `tools/haandevaluering/byg_dd_pulje.py` med DDS og rettes aldrig i hånden. `ddPulje` og `ddContract` er bygget;
 * `makeDdTask` og `ddFacit` er midlertidige funktioner, der først bygges i session 1b (accepttest 5 og 6 er røde).
 */

export interface DdDeal {
  /** Rækken i bridge-models `fit_deals.csv`, fx "fit:123". */
  id: string;
  /** Grænsen, parret er valgt omkring: 25 (udgang) eller 31 (lilleslem). */
  gruppe: 25 | 31;
  /** Trumffarven: S eller H. */
  trumf: 'S' | 'H';
  nord: string;
  syd: string;
  oest: string;
  vest: string;
  /** Nord–Syds stik i trumffarven med dobbeltdummy (det bedste af Nords og Syds spil). */
  stik: number;
}

export const ddPulje = (): readonly DdDeal[] => pulje.fordelinger as DdDeal[];

/** Kontrakten, fordelingens dobbeltdummy-stik giver: 13 storeslem, 12 lilleslem, 10–11 udgang, ellers delkontrakt. */
export function ddContract(stik: number): Decision {
  return stik >= 13 ? 'grand' : stik >= 12 ? 'slam' : stik >= 10 ? 'game' : 'partscore';
}

/** Facit fra dobbeltdummy for en opgave fra puljen; null for en opgave fra kortgiveren (så gælder modellens facit). */
export interface DdFacit {
  deal: DdDeal;
  stik: number;
  kontrakt: Decision;
  /** Modellens kontrakt er dobbeltdummy-kontrakten. */
  enig: boolean;
}

/** Opgave 4 eller 8 med en fordeling fra puljen; samme seed giver samme opgave. Bygges i session 1b. */
export function makeDdTask(_exercise: 'decision' | 'compare', _seed: number): HandTask {
  throw new Error('makeDdTask er ikke bygget endnu (session 1b)');
}

export function ddFacit(_task: HandTask): DdFacit | null {
  throw new Error('ddFacit er ikke bygget endnu (session 1b)');
}
