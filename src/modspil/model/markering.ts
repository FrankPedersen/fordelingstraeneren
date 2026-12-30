import type { Card } from '../../domain/cards';
import type { Facit, Forsinket, Signal } from './loeser';
import { kanIkkeAfgoeres, tvetydig } from './loeser';
import { gaeldende, regel, type KategoriId, type Kontraktart, type Profil } from './metoder';
import { kontraktart, trumf, type Kontrakt } from './udspil';

/**
 * Markeringerne i Modspil (SPEC-modspil.md, øvelse 4–7, og accepttest 4–5): tilspillet til makkers udspil (kald eller
 * afvisning, romersk kald og længde efter ALA-kongen), første afkast og omvendt forsinket kald. Aflæsningen bruger de
 * kort, læseren kan se; et kort er lavt, når det er et af de to laveste, læseren ikke kan se (også i første afkast).
 */

/** Læses kortet som den længde, makker har? Lavt er et af de to laveste kort, læseren ikke kan se. */
export function kanViseLaengde(kort: number, synlige: readonly number[], antal: number, profil: Profil): boolean {
  const lavereUsete = Array.from({ length: kort - 2 }, (_, i) => i + 2).filter((v) => !synlige.includes(v)).length;
  return (lavereUsete < 2) === (regel(profil, 'laengde', 'sans').lavtErLige === erLige(antal));
}

/**
 * Kortet, der viser længden med kortene `haand` (alle makkers kort i farven): det laveste eller det højeste under B. Null,
 * når læseren, der ser `synlige`, ville læse det som den forkerte længde.
 */
export function laengdekort(haand: readonly number[], synlige: readonly number[], profil: Profil): number | null {
  const smaa = haand.filter((v) => v < 11);
  if (!smaa.length) return null;
  const lavt = regel(profil, 'laengde', 'sans').lavtErLige === erLige(haand.length);
  const kort = lavt ? Math.min(...smaa) : Math.max(...smaa);
  return kanViseLaengde(kort, synlige, haand.length, profil) ? kort : null;
}

export interface Tilspil {
  kontrakt: Kontrakt;
  /** Vests valører i farven før udspillet. */
  udspiller: readonly number[];
  /** Vests udspil (en honnør). */
  udspil: number;
  /** Bordets valører i farven før stikket (bordet lægger sit laveste). */
  bord: readonly number[];
  /** Østs kort. */
  tilspil: number;
}

/** Hvad tilspillet viser: kald eller afvisning, romersk kald (mod farve) eller længde (efter ALA-kongen mod sans). */
export type Tilspilsart = 'kald' | 'romersk' | 'laengde';

export function tilspilsart(kontrakt: Kontrakt, udspil: number, profil: Profil): Tilspilsart {
  const art = kontraktart(kontrakt);
  if (regel(profil, 'kald', art).romersk) return 'romersk';
  if (art === 'sans' && udspil === 13 && regel(profil, 'honnoerudspil', art).kongenBederOmLaengde) return 'laengde';
  return 'kald';
}

/** Beder kongen mod sans først om makkers honnør (konge for afblokering)? */
export function kongeForAfblokering(kontrakt: Kontrakt, udspil: number, profil: Profil): boolean {
  return udspil === 13 && kontraktart(kontrakt) === 'sans' && regel(profil, 'honnoerudspil', 'sans').foerstHonnoer === true;
}

/** Honnørerne, makker lægger på kongen: es, dame og knægt. */
export const erAfblokering = (v: number): boolean => v === 14 || v === 12 || v === 11;

/** Makkers kort på kongen for afblokering: den højeste af hans honnører, ellers et højt eller lavt kort for længden. */
export function vaelgAfblokering(oest: readonly number[], profil: Profil): number {
  const x = [...oest].sort((a, b) => a - b);
  const honnoer = x.filter(erAfblokering).pop();
  if (honnoer !== undefined) return honnoer;
  const lavt = regel(profil, 'laengde', 'sans').lavtErLige === erLige(x.length);
  return lavt ? x[0] : x[x.length - 1];
}

