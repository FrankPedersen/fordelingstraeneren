import type { Card } from '../../domain/cards';
import type { FarverFil } from './farver';
import { ikkeBygget } from './ikkeBygget';
import type { Kontrakt, Kontrakttype } from './regnskab';

/**
 * Datasættet (SPEC-spilplan.md, trin 1): `src/spilplan/content/3NT.json` og `4M.json` fra generatoren og
 * `farver.json` fra `scripts/spilplan-facit.ts`. Appen henter filerne dovent første gang, sporet åbnes.
 */

export interface DataOpgave {
  seed: number;
  kontrakt: Kontrakt;
  /** Én PBN-linje med Nord først og alle fire hænder (♠.♥.♦.♣). */
  pbn: string;
  /** Dobbeltdummy: Syds stik i kontrakten i den faktiske fordeling og i 50 fordelinger af Øst–Vests kort. */
  dd: { faktisk: number; fordelinger: number[] };
}

/** Bogens spil 1, 2 og 5 (Planen der vinder). */
export interface DataFast extends DataOpgave {
  bog: number;
}

export interface DataFil {
  kontrakt: Kontrakttype;
  generator: number;
  endplay: string;
  dato: string;
  seed: number;
  fordelinger: number;
  opgaver: DataOpgave[];
  faste: DataFast[];
}

export interface Datasaet {
  '3NT': DataFil;
  '4M': DataFil;
  farver: FarverFil;
}

export interface Haender {
  nord: Card[];
  oest: Card[];
  syd: Card[];
  vest: Card[];
}

/** De fire hænder fra PBN-linjen, hver sorteret stigende. */
export function haender(pbn: string): Haender {
  void pbn;
  return ikkeBygget('haender');
}

/** Henter de tre filer (dovent). */
export function hentDatasaet(): Promise<Datasaet> {
  return ikkeBygget('hentDatasaet');
}
