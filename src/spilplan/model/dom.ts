import { kildeDom, talDom, type Tekst } from './forklaring';
import type { SpilplanOpgave } from './opgaver';

/**
 * Dommen (SPEC-spilplan.md, Opgaverne): opgave 0–2 er rigtige ved det rigtige tal, ellers forkerte. Opgave 3 er rigtig,
 * når valget er præcis kilderne; halvt rigtig, når valget er en del af kilderne og intet forkert; ellers forkert (også
 * når intet er valgt).
 */

export type Svar = { tal: number } | { farver: number[] };
export type Dom = 'rigtigt' | 'halvt' | 'forkert';

export interface Bedoemmelse {
  dom: Dom;
  /** Dommen på skærmen, fx "Rigtigt: 8 sikre stik." */
  tekst: Tekst;
}

export function bedoem(opgave: SpilplanOpgave, svar: Svar): Bedoemmelse {
  if (opgave.nr === 3) {
    if (!('farver' in svar)) throw new Error('Opgaven Find kilden svares med farver.');
    const kilderne = opgave.svar as number[];
    const valgt = [...new Set(svar.farver)].sort((a, b) => a - b);
    const forkert = valgt.some((f) => !kilderne.includes(f));
    const dom: Dom = forkert || valgt.length === 0 ? 'forkert' : valgt.length === kilderne.length ? 'rigtigt' : 'halvt';
    return { dom, tekst: kildeDom(dom, kilderne, valgt) };
  }
  if (!('tal' in svar)) throw new Error('Opgaven svares med et tal.');
  const rigtigt = svar.tal === opgave.svar;
  const hvad = opgave.nr === 1 || opgave.spoergsmaal === 'sikre' ? 'sikre' : 'tabere';
  return { dom: rigtigt ? 'rigtigt' : 'forkert', tekst: talDom(rigtigt, opgave.svar as number, svar.tal, hvad, opgave.farve) };
}
