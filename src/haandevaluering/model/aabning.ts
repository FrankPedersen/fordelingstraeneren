import type { Card } from '../../domain/cards';
import { dealWith } from '../../domain/dealer';
import { mulberry32 } from '../../engine/rng';
import { hcpOf } from '../../system/interpreter';
import type { HandTask } from './generator';

/**
 * Opgave 11 (SPEC-20-reglen.md): "Skal du åbne?" i 1. eller 2. hånd. Facit er 20-reglen: hp + længden af de to længste
 * farver, mindst 20 giver Åbn. Reglen er en tommelfingerregel (ACBL og Larry Cohen); 3. og 4. hånd er ikke med, fordi de
 * ikke er kildetjekket. Kun med den normale model, så P-modellens opgaver og hash er uændret.
 */

export type AabningSvar = 'open' | 'pass';

export const AABNING_GRAENSE = 20;
/** Udgangspunktet uden 20-reglen: 12 hp. Bruges kun til at finde hænder, hvor de to uenige. */
export const HP_GRAENSE = 12;

export interface OpenCount {
  hp: number;
  /** De to længste farver, længste først; ved lige lange tæller den højeste sum. */
  lengths: [number, number];
  sum: number;
  open: boolean;
}

export function openCount(hand: readonly Card[]): OpenCount {
  const lens = [0, 1, 2, 3].map((s) => hand.filter((c) => Math.floor(c / 13) === s).length).sort((a, b) => b - a);
  const hp = hcpOf(hand);
  const sum = hp + lens[0] + lens[1];
  return { hp, lengths: [lens[0], lens[1]], sum, open: sum >= AABNING_GRAENSE };
}

const MAX_DEALS = 20_000;

/**
 * Udvalget: halvdelen af opgaverne har summen 18–22 (en fjerdedel uanset hp-grænsen), en fjerdedel er hænder, hvor
 * 20-reglen og 12 hp er uenige, og en fjerdedel er helt tilfældige hænder. Pladsen er 1. eller 2. hånd, lige ofte.
 */
export function makeOpenTask(seed: number): HandTask {
  const rng = mulberry32(seed);
  const seat = (rng.int(2) + 1) as 1 | 2;
  const kind = rng.int(4);
  for (let i = 0; i < MAX_DEALS; i++) {
    const hands = dealWith(rng);
    const n = openCount(hands.S);
    const ok = kind <= 1 ? n.sum >= 18 && n.sum <= 22 : kind === 2 ? n.open !== n.hp >= HP_GRAENSE : true;
    if (ok) return { exercise: 'open', seed, hands, seat, model: 'normal' };
  }
  throw new Error('Generatoren fandt ingen fordeling');
}
