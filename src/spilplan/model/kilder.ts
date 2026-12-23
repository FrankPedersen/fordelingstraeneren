import type { Card } from '../../domain/cards';
import { binomial } from '../../domain/combinatorics';
import type { FarveFacit, FarveMaal } from './farver';
import { farvensValoerer, type Regnskab } from './regnskab';

/**
 * Kilderne til det manglende stik (SPEC-spilplan.md, definition 4). En farve er en kilde, når den kan give mindst ét
 * stik mere end regnskabet (`Regnskab.basis`) med en chance på mindst 20 %, eller når den korte trumfhånd kan trumfe en
 * taber i den. Chancerne er Farvebehandlings løsers (slået op i farver.json); trumfning regnes som sikker.
 *
 * Typen (Franks svar på session 2a, punkt 1): trumfning (kun farve); ellers etablering, når mindst halvdelen af løserens
 * chance for +1 kommer fra sidninger, linjen vinder i, også med Vest og Øst byttet om (fordelingen afgør), og knibning,
 * når mindre end halvdelen gør (honnørernes plads afgør). Er +1 højst G, vinder linjen i alle sidninger, og typen er
 * etablering.
 */

export type KildeType = 'etablering' | 'knibning' | 'trumfning';

/** Den mindste chance for +1, før en farve er en kilde: 20 % (Franks svar 5). */
export const KILDE_GRAENSE = 0.2;

export interface KildeChance {
  /** Stik ud over regnskabet: 1, 2 … */
  ekstra: number;
  /** Målet i farven: basis + ekstra (trumfning: antal trumfninger). */
  stik: number;
  /** Chancen 0–1 (1 for en sikker kilde). */
  chance: number;
  /** Løserens eksakte tal (BigInt som tekst), når løseren har regnet chancen; ellers null. */
  taeller: string | null;
  naevner: string | null;
}

export interface Kilde {
  /** Farven 0–3 (♠ ♥ ♦ ♣). */
  farve: number;
  type: KildeType;
  /** Chancen for +1, +2 … i rækkefølge; kun ekstra stik med en chance over 0. */
  chancer: KildeChance[];
  /** +1 er sikkert (chancen 1). */
  sikker: boolean;
  /** Trumfning: trumfningerne i farven (`RegnskabFarve.trumfninger`). */
  trumfninger?: number;
}

/** Sidningerne i spiltræets orden (`Game.layouts`): Vests antal i hver del, den første del yderst. */
function sidninger(dele: readonly number[]): number[][] {
  let ud: number[][] = [[]];
  for (const d of dele) ud = ud.flatMap((s) => Array.from({ length: d + 1 }, (_, w) => [...s, w]));
  return ud;
}

/** Sidningens vægt a priori (13 ledige pladser hos hver modspiller): C(26 − m, 13 − k) · ∏ C(del, w). */
function vaegt(dele: readonly number[], s: readonly number[]): bigint {
  const m = dele.reduce((a, b) => a + b, 0);
  const k = s.reduce((a, b) => a + b, 0);
  return s.reduce((p, w, i) => p * binomial(dele[i], w), binomial(26 - m, 13 - k));
}

const maalet = (f: FarveFacit, stik: number): FarveMaal | undefined => f.maal.find((m) => m.stik === stik);

/** Typen af en etablerings- eller knibningskilde for målet `stik` ud fra sidningerne i farver.json. */
export function kildeType(f: FarveFacit, stik: number): 'etablering' | 'knibning' {
  const m = maalet(f, stik);
  if (!m) throw new Error(`Målet ${stik} står ikke i farver.json.`);
  if (m.kilde === 'G') return 'etablering';
  if (m.kilde !== 'loeser' || !m.vinder) throw new Error(`Målet ${stik} er ikke en kilde.`);
  const alle = sidninger(f.dele);
  const vinder = m.vinder;
  const indeks = new Map(alle.map((s, i) => [s.join(','), i]));
  let iAlt = 0n;
  let begge = 0n;
  alle.forEach((s, i) => {
    if (vinder[i] !== '1') return;
    const w = vaegt(f.dele, s);
    iAlt += w;
    const byttet = indeks.get(s.map((x, d) => f.dele[d] - x).join(','));
    if (byttet !== undefined && vinder[byttet] === '1') begge += w;
  });
  return 2n * begge >= iAlt ? 'etablering' : 'knibning';
}

const chanceFra = (ekstra: number, m: FarveMaal): KildeChance =>
  m.kilde === 'G'
    ? { ekstra, stik: m.stik, chance: 1, taeller: null, naevner: null }
    : { ekstra, stik: m.stik, chance: m.chance, taeller: m.taeller ?? null, naevner: m.naevner ?? null };

/** Farvens kilde ved etablering eller knibning med regnskabets stik `basis` i farven, eller null, når +1 er under 20 %. */
export function farveKilde(f: FarveFacit, basis: number, farve: number): Kilde | null {
  const et = maalet(f, basis + 1);
  if (!et || !(et.kilde === 'G' || (et.kilde === 'loeser' && et.chance >= KILDE_GRAENSE))) return null;
  const chancer = [chanceFra(1, et)];
  const to = maalet(f, basis + 2);
  if (to && (to.kilde === 'G' || (to.kilde === 'loeser' && to.chance > 0))) chancer.push(chanceFra(2, to));
  return { farve, type: kildeType(f, basis + 1), chancer, sikker: et.kilde === 'G' };
}

/**
 * Alle kilder for Nords og Syds hænder, sorteret: de sikre først, derefter efter chancen for +1 (faldende); ved lige
 * chance i farvernes orden ♠ ♥ ♦ ♣. En farve står der højst én gang; kan den både trumfes og etableres, står den som
 * trumfning, fordi trumfningen er sikker.
 */
export function kilder(r: Regnskab, nord: readonly Card[], syd: readonly Card[], slaaOp: (nord: number[], syd: number[]) => FarveFacit): Kilde[] {
  const ud: Kilde[] = [];
  for (let f = 0; f < 4; f++) {
    const trumfninger = r.art === 'farve' ? r.trumfninger[f] : 0;
    if (trumfninger > 0) {
      const chancer = Array.from({ length: trumfninger }, (_, i) => ({ ekstra: i + 1, stik: i + 1, chance: 1, taeller: null, naevner: null }));
      ud.push({ farve: f, type: 'trumfning', chancer, sikker: true, trumfninger });
      continue;
    }
    const k = farveKilde(slaaOp(farvensValoerer(nord, f), farvensValoerer(syd, f)), r.basis[f], f);
    if (k) ud.push(k);
  }
  return ud.sort((a, b) => (a.sikker !== b.sikker ? (a.sikker ? -1 : 1) : b.chancer[0].chance - a.chancer[0].chance || a.farve - b.farve));
}
