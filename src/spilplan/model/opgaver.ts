import type { Datasaet, Haender } from './datasaet';
import type { Tekst } from './forklaring';
import { ikkeBygget } from './ikkeBygget';
import type { Kilde } from './kilder';
import type { Kontrakt, Kontrakttype, Regnskab } from './regnskab';

/**
 * Opgavegeneratoren til opgave 0–3 og niveauerne (SPEC-spilplan.md, Opgaverne og Niveauerne). Syd er spilfører, Nord er
 * bordet. Opgaverne trækkes fra datasættet med et seed (samme seed giver samme opgave).
 *
 * | Opgave | Navn | Spørgsmål | Svar |
 * | 0 | Én farve (opvarmning) | "Sikre stik i farven?" eller "Tabere i farven?" | et tal |
 * | 1 | Tæl stikkene | 3NT: sikre stik | et tal |
 * | 2 | Tæl taberne | 4♥/4♠: trumfhåndens tabere | et tal |
 * | 3 | Find kilden | underskud 1: farverne, der kan give det manglende stik | farverne |
 *
 * Niveau 1: opgave 0 (sikre stik og tabere); 2: opgave 1; 3: opgave 2; 4: opgave 3 i 3NT; 5: opgave 3 i 4M og blandet
 * 1–3. Opgave 3 bruger kun hænder med underskud 1 og mindst én kilde efter facit (løserens chancer).
 */

export type OpgaveNr = 0 | 1 | 2 | 3;
export type Niveau = 1 | 2 | 3 | 4 | 5;
export const NIVEAUER: readonly Niveau[] = [1, 2, 3, 4, 5];

/** Opgave 0: sikre stik (fra en 3NT-opgave) eller tabere (fra en 4M-opgave, set fra trumfhånden). */
export type FarveSpoergsmaal = 'sikre' | 'tabere';

/** En hånd i datasættet: kontrakttypen og pladsen blandt opgaverne eller bogens spil. */
export interface OpgaveRef {
  type: Kontrakttype;
  liste: 'opgaver' | 'faste';
  indeks: number;
}

/** Facit for hånden: det samme for opgave 0–3. */
export interface HaandFacit {
  regnskab: Regnskab;
  kilder: Kilde[];
  /** Dobbeltdummy fra datasættet (kun til facit, med forbeholdet). */
  dd: { faktisk: number; fordelinger: number[] };
  /** Forklaringen linje for linje: regnskabet farve for farve, underskuddet, kilderne og forbeholdene. */
  forklaring: Tekst[];
}

export interface SpilplanOpgave {
  nr: OpgaveNr;
  niveau: Niveau;
  seed: number;
  ref: OpgaveRef;
  kontrakt: Kontrakt;
  haender: Haender;
  /** Opgave 0: farven (0–3) og spørgsmålet; ellers null. */
  farve: number | null;
  spoergsmaal: FarveSpoergsmaal | null;
  /** Spørgsmålet på skærmen, fx "Du har 8 sikre stik og skal bruge 9. Hvilke farver kan give det manglende stik?" */
  tekst: Tekst;
  /** Det rigtige svar: opgave 0–2 et tal, opgave 3 kilderne som farver (0–3) stigende. */
  svar: number | number[];
  facit: HaandFacit;
}

/** Opgavetyperne på niveauet: opgavens nummer og kontrakttype. */
export function niveauetsOpgaver(niveau: Niveau): { nr: OpgaveNr; type: Kontrakttype }[] {
  void niveau;
  return ikkeBygget('niveauetsOpgaver');
}

/** Facit for hånden. */
export function haandFacit(ref: OpgaveRef, data: Datasaet): HaandFacit {
  void ref, data;
  return ikkeBygget('haandFacit');
}

/** Hænderne, opgave nr kan bruge (opgave 3: underskud 1 og mindst én kilde). */
export function pulje(nr: OpgaveNr, type: Kontrakttype, data: Datasaet): OpgaveRef[] {
  void nr, type, data;
  return ikkeBygget('pulje');
}

/** En opgave på niveauet fra seedet. */
export function lavOpgave(niveau: Niveau, seed: number, data: Datasaet): SpilplanOpgave {
  void niveau, seed, data;
  return ikkeBygget('lavOpgave');
}
