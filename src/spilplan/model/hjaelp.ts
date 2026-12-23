import { existsSync, readFileSync } from 'node:fs';
import type { Card } from '../../domain/cards';
import { binomial } from '../../domain/combinatorics';
import { solve } from '../../farvebehandling/solver/solve';
import { ROOT } from '../../sprog/danskTekst';
import { appSti, fraPbn, laes, raaSti, TYPER, valoerer, type AppData, type Raa, type RaaFarve, type RaaSans, type Type } from '../data/hjaelp';
import type { Datasaet } from './datasaet';
import type { Haand } from './farve';
import type { FarveFacit, FarverFil } from './farver';
import type { OpgaveRef } from './opgaver';

/*
 * Fælles kode til accepttestene for Spilplan, trin 2 (SPEC-spilplan.md). Kun til testene. Testene læser
 * src/spilplan/content/farver.json, som `node scripts/spilplan-facit.ts` skriver, og slår selv op i den med deres egen
 * nøgle; de regner kun de farver igen med løseren, som session 2a målte til få sekunder (DIREKTE), og en lille stikprøve.
 *
 * En prøvekørsel af scriptet (`--ud <mappe>`) kan testes med SPILPLAN_FARVER=<mappe>/farver.json; så tjekker accepttest 5
 * kun de opgaver, hvis fire farver står i prøven.
 */

export const PROEVE_FARVER = process.env.SPILPLAN_FARVER;
export const FARVER_STI = PROEVE_FARVER ?? `${ROOT}src/spilplan/content/farver.json`;

/** farver.json, eller en læsbar fejl, når scriptet ikke har kørt. */
export function laesFarver(sti = FARVER_STI): FarverFil {
  if (!existsSync(sti)) throw new Error('farver.json mangler – kør spilplan-facit.ts (node scripts/spilplan-facit.ts; SPEC-spilplan.md, trin 2).');
  return JSON.parse(readFileSync(sti, 'utf8')) as FarverFil;
}

/** Appens datasæt med farver.json. */
export function datasaet(): Datasaet {
  return { '3NT': laes<AppData>(appSti('3NT')), '4M': laes<AppData>(appSti('4M')), farver: laesFarver() } as unknown as Datasaet;
}

// ---------------------------------------------------------------- nøglen og sidningerne (testens egen kode)

const NAVN = '..23456789TJQKA';
const tekst = (v: readonly number[]) => (v.length ? [...v].sort((a, b) => b - a).map((r) => NAVN[r]).join('') : '-');
/** farver.json's nøgle: valørerne faldende med AKQJT98765432, "/" imellem og "-" for en renonce. */
export const noegle = (nord: readonly number[], syd: readonly number[]) => `${tekst(nord)}/${tekst(syd)}`;

/** Farvekombinationen i farver.json; en fejl, hvis den mangler. */
export function farveFra(fil: FarverFil, nord: readonly number[], syd: readonly number[]): FarveFacit {
  const f = fil.farver[noegle(nord, syd)];
  if (!f) throw new Error(`${noegle(nord, syd)} står ikke i farver.json`);
  return f;
}

/** Sidningerne i spiltræets orden (`Game.layouts`): Vests antal i hver del, den første del yderst. */
export function sidninger(dele: readonly number[]): number[][] {
  let ud: number[][] = [[]];
  for (const d of dele) ud = ud.flatMap((c) => Array.from({ length: d + 1 }, (_, w) => [...c, w]));
  return ud;
}

/**
 * Typen efter specens regel (definition 4, Franks svar på session 2a, punkt 1): etablering, når mindst halvdelen af
 * løserens chance kommer fra sidninger, linjen vinder i, også med Vest og Øst byttet om; ellers knibning. Chancen er
 * sidningernes vægt a priori, C(26 − m, 13 − k) · ∏ C(del, w). `vinder` er "1"/"0" pr. sidning; uden `vinder` (målet er
 * højst G) vinder linjen i alle sidninger.
 */
export function typeEfterReglen(dele: readonly number[], vinder: string | undefined): 'etablering' | 'knibning' {
  const alle = sidninger(dele);
  if (vinder === undefined) return 'etablering';
  if (vinder.length !== alle.length) throw new Error(`vinder har ${vinder.length} sidninger, delene giver ${alle.length}`);
  const m = dele.reduce((a, b) => a + b, 0);
  const vaegt = (s: number[]) => s.reduce((p, w, d) => p * binomial(dele[d], w), binomial(26 - m, 13 - s.reduce((a, b) => a + b, 0)));
  const vinderSaet = new Set(alle.filter((_, i) => vinder[i] === '1').map((s) => s.join(',')));
  const byttet = (s: number[]) => s.map((w, p) => dele[p] - w).join(',');
  let chance = 0n;
  let begge = 0n;
  alle.forEach((s, i) => {
    if (vinder[i] !== '1') return;
    chance += vaegt(s);
    if (vinderSaet.has(byttet(s))) begge += vaegt(s);
  });
  return 2n * begge >= chance ? 'etablering' : 'knibning';
}

