import type { Rng } from '../../engine/rng';
import { cardsData, JACK, missingCards, parseCards, type Rank } from '../model/cards';
import { equivalentCards } from '../model/normalDefense';
import { canLead, finished, playLead, playThird, thirdHandEmpty, type Hand, type PlayedTrick, type PlayState } from '../play/play';
import { planen } from './plan';
import type { Farve } from './situationer';
import { spilPlanen, stik, vundne, type Haender, type Plads, type Stik } from './spil';

/**
 * Spil selv i De 10 hyppigste: Vest og Øst er skjult, og spilføreren vælger alle kort fra Nord og Syd. Spillets regler og
 * det normale modspil er `play/play.ts` fra Spil den selv; her er kun kortgivningen, som ikke kræver bankens løsning,
 * og dommen efter situationens plan.
 */

const faldende = (kort: readonly Rank[]) => [...kort].sort((a, b) => b - a);
const makker = (h: Hand): Hand => (h === 'N' ? 'S' : 'N');

/** Vest og Øst får hver 13 af de 26 skjulte kort, så hvert sit kommer lige så tit som ved bordet. */
export function nytSpil(farve: Pick<Farve, 'nord' | 'syd'>, rng: Rng): PlayState {
  const [north, south] = [parseCards(farve.nord), parseCards(farve.syd)];
  const skjulte: Rank[] = [...missingCards(north, south)];
  while (skjulte.length < 26) skjulte.push(0);
  for (let i = skjulte.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [skjulte[i], skjulte[j]] = [skjulte[j], skjulte[i]];
  }
  const west = faldende(skjulte.slice(0, 13).filter((k) => k > 0));
  const east = faldende(skjulte.slice(13).filter((k) => k > 0));
  return { north, south, west, east, deal: { west, east, layout: -1 }, tricks: [], current: null, won: 0 };
}

/** Hænderne, som de var fra begyndelsen. */
export const begyndelsen = (farve: Pick<Farve, 'nord' | 'syd'>, s: PlayState): Haender => ({ N: parseCards(farve.nord), S: parseCards(farve.syd), W: s.deal.west, E: s.deal.east });

/** Kan hånden lægge et kort nu? */
export const kanLaegge = (s: PlayState, haand: Hand) => (s.current ? s.current.leader !== haand : !finished(s) && canLead(s, haand));

/** Lægger et kort fra Nord eller Syd, og modspillerne følger efter. */
export function laeg(s: PlayState, haand: Hand, kort: Rank, rng: Rng): PlayState {
  if (s.current) return playThird(s, kort, rng);
  const efter = playLead(s, haand, kort, rng);
  return thirdHandEmpty(efter) ? playThird(efter, 0, rng) : efter;
}

const ellerNul = (k: Rank) => (k === 0 ? null : k);
export const stikket = (x: PlayedTrick): Stik => stik(x.leader, [x.lead, x.second, x.third, x.fourth].map(ellerNul));

/** Det igangværende stiks kort (udspillet og 2. hånd). */
export const iGang = (s: PlayState): Stik | null => (s.current ? stik(s.current.leader, [s.current.lead, ellerNul(s.current.second), null, null]) : null);

/** Har Vest eller Øst vist, at der ikke er flere kort i farven? */
export function renonce(s: PlayState, plads: 'W' | 'E'): boolean {
  const andenHaand = plads === 'E' ? 'N' : 'S';
  return s.tricks.some((x) => (x.leader === andenHaand ? x.second : x.fourth) === 0) || (s.current?.leader === andenHaand && s.current.second === 0);
}

/**
 * Fulgte stikkene planens trin? Ligeværdige kort på samme hånd er lige gode, og småt fra begge hænder og et topkort kan
 * begynde i begge hænder. Topkortet skal komme fra planens hånd: esset før kongen i nr. 4 og damen før esset i nr. 14
 * ødelægger resten af planen. Når en modspiller ikke bekender, eller når kortet, der spilles mod,
 * er blevet det højeste, er sittet kendt, og resten bedømmes kun på resultatet.
 */
export function fulgtePlanen(plan: string, alle: readonly PlayedTrick[], fra: Haender): boolean {
  const h: Record<Plads, Rank[]> = { N: [...fra.N], E: [...fra.E], S: [...fra.S], W: [...fra.W] };
  const uden = (p: Plads, k: Rank) => (h[p] = h[p].filter((x) => x !== k));
  for (const [i, trin] of planen(plan).entries()) {
    const x = alle[i];
    if (!x) return true;
    if (trin.til !== null && trin.til > Math.max(0, ...h.W, ...h.E)) return true;
    const tilbage = new Set([...h.N, ...h.E, ...h.S, ...h.W]);
    const [leder, over] = [x.leader, makker(x.leader)];
    const lavt = (p: Hand, kort: Rank) => kort === 0 || equivalentCards(Math.min(...h[p]), h[p], tilbage).includes(kort);
    if (trin.ud !== 'lille' && trin.daek) {
      // Udspillet løber: det kommer fra planens hånd og tages kun, når 2. hånd dækker.
      if (leder !== trin.fra || !equivalentCards(trin.ud, h[leder], tilbage).includes(x.lead)) return false;
      if (x.second === 0) return true;
      if (x.second > x.lead ? !equivalentCards(Math.max(...h[over]), h[over], tilbage).includes(x.third) : !lavt(over, x.third)) return false;
    } else if (trin.ud !== 'lille') {
      const topkort = equivalentCards(trin.ud, h[trin.fra], tilbage);
      const [toppet, andet] = leder === trin.fra ? [x.lead, x.third] : [x.third, x.lead];
      if (!topkort.includes(toppet) || !lavt(makker(trin.fra), andet)) return false;
    } else if (trin.til === null) {
      if (!lavt(leder, x.lead) || !lavt(over, x.third)) return false;
    } else {
      if (leder !== trin.fra || !lavt(leder, x.lead)) return false;
      if (x.second === 0) return true;
      // Som i `spilPlanen`: en honnør, som planens kort ikke slår, tages med det højeste kort eller får lov at vinde.
      const honnoer = x.second >= JACK && trin.til < x.second;
      const slaar = h[over].filter((k) => k > x.second);
      const valg = !honnoer ? trin.til : trin.daek ? Math.max(...h[over]) : trin.billigst && slaar.length ? Math.min(...slaar) : Math.min(...h[over]);
      if (!equivalentCards(valg, h[over], tilbage).includes(x.third)) return false;
    }
    if (x.second === 0 || x.fourth === 0) return true;
    uden(leder, x.lead);
    uden(over, x.third);
    uden(leder === 'N' ? 'E' : 'W', x.second);
    uden(leder === 'N' ? 'W' : 'E', x.fourth);
  }
  return true;
}

export interface Dom {
  stik: number;
  naaet: boolean;
  fulgt: boolean;
  /** Stikkene, planen giver, når kortene sidder sådan. */
  planen: number;
}

export function dommen(farve: Farve, s: PlayState): Dom {
  const h = begyndelsen(farve, s);
  return { stik: s.won, naaet: s.won >= farve.maal, fulgt: fulgtePlanen(farve.plan, s.tricks, h), planen: vundne(spilPlanen(farve, cardsData(h.W), cardsData(h.E))) };
}