/** Metoden, der afgør tilspillet. */
export function tilspilsmetode(kontrakt: Kontrakt, udspil: number, profil: Profil): { kategori: KategoriId; id: string } {
  const art = kontraktart(kontrakt);
  return gaeldende(profil, tilspilsart(kontrakt, udspil, profil) === 'laengde' ? 'laengde' : 'kald', art);
}

const erLige = (v: number): boolean => v % 2 === 0;

/** Romersk kald: hvorfor kortet læses, som det gør (til forklaringen). */
export type RomerskGrund = 'laveste-ulige' | 'ulige' | 'hoej-ulige' | 'lille-lige' | 'hoej-lige' | 'singleton-paa-bordet' | 'intet-ulige';

/** Aflæsningen af Østs tilspil i detaljer. */
export interface TilspilsAflaesning {
  facit: Facit;
  metode: { kategori: KategoriId; id: string };
  art: Tilspilsart;
  /** Farvens kort, Vest ikke kan se (Østs kort er med), stigende. */
  usete: number[];
  /** Kortet er et af de to laveste i `usete`. */
  lavt: boolean;
  /** Romersk kald: grunden. */
  grund?: RomerskGrund;
  /** Længden: Østs mulige antal kort og antallet af kort hos Øst og Syd tilsammen. */
  oestsLaengder?: number[];
  skjulte?: number;
  /** Konge for afblokering: honnørerne, spilfører må have, fordi makker ikke lagde en, stigende. */
  sydsHonnoerer?: number[];
}

function romersk(c: number, usete: readonly number[], bordLaengde: number): { facit: Facit; grund: RomerskGrund } {
  const ulige = usete.filter((v) => !erLige(v));
  if (erLige(c)) {
    if (bordLaengde === 1) return { facit: tvetydig(), grund: 'singleton-paa-bordet' };
    if (ulige.length === 0) return { facit: tvetydig(), grund: 'intet-ulige' };
    const lige = usete.filter(erLige);
    return lige.indexOf(c) < 2 ? { facit: { type: 'signal', signal: 'skift-lav' }, grund: 'lille-lige' } : { facit: { type: 'signal', signal: 'skift-hoej' }, grund: 'hoej-lige' };
  }
  if (c === ulige[0]) return { facit: { type: 'signal', signal: 'kald' }, grund: 'laveste-ulige' };
  const toHoejeste = ulige.slice(Math.max(0, ulige.length - 2));
  if (c >= 9 && toHoejeste.includes(c)) return { facit: { type: 'signal', signal: 'skift' }, grund: 'hoej-ulige' };
  return { facit: { type: 'signal', signal: 'kald' }, grund: 'ulige' };
}

export function aflaesTilspilDetaljer(t: Tilspil, profil: Profil): TilspilsAflaesning {
  const synlige = new Set([...t.udspiller, ...t.bord]);
  const usete: number[] = [];
  for (let v = 2; v <= 14; v++) if (!synlige.has(v)) usete.push(v);
  if (!usete.includes(t.tilspil)) throw new Error('Østs kort kan Vest se');
  const lavt = usete.indexOf(t.tilspil) < 2;
  const art = tilspilsart(t.kontrakt, t.udspil, profil);
  const metode = tilspilsmetode(t.kontrakt, t.udspil, profil);
  const kart = kontraktart(t.kontrakt);
  if (art === 'romersk') {
    const { facit, grund } = romersk(t.tilspil, usete, t.bord.length);
    return { facit, metode, art, usete, lavt, grund };
  }
  if (art === 'laengde') {
    const lige = regel(profil, 'laengde', kart).lavtErLige === lavt;
    const skjulte = 13 - t.udspiller.length - t.bord.length;
    // Konge for afblokering: makker lagde ingen honnør, så spilfører har dem, Vest ikke kan se.
    const foerst = kongeForAfblokering(t.kontrakt, t.udspil, profil);
    if (foerst && erAfblokering(t.tilspil)) throw new Error('Østs honnør viser ikke længden');
    const sydsHonnoerer = foerst ? usete.filter(erAfblokering) : undefined;
    const oestsLaengder: number[] = [];
    for (let n = 1; n <= skjulte - (sydsHonnoerer?.length ?? 0); n++) if (erLige(n) === lige) oestsLaengder.push(n);
    if (!oestsLaengder.length) throw new Error('Øst kan ikke have det antal kort');
    const syd = oestsLaengder.map((n) => skjulte - n).sort((a, b) => a - b);
    const facit: Facit = syd.length <= 2 ? { type: 'laengder', laengder: syd } : kanIkkeAfgoeres();
    return { facit, metode, art, usete, lavt, oestsLaengder, skjulte, sydsHonnoerer };
  }
  const kald = regel(profil, 'kald', kart).hoejtErKald !== lavt;
  return { facit: { type: 'signal', signal: kald ? 'kald' : 'afvisning' }, metode, art, usete, lavt };
}

