import data from '../content/trumf.json';

/**
 * Træk trumf eller vent? (docs/specs/SPEC-traek-trumf.md): 24 faste spil, mindst tre pr. svar. `tal` og `fordeling` skrives
 * af `tools/spilplan/trumf_kontrol.py --skriv` og rettes ikke i hånden.
 */

/** Svarene i fast rækkefølge. */
export const SVAR = ['traek', 'trumf', 'afkast', 'rejs', 'kryds', 'omvendt', 'kontrol'] as const;
export type Svar = (typeof SVAR)[number];

export interface TrumfSpil {
  id: string;
  kontrakt: string;
  /** "♠.♥.♦.♣". */
  nord: string;
  syd: string;
  /** Vests udspil. */
  udspil: string;
  /** Farven, Vest fortsætter med i andet og tredje stik (kun trumfkontrol). */
  gentager?: string;
  /** Den fristende forkerte plan, tallene sammenligner med. */
  fristelse: Svar;
  svar: Svar;
  /** Prøvede fordelinger, hvor den rigtige plan og fristelsen holder kontrakten. */
  tal: { rigtig: number; anden: number; af: number };
  /** En fordeling (PBN med Nord først) til "Spil spillet selv". */
  fordeling: string;
}

type Raa = (typeof data.spil)[number] & { tal?: TrumfSpil['tal']; fordeling?: string; svar?: string; gentager?: string };

const somSvar = (art: string): Svar => art as Svar;

/** Spillene blandet, så samme svar ikke står tre gange i træk. */
const RAEKKEFOELGE = ['v01', 'n01', 'a01', 'r01', 'n02', 'v02', 'r02', 'a02', 'v03', 'a03', 'r03', 'n03', 'k01', 'k02', 'k03', 'o01', 'o02', 'o03', 't01', 'k04', 't04', 't02', 'k05', 't03'];

export const SPIL: TrumfSpil[] = RAEKKEFOELGE.map((id) => {
  const p = (data.spil as Raa[]).find((x) => x.id === id)!;
  return {
    id: p.id,
    kontrakt: p.kontrakt,
    nord: p.nord,
    syd: p.syd,
    udspil: p.udspil,
    gentager: p.gentager,
    svar: somSvar(p.svar ?? p.bind.art),
    fristelse: somSvar((p.fristelse as { art: string; svar?: string }).svar ?? p.fristelse.art),
    tal: p.tal!,
    fordeling: p.fordeling!,
  };
});

export const XP_FOR_TRUMF = 10;
