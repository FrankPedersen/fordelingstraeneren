import { mulberry32 } from '../../engine/rng';
import { haender, type DataOpgave, type Datasaet, type Haender } from './datasaet';
import { slaaOp } from './farver';
import { facitForklaring, farveSpoergsmaal, haandSpoergsmaal, type Tekst } from './forklaring';
import { kilder, type Kilde } from './kilder';
import { regnskab, type Kontrakt, type Kontrakttype, type Regnskab } from './regnskab';

/**
 * Opgavegeneratoren til opgave 0–3 og niveauerne (SPEC-spilplan.md, Opgaverne og Niveauerne). Syd er spilfører, Nord er
 * bordet. Opgaverne trækkes fra datasættet med et seed (samme seed giver samme opgave).
 *
 * | Opgave | Navn | Spørgsmål | Svar |
 * | 0 | Én farve (opvarmning) | "Sikre stik i farven?" eller "Tabere i farven?" | et tal |
 * | 1 | Tæl stikkene | 3NT: sikre stik | et tal |
 * | 2 | Tæl taberne | 4♥/4♠: trumfhåndens tabere | et tal |
 * | 3 | Find kilden | underskud 1: farverne, der kan give det manglende stik | farverne |
 *
 * Niveau 1: opgave 0 (sikre stik og tabere); 2: opgave 1; 3: opgave 2; 4: opgave 3 i 3NT; 5: opgave 3 i 4M og blandet
 * 1–3. Opgave 3 bruger kun hænder med underskud 1 og mindst én kilde efter facit (løserens chancer).
 *
 * Puljerne er datasættets 300 opgaver pr. kontrakttype; bogens spil står ikke i dem, fordi de ikke skal opfylde kravene
 * (spil 5 har 30 hp). Opgave 0 spørger om en farve, hvor parret har kort; i 4♥/4♠ om en farve, hvor trumfhånden har kort.
 */

export type OpgaveNr = 0 | 1 | 2 | 3;
export type Niveau = 1 | 2 | 3 | 4 | 5;
export const NIVEAUER: readonly Niveau[] = [1, 2, 3, 4, 5];

/** Opgave 0: sikre stik (fra en 3NT-opgave) eller tabere (fra en 4M-opgave, set fra trumfhånden). */
export type FarveSpoergsmaal = 'sikre' | 'tabere';

/** En hånd i datasættet: kontrakttypen og pladsen blandt opgaverne eller bogens spil. */
export interface OpgaveRef {
  type: Kontrakttype;
  liste: 'opgaver' | 'faste';
  indeks: number;
}

/** Facit for hånden: det samme for opgave 0–3. */
export interface HaandFacit {
  regnskab: Regnskab;
  kilder: Kilde[];
  /** Dobbeltdummy fra datasættet (kun til facit, med forbeholdet). */
  dd: { faktisk: number; fordelinger: number[] };
  /** Forklaringen linje for linje: regnskabet farve for farve, underskuddet, kilderne og forbeholdene. */
  forklaring: Tekst[];
}

export interface SpilplanOpgave {
  nr: OpgaveNr;
  niveau: Niveau;
  seed: number;
  ref: OpgaveRef;
  kontrakt: Kontrakt;
  haender: Haender;
  /** Opgave 0: farven (0–3) og spørgsmålet; ellers null. */
  farve: number | null;
  spoergsmaal: FarveSpoergsmaal | null;
  /** Spørgsmålet på skærmen, fx "Du har 8 sikre stik og skal bruge 9. Hvilke farver kan give det manglende stik?" */
  tekst: Tekst;
  /** Det rigtige svar: opgave 0–2 et tal, opgave 3 kilderne som farver (0–3) stigende. */
  svar: number | number[];
  facit: HaandFacit;
}

const OPGAVER: Record<Niveau, { nr: OpgaveNr; type: Kontrakttype }[]> = {
  1: [
    { nr: 0, type: '3NT' },
    { nr: 0, type: '4M' },
  ],
  2: [{ nr: 1, type: '3NT' }],
  3: [{ nr: 2, type: '4M' }],
  4: [{ nr: 3, type: '3NT' }],
  5: [
    { nr: 1, type: '3NT' },
    { nr: 2, type: '4M' },
    { nr: 3, type: '3NT' },
    { nr: 3, type: '4M' },
  ],
};