/** Vests aflæsning af Østs tilspil (øvelse 4): signal, spilførers længder, kan ikke afgøres eller tvetydig. */
export function aflaesTilspil(t: Tilspil, profil: Profil): Facit {
  return aflaesTilspilDetaljer(t, profil).facit;
}

/** Ønskerne, Øst kan vise med sine kort i farven (øvelse 5); tom, når opgaven ikke kan stilles. */
export function muligeOensker(kontrakt: Kontrakt, udspil: number, oest: readonly number[], profil: Profil): Signal[] {
  const art = tilspilsart(kontrakt, udspil, profil);
  if (art === 'laengde') return [];
  if (art === 'romersk') {
    const ud: Signal[] = [];
    if (oest.some((v) => !erLige(v))) ud.push('kald');
    if (oest.some((v) => (erLige(v) && v <= 10) || (!erLige(v) && v >= 9))) ud.push('skift-lav', 'skift-hoej');
    return ud;
  }
  return oest.filter((v) => v <= 10).length >= 2 ? ['kald', 'afvisning'] : [];
}

/** Østs kort, når han vil vise `onske` (øvelse 5). Nødløsningen er Kompendiets høje ulige uden lige kort. */
export function vaelgTilspil(v: { kontrakt: Kontrakt; udspil: number; oest: readonly number[]; onske: Signal }, profil: Profil): number {
  const x = [...v.oest].sort((a, b) => a - b);
  const art = tilspilsart(v.kontrakt, v.udspil, profil);
  if (art === 'laengde') throw new Error('Øvelsen Vælg kortet bruger ikke længdemarkeringen i trin 1');
  if (art === 'romersk') {
    const ulige = x.filter((k) => !erLige(k));
    const lige = x.filter((k) => erLige(k) && k <= 10);
    if (v.onske === 'kald') {
      if (!ulige.length) throw new Error('Øst har intet ulige kort til kald');
      return ulige[0];
    }
    if (v.onske === 'skift-lav' || v.onske === 'skift-hoej') {
      if (lige.length) return v.onske === 'skift-lav' ? lige[0] : lige[lige.length - 1];
      const hoeje = ulige.filter((k) => k >= 9);
      if (!hoeje.length) throw new Error('Øst har intet kort til skift');
      return hoeje[hoeje.length - 1];
    }
    throw new Error(`Romersk kald har ikke ønsket ${v.onske}`);
  }
  if (v.onske !== 'kald' && v.onske !== 'afvisning') throw new Error(`Kald eller afvisning har ikke ønsket ${v.onske}`);
  const smaa = x.filter((k) => k <= 10);
  if (smaa.length < 2) throw new Error('Øst har intet højt kort under B');
  const hoejt = (v.onske === 'kald') === regel(profil, 'kald', kontraktart(v.kontrakt)).hoejtErKald;
  return hoejt ? smaa[smaa.length - 1] : x[0];
}

// ---------------------------------------------------------------- første afkast

/*
 * Første afkast følger samme relative regel som romersk kald (Franks svar 17. nov. 2026; ingen fast grænse mellem 6 og
 * 7): et afkast er lavt, når det er et af de to laveste kort, læseren ikke kan se i afkastfarven. Ved ulige og lige
 * tæller kun de lige kort (en lille lige er et af de to laveste usete lige kort, ellers er den stor); ved Lavinthal og
 * kald eller afvisning tæller alle kort. Afkastet selv er blandt de usete kort.
 */

