import { suitLengths, type Card } from '../../domain/cards';
import type { Hands } from '../../domain/dealer';

/**
 * Det, man kan se i Nord–Syds hænder, når modellens kontrakt og dobbeltdummy er uenige (SPEC-haandevaluering-v2.md, G1:
 * "læs bordet"). Hver iagttagelse er udledt af kortene alene og kontrolleres i `dd-pulje/laes-bordet.test.ts`: på alle 11.168
 * par i `fit_deals.csv` er dobbeltdummy-stikkene (ved samme point) lavere hos par med de tre første slags og højere hos par med
 * de to sidste. Ingen iagttagelse er en forklaring på ét par; de er det, der oftest følger med, når modellen tager fejl.
 * To andre slags blev prøvet og droppet, fordi tallene ikke bar dem: dobbelt korthed (stikkene var højere, ikke lavere) og en
 * lang sidefarve (næsten ingen forskel).
 */
export type Observation =
  /** Honnører (K, D, B) i en sidefarve, hvor den anden hånd har højst 2 kort. */
  | { kind: 'wasted'; suits: { suit: number; honors: number[]; opposite: number }[] }
  /** Højst 2 af de fem øverste trumfkort (E, K, D, B, 10) i parret. */
  | { kind: 'weakTrumps'; top: number }
  /** Mindst 4 af de fem øverste trumfkort i parret. */
  | { kind: 'strongTrumps'; top: number }
  /** Kun 8 trumf. */
  | { kind: 'eightTrumps' }
  /** 9 trumf eller flere. */
  | { kind: 'extraTrumps'; trumps: number }
  ;

const KING = 11, QUEEN = 10, JACK = 9;

const honorsIn = (hand: readonly Card[], suit: number) =>
  hand.filter((c) => Math.floor(c / 13) === suit && [KING, QUEEN, JACK].includes(c % 13)).map((c) => c % 13).sort((a, b) => b - a);

/** Alle iagttagelser for parret, uafhængigt af, hvem der tager fejl. */
export function observations(hands: Pick<Hands, 'N' | 'S'>, trump: number): Observation[] {
  const n = suitLengths(hands.N), s = suitLengths(hands.S);
  const side = [0, 1, 2, 3].filter((x) => x !== trump);
  const out: Observation[] = [];
  const wasted = side.flatMap((suit) => {
    const hn = honorsIn(hands.N, suit), hs = honorsIn(hands.S, suit);
    const a = s[suit] <= 2 && hn.length ? [{ suit, honors: hn, opposite: s[suit] }] : [];
    const b = n[suit] <= 2 && hs.length ? [{ suit, honors: hs, opposite: n[suit] }] : [];
    return [...a, ...b];
  });
  if (wasted.length) out.push({ kind: 'wasted', suits: wasted });
  const top = [...hands.N, ...hands.S].filter((c) => Math.floor(c / 13) === trump && c % 13 >= 8).length;
  if (top <= 2) out.push({ kind: 'weakTrumps', top });
  if (top >= 4) out.push({ kind: 'strongTrumps', top });
  const trumps = n[trump] + s[trump];
  if (trumps === 8) out.push({ kind: 'eightTrumps' });
  if (trumps >= 9) out.push({ kind: 'extraTrumps', trumps });
  return out;
}

/** Iagttagelserne, der hører til en uenighed: modellen melder mere end dobbeltdummy (`over`) eller mindre (`under`). */
export function relevant(all: readonly Observation[], direction: 'over' | 'under'): Observation[] {
  const kinds = direction === 'over' ? ['wasted', 'weakTrumps', 'eightTrumps'] : ['strongTrumps', 'extraTrumps'];
  return all.filter((o) => kinds.includes(o.kind));
}
