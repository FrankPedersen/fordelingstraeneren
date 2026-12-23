/**
 * Dagens spil (docs/specs/SPEC-dagens-spil.md): ét 3NT-spil pr. dato, det samme for alle. Spillene står i
 * `public/dagens.json` (bygget af tools/spilplan/dagens.py), som også forsiden på kontraktbridge.dk læser. Datoen er
 * dansk tid, så spillet skifter ved midnat i Danmark. Løber listen tør, begynder den forfra.
 */
import { haender, type Kort, type Spiller } from '../dds/dds';
import { nyttSpil, spilKort, type Stilling } from '../spil/spil';

export interface DagensData {
  /** Datoen for det første spil (ÅÅÅÅ-MM-DD). */
  start: string;
  spil: { pbn: string; udspil: Kort }[];
}

export interface DagensSpil {
  dato: string;
  /** Seed til modspillet, så alle møder samme modspil. */
  seed: number;
  udspil: Kort;
  /** Stillingen efter udspillet; Nord er i tur. */
  start: Stilling;
  alle: Record<Spiller, Kort[]>;
}

export const dansDato = (nu = Date.now()): string => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Copenhagen', year: 'numeric', month: '2-digit', day: '2-digit' }).format(nu);

const dagNr = (dato: string) => {
  const [a, m, d] = dato.split('-').map(Number);
  return Date.UTC(a, m - 1, d) / 86_400_000;
};

export function dagensSpil(data: DagensData, dato: string): DagensSpil {
  const n = data.spil.length;
  const i = (((dagNr(dato) - dagNr(data.start)) % n) + n) % n;
  const { pbn, udspil } = data.spil[i];
  return { dato, seed: dagNr(dato), udspil, start: spilKort(nyttSpil(pbn, 'NT', 'W'), udspil), alle: haender(pbn) };
}

export async function hentDagens(): Promise<DagensData> {
  const svar = await fetch(`${import.meta.env.BASE_URL}dagens.json`);
  if (!svar.ok) throw new Error(`dagens.json: ${svar.status}`);
  return (await svar.json()) as DagensData;
}
