import { ikkeBygget } from './ikkeBygget';

/**
 * Én farve for sig (SPEC-spilplan.md, Bogens regel som facit, definition 1 og 2). En farve er Nords og Syds valører
 * (2–14, B = 11, D = 12, K = 13, E = 14); modparten har resten af farvens 13 kort. Forbindelserne er ubegrænsede (som i
 * Farvebehandlings bank), og modspillet spiller aldrig farven.
 */

/** Valørerne i én hånd i farven, i vilkårlig orden. */
export type Valoerer = readonly number[];
export type Haand = 'N' | 'S';

/** Definition 1 (sans): det antal stik, parret kan tage i træk fra toppen uden at afgive stikket, i den værste sidning. */
export function sikreStik(nord: Valoerer, syd: Valoerer): number {
  void nord, syd;
  return ikkeBygget('sikreStik');
}

/**
 * G i definition 2: det højeste antal stik, en linje giver i alle sidninger (100 %-målet i Farvebehandlings løser, med
 * den anden hånds kort som dækning). Uden loft: kilderne bruger hele G (et mål ≤ G har chancen 100 %).
 */
export function garanteredeStik(nord: Valoerer, syd: Valoerer): number {
  void nord, syd;
  return ikkeBygget('garanteredeStik');
}

/** Definition 2: tabere i farven set fra trumfhånden, min(L, 3) − min(min(L, 3), G), hvor L er trumfhåndens længde. */
export function tabere(nord: Valoerer, syd: Valoerer, trumfhaand: Haand): number {
  void nord, syd, trumfhaand;
  return ikkeBygget('tabere');
}
