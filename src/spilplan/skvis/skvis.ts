import { haender, type Kort, type Spiller } from '../dds/dds';
import { erFaerdig, kortVaerdier, lovlige, nyttSpil, spilKort, stikVinder, tur, kortRang, type Loeser, type Spillet, type Stilling } from '../spil/spil';

/**
 * Skvisskolen (docs/specs/SPEC-skvisskolen.md): faste, konstruerede stillinger i sans med åbne kort, hvor Syd er inde.
 * Intet udfald er skrevet i hånden: resten af stillingen spilles med DDS, og testen kontrollerer stiktallene.
 */

export const STILLINGER = {
  /** Lektion 1 og 2: positionel skvis mod Vest. */
  grund: 'N:AJ.K.. ..987. 4.2..A KQ.A..',
  /** Lektion 2: Vest holder spar, Øst hjerter. */
  delt: 'N:AJ.K.. .A.87. 4.2..A KQ..9.',
  /** Lektion 2 og 3: to tabere; skvisen virker først, når et stik er givet væk. */
  taber: 'N:AJ.K.2. ..A.432 4.2.3.A KQ.A.5.',
  /** Lektion 2: holdet hos Øst, der kaster efter bordet. */
  raekkefoelge: 'N:AJ.K.. KQ.A.. 4.2..A .5.98.',
  /** Lektion 2: intet kort fører ind til bordet. */
  indgang: 'N:J3.K.. ..987. A4...A KQ.A..',
  /** Lektion 4: automatisk skvis med holdet hos Vest hhv. Øst. */
  autoVest: 'N:AJ..2. ..987. 4.K..A KQ.A..',
  autoOest: 'N:AJ..2. KQ.A.. 4.K..A ..987.',
} as const;

export type StillingId = keyof typeof STILLINGER;

/** Lektion 5: de skvis-stillinger i Avancerede teknikker, der bruger det, lektion 1–4 viser. */
export const EGNE_STILLINGER = ['t01', 't02', 't03', 't07', 't08', 't09'] as const;
export const ANTAL_LEKTIONER = 5;

export const nySkvis = (id: StillingId): Stilling => nyttSpil(STILLINGER[id], 'NT', 'S');
export const antalKort = (id: StillingId): number => haender(STILLINGER[id]).S.length;

export interface Stik {
  kort: Spillet[];
  vinder: Spiller;
}

export interface Udspillet {
  stik: Stik[];
  /** Stik til Nord–Syd i alt. */
  ns: number;
}

/**
 * Spiller de givne kort og derefter resten med DDS' bedste kort for den, der er i tur; mellem lige gode kort det
 * laveste, så forløbet er det samme hver gang.
 */
export async function spilUd(start: Stilling, foerste: readonly Kort[], loeser: Loeser): Promise<Udspillet> {
  let s = start;
  const stik: Stik[] = [];
  const kommende = [...foerste];
  while (!erFaerdig(s)) {
    let kort = kommende.shift();
    if (!kort) {
      const lov = [...lovlige(s)].sort((a, b) => kortRang(a) - kortRang(b));
      if (lov.length === 1) kort = lov[0];
      else {
        const v = await kortVaerdier(s, loeser);
        const vaerdi = (k: Kort) => v.find((x) => x.kort === k)!.stik;
        kort = lov.reduce((bedst, k) => (vaerdi(k) > vaerdi(bedst) ? k : bedst));
      }
    }
    const spiller = tur(s);
    if (s.stik.length === 3) {
      const udspiller = s.udspiller;
      const kortene = [...s.stik, kort];
      const spillet = [...s.historik.slice(-3), { spiller, kort }];
      stik.push({ kort: spillet, vinder: stikVinder(kortene, udspiller, s.trumf) });
    }
    s = spilKort(s, kort);
  }
  return { stik, ns: s.ns };
}

export { tur };
