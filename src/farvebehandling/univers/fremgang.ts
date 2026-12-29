import type { Rng } from '../../engine/rng';
import type { FbSaved } from '../storage';
import { PAKKER, SITUATIONER, type Situation } from './situationer';

/**
 * Fremgangen i De 10 hyppigste: det valgfrie felt `univers` i `farvebehandling:v1`. Ingen XP, dage i træk eller
 * Leitner-kasser; dagens session er uændret.
 */

/** Så mange rigtige svar i træk skal der til, før en situation er lært. */
export const LAERT = 2;

export type Status = 'ny' | 'i-gang' | 'laert';

export function statusFor(saved: FbSaved, id: string): Status {
  const f = saved.univers?.[id];
  if (!f) return 'ny';
  return f.raek >= LAERT ? 'laert' : 'i-gang';
}

export const antalMed = (saved: FbSaved, status: Status, pakke: readonly Situation[]) => pakke.filter((s) => statusFor(saved, s.id) === status).length;

/** Pakken, fremgangen vises for: den første, der ikke er lært, ellers den sidste. */
export const aktuelPakke = (saved: FbSaved): readonly Situation[] => PAKKER.find((p) => antalMed(saved, 'laert', p) < p.length) ?? PAKKER[PAKKER.length - 1];

/** Gennemgangen er åbnet. */
export function setGennemgang(saved: FbSaved, id: string): FbSaved {
  if (saved.univers?.[id]) return saved;
  return { ...saved, univers: { ...saved.univers, [id]: { raek: 0 } } };
}

/** Et svar i Spørg mig: rigtigt tæller op, forkert begynder forfra. En situation, der er lært, bliver ved med at være det. */
export function svar(saved: FbSaved, id: string, rigtigt: boolean): FbSaved {
  const raek = saved.univers?.[id]?.raek ?? 0;
  const ny = rigtigt ? Math.min(LAERT, raek + 1) : raek >= LAERT ? raek : 0;
  return { ...saved, univers: { ...saved.univers, [id]: { raek: ny } } };
}

/** Situationen, som forsidens knap fører til: den første, der ikke er lært. */
export function naesteSituation(saved: FbSaved): number {
  const i = SITUATIONER.findIndex((s) => statusFor(saved, s.id) !== 'laert');
  return i < 0 ? 0 : i;
}

export interface Valgt {
  situation: Situation;
  /** Nummeret i situationens `spoergsmaal`. */
  nummer: number;
  /** Svarmulighedernes rækkefølge: 0 er den rigtige, 1 og 2 de forkerte. */
  orden: number[];
}

/**
 * Det næste spørgsmål: blandt de situationer, der er set (ellers den første pakke), helst en, der ikke er lært, og ikke den samme
 * som sidst. Med `kun` spørges der kun i den situation.
 */
export function vaelgSpoergsmaal(saved: FbSaved, sidst: Valgt | null, rng: Rng, kun?: string): Valgt {
  const alle = kun ? SITUATIONER.filter((s) => s.id === kun) : SITUATIONER;
  const sete = alle.filter((s) => statusFor(saved, s.id) !== 'ny');
  const mulige = sete.length ? sete : kun ? [...alle] : [...PAKKER[0]];
  const uden = mulige.filter((s) => s !== sidst?.situation);
  const andre = uden.length ? uden : mulige;
  const mangler = andre.filter((s) => statusFor(saved, s.id) !== 'laert');
  const pulje = mangler.length ? mangler : andre;
  const situation = pulje[rng.int(pulje.length)];
  const numre = situation.spoergsmaal.map((_, i) => i).filter((i) => situation !== sidst?.situation || i !== sidst.nummer);
  const orden = [0, 1, 2];
  for (let i = 2; i > 0; i--) {
    const j = rng.int(i + 1);
    [orden[i], orden[j]] = [orden[j], orden[i]];
  }
  return { situation, nummer: numre[rng.int(numre.length)], orden };
}
