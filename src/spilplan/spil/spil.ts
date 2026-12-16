/**
 * Spil kort for kort (SPEC-spilplan-v2.md, trin 2): reglerne for et spil med fire åbne hænder, modspillets valg og
 * "hvad kostede kortet?". Ren model uden skærm. DDS kommer udefra som en `Loeser` (arbejderen i appen, wasm i Node i
 * testene), så filen ikke ved noget om wasm.
 */
import { mulberry32, type Rng } from '../../engine/rng';
import { haender as laesHaender, type Farve, type Kort, type KortVaerdi, type SolveBoardSpoergsmaal, type Spiller, type Trumf } from '../dds/dds';

export type Loeser = (sp: SolveBoardSpoergsmaal) => Promise<KortVaerdi[]>;

const RAEKKE: readonly Spiller[] = ['N', 'E', 'S', 'W'];
const RANG = '23456789TJQKA';
const FARVER: readonly Farve[] = ['S', 'H', 'D', 'C'];

/** Syd er spilfører; Syd og Nord spilles af brugeren, Øst og Vest af modspillet. */
export const NS: readonly Spiller[] = ['N', 'S'];
export const erNS = (p: Spiller) => p === 'N' || p === 'S';

/** Kontraktens stik: 3NT = 9, 4♥ = 10. */
export const kravStik = (kontrakt: string): number => 6 + Number(kontrakt[0]);
export const trumfFra = (kontrakt: string): Trumf => (kontrakt.endsWith('NT') ? 'NT' : (kontrakt[1] as Farve));

/** Brugeren får 5 XP for at gennemføre et spil, og intet andet gemmes (Franks svar 3, 16. december 2026). */
export const XP_FOR_SPIL = 5;

export interface Spillet {
  spiller: Spiller;
  kort: Kort;
}

export interface Stilling {
  /** De resterende kort pr. spiller; kortene i det igangværende stik er ikke med. */
  haender: Record<Spiller, Kort[]>;
  trumf: Trumf;
  /** Hvem der spillede (eller skal spille) det første kort i det igangværende stik. */
  udspiller: Spiller;
  stik: Kort[];
  /** Stik taget af Nord–Syd og Øst–Vest indtil nu. */
  ns: number;
  ew: number;
  /** Farver, en spiller har vist sig renonce i (kunne ikke bekende). */
  renonce: Record<Spiller, Farve[]>;
  historik: Spillet[];
}

export const kortRang = (k: Kort) => RANG.indexOf(k[1]);

export function nyttSpil(pbn: string, trumf: Trumf, udspiller: Spiller = 'W'): Stilling {
  return {
    haender: laesHaender(pbn),
    trumf,
    udspiller,
    stik: [],
    ns: 0,
    ew: 0,
    renonce: { N: [], E: [], S: [], W: [] },
    historik: [],
  };
}

export const tur = (s: Stilling): Spiller => RAEKKE[(RAEKKE.indexOf(s.udspiller) + s.stik.length) % 4];
export const erFaerdig = (s: Stilling) => s.stik.length === 0 && RAEKKE.every((p) => s.haender[p].length === 0);

/** Lovlige kort: bekend farve, hvis man kan. */
export function lovlige(s: Stilling): Kort[] {
  const hand = s.haender[tur(s)];
  if (s.stik.length === 0) return [...hand];
  const farve = s.stik[0][0];
  const bekend = hand.filter((k) => k[0] === farve);
  return bekend.length > 0 ? bekend : [...hand];
}

/** Hvem der vinder et fuldt stik. */
export function stikVinder(stik: Kort[], udspiller: Spiller, trumf: Trumf): Spiller {
  const farve = stik.some((k) => k[0] === trumf) ? trumf : stik[0][0];
  let bedst = -1;
  stik.forEach((k, i) => {
    if (k[0] === farve && (bedst < 0 || kortRang(k) > kortRang(stik[bedst]))) bedst = i;
  });
  return RAEKKE[(RAEKKE.indexOf(udspiller) + bedst) % 4];
}

