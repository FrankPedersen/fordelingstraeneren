import type { Card } from '../../domain/cards';
import { garanteredeStik, sikreStik, tabere as farvensTabere, type Haand } from './farve';

/**
 * Regnskabet for Nords og Syds hænder (SPEC-spilplan.md, Bogens regel som facit, definition 1–3 og trumfningerne i
 * definition 4). Farverne har indeks 0–3 i ordenen ♠ ♥ ♦ ♣; et kort er 0–51 som i `src/domain/cards.ts`.
 */

export type Kontrakt = '3NT' | '4H' | '4S';
export type Kontrakttype = '3NT' | '4M';

export interface RegnskabSans {
  art: 'sans';
  kontrakt: '3NT';
  /** Sikre stik pr. farve (definition 1). */
  sikre: number[];
  iAlt: number;
  /** Stikkene, kontrakten kræver: 9. */
  kraevet: number;
  /** Underskuddet (definition 3): kraevet − iAlt. */
  underskud: number;
  /** Stikkene i hver farve, regnskabet regner med (her de sikre stik); en kilde giver stik ud over dem. */
  basis: number[];
}

export interface RegnskabFarve {
  art: 'farve';
  kontrakt: '4H' | '4S';
  /** Trumffarven: 0 (♠) eller 1 (♥). */
  trumf: number;
  /** Hånden med flest trumf (ved lige mange Syd) og den anden hånd. */
  trumfhaand: Haand;
  kortTrumfhaand: Haand;
  /** G pr. farve (definition 2); 0, når trumfhånden er renonce, fordi farven så ikke har tabere (som generatoren). */
  garanti: number[];
  /** Tabere pr. farve set fra trumfhånden (definition 2). */
  tabere: number[];
  iAlt: number;
  /** Tabere, kontrakten har råd til: 13 − 10 = 3. */
  raad: number;
  /** Underskuddet (definition 3): iAlt − raad. */
  underskud: number;
  /**
   * Stikkene i hver farve, regnskabet regner med: L − tabere, hvor L er trumfhåndens længde i farven (kort ud over det
   * tredje er ikke tabere). Et stik mere er en taber mindre eller et afkast.
   */
  basis: number[];
  /**
   * Trumfninger i den korte trumfhånd pr. farve (definition 4): min(tabere i farven over den korte trumfhånds længde,
   * den korte trumfhånds trumf); 0 i trumffarven og i farver uden tabere.
   */
  trumfninger: number[];
  /** Trumfningerne i alt: summen over sidefarverne, højst den korte trumfhånds trumf. */
  trumfningerIAlt: number;
}

export type Regnskab = RegnskabSans | RegnskabFarve;

/** Valørerne 2–14 i farven f (0–3 = ♠ ♥ ♦ ♣), faldende. */
export const farvensValoerer = (haand: readonly Card[], f: number): number[] =>
  haand
    .filter((c) => Math.floor(c / 13) === f)
    .map((c) => (c % 13) + 2)
    .sort((a, b) => b - a);

const FARVERNE = [0, 1, 2, 3] as const;

/** Regnskabet for Nords og Syds hænder i kontrakten (trumfen står i kontrakten). */
export function regnskab(kontrakt: Kontrakt, nord: readonly Card[], syd: readonly Card[]): Regnskab {
  const n = FARVERNE.map((f) => farvensValoerer(nord, f));
  const s = FARVERNE.map((f) => farvensValoerer(syd, f));

  if (kontrakt === '3NT') {
    const sikre = FARVERNE.map((f) => sikreStik(n[f], s[f]));
    const iAlt = sikre.reduce((a, b) => a + b, 0);
    return { art: 'sans', kontrakt, sikre, iAlt, kraevet: 9, underskud: 9 - iAlt, basis: [...sikre] };
  }

  const trumf = kontrakt === '4S' ? 0 : 1;
  const trumfhaand: Haand = n[trumf].length > s[trumf].length ? 'N' : 'S';
  const kortTrumfhaand: Haand = trumfhaand === 'N' ? 'S' : 'N';
  const lang = (f: number) => (trumfhaand === 'N' ? n[f] : s[f]).length;
  const kort = (f: number) => (trumfhaand === 'N' ? s[f] : n[f]).length;

  const garanti = FARVERNE.map((f) => (lang(f) ? garanteredeStik(n[f], s[f]) : 0));
  const tabere = FARVERNE.map((f) => farvensTabere(n[f], s[f], trumfhaand));
  const iAlt = tabere.reduce((a, b) => a + b, 0);
  const basis = FARVERNE.map((f) => lang(f) - tabere[f]);

  // Trumfning: en sidefarve med tabere, hvor den korte trumfhånd har færre kort og mindst én trumf. Trumfningerne er
  // taberne i runderne efter den korte trumfhånds længde (blandt de tre første), højst dens trumf.
  const kortTrumf = kort(trumf);
  const trumfninger = FARVERNE.map((f) =>
    f !== trumf && tabere[f] > 0 && kort(f) < lang(f) && kortTrumf > 0 ? Math.min(tabere[f], Math.max(0, Math.min(lang(f), 3) - kort(f)), kortTrumf) : 0,
  );
  const trumfningerIAlt = Math.min(
    trumfninger.reduce((a, b) => a + b, 0),
    kortTrumf,
  );

  return {
    art: 'farve',
    kontrakt,
    trumf,
    trumfhaand,
    kortTrumfhaand,
    garanti,
    tabere,
    iAlt,
    raad: 3,
    underskud: iAlt - 3,
    basis,
    trumfninger,
    trumfningerIAlt,
  };
}
