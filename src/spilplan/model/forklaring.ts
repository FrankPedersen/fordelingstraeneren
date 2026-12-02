import { ikkeBygget } from './ikkeBygget';
import type { Kilde } from './kilder';
import type { Regnskab } from './regnskab';

/**
 * Teksterne i Spilplan (SPEC-spilplan.md, trin 2): al tekst som `{ da, en }`, i beskrivende form og husets ord
 * (`../CLAUDE.md`). Opgavernes navne må stå i bydeform ("Tæl stikkene", "Find kilden").
 */

export interface Tekst {
  da: string;
  en: string;
}

/** Regnskabet farve for farve, fx "♠ 3 sikre stik" eller "♥ 2 tabere". */
export function regnskabsLinjer(r: Regnskab): Tekst[] {
  void r;
  return ikkeBygget('regnskabsLinjer');
}

/** Underskuddet, fx "8 sikre stik, kontrakten kræver 9: der mangler ét stik." */
export function underskudTekst(r: Regnskab): Tekst {
  void r;
  return ikkeBygget('underskudTekst');
}

/**
 * Én kilde med type og chance, fx "♣ kipning: 50,48 % for et stik mere". En trumfning siger kun "på bordet", når den
 * korte trumfhånd er Nord; ellers "i hånden".
 */
export function kildeTekst(k: Kilde, r: Regnskab): Tekst {
  void k, r;
  return ikkeBygget('kildeTekst');
}

/** Forbeholdene i facit: trumfning regnes som sikker (uden overtrumfning og trumfudtræk), og dobbeltdummy ser alle kort. */
export function forbehold(r: Regnskab): Tekst[] {
  void r;
  return ikkeBygget('forbehold');
}
