import type { Card } from '../../domain/cards';
import type { FarverFil } from './farver';
import type { Kontrakt, Kontrakttype } from './regnskab';

/**
 * Datasættet (SPEC-spilplan.md, trin 1): `src/spilplan/content/3NT.json` og `4M.json` fra generatoren og
 * `farver.json` fra `scripts/spilplan-facit.ts`. Appen henter filerne dovent første gang, sporet åbnes.
 */

export interface DataOpgave {
  seed: number;
  kontrakt: Kontrakt;
  /** Én PBN-linje med Nord først og alle fire hænder (♠.♥.♦.♣). */
  pbn: string;
  /** Dobbeltdummy: Syds stik i kontrakten i den faktiske fordeling og i 50 fordelinger af Øst–Vests kort. */
  dd: { faktisk: number; fordelinger: number[] };
}

/** Bogens spil 1, 2 og 5 (Planen der vinder). */
export interface DataFast extends DataOpgave {
  bog: number;
}

export interface DataFil {
  kontrakt: Kontrakttype;
  generator: number;
  endplay: string;
  dato: string;
  seed: number;
  fordelinger: number;
  opgaver: DataOpgave[];
  faste: DataFast[];
}

export interface Datasaet {
  '3NT': DataFil;
  '4M': DataFil;
  farver: FarverFil;
}

export interface Haender {
  nord: Card[];
  oest: Card[];
  syd: Card[];
  vest: Card[];
}

const VALOERER = '23456789TJQKA';

/** De fire hænder fra PBN-linjen, hver sorteret stigende. */
export function haender(pbn: string): Haender {
  const dele = pbn.startsWith('N:') ? pbn.slice(2).split(' ') : [];
  if (dele.length !== 4) throw new Error(`PBN-linjen skal starte med N: og have fire hænder: ${pbn}`);
  const [nord, oest, syd, vest] = dele.map((d) => {
    const farver = d.split('.');
    if (farver.length !== 4) throw new Error(`PBN-hånden skal have fire farver: ${d}`);
    return farver.flatMap((f, s) => [...f].map((r) => s * 13 + VALOERER.indexOf(r))).sort((a, b) => a - b);
  });
  return { nord, oest, syd, vest };
}

/** Henter de tre filer (dovent). farver.json findes først, når spilplan-facit.ts har kørt. */
export async function hentDatasaet(): Promise<Datasaet> {
  const farver = import.meta.glob<FarverFil>('../content/farver.json', { import: 'default' })['../content/farver.json'];
  if (!farver) throw new Error('farver.json mangler (SPEC-spilplan.md, trin 2: node scripts/spilplan-facit.ts).');
  const [sans, farve, f] = await Promise.all([import('../content/3NT.json'), import('../content/4M.json'), farver()]);
  return { '3NT': sans.default as unknown as DataFil, '4M': farve.default as unknown as DataFil, farver: f };
}