export function spilKort(s: Stilling, kort: Kort): Stilling {
  if (!lovlige(s).includes(kort)) throw new Error(`${kort} er ikke et lovligt kort`);
  const spiller = tur(s);
  const haender = { ...s.haender, [spiller]: s.haender[spiller].filter((k) => k !== kort) };
  const renonce = { ...s.renonce };
  if (s.stik.length > 0 && kort[0] !== s.stik[0][0] && !renonce[spiller].includes(s.stik[0][0] as Farve)) {
    renonce[spiller] = [...renonce[spiller], s.stik[0][0] as Farve];
  }
  const stik = [...s.stik, kort];
  const historik = [...s.historik, { spiller, kort }];
  if (stik.length < 4) return { ...s, haender, stik, renonce, historik };
  const vinder = stikVinder(stik, s.udspiller, s.trumf);
  return {
    ...s,
    haender,
    stik: [],
    udspiller: vinder,
    ns: s.ns + (erNS(vinder) ? 1 : 0),
    ew: s.ew + (erNS(vinder) ? 0 : 1),
    renonce,
    historik,
  };
}

/** Hånden i PBN som DDS vil have den: faldende kort i ♠ ♥ ♦ ♣. */
function pbnHaand(kort: Kort[]): string {
  return FARVER.map((f) =>
    kort.filter((k) => k[0] === f).sort((a, b) => kortRang(b) - kortRang(a)).map((k) => k[1]).join(''),
  ).join('.');
}

export const pbnFra = (h: Record<Spiller, Kort[]>) => 'N:' + RAEKKE.map((p) => pbnHaand(h[p])).join(' ');

export function spoergsmaal(s: Stilling): SolveBoardSpoergsmaal {
  return { pbn: pbnFra(s.haender), trumf: s.trumf, udspiller: s.udspiller, stik: s.stik };
}

/** Værdien af hvert lovligt kort for den, der skal spille: stik til dens side i resten af spillet. */
export async function kortVaerdier(s: Stilling, loeser: Loeser): Promise<KortVaerdi[]> {
  return loeser(spoergsmaal(s));
}

/** Modspillets kort: DDS' bedste, og seedet tilfældigt mellem lige gode (Franks svar 1). */
export async function modspilsKort(s: Stilling, loeser: Loeser, rng: Rng): Promise<Kort> {
  const lov = lovlige(s);
  if (lov.length === 1) return lov[0];
  const vaerdier = await kortVaerdier(s, loeser);
  const bedst = Math.max(...vaerdier.map((v) => v.stik));
  // Samme rækkefølge som lovlige(), så seedet giver samme kort hver gang.
  const kandidater = lov.filter((k) => vaerdier.find((v) => v.kort === k)?.stik === bedst);
  return kandidater[rng.int(kandidater.length)];
}

// ---------------------------------------------------------------- hvad kostede kortet?

export type Art = 'tvunget' | 'ok' | 'aabne' | 'reel';

export interface Bedoemmelse {
  kort: Kort;
  spiller: Spiller;
  art: Art;
  /** Stik, kortet kostede mod det bedste kort med åbne kort (0 for tvungne og de bedste). */
  kostede: number;
  /** Det bedste kort med åbne kort (første, hvis flere er lige gode). */
  bedste: Kort;
  /** Gennemsnittet af stik over fordelinger, brugeren kunne se, for kortet og for det bedste (kun hvis udregnet). */
  snit?: { kortet: number; bedste: number };
}

/** Antal fordelinger af Vests og Østs skjulte kort, et kort sammenlignes over, når det koster stik med åbne kort. */
export const FORDELINGER = 20;
/** Et kort, der højst er så langt under det bedste i snit, regnes for rimeligt ud fra det, der kan ses. */
export const TOLERANCE = 0.1;

/**
 * Vests og Østs skjulte kort blandet om (seedet) med de samme antal kort pr. hånd, så ingen står med kort i en farve, de
 * har vist sig renonce i. Spilførerens kort og de spillede kort er uændrede. Går det ikke efter 200 forsøg, lægges
 * kortene, så reglen overholdes så godt som muligt.
 */
export function bland(s: Stilling, rng: Rng): Stilling {
  const antalE = s.haender.E.length;
  const pulje = [...s.haender.E, ...s.haender.W];
  const ok = (p: 'E' | 'W', k: Kort) => !s.renonce[p].includes(k[0] as Farve);
  let bedst: { E: Kort[]; W: Kort[]; brud: number } | null = null;
  for (let forsoeg = 0; forsoeg < 200; forsoeg++) {
    const blandet = [...pulje];
    for (let i = blandet.length - 1; i > 0; i--) {
      const j = rng.int(i + 1);
      [blandet[i], blandet[j]] = [blandet[j], blandet[i]];
    }
    const E = blandet.slice(0, antalE);
    const W = blandet.slice(antalE);
    const brud = E.filter((k) => !ok('E', k)).length + W.filter((k) => !ok('W', k)).length;
    if (!bedst || brud < bedst.brud) bedst = { E, W, brud };
    if (brud === 0) break;
  }
  return { ...s, haender: { ...s.haender, E: bedst!.E, W: bedst!.W } };
}