export type AfkastLaesning = 'paritet' | 'retning' | 'kald' | 'laengde';

/** Hvordan afkastet læses i kontrakten: ulige og lige, retning eller kald og afvisning med høj = kald eller ej. */
export function afkastlaesning(kontrakt: Kontrakt, profil: Profil): { laesning: AfkastLaesning; viaKald: boolean; hoejtErKald: boolean } {
  const art = kontraktart(kontrakt);
  const a = regel(profil, 'afkast', art).laesning;
  const k = regel(profil, 'kald', art);
  if (a === 'laengde') return { laesning: 'laengde', viaKald: false, hoejtErKald: k.hoejtErKald };
  if (a === 'paritet') return { laesning: 'paritet', viaKald: false, hoejtErKald: k.hoejtErKald };
  if (a === 'retning') return { laesning: 'retning', viaKald: false, hoejtErKald: k.hoejtErKald };
  return { laesning: k.romersk ? 'paritet' : 'kald', viaKald: true, hoejtErKald: k.hoejtErKald };
}

/** Kortene, der tæller, når afkastets plads findes: kun de lige ved ulige og lige, ellers alle. */
const taellerMed = (laesning: AfkastLaesning) => (v: number): boolean => laesning !== 'paritet' || erLige(v);

function afkastSignal(vaerdi: number, lavt: boolean, laesning: AfkastLaesning, hoejtErKald: boolean): Signal {
  if (laesning === 'paritet') return !erLige(vaerdi) ? 'kald' : lavt ? 'skift-lav' : 'skift-hoej';
  if (laesning === 'retning') return lavt ? 'skift-lav' : 'skift-hoej';
  return hoejtErKald !== lavt ? 'kald' : 'afvisning';
}

/** Et afkast, som læseren aflæser. */
export interface Afkast {
  kontrakt: Kontrakt;
  /** Afkastets valør. */
  kort: number;
  /** Valørerne i afkastfarven, som læseren kan se: egne kort, bordets og kort, der er spillet i farven før afkastet. */
  synlige: readonly number[];
}

/** Aflæsningen af et afkast i detaljer (til forklaringen). */
export interface AfkastAflaesning {
  facit: Facit;
  signal: Signal;
  laesning: AfkastLaesning;
  /** De usete kort i afkastfarven, der tæller (de lige ved ulige og lige, ellers alle), stigende; afkastet er med. */
  usete: number[];
  /** Afkastet er et af de to laveste i `usete` (ved ulige og lige kun for et lige kort). */
  lavt: boolean;
}

export function aflaesAfkastDetaljer(a: Afkast, profil: Profil): AfkastAflaesning {
  const { laesning, hoejtErKald } = afkastlaesning(a.kontrakt, profil);
  const synlige = new Set(a.synlige);
  if (synlige.has(a.kort)) throw new Error('Afkastet er blandt de kort, læseren kan se');
  const usete: number[] = [];
  for (let v = 2; v <= 14; v++) if (!synlige.has(v) && taellerMed(laesning)(v)) usete.push(v);
  const plads = usete.indexOf(a.kort);
  const lavt = plads >= 0 && plads < 2;
  const signal = afkastSignal(a.kort, lavt, laesning, hoejtErKald);
  return { facit: { type: 'signal', signal }, signal, laesning, usete, lavt };
}

/** Læserens aflæsning af et afkast (signal). */
export function aflaesAfkast(a: Afkast, profil: Profil): Facit {
  return aflaesAfkastDetaljer(a, profil).facit;
}

/** De to farver, der hverken er spilførers farve eller `farve`: den højeste og den laveste (klør er lavest). */
export function andreFarver(spilfoerersFarve: number, farve: number): { hoej: number; lav: number } {
  const andre = [0, 1, 2, 3].filter((f) => f !== spilfoerersFarve && f !== farve);
  return { hoej: Math.min(...andre), lav: Math.max(...andre) };
}

