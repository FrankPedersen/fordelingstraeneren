import { patternOf, percent, type Pattern } from '../../domain/patterns';
import { westHoldsChance } from '../model/layouts';
import { ALL_RANKS, JACK, missingCards, parseCards, rankFromSymbol, TEN, type Rank } from '../model/cards';
import type { Hand } from '../play/play';
import { planen, type Trin } from './plan';
import type { Farve } from './situationer';

/** Pladserne som i `ui/FeltKort.tsx`: W er Vest og E er Øst. */
export type Plads = 'N' | 'E' | 'S' | 'W';
export type Haender = Record<Plads, Rank[]>;

export interface Lagt {
  plads: Plads;
  kort: Rank;
}

/** Et færdigt stik; en hånd uden kort i farven er udeladt. */
export interface Stik {
  leder: Hand;
  kort: Lagt[];
  vinder: Plads;
}

const FRA: Record<Hand, readonly Plads[]> = { N: ['N', 'E', 'S', 'W'], S: ['S', 'W', 'N', 'E'] };
export const RAEKKEFOELGE = FRA;

/** Et stik af kortene i spillerækkefølge; null er en hånd uden kort i farven. */
export function stik(leder: Hand, kort: readonly (Rank | null)[]): Stik {
  const lagt = FRA[leder].flatMap((plads, i) => (kort[i] === null ? [] : [{ plads, kort: kort[i] }]));
  const vinder = lagt.reduce((a, b) => (b.kort > a.kort ? b : a)).plads;
  return { leder, kort: lagt, vinder };
}

/** `N 2 T Q 7` → stikket (formatet står i `situationer.ts`). */
export function laesStik(tekst: string): Stik {
  const [leder, ...kort] = tekst.split(' ');
  if ((leder !== 'N' && leder !== 'S') || kort.length !== 4) throw new Error(`Ukendt stik: ${tekst}`);
  return stik(leder, kort.map((k) => (k === '-' ? null : rankFromSymbol(k))));
}

export const haenderne = (farve: Pick<Farve, 'nord' | 'syd'>, vest: string, oest: string): Haender => ({
  N: parseCards(farve.nord),
  S: parseCards(farve.syd),
  W: parseCards(vest),
  E: parseCards(oest),
});

export const vores = (plads: Plads) => plads === 'N' || plads === 'S';
export const vundne = (alle: readonly Stik[]) => alle.filter((x) => vores(x.vinder)).length;

/** Antallet af kort, der lægges i alt; hvert kort er ét trin i animationen. */
export const antalTrin = (alle: readonly Stik[]) => alle.reduce((n, x) => n + x.kort.length, 0);

export interface Stilling {
  /** Stikket på feltet (nummeret fra 0); -1 før det første kort. */
  nummer: number;
  /** Kortene på feltet i den rækkefølge, de er lagt. */
  felt: Lagt[];
  /** Er stikket på feltet færdigt? */
  faerdigt: boolean;
  /** Jeres stik i de færdige stik. */
  jeres: number;
  /** De spillede kort. */
  spillet: Set<Rank>;
}

/** Stillingen efter `trin` kort. */
export function stillingen(alle: readonly Stik[], trin: number): Stilling {
  const spillet = new Set<Rank>();
  let tilbage = trin, jeres = 0, nummer = -1, faerdigt = false;
  let felt: Lagt[] = [];
  for (const [i, x] of alle.entries()) {
    if (tilbage <= 0) break;
    felt = x.kort.slice(0, tilbage);
    nummer = i;
    faerdigt = tilbage >= x.kort.length;
    felt.forEach((l) => spillet.add(l.kort));
    if (faerdigt && vores(x.vinder)) jeres++;
    tilbage -= x.kort.length;
  }
  return { nummer, felt, faerdigt, jeres, spillet };
}

/** Trinet, hvor stikket efter stillingen ved `trin` er færdigt. */
export function stikketsSlut(alle: readonly Stik[], trin: number): number {
  let sum = 0;
  for (const x of alle) {
    sum += x.kort.length;
    if (sum > trin) return sum;
  }
  return sum;
}

