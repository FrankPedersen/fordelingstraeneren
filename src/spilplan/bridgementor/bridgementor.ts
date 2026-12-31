import data from '../content/bridgementor.json';
import { addDays } from '../../engine/dates';
import { isDue, newItem, review, type Item } from '../../engine/leitner';
import type { Kort, Spiller } from '../dds/dds';
import type { Analyse } from './analyse';
import { modspil, begynd as begyndHelt, type HeltSpil, type Parti } from '../helespil/helespil';
import type { Tekst } from '../model/forklaring';
import { erNS, kortRang, lovlige, tur, type Loeser, type Stilling } from '../spil/spil';

/**
 * BridgeMentor (docs/specs/SPEC-bridgementor.md): spil med plan før første kort, stop i skrevne kritiske stillinger,
 * hint i tre trin, facit og værktøjskasse. Modspillet er Hele spils (DDS med fast valg mellem lige gode).
 */

export interface Betingelse {
  /** Spilleren er den første i stikket. */
  udspil?: boolean;
  /** Kun denne spiller. */
  spiller?: Spiller;
  /** Stikkets farve og udspiller. */
  farveUd?: string;
  fra?: Spiller;
  /** Kortet ligger allerede i stikket. */
  iStik?: Kort;
  /** Mindst ét af kortene er endnu ikke spillet. */
  mens?: Kort[];
  /** Farven er spillet ud færre end n gange (det igangværende stik medregnet). */
  foerRunde?: { farve: string; n: number };
  /** Bordet har kun lige trumf nok til de trumfninger i farven, der mangler. */
  raad?: { farve: string; antal: number };
  /** Modparten har stadig trumfer. */
  modTrumf?: boolean;
}

export interface Stop {
  kort: Kort[] | { farve: string; under?: string };
  naar: Betingelse;
  tekst: Tekst;
}

export interface Laering {
  id: string;
  titel: Tekst;
  tekst: Tekst;
}

export type Zone = 'ingen' | 'ns' | 'oev' | 'alle';

export interface Spil {
  id: string;
  /** Spil i samme par træner samme teknik. */
  par: number;
  niveau: number;
  kontrakt: string;
  udspil: Kort;
  nord: string;
  syd: string;
  fordeling: string;
  meld: { zone: Zone; giver: string; bud: string[] };
  meldtekst: Tekst;
  planer: Tekst[];
  rigtig: number;
  stop: Stop[];
  hint: Tekst[];
  efter: Tekst;
  laering: Laering[];
  analyse: Analyse;
}

export const SPIL = data.spil as unknown as Spil[];
export const XP_LOEST = 10;
/** Efter så mange stop regnes spillet ikke for løst. */
export const MAX_STOP = 2;

export const PARNAVNE: Tekst[] = [
  { da: 'Trumfning på bordet før trumf', en: 'Ruff in dummy before drawing trumps' },
  { da: 'Hold-up', en: 'Hold-up' },
  { da: 'Indgange og forbindelser', en: 'Entries' },
  { da: 'Den farlige modspiller holdes ude', en: 'Keeping the dangerous defender out' },
  { da: 'Etablering af en sidefarve', en: 'Setting up a side suit' },
  { da: 'Knibning, og hvilken vej', en: 'Finesse, and which way' },
  { da: 'Trumfkontrol', en: 'Trump control' },
  { da: 'Eliminering og indspil', en: 'Elimination and throw-in' },
];

export const somHelt = (p: Spil): HeltSpil =>
  ({ id: p.id, teknik: 'holdup', negativ: false, kontrakt: p.kontrakt, udspil: p.udspil, fordelinger: [p.fordeling], forklaring: [] }) as unknown as HeltSpil;

export const begynd = (p: Spil): Parti => begyndHelt(somHelt(p));
export const modspillet = (p: Spil, parti: Parti, loeser: Loeser): Promise<Parti> => modspil(somHelt(p), parti, loeser);

const spillet = (s: Stilling, k: Kort) => s.historik.some((x) => x.kort === k);
/** Hvor mange gange farven er spillet ud, det igangværende stik medregnet. */
function runder(s: Stilling, farve: string): number {
  let n = 0;
  for (let i = 0; i < s.historik.length; i += 4) if (s.historik[i].kort[0] === farve) n++;
  return n;
}
/** Antal gange `hand` har trumfet farven. */
function trumfninger(s: Stilling, farve: string, hand: Spiller): number {
  let n = 0;
  for (let i = 0; i < s.historik.length; i += 4)
    if (s.historik[i].kort[0] === farve)
      n += s.historik.slice(i, i + 4).filter((x) => x.spiller === hand && x.kort[0] === s.trumf && farve !== s.trumf).length;
  return n;
}

const modpartHarTrumf = (s: Stilling) => [...s.haender.E, ...s.haender.W].some((k) => k[0] === s.trumf);