/** Den farve, et afkast i `farve` beder om, eller null, når det ikke beder om en farve (en afvisning). */
export function afkastetsFarve(signal: Signal, farve: number, spilfoerersFarve: number): number | null {
  if (signal === 'kald') return farve;
  if (signal === 'skift-lav') return andreFarver(spilfoerersFarve, farve).lav;
  if (signal === 'skift-hoej') return andreFarver(spilfoerersFarve, farve).hoej;
  return null;
}

/**
 * Andelen af fordelingerne af de skjulte kort mellem makker og spilfører, hvor makker læser afkastet som lavt. Makker kan
 * ikke se brugerens kort og ser kun dem af de skjulte kort, han selv har, så afkastet er lavt, når brugerens egne lavere
 * kort og spilførers lavere skjulte kort, der tæller, højst er ét. Kun de k lavere skjulte kort betyder noget: uden egne
 * lavere kort er andelen (1 + k) / 2^k (spilfører har højst ét af dem), med ét er den 1 / 2^k (spilfører har ingen af
 * dem), og med to eller flere er den 0.
 */
function andelLavt(vaerdi: number, egne: readonly number[], skjulte: readonly number[], taeller: (v: number) => boolean): number {
  const egneUnder = egne.filter((v) => v < vaerdi && taeller(v)).length;
  const k = skjulte.filter((v) => v < vaerdi && taeller(v)).length;
  if (egneUnder >= 2) return 0;
  return (egneUnder === 0 ? 1 + k : 1) / 2 ** k;
}

/** Valget af afkast: kortet, brugeren vil have spillet, og det, brugeren ser ud over sin hånd (bordet og de spillede kort). */
export interface AfkastValg {
  kontrakt: Kontrakt;
  spilfoerersFarve: number;
  haand: readonly Card[];
  synlige: readonly Card[];
  onske: number;
}

/**
 * Hvert muligt afkast (kort under B uden for spilførers farve) med andelen af fordelingerne af afkastfarvens skjulte kort,
 * hvor makker læser det som et kald til farven `onske`.
 */
function afkastAndele(v: AfkastValg, profil: Profil): { kort: Card; andel: number }[] {
  const { laesning, hoejtErKald } = afkastlaesning(v.kontrakt, profil);
  const taeller = taellerMed(laesning);
  const set = new Set([...v.haand, ...v.synlige]);
  const ud: { kort: Card; andel: number }[] = [];
  for (const kort of v.haand) {
    const farve = Math.floor(kort / 13);
    const vaerdi = (kort % 13) + 2;
    if (farve === v.spilfoerersFarve || vaerdi > 10) continue;
    const egne = v.haand.filter((c) => Math.floor(c / 13) === farve).map((c) => (c % 13) + 2);
    const skjulte: number[] = [];
    for (let w = 2; w <= 14; w++) if (!set.has(farve * 13 + w - 2)) skjulte.push(w);
    // Et kort, der ikke tæller (et ulige kort ved ulige og lige), læses ens, uanset om det er lavt.
    const lavt = taeller(vaerdi) ? andelLavt(vaerdi, egne, skjulte, taeller) : 0;
    const rigtig = (erLavt: boolean) => afkastetsFarve(afkastSignal(vaerdi, erLavt, laesning, hoejtErKald), farve, v.spilfoerersFarve) === v.onske;
    ud.push({ kort, andel: (rigtig(true) ? lavt : 0) + (rigtig(false) ? 1 - lavt : 0) });
  }
  return ud;
}

const stigende = (xs: readonly Card[]): Card[] => [...xs].sort((a, b) => a - b);

/** Alle afkast, makker læser som et kald til farven `onske`, uanset hvor de kort, brugeren ikke kan se, sidder; stigende. */
export function vaelgAfkast(v: AfkastValg, profil: Profil): Card[] {
  return stigende(afkastAndele(v, profil).filter((a) => a.andel === 1).map((a) => a.kort));
}