// ---------------------------------------------------------------- løseren direkte

export interface LoeserTal {
  taeller: string;
  naevner: string;
  chance: number;
  vinder: string;
}

/** Farvebehandlings løser (`solve`) direkte: målet `stik` i farven, uden spilplans egen kode. */
export function loeser(nord: readonly number[], syd: readonly number[], stik: number): LoeserTal {
  const s = solve([...nord].sort((a, b) => b - a), [...syd].sort((a, b) => b - a), { kind: 'goal', goal: stik });
  const best = s.leads[s.best];
  if (!best) throw new Error(`${noegle(nord, syd)}: målet ${stik} er afgjort fra start`);
  return { taeller: best.exact.toString(), naevner: best.weight.toString(), chance: s.value, vinder: Array.from(best.layoutValues, (v) => (v ? '1' : '0')).join('') };
}

/**
 * De farver, løseren kan regne direkte i en test (session 2a, Afklaret: målt med tre processer samtidig, hvert kald
 * højst 5 s; en testfil må højst bruge 30 s). Resten af chancerne tages fra farver.json, som scriptet kontrollerer.
 */
export const DIREKTE: readonly { navn: string; nord: number[]; syd: number[]; stik: number[]; sekunder: number }[] = [
  { navn: 'bogens spil 1, ♦ K 9 8 / E D 7 6', nord: [13, 9, 8], syd: [14, 12, 7, 6], stik: [4], sekunder: 4.7 },
  { navn: 'bogens spil 5, ♥ 6 5 4 2 / E K 7', nord: [6, 5, 4, 2], syd: [14, 13, 7], stik: [3, 4], sekunder: 2.4 },
  { navn: 'E K D x x / x x (E K D 5 4 / 3 2)', nord: [14, 13, 12, 5, 4], syd: [3, 2], stik: [4, 5], sekunder: 0.1 },
];
export const direkte = (nord: readonly number[], syd: readonly number[]) => DIREKTE.find((d) => noegle(d.nord, d.syd) === noegle(nord, syd));

// ---------------------------------------------------------------- opgaverne

export interface AlleOpgave {
  ref: OpgaveRef;
  kontrakt: string;
  pbn: string;
  nord: Card[];
  syd: Card[];
  raa: RaaSans | RaaFarve;
  bog?: number;
}

/** Alle opgaver i datasættet med generatorens regnskab (tools/spilplan/raa/), også bogens spil. */
export function alleOpgaver(): AlleOpgave[] {
  const ud: AlleOpgave[] = [];
  for (const type of TYPER) {
    const raa = laes<Raa>(raaSti(type));
    raa.opgaver.forEach((o, indeks) => {
      const h = fraPbn(o.pbn);
      ud.push({ ref: { type, liste: 'opgaver', indeks }, kontrakt: o.kontrakt, pbn: o.pbn, nord: h.N, syd: h.S, raa: o.regnskab });
    });
    raa.faste.forEach((o, indeks) => {
      const h = fraPbn(o.pbn);
      ud.push({ ref: { type, liste: 'faste', indeks }, kontrakt: o.kontrakt, pbn: o.pbn, nord: h.N, syd: h.S, raa: o.regnskab, bog: o.bog });
    });
  }
  return ud;
}

/** Regnskabets stik i farven f efter generatorens tal: sikre stik i 3NT, L − tabere i 4♥/4♠. */
export function basisRaa(o: AlleOpgave, f: number): number {
  if ('sikre' in o.raa) return o.raa.sikre[f];
  const r = o.raa as RaaFarve;
  const L = valoerer(r.trumfhaand === 'N' ? o.nord : o.syd, f).length;
  return L - r.tabere[f];
}

export const trumfhaand = (o: AlleOpgave): Haand | null => ('trumfhaand' in o.raa ? o.raa.trumfhaand : null);
export type { Type };
export { valoerer };

/** Valører i bogens notation: "E K B 9 5" → [14, 13, 11, 9, 5]. */
export const bogValoerer = (t: string) => (t === '-' ? [] : t.split(' ').map((v) => ({ E: 14, K: 13, D: 12, B: 11 })[v as 'E'] ?? Number(v)));

/** En hånd fra bogens notation (♠, ♥, ♦, ♣). */
export const bogHaand = (farver: readonly string[]): Card[] =>
  farver.flatMap((f, s) => bogValoerer(f).map((v) => s * 13 + v - 2)).sort((a, b) => a - b);
