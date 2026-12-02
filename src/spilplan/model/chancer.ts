import type { Valoerer } from './farve';
import type { FarveFacit, FarveMaal, RegneValg } from './farver';
import { ikkeBygget } from './ikkeBygget';

/**
 * Regningen bag farver.json (SPEC-spilplan.md, trin 2): kun til `scripts/spilplan-facit.ts` og testene; appen henter
 * ikke modulet, fordi det bruger Farvebehandlings løser (`solve` og `buildGame` som bibliotek; løseren ændres ikke).
 *
 * For hvert mål: over den længste hånd er chancen 0 uden løseren; højst G er chancen 1; ellers regner løseren
 * (`solve`, CFR), og typen af kilde følger af sidningerne, linjen vinder i (`FarveMaal.vinder`). G kontrolleres mod
 * spiltræet for hver farve, scriptet regner, og kørslen stopper ved en uenighed (accepttest 3).
 */

/**
 * En farvekombination med regnskabets stik i farven (`Regnskab.basis`) fra hver opgave, den står i. Målene er
 * basis + 1 og basis + 2 (en kilde har chancen pr. ekstra stik; v1 viser +1 og +2).
 */
export interface FarveBestilling {
  nord: number[];
  syd: number[];
  baser: number[];
}

/** G kontrolleret mod Farvebehandlings spiltræ: G er sikret, G + 1 er ikke. Kaster ved en uenighed. */
export function kontrollerG(nord: Valoerer, syd: Valoerer, G: number): void {
  void nord, syd, G;
  ikkeBygget('kontrollerG');
}

/** Ét mål i farven. */
export function regnMaal(nord: Valoerer, syd: Valoerer, stik: number, G: number, valg?: RegneValg): FarveMaal {
  void nord, syd, stik, G, valg;
  return ikkeBygget('regnMaal');
}

/** Hele farvekombinationen: sikre stik, G (kontrolleret), delene og målene. */
export function regnFarve(b: FarveBestilling, valg?: RegneValg): FarveFacit {
  void b, valg;
  return ikkeBygget('regnFarve');
}
