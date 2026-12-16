import data from '../content/teknikker.json';
import { haender, type Kort, type Spiller, type Trumf } from '../dds/dds';
import type { Tekst } from '../model/forklaring';
import { kortVaerdier, lovlige, nyttSpil, type Loeser, type Stilling } from '../spil/spil';

/**
 * Avancerede teknikker (SPEC-avancerede-teknikker.md, trin 1): håndplukkede stillinger med åbne kort, hvor Syd er inde og
 * skal tage `kraev` af de resterende stik. Posten har nøglekortene (de lovlige kort, der holder `kraev`), teknikken og
 * forklaringen; testen kontrollerer posten mod DDS, så filen aldrig kan have et forkert nøglekort. Ingen skærm endnu.
 */

export type TeknikId = keyof typeof data.teknikker;

export interface Teknikstilling {
  id: string;
  teknik: TeknikId;
  /** 1 (let) til 3 (svær); rækkefølgen i filen er øvelsesrækkefølgen. */
  svaerhed: 1 | 2 | 3;
  /** En stilling, der ligner en teknik, men hvor den ikke virker (færre stik at hente). */
  negativ: boolean;
  /** De resterende kort, Nord først; Syd er inde. */
  pbn: string;
  trumf: Trumf;
  /** Stik, Nord–Syd skal tage af de resterende. */
  kraev: number;
  /** Syds lovlige kort, der holder `kraev`; alle andre taber mindst ét stik. */
  noegle: Kort[];
  forklaring: Tekst[];
}

export const TEKNIKNAVNE = data.teknikker as Record<TeknikId, Tekst>;
export const STILLINGER = data.stillinger as unknown as Teknikstilling[];

/** XP for at finde nøglekortet (som en rigtig opgave i Spilplan); intet andet gemmes i trin 1. */
export const XP_RIGTIGT = 10;

export const stillingen = (p: Teknikstilling): Stilling => nyttSpil(p.pbn, p.trumf, 'S');
export const syd = (p: Teknikstilling): Kort[] => haender(p.pbn).S;
/** Antal kort tilbage pr. hånd (= antal stik at spille). */
export const antalStik = (p: Teknikstilling): number => syd(p).length;
export const lovligeKort = (p: Teknikstilling): Kort[] => lovlige(stillingen(p));

export interface Facit {
  /** Hvert lovligt kort med Nord–Syds stik i resten af spillet (DDS), bedste først. */
  kort: { kort: Kort; stik: number; noegle: boolean }[];
  /** Nord–Syds stik med det bedste kort. */
  bedste: number;
}

/** Facit regnet af DDS; nøglekortene er de kort, der giver `bedste`. */
export async function facit(p: Teknikstilling, loeser: Loeser): Promise<Facit> {
  const v = await kortVaerdier(stillingen(p), loeser);
  const bedste = Math.max(...v.map((x) => x.stik));
  const kort = v.map((x) => ({ kort: x.kort, stik: x.stik, noegle: x.stik === bedste })).sort((a, b) => b.stik - a.stik);
  return { kort, bedste };
}

export type Dom = { rigtigt: boolean; xp: number; kostede: number };

/** Dommen over et svar: rigtigt, når kortet er et nøglekort; `kostede` er stik mod det bedste kort. */
export function dom(_p: Teknikstilling, kort: Kort, f: Facit): Dom {
  const k = f.kort.find((x) => x.kort === kort);
  if (!k) throw new Error(`${kort} er ikke et lovligt kort`);
  return { rigtigt: k.noegle, xp: k.noegle ? XP_RIGTIGT : 0, kostede: f.bedste - k.stik };
}

export const spillere: readonly Spiller[] = ['N', 'E', 'S', 'W'];
