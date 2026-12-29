import { forloebet, opgaverI, type Opgave } from './kortfoering';

/**
 * Tallene i Planlægning i stik 1 og Tæl spilføreren ned. I stik 1 regnes de af hænderne og meldingerne; i optællingen
 * står facit i `optael`, som er skrevet af kontrolscriptet og regnet efter ved at gennemløbe alle fordelinger i
 * `optaelling.test.ts`.
 */

const HP: Record<string, number> = { A: 4, K: 3, Q: 2, J: 1 };
export const hpI = (haand: string) => [...haand].reduce((n, c) => n + (HP[c] ?? 0), 0);

export interface HpRegnskab {
  dig: number;
  bordet: number;
  syd: number;
  makker: number;
}

/** Makkers højeste antal hp: 40 minus dine, bordets og Syds mindste. */
export function makkersHp(o: Opgave): HpRegnskab {
  const dig = hpI(o.dig);
  const bordet = hpI(o.nord);
  const syd = forloebet(o).hp[0];
  return { dig, bordet, syd, makker: 40 - dig - bordet - syd };
}

/** Bordets sikre stik: kortene i følge fra esset i hver farve. */
export function sikreStik(o: Opgave): number {
  return o.nord.split('.').reduce((n, farve) => {
    let i = 0;
    while (i < farve.length && farve[i] === 'AKQJT98765432'[i]) i++;
    return n + i;
  }, 0);
}

/** Fire svar med to mellem hvert; facits plads følger opgavens nummer i temaet, så den skifter. */
export function svarTal(o: Opgave, facit: number): number[] {
  const plads = Math.min((opgaverI(o.tema).indexOf(o) * 3 + 1) % 4, Math.floor(facit / 2));
  return [0, 1, 2, 3].map((i) => facit + (i - plads) * 2);
}

export type Laengder = readonly (number | null)[];

/** Længderne med den fjerde farve udfyldt, når de tre andre er valgt. */
export function udfyldt(valgt: Laengder): (number | null)[] {
  const tomme = valgt.filter((x) => x === null).length;
  const rest = 13 - valgt.reduce<number>((n, x) => n + (x ?? 0), 0);
  return valgt.map((x) => (x === null && tomme === 1 && rest >= 0 ? rest : x));
}

export const iAlt = (l: Laengder) => l.reduce<number>((n, x) => n + (x ?? 0), 0);

