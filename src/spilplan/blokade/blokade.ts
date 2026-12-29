import data from '../content/blokade.json';

/**
 * Indgange og blokader (docs/specs/SPEC-udspil-slem-og-blokader.md): 21 faste spil: tolv i
 * 3NT, to i farvekontrakt (v04, v05), fire om dyk (docs/specs/SPEC-hold-1-og-dyk.md) og tre sikkerhedsspil
 * (docs/specs/SPEC-hold-2-spil.md). Hver svarmulighed
 * er en plan (de kort, Nord og Syd lægger). `tal` og `fordeling` skrives af `tools/spilplan/blokade_kontrol.py --skriv`
 * og rettes ikke i hånden.
 */

export interface BlokadeSpil {
  id: string;
  kontrakt: string;
  /** "♠.♥.♦.♣". */
  nord: string;
  syd: string;
  /** Vests udspil. */
  udspil: string;
  /** Indekset for den rigtige plan. */
  svar: number;
  /** Antal prøvede fordelinger, hvor hver plan holder kontrakten. */
  tal: { valg: number[]; af: number };
  /** En fordeling (PBN med Nord først) til "Spil spillet selv". */
  fordeling: string;
}

type Raa = (typeof data.spil)[number] & { tal?: BlokadeSpil['tal']; fordeling?: string };

/** Spillene blandet, så samme type ikke står to gange i træk. */
const RAEKKEFOELGE = ['k01', 'o01', 'v01', 'a01', 'k02', 'v02', 'o02', 'a02', 'k03', 'o03', 'a03', 'v03', 'd01', 's01', 'v04', 'd04', 's02', 'd02', 'v05', 's03', 'd03'];

export const SPIL: BlokadeSpil[] = RAEKKEFOELGE.map((id) => {
  const p = (data.spil as Raa[]).find((x) => x.id === id)!;
  return { id, kontrakt: p.kontrakt, nord: p.nord, syd: p.syd, udspil: p.udspil, svar: p.svar, tal: p.tal!, fordeling: p.fordeling! };
});

export const XP_FOR_BLOKADE = 10;
