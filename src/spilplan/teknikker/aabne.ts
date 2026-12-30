import data from '../content/aabne.json';
import type { Kort, Trumf } from '../dds/dds';
import type { Tekst } from '../model/forklaring';
import { kortRang, kortVaerdier, lovlige, nyttSpil, type Loeser, type Stilling } from '../spil/spil';

/**
 * Åbne kort (SPEC-aabne-kort.md): slutstillinger på 6–7 kort, hvor Syd spiller alle stik for Nord–Syd med alle hænder
 * åbne. Hvert kort bedømmes mod DDS. Filen `content/aabne.json` er skrevet i hånden og kontrolleres af `aabne.test.ts`.
 */

export type AabneTeknik = keyof typeof data.teknikker;

export interface Slutstilling {
  id: string;
  teknik: AabneTeknik;
  svaerhed: 1 | 2 | 3;
  /** Hænderne, Nord først; Syd er inde. */
  pbn: string;
  trumf: Trumf;
  /** Stik, Nord–Syd skal tage; det er samtidig det højst mulige. */
  kraev: number;
  forklaring: Tekst[];
}

export const AABNE_NAVNE = data.teknikker as Record<AabneTeknik, Tekst>;
export const SLUTSTILLINGER = data.stillinger as unknown as Slutstilling[];

export const slutstilling = (p: Slutstilling): Stilling => nyttSpil(p.pbn, p.trumf, 'S');

const FARVER = 'SHDC';

/** Modspillets faste kort: det laveste af de bedste (ved lige rang spar, hjerter, ruder, klør). */
export async function fastModspil(s: Stilling, loeser: Loeser): Promise<Kort> {
  const lov = lovlige(s);
  if (lov.length === 1) return lov[0];
  const v = await kortVaerdier(s, loeser);
  const bedst = Math.max(...v.map((x) => x.stik));
  return v
    .filter((x) => x.stik === bedst)
    .map((x) => x.kort)
    .sort((a, b) => kortRang(a) - kortRang(b) || FARVER.indexOf(a[0]) - FARVER.indexOf(b[0]))[0];
}

export interface Vurdering {
  /** Stik, kortet koster i forhold til det bedste kort. */
  koster: number;
  /** Nord–Syds højst mulige stik i alt, når kortet er spillet. */
  muligt: number;
  /** De bedste kort, da der blev valgt. */
  bedste: Kort[];
}

/** Dommen over et kort fra Nord eller Syd. */
export async function vurder(s: Stilling, kort: Kort, loeser: Loeser): Promise<Vurdering> {
  const v = await kortVaerdier(s, loeser);
  const bedst = Math.max(...v.map((x) => x.stik));
  const eget = v.find((x) => x.kort === kort);
  if (!eget) throw new Error(`${kort} er ikke et lovligt kort`);
  return { koster: bedst - eget.stik, muligt: s.ns + eget.stik, bedste: v.filter((x) => x.stik === bedst).map((x) => x.kort) };
}
