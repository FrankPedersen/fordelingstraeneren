import type { Valoerer } from './farve';

/**
 * `src/spilplan/content/farver.json`: kildernes chancer pr. farvekombination (SPEC-spilplan.md, trin 2). Filen skrives af
 * `node scripts/spilplan-facit.ts` med Farvebehandlings løser og rettes aldrig i hånden; appen slår op i den.
 *
 * Nøglen er Nords og Syds valører faldende med AKQJT98765432 (som i PBN), adskilt af "/", og "-" for en renonce, fx
 * "AKJ95/Q83" og "-/AQ2". Hver kombination står der én gang, også når den findes i flere opgaver.
 */

/** Hvordan et måls chance er fundet. */
export type MaalKilde =
  /** Målet er over den længste hånd: chancen er 0, og løseren kaldes ikke. */
  | 'umulig'
  /** Målet er højst G: chancen er 1 (100 %-målet, kontrolleret mod spiltræet). */
  | 'G'
  /** Dobbeltdummy pr. sidning i spiltræet: en øvre grænse for løserens chance (forslaget i session 2a, Afklaret). */
  | 'dobbeltdummy'
  /** Farvebehandlings løser (`solve`, CFR). */
  | 'loeser';

export interface FarveMaal {
  /** Målet: stik i farven. */
  stik: number;
  kilde: MaalKilde;
  /** Chancen 0–1: 0, 1, den øvre grænse (dobbeltdummy) eller løserens værdi. */
  chance: number;
  /** Løserens eksakte tal (BigInt som tekst): den rene linjes garanti og sidningernes samlede vægt; kun for 'loeser'. */
  taeller?: string;
  naevner?: string;
  /** Løserens linje er certificeret (`SubgameSolution.certified`); kun for 'loeser'. */
  certificeret?: boolean;
  /**
   * Sidningerne, løserens linje vinder i: "1" eller "0" pr. sidning i spiltræets orden (`Game.layouts`: Vests antal i
   * hver del, den første del yderst); kun for 'loeser'.
   */
  vinder?: string;
  /** Spiltræets antal knuder for målet (testene genregner en stikprøve blandt de små). */
  knuder?: number;
}

export interface FarveFacit {
  /** Valørerne, faldende. */
  nord: number[];
  syd: number[];
  sikre: number;
  G: number;
  /** G er kontrolleret mod Farvebehandlings spiltræ (`buildGame` med 100 %-målet for G og for G + 1). */
  gKontrolleret: boolean;
  /** Antal modpartskort i hver del af spiltræet (`Game.parts`), så sidningerne kan opregnes uden løseren. */
  dele: number[];
  /** Målene, scriptet har regnet, stigende efter stik. */
  maal: FarveMaal[];
}

export interface RegneValg {
  /**
   * Dobbeltdummy som øvre grænse (forslaget i session 2a, Afklaret): er dobbeltdummy-chancen for +1 under 20 %, er
   * farven ikke en kilde, og +2 regnes kun for kilder; er dobbeltdummy-chancen 0, er chancen 0. Uden valget regner
   * løseren alle mål over G.
   */
  dobbeltdummy?: boolean;
}

export interface FarverFil {
  version: number;
  kilde: string;
  dato: string;
  /** Valgene, scriptet regnede med (testene regner stikprøven med de samme). */
  valg: RegneValg;
  farver: Record<string, FarveFacit>;
}

const NAVN = '..23456789TJQKA';

/** Nøglen til en farvekombination i farver.json. */
export function farveNoegle(nord: Valoerer, syd: Valoerer): string {
  const tekst = (v: Valoerer) => (v.length ? [...v].sort((a, b) => b - a).map((r) => NAVN[r]).join('') : '-');
  return `${tekst(nord)}/${tekst(syd)}`;
}

/** Farvekombinationen i farver.json; en fejl, hvis den mangler. */
export function slaaOp(fil: FarverFil, nord: Valoerer, syd: Valoerer): FarveFacit {
  const f = fil.farver[farveNoegle(nord, syd)];
  if (!f) throw new Error(`Farven ${farveNoegle(nord, syd)} står ikke i farver.json.`);
  return f;
}
