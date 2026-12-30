/**
 * Analysen før planen i BridgeMentor (docs/specs/SPEC-analysetrin.md): tre udsagn, modpartens hp og regnskabet.
 * Facit bygger kun på det synlige: Nords og Syds hænder, meldingerne og udspillet.
 */

import type { Kort } from '../dds/dds';
import type { Tekst } from '../model/forklaring';
import type { Valoerer } from '../model/farve';

export type Svar = 'ja' | 'nej' | 'ukendt';

/** Udsagnet i maskinform, så testen kan prøve det på tilfældige fordelinger. */
export interface Betingelse {
  hvem: 'W' | 'E' | 'modpart';
  /** Antal kort i farven. */
  farve?: 'S' | 'H' | 'D' | 'C';
  /** Hænderne tælles i hp i stedet for kort. */
  hp?: boolean;
  /** Et bestemt kort, fx "CA". */
  kort?: Kort;
  min?: number;
  max?: number;
}

export interface Udsagn {
  tekst: Tekst;
  svar: Svar;
  hvorfor: Tekst;
  betingelse: Betingelse;
}

export interface Regnskab {
  art: 'sikre' | 'tabere';
  farver: Record<'S' | 'H' | 'D' | 'C', number>;
  hvorfor: Tekst;
}

export interface Analyse {
  /** Meldingsteksten, så længe analysen står på: kun meldingerne. */
  meldtekst: Tekst;
  udsagn: Udsagn[];
  /** Modpartens hp. */
  hp: number;
  regnskab: Regnskab;
}

export const regnskabIAlt = (r: Regnskab): number => r.farver.S + r.farver.H + r.farver.D + r.farver.C;

/** Er udsagnet sandt, når Vest og Øst har disse kort? */
export function sandt(b: Betingelse, W: readonly Kort[], E: readonly Kort[]): boolean {
  const kort = b.hvem === 'W' ? W : b.hvem === 'E' ? E : [...W, ...E];
  if (b.kort) return kort.includes(b.kort);
  const HP: Record<string, number> = { A: 4, K: 3, Q: 2, J: 1 };
  const n = b.hp ? kort.reduce((s, k) => s + (HP[k[1]] ?? 0), 0) : kort.filter((k) => k[0] === b.farve).length;
  return (b.min === undefined || n >= b.min) && (b.max === undefined || n <= b.max);
}

/**
 * Tabere, før der gøres noget, i én farve (`lang` er Syds hånd): modpartens kort sidder så lige som muligt og
 * honnørerne værst. Farven spilles fra toppen uden knibning, trumfning eller afkast, og taberne er de runder,
 * modparten vinder, blandt lige så mange runder, som Syd har kort.
 */
export function tabereFoerDer(lang: Valoerer, bord: Valoerer): number {
  const ude: number[] = [];
  for (let v = 14; v >= 2; v--) if (!lang.includes(v) && !bord.includes(v)) ude.push(v);
  const stor = Math.ceil(ude.length / 2);
  let vaerst = 0;
  const vaelg = (fra: number, a: number[]) => {
    if (a.length === stor) {
      const b = ude.filter((v) => !a.includes(v));
      vaerst = Math.max(vaerst, lang.length - vundne(lang, bord, a, b));
      return;
    }
    for (let i = fra; i <= ude.length - (stor - a.length); i++) vaelg(i + 1, [...a, ude[i]]);
  };
  vaelg(0, []);
  return vaerst;
}

/** Flest runder, parret vinder i `lang.length` runder mod to hænder, der lægger lavt, når de ikke kan vinde. */
function vundne(lang: Valoerer, bord: Valoerer, a: Valoerer, b: Valoerer): number {
  const memo = new Map<string, number>();
  const spil = (N: number[], S: number[], x: number[], y: number[]): number => {
    if (S.length === 0) return 0;
    const noegle = `${N}|${S}|${x}|${y}`;
    const kendt = memo.get(noegle);
    if (kendt !== undefined) return kendt;
    let bedst = 0;
    for (const s of S) {
      for (const n of N.length ? N : [0]) {
        const vores = Math.max(s, n);
        // Modparten svarer bedst: hver lægger enten sit laveste kort eller det billigste, der slår vores.
        const svar = (h: number[]) => {
          if (h.length === 0) return [0];
          const over = h.filter((v) => v > vores);
          return over.length ? [h[h.length - 1], over[over.length - 1]] : [h[h.length - 1]];
        };
        let mindst = 99;
        for (const p of svar(x)) {
          for (const q of svar(y)) {
            const r = (Math.max(p, q) < vores ? 1 : 0) + spil(uden(N, n), uden(S, s), uden(x, p), uden(y, q));
            mindst = Math.min(mindst, r);
          }
        }
        bedst = Math.max(bedst, mindst);
      }
    }
    memo.set(noegle, bedst);
    return bedst;
  };
  const sorter = (h: Valoerer) => [...h].sort((p, q) => q - p);
  return spil(sorter(bord), sorter(lang), sorter(a), sorter(b));
}

const uden = (h: number[], v: number) => (v ? h.filter((x) => x !== v) : h);