/**
 * Hele farven spillet efter planen med normalt modspil (`model/normalDefense.ts`; blandt ligeværdige kort lægges det
 * laveste), til Spørg mig. Når planen er brugt op, spilles jeres højeste kort ud, til hånden med flest kort er tom.
 */
export function spilPlanen(farve: Farve, vest: string, oest: string): Stik[] {
  const h = haenderne(farve, vest, oest);
  const uden = (plads: Plads, kort: Rank | null) => {
    if (kort !== null) h[plads] = h[plads].filter((k) => k !== kort);
    return kort;
  };
  const mindst = (kort: readonly Rank[]) => (kort.length ? Math.min(...kort) : null);
  const over = (kort: readonly Rank[], graense: Rank) => mindst(kort.filter((k) => k > graense));
  const alle: Stik[] = [];
  const spil = (trin: Trin) => {
    const [, anden, tredje, fjerde] = FRA[trin.fra];
    if (trin.vedRenonce && !alle.some((x) => x.kort.every((l) => l.plads !== fjerde))) return;
    const ud = uden(trin.fra, trin.ud === 'lille' ? mindst(h[trin.fra]) : trin.ud)!;
    const to = uden(anden, (ud >= TEN ? over(h[anden], ud) : null) ?? mindst(h[anden]));
    // Er planens kort brugt (damen tog knægten), har 10'eren overtaget dets plads.
    const til = trin.til !== null && trin.til > TEN && !h[tredje].includes(trin.til) && h[tredje].includes(TEN) ? TEN : trin.til;
    // En honnør, som planens kort slår, tages af planens kort.
    const honnoer = to !== null && to >= JACK && !(til !== null && til > to);
    const daekker = trin.daek ? Math.max(...h[tredje]) : trin.billigst ? (over(h[tredje], to ?? 0) ?? mindst(h[tredje])) : mindst(h[tredje]);
    const valg = honnoer ? daekker : (til ?? mindst(h[tredje]));
    const tre = uden(tredje, valg !== null && h[tredje].includes(valg) ? valg : mindst(h[tredje]));
    const vundet = Math.max(ud, tre ?? 0);
    const fire = uden(fjerde, (to !== null && to > vundet ? null : over(h[fjerde], vundet)) ?? mindst(h[fjerde]));
    alle.push(stik(trin.fra, [ud, to, tre, fire]));
  };
  planen(farve.derefter ? `${farve.plan},${farve.derefter}` : farve.plan).forEach(spil);
  while (h.N.length || h.S.length) {
    const [fra, anden] = Math.max(0, ...h.S) >= Math.max(0, ...h.N) ? (['S', 'N'] as const) : (['N', 'S'] as const);
    // Skal den anden hånd lægge et højt kort, spilles der småt til det, så to høje kort ikke falder i samme stik.
    const smaat = h[anden].length > 0 && Math.min(...h[anden]) > Math.max(0, ...h.W, ...h.E);
    spil({ fra, ud: smaat ? 'lille' : Math.max(...h[fra]), til: null, daek: false });
  }
  return alle;
}

/** Farvens fordeling på bordet, og hvor tit den og netop dette sit forekommer. */
export interface Fordeling {
  moenster: Pattern;
  /** Hvor tit farven fordeler sig sådan mellem de fire hænder (som i Fordelingstræneren), i procent. */
  procent: number;
  /** Hvor tit Vest og Øst har netop disse længder, når Nord og Syd har deres, i procent. */
  sidder: number;
}

export function fordelingen(h: Haender): Fordeling {
  const moenster = patternOf([h.S.length, h.W.length, h.N.length, h.E.length]);
  const f = westHoldsChance(h.W.length + h.E.length, h.W.length);
  return { moenster, procent: percent(moenster.hands, 1), sidder: Number((f.num * 100_000n) / f.den) / 1000 };
}

/** Alle 13 kort er fordelt, og ingen står to gange. */
export function erHel(h: Haender): boolean {
  const alle = [...h.N, ...h.E, ...h.S, ...h.W];
  return alle.length === ALL_RANKS.length && new Set(alle).size === ALL_RANKS.length && missingCards(h.N, h.S).length === h.W.length + h.E.length;
}