/** Opgavetyperne på niveauet: opgavens nummer og kontrakttype. */
export function niveauetsOpgaver(niveau: Niveau): { nr: OpgaveNr; type: Kontrakttype }[] {
  return OPGAVER[niveau].map((o) => ({ ...o }));
}

/** Facit og puljer regnes én gang pr. datasæt. */
const lager = new WeakMap<Datasaet, { facit: Map<string, HaandFacit>; puljer: Map<string, OpgaveRef[]> }>();
const lagerFor = (data: Datasaet) => {
  let l = lager.get(data);
  if (!l) lager.set(data, (l = { facit: new Map(), puljer: new Map() }));
  return l;
};

const opgaveFor = (ref: OpgaveRef, data: Datasaet): DataOpgave & { bog?: number } => {
  const o = data[ref.type][ref.liste][ref.indeks];
  if (!o) throw new Error(`Opgaven ${ref.type} ${ref.liste} ${ref.indeks} findes ikke.`);
  return o;
};

/** Facit for hånden. */
export function haandFacit(ref: OpgaveRef, data: Datasaet): HaandFacit {
  const l = lagerFor(data);
  const noegle = `${ref.type}|${ref.liste}|${ref.indeks}`;
  const kendt = l.facit.get(noegle);
  if (kendt) return kendt;
  const o = opgaveFor(ref, data);
  const h = haender(o.pbn);
  const r = regnskab(o.kontrakt, h.nord, h.syd);
  const k = kilder(r, h.nord, h.syd, (n, s) => slaaOp(data.farver, n, s));
  const facit: HaandFacit = { regnskab: r, kilder: k, dd: o.dd, forklaring: facitForklaring(r, k, o.dd, o.bog) };
  l.facit.set(noegle, facit);
  return facit;
}

/** Hænderne, opgave nr kan bruge (opgave 3: underskud 1 og mindst én kilde). */
export function pulje(nr: OpgaveNr, type: Kontrakttype, data: Datasaet): OpgaveRef[] {
  const l = lagerFor(data);
  const noegle = `${nr}|${type}`;
  const kendt = l.puljer.get(noegle);
  if (kendt) return kendt;
  const alle: OpgaveRef[] = data[type].opgaver.map((_, indeks) => ({ type, liste: 'opgaver', indeks }));
  const ud =
    nr === 3
      ? alle.filter((ref) => {
          const f = haandFacit(ref, data);
          return f.regnskab.underskud === 1 && f.kilder.length > 0;
        })
      : alle;
  l.puljer.set(noegle, ud);
  return ud;
}

/** Farverne, opgave 0 kan spørge om: i sans, hvor parret har kort; i farve, hvor trumfhånden har kort. */
function farverTilOpgave0(r: Regnskab, h: Haender): number[] {
  const lang = r.art === 'farve' && r.trumfhaand === 'N' ? h.nord : h.syd;
  const harKort = (f: number) => (r.art === 'sans' ? [...h.nord, ...h.syd] : lang).some((c) => Math.floor(c / 13) === f);
  return [0, 1, 2, 3].filter(harKort);
}

/**
 * Opgave nr på hånden ref (i opgave 0 om farven). Bruges af generatoren og af sessionen i trin 3, når en post i bunken
 * kommer igen (nøglen har typen, hånden og farven).
 */
export function opgavePaaHaand(nr: OpgaveNr, ref: OpgaveRef, farve: number | null, seed: number, niveau: Niveau, data: Datasaet): SpilplanOpgave {
  const o = opgaveFor(ref, data);
  const h = haender(o.pbn);
  const facit = haandFacit(ref, data);
  const r = facit.regnskab;
  if (nr === 0) {
    if (farve === null || !farverTilOpgave0(r, h).includes(farve)) throw new Error(`Opgave 0 kan ikke spørge om farven ${farve} i ${ref.type} ${ref.liste} ${ref.indeks}.`);
    const spoergsmaal: FarveSpoergsmaal = r.art === 'sans' ? 'sikre' : 'tabere';
    return {
      nr: 0,
      niveau,
      seed,
      ref,
      kontrakt: o.kontrakt,
      haender: h,
      farve,
      spoergsmaal,
      tekst: farveSpoergsmaal(spoergsmaal, farve, r),
      svar: r.art === 'sans' ? r.sikre[farve] : r.tabere[farve],
      facit,
    };
  }
  return {
    nr,
    niveau,
    seed,
    ref,
    kontrakt: o.kontrakt,
    haender: h,
    farve: null,
    spoergsmaal: null,
    tekst: haandSpoergsmaal(nr, r),
    svar: nr === 3 ? facit.kilder.map((k) => k.farve).sort((a, b) => a - b) : r.iAlt,
    facit,
  };
}

