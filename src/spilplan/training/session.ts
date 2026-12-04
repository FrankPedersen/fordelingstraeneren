import { ikkeBygget } from '../ikkeBygget';
import type { OpgaveNr } from '../model/opgaver';

/**
 * Spilplans sessioner (SPEC-spilplan.md, trin 3; stub fra session 3a, bygges i 3b efter Modspils `training/session.ts`).
 *
 * - Sessionens seed er `randomSeed()` (`src/engine/rng.ts`) som i Modspil, og hver opgave får sit eget seed ud fra det.
 * - Typerne afhænger kun af valget og seedet (`sessionensTyper`), ikke af svarene eller bunken (accepttest 3): Dagens
 *   session har de fire typer én gang hver i en rækkefølge fra seedet, og Vælg selv har fire af den valgte type.
 * - En plads af typen T tager i denne orden: bogens spil (første gang T = 1, 2 eller 3 trænes), den ældste forfaldne
 *   post af typen T i bunken (repetition) og ellers en ny opgave fra seedet (`lavTypeOpgave` i `model/opgaver.ts`).
 * - Status registrerer sessionen og streaken; begge slags sessioner giver XP og tæller i streak og i appens I dag.
 */

/** Opgaver pr. session ("opgave 2 af 4"). */
export const ANTAL_OPGAVER = 4;

/** Dagens session eller Vælg selv med typen 0–3. */
export type SpValg = 'dagens' | OpgaveNr;

/** Typerne i sessionen, i rækkefølge, ud fra valget og seedet alene. */
export function sessionensTyper(_valg: SpValg, _seed: number): OpgaveNr[] {
  return ikkeBygget('sessionensTyper');
}
