import type { Tekst } from './forklaring';
import { ikkeBygget } from './ikkeBygget';
import type { SpilplanOpgave } from './opgaver';

/**
 * Dommen (SPEC-spilplan.md, Opgaverne): opgave 0–2 er rigtige ved det rigtige tal, ellers forkerte. Opgave 3 er rigtig,
 * når valget er præcis kilderne; halvt rigtig, når valget er en del af kilderne og intet forkert; ellers forkert (også
 * når intet er valgt).
 */

export type Svar = { tal: number } | { farver: number[] };
export type Dom = 'rigtigt' | 'halvt' | 'forkert';

export interface Bedoemmelse {
  dom: Dom;
  /** Dommen på skærmen, fx "Rigtigt: 8 sikre stik." */
  tekst: Tekst;
}

export function bedoem(opgave: SpilplanOpgave, svar: Svar): Bedoemmelse {
  void opgave, svar;
  return ikkeBygget('bedoem');
}
