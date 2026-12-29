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

/** Så mange spørgsmål er der højst i en runde (Franks valg 29. december 2026: korte runder med en ende). */
export const RUNDE = 5;

export interface Runde {
  spoergsmaal: readonly Valgt[];
  /** Svarene indtil nu: planens nummer (0 er den rigtige), og om situationen blev lært med svaret. */
  svar: readonly { plan: number; laert: boolean }[];
  /** Spørgsmålet på skærmen; efter det sidste vises resultatet. */
  nr: number;
}

export interface Rundevalg {
  /** Kun denne situation, når der spørges fra gennemgangen. */
  kun?: string;
  /** Runden før: situationerne med et forkert svar kommer først, og de samme spørgsmål undgås, når der er andre. */
  foer?: Runde;
}

/** Situationerne, der kan spørges om: dem, der er set, ellers den første pakke. */
function mulige(saved: FbSaved, kun?: string): readonly Situation[] {
  if (kun) return SITUATIONER.filter((s) => s.id === kun);
  const sete = SITUATIONER.filter((s) => statusFor(saved, s.id) !== 'ny');
  return sete.length ? sete : PAKKER[0];
}

export const rundensLaengde = (saved: FbSaved) => Math.min(RUNDE, mulige(saved).reduce((n, s) => n + s.spoergsmaal.length, 0));

/** Situationerne i en runde, hver én gang, med mindst ét forkert svar eller med lutter rigtige. */
export function resultatet(runde: Runde): { rigtige: number; igen: Situation[]; sidder: Situation[] } {
  const forkerte = new Set(runde.spoergsmaal.filter((_, i) => runde.svar[i] && runde.svar[i].plan !== 0).map((q) => q.situation));
  const alle = [...new Set(runde.spoergsmaal.slice(0, runde.svar.length).map((q) => q.situation))];
  return { rigtige: runde.svar.filter((x) => x.plan === 0).length, igen: alle.filter((s) => forkerte.has(s)), sidder: alle.filter((s) => !forkerte.has(s)) };
}

/**
 * En runde: først situationerne med et forkert svar i runden før, så dem, der ikke er lært (færrest rigtige i træk først), og til
 * sidst de lærte som repetition. Hver situation kommer én gang, før en kommer igen, og intet spørgsmål kommer to gange.
 */
export function nyRunde(saved: FbSaved, rng: Rng, { kun, foer }: Rundevalg = {}): Runde {
  const bland = <T>(xs: readonly T[]): T[] => {
    const ud = [...xs];
    for (let i = ud.length - 1; i > 0; i--) {
      const j = rng.int(i + 1);
      [ud[i], ud[j]] = [ud[j], ud[i]];
    }
    return ud;
  };
  const igen = new Set(foer ? resultatet(foer).igen : []);
  const plads = (s: Situation) => (igen.has(s) ? -1 : (saved.univers?.[s.id]?.raek ?? 0));
  const nylige = new Set(foer?.spoergsmaal.slice(0, foer.svar.length).map((q) => q.situation.spoergsmaal[q.nummer]));
  const koe = bland(mulige(saved, kun))
    .sort((a, b) => plads(a) - plads(b))
    .map((situation) => ({
      situation,
      numre: bland(situation.spoergsmaal.map((_, i) => i)).sort((a, b) => Number(nylige.has(situation.spoergsmaal[a])) - Number(nylige.has(situation.spoergsmaal[b]))),
    }));
  const spoergsmaal: Valgt[] = [];
  for (let lag = 0; spoergsmaal.length < RUNDE && koe.some((x) => x.numre.length > lag); lag++)
    for (const { situation, numre } of koe)
      if (spoergsmaal.length < RUNDE && numre.length > lag) spoergsmaal.push({ situation, nummer: numre[lag], orden: bland([0, 1, 2]) });
  return { spoergsmaal, svar: [], nr: 0 };
}