/** Modellens niveau for en opgave uden niveau (feltet er påkrævet; skærmene i trin 3 viser det ikke). */
const NIVEAU_FOR: Record<OpgaveNr, (type: Kontrakttype) => Niveau> = { 0: () => 1, 1: () => 2, 2: () => 3, 3: (type) => (type === '3NT' ? 4 : 5) };

/**
 * Trin 3: en opgave af typen fra seedet, uden niveauer, til Dagens session og Vælg selv. Opgave 0 blander sikre stik
 * (3NT) og tabere (4♥/4♠), opgave 3 blander 3NT og 4♥/4♠ (begge kun med underskud 1 og mindst én kilde, som `pulje`),
 * opgave 1 er 3NT og opgave 2 er 4♥/4♠. Kontrakttypen trækkes med lige stor chance. Samme seed giver samme opgave.
 */
export function lavTypeOpgave(nr: OpgaveNr, seed: number, data: Datasaet): SpilplanOpgave {
  const rng = mulberry32(seed);
  const type: Kontrakttype = nr === 1 ? '3NT' : nr === 2 ? '4M' : rng.int(2) === 0 ? '3NT' : '4M';
  const p = pulje(nr, type, data);
  if (p.length === 0) throw new Error(`Ingen hænder til opgave ${nr} i ${type}.`);
  const ref = p[rng.int(p.length)];
  let farve: number | null = null;
  if (nr === 0) {
    const h = haender(opgaveFor(ref, data).pbn);
    const farver = farverTilOpgave0(haandFacit(ref, data).regnskab, h);
    farve = farver[rng.int(farver.length)];
  }
  return opgavePaaHaand(nr, ref, farve, seed, NIVEAU_FOR[nr](type), data);
}

/** Bogens spil, der er første opgave første gang typen trænes: opgave 1 spil 5, opgave 2 spil 2 og opgave 3 spil 1. */
export const BOGENS_SPIL: Readonly<Record<1 | 2 | 3, number>> = { 1: 5, 2: 2, 3: 1 };

/**
 * Trin 3: bogens spil som opgave, første gang typen trænes: opgave 1 er spil 5, opgave 2 er spil 2 og opgave 3 er spil 1
 * (`ref.liste` er 'faste'). Seedet er 0, fordi hånden ligger fast.
 */
export function bogensOpgave(nr: 1 | 2 | 3, data: Datasaet): SpilplanOpgave {
  const spil = BOGENS_SPIL[nr];
  for (const type of ['3NT', '4M'] as const) {
    const indeks = data[type].faste.findIndex((o) => o.bog === spil);
    if (indeks >= 0) return opgavePaaHaand(nr, { type, liste: 'faste', indeks }, null, 0, NIVEAU_FOR[nr](type), data);
  }
  throw new Error(`Bogens spil ${spil} står ikke i datasættet.`);
}

/** En opgave på niveauet fra seedet. */
export function lavOpgave(niveau: Niveau, seed: number, data: Datasaet): SpilplanOpgave {
  const rng = mulberry32(seed);
  const arter = OPGAVER[niveau];
  const art = arter[rng.int(arter.length)];
  const p = pulje(art.nr, art.type, data);
  if (p.length === 0) throw new Error(`Ingen hænder til opgave ${art.nr} i ${art.type}.`);
  const ref = p[rng.int(p.length)];
  let farve: number | null = null;
  if (art.nr === 0) {
    const farver = farverTilOpgave0(haandFacit(ref, data).regnskab, haender(opgaveFor(ref, data).pbn));
    farve = farver[rng.int(farver.length)];
  }
  return opgavePaaHaand(art.nr, ref, farve, seed, niveau, data);
}
