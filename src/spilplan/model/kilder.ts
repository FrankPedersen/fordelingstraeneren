import type { Card } from '../../domain/cards';
import type { FarveFacit } from './farver';
import { ikkeBygget } from './ikkeBygget';
import type { Regnskab } from './regnskab';

/**
 * Kilderne til det manglende stik (SPEC-spilplan.md, definition 4). En farve er en kilde, når den kan give mindst ét
 * stik mere end regnskabet (`Regnskab.basis`) med en chance på mindst 20 %, eller når den korte trumfhånd kan trumfe en
 * taber i den. Chancerne er Farvebehandlings løsers (slået op i farver.json); trumfning regnes som sikker.
 *
 * Typen: trumfning (kun farve); ellers etablering, når de sidninger, løserens linje for +1 vinder i, er de samme med
 * Vest og Øst byttet om (fordelingen afgør), og kipning, når de ikke er (honnørernes plads afgør). Er +1 højst G, vinder
 * linjen i alle sidninger, og typen er etablering.
 */

export type KildeType = 'etablering' | 'kipning' | 'trumfning';

/** Den mindste chance for +1, før en farve er en kilde: 20 % (Franks svar 5). */
export const KILDE_GRAENSE = 0.2;

export interface KildeChance {
  /** Stik ud over regnskabet: 1, 2 … */
  ekstra: number;
  /** Målet i farven: basis + ekstra (trumfning: antal trumfninger). */
  stik: number;
  /** Chancen 0–1 (1 for en sikker kilde). */
  chance: number;
  /** Løserens eksakte tal (BigInt som tekst), når løseren har regnet chancen; ellers null. */
  taeller: string | null;
  naevner: string | null;
}

export interface Kilde {
  /** Farven 0–3 (♠ ♥ ♦ ♣). */
  farve: number;
  type: KildeType;
  /** Chancen for +1, +2 … i rækkefølge; kun ekstra stik med en chance over 0. */
  chancer: KildeChance[];
  /** +1 er sikkert (chancen 1). */
  sikker: boolean;
  /** Trumfning: trumfningerne i farven (`RegnskabFarve.trumfninger`). */
  trumfninger?: number;
}

/** Typen af en etablerings- eller kipningskilde for målet `stik` ud fra sidningerne i farver.json. */
export function kildeType(f: FarveFacit, stik: number): 'etablering' | 'kipning' {
  void f, stik;
  return ikkeBygget('kildeType');
}

/** Farvens kilde ved etablering eller kipning med regnskabets stik `basis` i farven, eller null, når +1 er under 20 %. */
export function farveKilde(f: FarveFacit, basis: number, farve: number): Kilde | null {
  void f, basis, farve;
  return ikkeBygget('farveKilde');
}

/**
 * Alle kilder for Nords og Syds hænder, sorteret: de sikre først, derefter efter chancen for +1 (faldende); ved lige
 * chance i farvernes orden ♠ ♥ ♦ ♣. En farve står der højst én gang; kan den både trumfes og etableres, står den som
 * den type, der har den største chance for +1 (trumfning ved lige).
 */
export function kilder(r: Regnskab, nord: readonly Card[], syd: readonly Card[], slaaOp: (nord: number[], syd: number[]) => FarveFacit): Kilde[] {
  void r, nord, syd, slaaOp;
  return ikkeBygget('kilder');
}