/** Facit i Vælg afkastet og andelen af fordelingerne, hvor facit læses rigtigt (1 for entydige kort). */
export interface VaelgAfkastDetaljer {
  facit: Extract<Facit, { type: 'kort' }>;
  andel: number;
}

/**
 * Facit i Vælg afkastet (Franks svar 1, 17. nov. 2026): de kort, makker læser som et kald til farven `onske` i alle
 * fordelinger. Er intet kort entydigt, er facit de kort, der læses rigtigt i den største andel af fordelingerne (alle,
 * der står lige), og opgaven er tvetydig. Andelen gør kort fra farver med forskelligt antal skjulte kort sammenlignelige.
 * Kan intet kort læses rigtigt, er listen tom.
 */
export function vaelgAfkastDetaljer(v: AfkastValg, profil: Profil): VaelgAfkastDetaljer {
  const andele = afkastAndele(v, profil);
  const sikre = andele.filter((a) => a.andel === 1).map((a) => a.kort);
  if (sikre.length) return { facit: { type: 'kort', kort: stigende(sikre) }, andel: 1 };
  const bedst = Math.max(0, ...andele.map((a) => a.andel));
  if (bedst === 0) return { facit: { type: 'kort', kort: [] }, andel: 0 };
  return { facit: { type: 'kort', kort: stigende(andele.filter((a) => a.andel === bedst).map((a) => a.kort)), tvetydig: true }, andel: bedst };
}

export function vaelgAfkastFacit(v: AfkastValg, profil: Profil): Facit {
  return vaelgAfkastDetaljer(v, profil).facit;
}

// ---------------------------------------------------------------- længdemarkering som første afkast

/** Et lavt kort viser et lige antal? (aftalen om længdemarkering i kontrakten) */
const lavtErLigeI = (kontrakt: Kontrakt, profil: Profil): boolean => regel(profil, 'laengde', kontraktart(kontrakt)).lavtErLige;

export interface LaengdeAfkastAflaesning {
  facit: Facit;
  /** De usete kort i afkastfarven, stigende; afkastet er med. */
  usete: number[];
  lavt: boolean;
  /** Antallet af kort hos makker og spilfører tilsammen. */
  skjulte: number;
  /** Makkers mulige antal kort i farven (afkastet er med). */
  makkersLaengder: number[];
}

/** Aflæsningen af makkers afkast som længde: facit er spilførers mulige antal kort i farven (højst to). */
export function aflaesAfkastLaengde(a: Afkast, profil: Profil): LaengdeAfkastAflaesning {
  const synlige = new Set(a.synlige);
  if (synlige.has(a.kort)) throw new Error('Afkastet er blandt de kort, læseren kan se');
  const usete: number[] = [];
  for (let v = 2; v <= 14; v++) if (!synlige.has(v)) usete.push(v);
  const lavt = usete.indexOf(a.kort) < 2;
  const lige = lavtErLigeI(a.kontrakt, profil) === lavt;
  const skjulte = usete.length;
  const makkersLaengder: number[] = [];
  for (let n = 1; n <= skjulte; n++) if (erLige(n) === lige) makkersLaengder.push(n);
  const syd = makkersLaengder.map((n) => skjulte - n).sort((x, y) => x - y);
  const facit: Facit = syd.length >= 1 && syd.length <= 2 ? { type: 'laengder', laengder: syd } : kanIkkeAfgoeres();
  return { facit, usete, lavt, skjulte, makkersLaengder };
}

/** Valget af afkast, der viser makker længden i `farve`. */
export interface LaengdeAfkastValg {
  kontrakt: Kontrakt;
  haand: readonly Card[];
  synlige: readonly Card[];
  farve: number;
}

/**
 * Facit, når brugeren viser sin længde: de kort under B i farven, makker læser rigtigt i alle fordelinger, ellers dem,
 * der læses rigtigt i flest (opgaven er tvetydig). `kort` er de kort, der kan vælges imellem, med deres andele.
 */
