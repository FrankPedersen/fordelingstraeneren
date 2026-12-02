import type { Card } from '../../domain/cards';
import type { Haand } from './farve';
import { ikkeBygget } from './ikkeBygget';

/**
 * Regnskabet for Nords og Syds hænder (SPEC-spilplan.md, Bogens regel som facit, definition 1–3 og trumfningerne i
 * definition 4). Farverne har indeks 0–3 i ordenen ♠ ♥ ♦ ♣; et kort er 0–51 som i `src/domain/cards.ts`.
 */

export type Kontrakt = '3NT' | '4H' | '4S';
export type Kontrakttype = '3NT' | '4M';

export interface RegnskabSans {
  art: 'sans';
  kontrakt: '3NT';
  /** Sikre stik pr. farve (definition 1). */
  sikre: number[];
  iAlt: number;
  /** Stikkene, kontrakten kræver: 9. */
  kraevet: number;
  /** Underskuddet (definition 3): kraevet − iAlt. */
  underskud: number;
  /** Stikkene i hver farve, regnskabet regner med (her de sikre stik); en kilde giver stik ud over dem. */
  basis: number[];
}

export interface RegnskabFarve {
  art: 'farve';
  kontrakt: '4H' | '4S';
  /** Trumffarven: 0 (♠) eller 1 (♥). */
  trumf: number;
  /** Hånden med flest trumf (ved lige mange Syd) og den anden hånd. */
  trumfhaand: Haand;
  kortTrumfhaand: Haand;
  /** G pr. farve (definition 2). */
  garanti: number[];
  /** Tabere pr. farve set fra trumfhånden (definition 2). */
  tabere: number[];
  iAlt: number;
  /** Tabere, kontrakten har råd til: 13 − 10 = 3. */
  raad: number;
  /** Underskuddet (definition 3): iAlt − raad. */
  underskud: number;
  /**
   * Stikkene i hver farve, regnskabet regner med: L − tabere, hvor L er trumfhåndens længde i farven (kort ud over det
   * tredje er ikke tabere). Et stik mere er en taber mindre eller et afkast.
   */
  basis: number[];
  /**
   * Trumfninger i den korte trumfhånd pr. farve (definition 4): min(tabere i farven over den korte trumfhånds længde,
   * den korte trumfhånds trumf); 0 i trumffarven og i farver uden tabere.
   */
  trumfninger: number[];
  /** Trumfningerne i alt: summen over sidefarverne, højst den korte trumfhånds trumf. */
  trumfningerIAlt: number;
}

export type Regnskab = RegnskabSans | RegnskabFarve;

/** Regnskabet for Nords og Syds hænder i kontrakten (trumfen står i kontrakten). */
export function regnskab(kontrakt: Kontrakt, nord: readonly Card[], syd: readonly Card[]): Regnskab {
  void kontrakt, nord, syd;
  return ikkeBygget('regnskab');
}
