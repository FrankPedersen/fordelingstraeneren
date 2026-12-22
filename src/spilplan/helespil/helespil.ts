import data from '../content/helespil.json';
import { haender, type Kort, type Spiller, type Trumf } from '../dds/dds';
import type { Tekst } from '../model/forklaring';
import { erFaerdig, erNS, kortRang, kortVaerdier, kravStik, lovlige, nyttSpil, spilKort, trumfFra, tur, type Loeser, type Stilling } from '../spil/spil';

/**
 * Hele spil med avancerede teknikker (SPEC-hele-spil.md): 13 stik med skjulte modhænder. Nogle spil har to fordelinger,
 * der kun adskiller sig ved, hvor en honnør sidder; så længe de spillede kort passer til begge, vælger appen den, hvor
 * Nord–Syd får færrest stik. Modspillet er deterministisk: blandt DDS-lige kort først dem, der ikke afgør fordelingen,
 * så udspilsfarven (når modspilleren er inde), og så det laveste.
 */

export type TeknikId = keyof typeof data.teknikker;

export interface HeltSpil {
  id: string;
  teknik: TeknikId;
  /** Ligner en teknik, men hvor teknikken er forkert. */
  negativ: boolean;
  kontrakt: string;
  /** Vests udspil. */
  udspil: Kort;
  /** PBN med Nord først; mere end én, når en honnør kan flytte. */
  fordelinger: string[];
  forklaring: Tekst[];
}

export const TEKNIKNAVNE = data.teknikker as Record<TeknikId, Tekst>;
export const SPIL = data.spil as unknown as HeltSpil[];
export const XP_VUNDET = 10;

export const krav = (p: HeltSpil): number => kravStik(p.kontrakt);
export const trumfen = (p: HeltSpil): Trumf => trumfFra(p.kontrakt);

export interface Parti {
  /** Stillingen med fordelingen `valgt`. */
  s: Stilling;
  /** Indeks i `fordelinger` for den fordeling, stillingen viser. */
  valgt: number;
}

/** Spillet efter Vests udspil. */
export function begynd(p: HeltSpil): Parti {
  return { s: spilKort(nyttSpil(p.fordelinger[0], trumfen(p), 'W'), p.udspil), valgt: 0 };
}

/** Stillingen, som den ville se ud i fordeling `i`. */
function iFordeling(p: HeltSpil, s: Stilling, i: number): Stilling {
  const h = haender(p.fordelinger[i]);
  const spillede = new Set(s.historik.map((x) => x.kort));
  return { ...s, haender: { ...s.haender, E: h.E.filter((k) => !spillede.has(k)), W: h.W.filter((k) => !spillede.has(k)) } };
}

/** De fordelinger, de spillede kort passer til. */
export function mulige(p: HeltSpil, s: Stilling): number[] {
  return p.fordelinger.map((_, i) => i).filter((i) => {
    const h = haender(p.fordelinger[i]);
    return s.historik.every((x) => h[x.spiller].includes(x.kort));
  });
}

/** Nord–Syds stik i hele spillet med åbne kort fra stillingen. */
async function nsStik(s: Stilling, loeser: Loeser): Promise<number> {
  if (erFaerdig(s)) return s.ns;
  const spiller = tur(s);
  const tilbage = s.haender[spiller].length;
  const bedst = Math.max(...(await kortVaerdier(s, loeser)).map((v) => v.stik));
  return s.ns + (erNS(spiller) ? bedst : tilbage - bedst);
}

/** Den mulige fordeling, hvor Nord–Syd får færrest stik (den nuværende ved lighed), og det antal. */
export async function vaerste(p: HeltSpil, parti: Parti, loeser: Loeser): Promise<{ valgt: number; stik: number }> {
  const ids = mulige(p, parti.s);
  let bedst = { valgt: parti.valgt, stik: Infinity };
  for (const i of [...ids].sort((a, b) => Number(b === parti.valgt) - Number(a === parti.valgt))) {
    const stik = await nsStik(iFordeling(p, parti.s, i), loeser);
    if (stik < bedst.stik) bedst = { valgt: i, stik };
  }
  return bedst;
}

/** Skifter til den værste mulige fordeling. */
export async function vaelgFordeling(p: HeltSpil, parti: Parti, loeser: Loeser): Promise<Parti> {
  if (mulige(p, parti.s).length < 2) return parti;
  const { valgt } = await vaerste(p, parti, loeser);
  return valgt === parti.valgt ? parti : { s: iFordeling(p, parti.s, valgt), valgt };
}

/** De DDS-bedste kort for modspilleren, snævret ind til dem, appen helst spiller (det første er valget). */
export async function modspilsKandidater(parti: Parti, loeser: Loeser): Promise<Kort[]> {
  const s = parti.s;
  const lov = lovlige(s);
  if (lov.length === 1) return lov;
  const v = await kortVaerdier(s, loeser);
  const bedst = Math.max(...v.map((x) => x.stik));
  return lov.filter((k) => v.find((x) => x.kort === k)?.stik === bedst);
}

export async function modspil(p: HeltSpil, parti: Parti, loeser: Loeser): Promise<Parti> {
  const nu = await vaelgFordeling(p, parti, loeser);
  let k = await modspilsKandidater(nu, loeser);
  const spiller = tur(nu.s);
  const ids = mulige(p, nu.s);
  const faelles = k.filter((x) => ids.every((i) => haender(p.fordelinger[i])[spiller].includes(x)));
  if (faelles.length) k = faelles;
  if (nu.s.stik.length === 0) {
    const udspilsfarve = k.filter((x) => x[0] === p.udspil[0]);
    if (udspilsfarve.length) k = udspilsfarve;
  }
  const kort = [...k].sort((a, b) => kortRang(a) - kortRang(b) || a.localeCompare(b))[0];
  return { ...nu, s: spilKort(nu.s, kort) };
}

export interface Vendepunkt {
  stik: number;
  kort: Kort;
}

/**
 * Nord–Syds kort. `vendepunkt` er sat, når kontrakten ikke længere kan holdes (i mindst én mulig fordeling) efter
 * kortet. Kaldes kun for det første sådanne kort.
 */
export async function spilEget(p: HeltSpil, parti: Parti, kort: Kort, loeser: Loeser): Promise<{ parti: Parti; tabt: Vendepunkt | null }> {
  const stik = Math.floor(parti.s.historik.length / 4) + 1;
  const efter = { ...parti, s: spilKort(parti.s, kort) };
  const v = await vaerste(p, efter, loeser);
  return { parti: efter, tabt: v.stik < krav(p) ? { stik, kort } : null };
}

/** Hænderne ved starten i den fordeling, spillet endte i. */
export function starthaender(p: HeltSpil, valgt: number): Record<Spiller, Kort[]> {
  return haender(p.fordelinger[valgt]);
}