export function vaelgAfkastLaengdeDetaljer(v: LaengdeAfkastValg, profil: Profil): VaelgAfkastDetaljer & { andele: { kort: Card; andel: number }[] } {
  const set = new Set([...v.haand, ...v.synlige]);
  const egne = v.haand.filter((c) => Math.floor(c / 13) === v.farve).map((c) => (c % 13) + 2);
  const skjulte: number[] = [];
  for (let w = 2; w <= 14; w++) if (!set.has(v.farve * 13 + w - 2)) skjulte.push(w);
  const lavtErLige = lavtErLigeI(v.kontrakt, profil);
  const rigtig = (erLavt: boolean) => (lavtErLige === erLavt) === erLige(egne.length);
  const andele = egne
    .filter((w) => w <= 10)
    .map((w) => {
      const lavt = andelLavt(w, egne, skjulte, () => true);
      return { kort: v.farve * 13 + w - 2, andel: (rigtig(true) ? lavt : 0) + (rigtig(false) ? 1 - lavt : 0) };
    });
  const bedst = Math.max(0, ...andele.map((a) => a.andel));
  const kort = bedst === 0 ? [] : stigende(andele.filter((a) => a.andel === bedst).map((a) => a.kort));
  const facit = bedst > 0 && bedst < 1 ? { type: 'kort' as const, kort, tvetydig: true as const } : { type: 'kort' as const, kort };
  return { facit, andel: bedst, andele };
}

// ---------------------------------------------------------------- omvendt forsinket kald og Smith

/** Har profilen forsinket kald (omvendt forsinket kald)? */
export function harForsinketKald(profil: Profil): boolean {
  return regel(profil, 'forsinket', 'sans').findes;
}

function kraevForsinket(profil: Profil): void {
  if (!harForsinketKald(profil)) throw new Error('Profilen har ikke omvendt forsinket kald');
}

/** Smith-reglen i profilen, eller undefined ved omvendt forsinket kald. */
export const smithRegel = (profil: Profil) => regel(profil, 'forsinket', 'sans').smith;

/** Er høj-lav et ja til udspilsfarven fra pladsen? Udspilleren er altid Vest; i fransk Smith signalerer han omvendt. */
const smithHoejtErGod = (s: NonNullable<ReturnType<typeof smithRegel>>, fra: 'W' | 'E'): boolean => s.hoejtErGod !== (s.udspillerOmvendt === true && fra === 'W');

/** Omvendt forsinket kald: lav-høj er passivt, høj-lav aktivt. Smith: rækkefølgen siger, om udspilsfarven er god. `fra` er den, der lagde kortene. */
export function aflaesForsinket(foerste: number, anden: number, profil: Profil, fra: 'W' | 'E' = 'E'): Facit {
  kraevForsinket(profil);
  const hoejLav = foerste > anden;
  const s = smithRegel(profil);
  if (s) return { type: 'forsinket', vaerdi: hoejLav === smithHoejtErGod(s, fra) ? 'god' : 'ikke-god' };
  return { type: 'forsinket', vaerdi: hoejLav ? 'aktiv' : 'passiv' };
}

/** Skal `onske` vises høj-lav? */
export function kraeverHoejLav(onske: Forsinket, profil: Profil, fra: 'W' | 'E' = 'E'): boolean {
  const s = smithRegel(profil);
  return s ? (onske === 'god') === smithHoejtErGod(s, fra) : onske === 'aktiv';
}

/** Det første kort: det laveste for lav-høj og det højeste kort under B for høj-lav. */
export function vaelgForsinket(holding: readonly number[], onske: Forsinket, profil: Profil, fra: 'W' | 'E' = 'E'): number {
  kraevForsinket(profil);
  const x = [...holding].sort((a, b) => a - b);
  if (x.length < 2) throw new Error('Færre end to kort i farven');
  if (!kraeverHoejLav(onske, profil, fra)) return x[0];
  const smaa = x.filter((k) => k <= 10);
  if (smaa.length < 2) throw new Error('Intet højt kort under B');
  return smaa[smaa.length - 1];
}

/** Trumf og kontraktens art til generatoren og forklaringen. */
export const kontraktInfo = (k: Kontrakt): { art: Kontraktart; trumf: number | null } => ({ art: kontraktart(k), trumf: trumf(k) });