function gaelder(s: Stilling, b: Betingelse): boolean {
  if (b.udspil && s.stik.length > 0) return false;
  if (b.spiller && tur(s) !== b.spiller) return false;
  if (b.farveUd && (s.stik.length === 0 || s.stik[0][0] !== b.farveUd)) return false;
  if (b.fra && s.udspiller !== b.fra) return false;
  if (b.iStik && !s.stik.includes(b.iStik)) return false;
  if (b.mens && b.mens.every((k) => spillet(s, k))) return false;
  if (b.foerRunde && runder(s, b.foerRunde.farve) >= b.foerRunde.n) return false;
  if (b.modTrumf && !modpartHarTrumf(s)) return false;
  if (b.raad) {
    const mangler = b.raad.antal - trumfninger(s, b.raad.farve, 'N');
    const bordet = s.haender.N.filter((k) => k[0] === s.trumf).length;
    // Et trumfudspil tager ét trumfkort fra bordet; det må ikke gå ud over de trumfninger, der mangler.
    if (mangler <= 0 || bordet - 1 >= mangler) return false;
  }
  return true;
}

const rammer = (st: Stop, k: Kort): boolean =>
  Array.isArray(st.kort) ? st.kort.includes(k) : k[0] === st.kort.farve && (!st.kort.under || kortRang(k) < kortRang(`${k[0]}${st.kort.under}`));

/** Det stop, kortet udløser. Et kort stoppes aldrig, når intet andet lovligt kort må spilles. */
export function stopFor(p: Spil, s: Stilling, kort: Kort): Stop | null {
  if (!erNS(tur(s))) return null;
  const ramt = (k: Kort) => p.stop.find((st) => gaelder(s, st.naar) && rammer(st, k)) ?? null;
  const st = ramt(kort);
  return st && lovlige(s).some((k) => !ramt(k)) ? st : null;
}

/** Er det kritiske øjeblik forbi (farven spillet, trumfningerne taget)? Så siger hintet det. */
export function forbi(p: Spil, s: Stilling): boolean {
  return p.stop.every((st) => {
    const b = st.naar;
    if (b.raad) return trumfninger(s, b.raad.farve, 'N') >= b.raad.antal;
    if (b.foerRunde) return runder(s, b.foerRunde.farve) >= b.foerRunde.n || (Array.isArray(st.kort) && st.kort.every((k) => spillet(s, k)));
    if (b.mens) return b.mens.every((k) => spillet(s, k));
    if (b.modTrumf) return !modpartHarTrumf(s);
    return Array.isArray(st.kort) ? st.kort.every((k) => spillet(s, k)) : b.iStik ? spillet(s, b.iStik) && !s.stik.includes(b.iStik) : false;
  });
}

export interface Forsoeg {
  holdt: boolean;
  stop: number;
  hint: number;
}

export interface BmGemt {
  /** Spil, der er løst. */
  loest: string[];
  /** Spil, facit er vist for. */
  set: string[];
  /** Læringspunkternes id'er. */
  vaerktoej: string[];
  /** Spil, der kommer igen (tvillingen efter et stop eller en tabt kontrakt). */
  igen: Record<string, Item>;
}

export const tomtBm = (): BmGemt => ({ loest: [], set: [], vaerktoej: [], igen: {} });

export const tvilling = (p: Spil): Spil | undefined => SPIL.find((x) => x.par === p.par && x.id !== p.id);

/** Gemmer et afsluttet forsøg. XP gives første gang et spil løses uden stop, uden tredje hint og uden tidligere facit. */
export function afslut(gemt: BmGemt, p: Spil, f: Forsoeg, today: string): { gemt: BmGemt; xp: number; loest: boolean } {
  const rent = f.holdt && f.stop === 0 && f.hint < 3;
  const loest = f.holdt && f.stop < MAX_STOP;
  const xp = rent && !gemt.set.includes(p.id) && !gemt.loest.includes(p.id) ? XP_LOEST : 0;
  const igen = { ...gemt.igen };
  const gl = igen[p.id];
  if (gl && isDue(gl, today)) {
    const n = review(gl, rent ? 'fast' : 'wrong', today);
    if (rent && gl.box === 5) delete igen[p.id];
    else igen[p.id] = n;
  }
  const t = tvilling(p);
  if (t && (!f.holdt || f.stop > 0)) igen[t.id] = { ...newItem(today), due: addDays(today, 1) };
  return {
    gemt: {
      loest: loest && !gemt.loest.includes(p.id) ? [...gemt.loest, p.id] : gemt.loest,
      set: gemt.set.includes(p.id) ? gemt.set : [...gemt.set, p.id],
      vaerktoej: [...new Set([...gemt.vaerktoej, ...p.laering.map((l) => l.id)])],
      igen,
    },
    xp,
    loest,
  };
}

const ID = /^b\d{2}$/;
/** Læser det gemte felt; ukendt indhold udelades. */
export function laesBm(v: unknown): BmGemt {
  const o = (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>;
  const liste = (x: unknown, ok: (s: string) => boolean) => (Array.isArray(x) ? [...new Set(x.filter((s): s is string => typeof s === 'string' && ok(s)))] : []);
  const igen: Record<string, Item> = {};
  for (const [k, e] of Object.entries((typeof o.igen === 'object' && o.igen) || {})) {
    const i = e as Partial<Item>;
    if (ID.test(k) && i && [1, 2, 3, 4, 5].includes(i.box as number) && typeof i.due === 'string' && Array.isArray(i.log)) igen[k] = e as Item;
  }
  return { loest: liste(o.loest, (s) => ID.test(s)), set: liste(o.set, (s) => ID.test(s)), vaerktoej: liste(o.vaerktoej, (s) => s.length < 40), igen };
}
