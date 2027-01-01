import { mulberry32 } from '../../engine/rng';
import data from '../content/hovedet.json';
import type { Tekst } from '../model/forklaring';
import type { TrumfSpil } from '../trumf/trumf';

/**
 * Med hovedet ved bordet (docs/specs/SPEC-hovedet-ved-bordet.md): en blandet runde med spil fra "Træk trumf eller vent?",
 * "Indgange og blokader" og "Hvem har travlt?". Før spillets eget spørgsmål vælges det, hvad der er faren. Faren er sat i
 * hånden pr. spil ud fra spillets forklaring; spil, hvor mere end én fare kan forsvares, er ikke med.
 */

/** Svarene på "Hvad er faren her?" i fast rækkefølge; de samme i hvert spil. */
export const FARER = ['trumf', 'farlig', 'forbindelse', 'foerst', 'ingen'] as const;
export type Fare = (typeof FARER)[number];
export type Kilde = 'trumf' | 'blokade' | 'travlt' | 'ny';

/** De ekstra spil, skrevet af `tools/spilplan/hovedet_gen.py` (rettes aldrig i hånden). */
export type NytSpil = Pick<TrumfSpil, 'id' | 'kontrakt' | 'nord' | 'syd' | 'udspil' | 'svar' | 'fristelse' | 'tal' | 'fordeling'> & {
  fare: Fare;
  hvorfor: Tekst;
  plan: Tekst;
};
export const NYE: NytSpil[] = data.spil.map((p) => ({
  ...(p as unknown as NytSpil),
  // Som i trumf.ts: fristelsen er en plan i filen og et svar i appen.
  fristelse: p.fristelse.art as NytSpil['fristelse'],
}));

export const FARE_TEKST: Record<Fare, Tekst> = {
  trumf: { da: 'Bordet har ingen trumf tilbage, når taberne skal trumfes', en: 'Dummy has no trump left when the losers must be ruffed' },
  farlig: { da: 'Den farlige modspiller kommer ind', en: 'The dangerous defender gets in' },
  forbindelse: { da: 'Forbindelsen mellem hånd og bord går tabt', en: 'The link between hand and dummy is lost' },
  foerst: { da: 'Modparten får sine stik, før du har dine', en: 'The defenders take their tricks before you have yours' },
  ingen: { da: 'Ingen: den ligefremme plan holder', en: 'None: the straightforward plan works' },
};

const spil = (kilde: Kilde, ids: string) => ids.split(' ').map((id) => `${kilde}:${id}`);
const nye = (fare: Fare) => NYE.filter((p) => p.fare === fare).map((p) => `ny:${p.id}`);

export const SPIL_EFTER_FARE: Record<Fare, readonly string[]> = {
  trumf: [...spil('trumf', 'v01 v02 v03'), ...nye('trumf')],
  farlig: spil('travlt', 'f1 f2 f3 f4 f7 f8 f9 f10 h1 h2 h3 h4 h7 h8 h9'),
  forbindelse: spil('blokade', 'k01 k02 k03 o01 o02 o03 a01 a02 a03 v01 v02 v03 v04 v05 d01 d02 d03 t01 t02 t03'),
  foerst: [...spil('trumf', 'a01 a02 a03'), ...spil('travlt', 't1 t2 t8 h10 h11'), ...spil('blokade', 'd04'), ...nye('foerst')],
  ingen: [...spil('trumf', 'n01 n02 n03'), ...spil('travlt', 'f5 f6 h5 h6'), ...nye('ingen')],
};

export const ALLE_SPIL: readonly string[] = FARER.flatMap((f) => SPIL_EFTER_FARE[f]);
export const fareFor = (noegle: string): Fare => FARER.find((f) => SPIL_EFTER_FARE[f].includes(noegle))!;
export const kildeOgId = (noegle: string) => noegle.split(':') as [Kilde, string];

/**
 * Spil, hvor et andet svar også kan forsvares og derfor er rigtigt: hold-up stopper både den farlige modspiller og
 * modpartens lange farve, og i d04 og h5-h6 holder den ligefremme plan, netop fordi der ikke ventes.
 */
const OGSAA: Partial<Record<string, Fare>> = Object.fromEntries([
  ...spil('travlt', 'h1 h2 h3 h4 h7 h8 h9 h5 h6').map((s) => [s, 'foerst']),
  ['blokade:d04', 'ingen'],
]);
export const erFaren = (noegle: string, fare: Fare) => fare === fareFor(noegle) || OGSAA[noegle] === fare;

/** Spillene, der kendes i forvejen: faren fundet her, eller spillet løst i sin egen øvelse. */
export const kendte = (saved: { hovedet?: string[]; trumf?: string[]; blokade?: string[]; travlt?: string[] }): string[] => [
  ...(saved.hovedet ?? []),
  ...(['trumf', 'blokade', 'travlt'] as const).flatMap((k) => (saved[k] ?? []).map((id) => `${k}:${id}`)),
];

export const RUNDE = 5;
export const XP_FOR_FARE = 5;

/**
 * Fem forskellige spil. Hver plads trækker først faren (lige stor chance, så den ikke kan regnes ud af de foregående).
 * Har faren både spil fra øvelserne og ekstra spil, vælges der lige tit mellem de to grupper, så de mange ekstra spil ikke
 * fylder det meste. I gruppen vælges helst et spil, der ikke kendes i forvejen.
 */
export function vaelgRunde(fundet: readonly string[], seed: number): string[] {
  const rng = mulberry32(seed >>> 0);
  const valgt: string[] = [];
  while (valgt.length < RUNDE) {
    const mulige = SPIL_EFTER_FARE[FARER[rng.int(FARER.length)]].filter((s) => !valgt.includes(s));
    const grupper = [mulige.filter((s) => !s.startsWith('ny:')), mulige.filter((s) => s.startsWith('ny:'))].filter((g) => g.length);
    const gruppe = grupper.length > 1 ? grupper[rng.int(grupper.length)] : (grupper[0] ?? []);
    const nye = gruppe.filter((s) => !fundet.includes(s));
    const pulje = nye.length ? nye : gruppe;
    if (pulje.length) valgt.push(pulje[rng.int(pulje.length)]);
  }
  return valgt;
}

/** Oplysningerne i et spørgsmål uden selve spørgsmålet ("Vest har ♣E. Hvilken …?" → "Vest har ♣E."). */
export function oplysning(spm: string): string {
  const dele = spm.split(/(?<=\.)\s+/);
  return dele.slice(0, -1).join(' ');
}
