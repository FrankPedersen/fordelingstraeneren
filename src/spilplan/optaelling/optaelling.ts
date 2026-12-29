import data from '../content/optaelling.json';
import type { Spiller } from '../dds/dds';

/**
 * Tæl modspillerne ud (SPEC-taelmodspillerne.md): 12 spil, som brugeren følger stik for stik. Spillene og deres kort skrives
 * af `tools/optaelling/byg.py` (aldrig i hånden); her læses de, og svarene og facits tal regnes.
 */

export type Farve = 'S' | 'H' | 'D' | 'C';
export const FARVER: readonly Farve[] = ['S', 'H', 'D', 'C'];
export type Metode = 'vest' | 'oest' | 'top';
export type Niveau = 1 | 2 | 3;

export interface TaelSpil {
  id: string;
  niveau: Niveau;
  kontrakt: string;
  /** Giveren; meldingerne står i urets retning fra den. */
  giver: Spiller;
  meldinger: string[];
  /** Vest har spærret, så meldingen peger på noget. */
  markant: boolean;
  /** PBN-hænder ("AKQ.T9.…"), farverne i rækkefølgen ♠♥♦♣. */
  haender: Record<Spiller, string>;
  stik: string[][];
  udspillere: string;
  /** Hånden, der er inde ved stoppet. */
  inde: Spiller;
  /** Farven med den manglende dame. */
  krit: Farve;
  svar: Metode;
  /** Vests og Østs længde fra start i den afgørende farve. */
  laengder: [number, number];
  /** Efter hvilket stik Vests længde i farven kunne regnes. */
  kendt: Record<Farve, number>;
  pauser?: { efter: number; farve: Farve }[];
  valg?: { efter: number };
}

export const SPIL = data.spil as unknown as TaelSpil[];
export const XP_LOEST = 10;


/** Håndens kort som "SA", "H7" …, højeste først i hver farve. */
export function kortAf(pbn: string): string[] {
  return pbn.split('.').flatMap((s, i) => [...s].map((r) => FARVER[i] + r));
}

export const laengde = (pbn: string, farve: Farve) => pbn.split('.')[FARVER.indexOf(farve)].length;

/** Antal kort, Nord og Syd mangler i farven (dem, modspillerne har). */
export const mangler = (p: TaelSpil, farve: Farve) => 13 - laengde(p.haender.N, farve) - laengde(p.haender.S, farve);

export const vestLaengde = (p: TaelSpil, farve: Farve) => laengde(p.haender.W, farve);

/** Nords eller Syds kort efter de første `antal` stik. */
export function rest(p: TaelSpil, hvem: 'N' | 'S', antal: number): string[] {
  const spillet = new Set(p.stik.slice(0, antal).flat());
  return kortAf(p.haender[hvem]).filter((k) => !spillet.has(k));
}

/** Stik nr. `nr` (fra 1) med udspilleren først. */
export function stikket(p: TaelSpil, nr: number): { spiller: Spiller; kort: string }[] {
  const raekke: Spiller[] = ['N', 'E', 'S', 'W'];
  const fra = raekke.indexOf(p.udspillere[nr - 1] as Spiller);
  return p.stik[nr - 1].map((kort, i) => ({ spiller: raekke[(fra + i) % 4], kort }));
}

/** Antal stik, Nord og Syd stadig mangler for kontrakten, når spillet stopper. */
export function kravIgen(p: TaelSpil): number {
  const vindere = [...p.udspillere.slice(1, p.stik.length), p.inde];
  return Number(p.kontrakt[0]) + 6 - vindere.filter((s) => s === 'N' || s === 'S').length;
}

/** Kan Vests længde i farven regnes efter de viste stik? */
export const kanRegnes = (p: TaelSpil, farve: Farve, antal: number) => p.kendt[farve] <= antal;

/** Det rigtige svar på "Hvad spilles nu?": knib straks, når den afgørende farves fordeling er kendt. */
export const knibStraks = (p: TaelSpil) => kanRegnes(p, p.krit, p.valg!.efter);

/** Fordelingerne, hvor den rigtige metode holder, og alle. Damen ligger hos den ene i forholdet mellem længderne. */
export function chance(p: TaelSpil): { gode: number; alle: number; procent: number } {
  const [v, o] = p.laengder;
  // Med lige lange hænder i den afgørende farve toppes den: damen falder altid.
  const gode = p.svar === 'top' ? v + o : p.svar === 'vest' ? v : o;
  return { gode, alle: v + o, procent: Math.round((100 * gode) / (v + o)) };
}

/** Løst, når længderne (niveau 1: kun den afgørende) og metoden er rigtige, og intet forkert valg er truffet. */
export function rigtigt(p: TaelSpil, svar: Partial<Record<Farve, number>>, metode: Metode): { laengder: boolean; metode: boolean } {
  return { laengder: spoergFarver(p).every((f) => svar[f] === vestLaengde(p, f)), metode: metode === p.svar };
}

/** Farverne, der spørges om ved stoppet. */
export const spoergFarver = (p: TaelSpil): readonly Farve[] => (p.niveau === 1 ? [p.krit] : FARVER);