/**
 * Hvad kostede kortet? Stillingen er før kortet, og spilleren er Nord eller Syd. Et kort, der er lige så godt som det
 * bedste med åbne kort, er "ok". Koster det stik, sammenlignes det over `fordelinger` blandinger af Vests og Østs skjulte
 * kort: er det i snit højst `TOLERANCE` stik under det bedste kort i snit, var det rimeligt ud fra det, spilføreren kan
 * se ("aabne"); ellers er det en reel fejl. Det er en tilnærmelse (dobbeltdummy over gættede fordelinger), og facit siger det.
 */
export async function bedoemKort(
  s: Stilling,
  kort: Kort,
  loeser: Loeser,
  rng: Rng,
  fordelinger = FORDELINGER,
): Promise<Bedoemmelse> {
  const spiller = tur(s);
  const lov = lovlige(s);
  if (!lov.includes(kort)) throw new Error(`${kort} er ikke et lovligt kort`);
  if (lov.length === 1) return { kort, spiller, art: 'tvunget', kostede: 0, bedste: kort };
  const vaerdier = await kortVaerdier(s, loeser);
  const vaerdi = (v: KortVaerdi[], k: Kort) => v.find((x) => x.kort === k)?.stik ?? 0;
  const top = Math.max(...vaerdier.map((v) => v.stik));
  const bedste = lov.find((k) => vaerdi(vaerdier, k) === top)!;
  const kostede = top - vaerdi(vaerdier, kort);
  if (kostede === 0) return { kort, spiller, art: 'ok', kostede, bedste };

  const sum = new Map<Kort, number>(lov.map((k) => [k, 0]));
  for (let i = 0; i < fordelinger; i++) {
    const v = await kortVaerdier(bland(s, rng), loeser);
    for (const k of lov) sum.set(k, sum.get(k)! + vaerdi(v, k));
  }
  const snit = (k: Kort) => sum.get(k)! / fordelinger;
  const bedsteSnit = Math.max(...lov.map(snit));
  const art: Art = snit(kort) >= bedsteSnit - TOLERANCE ? 'aabne' : 'reel';
  return { kort, spiller, art, kostede, bedste, snit: { kortet: snit(kort), bedste: bedsteSnit } };
}

// ---------------------------------------------------------------- hele spillet

export interface Resultat {
  /** Nord–Syds stik og kontraktens krav. */
  ns: number;
  krav: number;
  /** Alle kort Nord og Syd har spillet, med bedømmelse. */
  bedoemmelser: Bedoemmelse[];
  /** Summen af stik, kortene kostede med åbne kort; med DDS-modspil er den præcis kontraktens værdi minus stikkene. */
  tabteStik: number;
  reelle: number;
}

/**
 * Spiller et helt spil. `vaelg` giver Nords eller Syds næste kort (brugerens valg, eller en spiller i testene);
 * Vest og Øst spiller `modspilsKort`. `bedoem` kan slås fra (spillet kører så uden den dyre sammenligning).
 */
export async function spilHele(
  pbn: string,
  kontrakt: string,
  loeser: Loeser,
  vaelg: (s: Stilling) => Promise<Kort> | Kort,
  seed: number,
  valg: { fordelinger?: number; paaKort?: (s: Stilling, b: Bedoemmelse) => void } = {},
): Promise<Resultat> {
  const rng = mulberry32(seed);
  let s = nyttSpil(pbn, trumfFra(kontrakt));
  const bedoemmelser: Bedoemmelse[] = [];
  while (!erFaerdig(s)) {
    if (erNS(tur(s))) {
      const kort = await vaelg(s);
      const b = await bedoemKort(s, kort, loeser, rng, valg.fordelinger);
      bedoemmelser.push(b);
      valg.paaKort?.(s, b);
      s = spilKort(s, kort);
    } else {
      s = spilKort(s, await modspilsKort(s, loeser, rng));
    }
  }
  return {
    ns: s.ns,
    krav: kravStik(kontrakt),
    bedoemmelser,
    tabteStik: bedoemmelser.reduce((a, b) => a + b.kostede, 0),
    reelle: bedoemmelser.filter((b) => b.art === 'reel').length,
  };
}
