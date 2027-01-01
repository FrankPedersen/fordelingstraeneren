import { mulberry32 } from '../../engine/rng';
import analysefil from '../content/udspil/analyse.json';
import situationsfil from '../content/udspil/situationer.json';
import type { FindUdspilOpgave, SituationId } from './findUdspil';
import { tiendedele } from './findUdspilTekst';
import type { Tekst } from './forklaring';
import { SYMBOLER, vaerdiAf } from './tekst';

/**
 * Analysetrinene før udspillet i Find udspillet (docs/specs/SPEC-analysetrin-og-taet-paa.md, afsnit 2): ét udsagn om
 * meldingerne, makkers højeste hp og den farve, makker i snit har flest kort i. Udsagnene og deres facit står her; hp-tallene
 * regnes ud fra kravene i `situationer.json` og længderne ud fra `analyse.json` (skrevet af
 * `tools/udspil/analyse_data.py`). Svarene giver ikke XP og gemmes ikke.
 */

export type UdsagnSvar = 'ja' | 'nej' | 'ved-ikke';
export const UDSAGN_SVAR: readonly UdsagnSvar[] = ['ja', 'nej', 'ved-ikke'];

export interface UdsagnTrin {
  type: 'udsagn';
  udsagn: Tekst;
  facit: UdsagnSvar;
  forklaring: Tekst;
}
export interface HpTrin {
  type: 'hp';
  /** Syds og Nords point efter meldingerne, vist over spørgsmålet. */
  antagelse: Tekst;
  muligheder: number[];
  facit: number;
  forklaring: Tekst;
}
export interface FarveTrin {
  type: 'farve';
  /** Farvens indeks (♠ 0 … ♣ 3). */
  facit: number;
  forklaring: Tekst;
}
export type AnalyseTrin = UdsagnTrin | HpTrin | FarveTrin;

export interface Analyse {
  trin: AnalyseTrin[];
  /** Grunden til, at spørgsmålet om makkers farve ikke stilles. */
  udeladt?: 'ingen' | 'meldt';
}

type Udsagn = Pick<UdsagnTrin, 'udsagn' | 'facit' | 'forklaring'>;

export const UDSAGN: Readonly<Record<SituationId, readonly Udsagn[]>> = {
  'S1-1nt-3nt': [
    { udsagn: { da: 'Nord har højst tre kort i hver major.', en: 'North has at most three cards in each major.' }, facit: 'ja', forklaring: { da: 'Nord meldte 3NT uden at spørge efter major, så et majorudspil møder sjældent fire kort på bordet.', en: 'North bid 3NT without asking for a major, so a major lead seldom finds four cards in dummy.' } },
    { udsagn: { da: 'Syd har højst 17 hp.', en: 'South has at most 17 HCP.' }, facit: 'ja', forklaring: { da: '1NT viser 15–17 hp, og resten er delt mellem Nord og makker, så makker kan sjældent bære udspillet alene.', en: '1NT shows 15–17 HCP and the rest is split between North and partner, so partner can seldom carry the lead alone.' } },
    { udsagn: { da: 'Nord har en firefarve i major.', en: 'North has a four-card major.' }, facit: 'nej', forklaring: { da: 'Med en firefarve ville Nord have spurgt med Stayman, så majorfarverne er et oplagt sted at spille ud.', en: 'With a four-card major North would have used Stayman, so a major is a natural suit to lead.' } },
  ],
  'S2-stayman': [
    { udsagn: { da: 'Syd har en firefarve i major.', en: 'South has a four-card major.' }, facit: 'nej', forklaring: { da: '2♦ nægter en firefarve i major, så makker har ofte længde dér.', en: '2♦ denies a four-card major, so partner often has length there.' } },
    { udsagn: { da: 'Nord har mindst én firefarve i major.', en: 'North has at least one four-card major.' }, facit: 'ja', forklaring: { da: '2♣ spørger efter major, så et udspil i major kan ramme Nords firefarve.', en: '2♣ asks for a major, so a major lead may run into North’s four-card suit.' } },
    { udsagn: { da: 'Spilfører har mindst fire ♣.', en: 'Declarer has at least four ♣.' }, facit: 'ved-ikke', forklaring: { da: '2♦ siger intet om minorfarverne, så et udspil i ♣ afgøres af egne kort.', en: '2♦ says nothing about the minors, so a ♣ lead is decided by your own cards.' } },
  ],
  'S3-transfer': [
    { udsagn: { da: 'Nord har fem ♥.', en: 'North has five ♥.' }, facit: 'ja', forklaring: { da: '2♦ overfører til ♥ og viser fem kort, så et udspil i ♥ løber ind i Nords længde.', en: '2♦ transfers to ♥ and shows five cards, so a ♥ lead runs into North’s length.' } },
    { udsagn: { da: 'Syd har mindst tre ♥.', en: 'South has at least three ♥.' }, facit: 'nej', forklaring: { da: 'Syd passer 3NT frem for at vælge 4♥ og har kun to ♥, så makker får ofte længde i ♥.', en: 'South passes 3NT instead of choosing 4♥ and has only two ♥, so partner often has length in ♥.' } },
    { udsagn: { da: 'Bordet har fire ♠.', en: 'Dummy has four ♠.' }, facit: 'nej', forklaring: { da: 'Med fire ♠ ville Nord have spurgt med Stayman, så ♠ er ikke bordets farve.', en: 'With four ♠ North would have used Stayman, so ♠ is not dummy’s suit.' } },
  ],
  'S4-kun-en-farve': [
    { udsagn: { da: 'Syd har mindst fem ♥.', en: 'South has at least five ♥.' }, facit: 'ja', forklaring: { da: '1♥ viser mindst fem kort, så stikkene mod 4♥ skal mest hentes i sidefarverne.', en: '1♥ shows at least five cards, so the tricks against 4♥ must mostly come from the side suits.' } },
    { udsagn: { da: 'Bordet har fire ♥.', en: 'Dummy has four ♥.' }, facit: 'ved-ikke', forklaring: { da: '2♥ viser tre eller fire ♥, så en ruff på bordet er mulig, men ikke sikker.', en: '2♥ shows three or four ♥, so a ruff in dummy is possible but not certain.' } },
    { udsagn: { da: 'Nord har mindst 10 hp.', en: 'North has at least 10 HCP.' }, facit: 'nej', forklaring: { da: '2♥ viser 6–9 hp, så en stor del af de manglende point kan ligge hos makker.', en: '2♥ shows 6–9 HCP, so much of the missing strength may be with partner.' } },
  ],
  'S5-sidefarve': [
    { udsagn: { da: 'Syd har mindst tre ♥.', en: 'South has at least three ♥.' }, facit: 'nej', forklaring: { da: 'Syd genmeldte ♠ og har højst to ♥, så Nords ♥ kan ofte ikke løbe, før spilfører har taget trumf.', en: 'South rebid ♠ and has at most two ♥, so North’s ♥ can seldom run before declarer draws trumps.' } },
    { udsagn: { da: 'Parret har mindst otte ♠.', en: 'They have at least eight ♠.' }, facit: 'ja', forklaring: { da: 'Syd viser fem ♠ og Nord tre, så trumfen er deres stærke side.', en: 'South shows five ♠ and North three, so trumps are their strong suit.' } },
    { udsagn: { da: 'Nord har fire ♠.', en: 'North has four ♠.' }, facit: 'nej', forklaring: { da: 'Nord meldte først ♥ og støttede så med tre ♠, så makker har ofte to eller tre ♠.', en: 'North bid ♥ first and then supported with three ♠, so partner often has two or three ♠.' } },
  ],
  'S6-trumf': [
    { udsagn: { da: 'Syd har mindst fire ♣.', en: 'South has at least four ♣.' }, facit: 'ja', forklaring: { da: '2♣ viser fire kort ved siden af fem ♥, så et trumfudspil kan tage bordets mulighed for at trumfe ♥.', en: '2♣ shows four cards besides five ♥, so a trump lead can cut down dummy’s ♥ ruffs.' } },
    { udsagn: { da: 'Parret har mindst syv ♣.', en: 'They have at least seven ♣.' }, facit: 'ja', forklaring: { da: 'Syd har mindst fire ♣ og Nord mindst tre, så trumfen kan bruges til at trumfe på bordet.', en: 'South has at least four ♣ and North at least three, so the trumps can be used for ruffs in dummy.' } },
    { udsagn: { da: 'Syd har mindst fire ♠.', en: 'South has at least four ♠.' }, facit: 'nej', forklaring: { da: 'Med fire ♠ ville Syd have støttet ♠, så makker har ofte længde eller styrke i ♠.', en: 'With four ♠ South would have raised ♠, so partner often has length or strength in ♠.' } },
  ],
  'S7-makker-aabnet': [
    { udsagn: { da: 'Syd har hold i ♥.', en: 'South has a stopper in ♥.' }, facit: 'ja', forklaring: { da: '1NT efter 1♥ lover hold i ♥, så et ♥-udspil giver sjældent farven fri med det samme.', en: '1NT over 1♥ promises a ♥ stopper, so a ♥ lead seldom sets up the suit at once.' } },
    { udsagn: { da: 'Nord har fire ♠.', en: 'North has four ♠.' }, facit: 'ved-ikke', forklaring: { da: '3NT siger kun, at Nord vil spille udgang i sans, så ♠ kan stadig være en mulighed.', en: '3NT only says North wants game in notrump, so ♠ may still be an option.' } },
    { udsagn: { da: 'Syd har fire ♠.', en: 'South has four ♠.' }, facit: 'ved-ikke', forklaring: { da: '1NT viser en jævn hånd med hold i ♥, men ikke fordelingen i ♠.', en: '1NT shows a balanced hand with a ♥ stopper, but not the ♠ holding.' } },
  ],
  'S8-delkontrakt': [
    { udsagn: { da: 'Bordet har mindst fire ♠.', en: 'Dummy has at least four ♠.' }, facit: 'ja', forklaring: { da: '3♠ støtter med mindst fire trumf, så en ruff på bordet er mulig.', en: '3♠ raises with at least four trumps, so a ruff in dummy is possible.' } },
    { udsagn: { da: 'Parret har højst otte ♠.', en: 'They have at most eight ♠.' }, facit: 'nej', forklaring: { da: 'Syd viser fem ♠ og Nord fire, så de har mindst ni, og makker har højst fire.', en: 'South shows five ♠ and North four, so they have at least nine and partner at most four.' } },
    { udsagn: { da: 'Syd har mindst seks ♠.', en: 'South has at least six ♠.' }, facit: 'ved-ikke', forklaring: { da: '1♠ lover kun fem kort, så antallet ud over fem kendes ikke.', en: '1♠ only promises five cards, so the number beyond five is unknown.' } },
  ],
  'S9-slem-farve': [
    { udsagn: { da: 'Parret har alle fire esser.', en: 'They have all four aces.' }, facit: 'ved-ikke', forklaring: { da: '5♣ viser et svar på 4NT, men esset, der mangler, kan ligge hos jer.', en: '5♣ answers 4NT, but the missing ace may be with your side.' } },
    { udsagn: { da: 'Parret har mindst ni ♥.', en: 'They have at least nine ♥.' }, facit: 'ja', forklaring: { da: '2NT lover mindst fire ♥ til Syds fem, så en ruff mod trumfen er usandsynlig.', en: '2NT promises at least four ♥ to South’s five, so a ruff against the trumps is unlikely.' } },
    { udsagn: { da: 'Nord har mindst fem ♥.', en: 'North has at least five ♥.' }, facit: 'ved-ikke', forklaring: { da: '2NT lover fire ♥ eller flere, så antallet ud over fire kendes ikke.', en: '2NT promises four or more ♥, so the number beyond four is unknown.' } },
  ],
  'S10-slem-sidefarve': [
    { udsagn: { da: 'Bordet har mindst fem ♥.', en: 'Dummy has at least five ♥.' }, facit: 'ja', forklaring: { da: '2♥ viser mindst fem, så ♥ kan give afkast, hvis stikkene ikke hentes hurtigt.', en: '2♥ shows at least five, so ♥ may give discards if the tricks are not cashed quickly.' } },
    { udsagn: { da: 'Parret har mindst otte ♠.', en: 'They have at least eight ♠.' }, facit: 'ja', forklaring: { da: 'Syd viser fem ♠ og Nord tre, så trumfen er deres stærke side.', en: 'South shows five ♠ and North three, so trumps are their strong suit.' } },
    { udsagn: { da: 'Bordet har højst to ♠.', en: 'Dummy has at most two ♠.' }, facit: 'nej', forklaring: { da: '3♠ viser tre trumf, så bordet kan trumfe, når det bliver kort i en sidefarve.', en: '3♠ shows three trumps, so dummy can ruff once it is short in a side suit.' } },
  ],
};

interface Krav {
  id: SituationId;
  krav: { S: { hp: [number, number] }; N: { hp: [number, number] }; E: { pas?: string } };
  par?: { hp: [number, number] };
}
const KRAV = new Map((situationsfil as unknown as { situationer: Krav[] }).situationer.map((s) => [s.id, s]));
const DATA = analysefil as unknown as Record<SituationId, { fordelinger: number; tolvPlus: number; laengder: number[][] }>;

/** Vests eller en anden hånds hp. */
export const hpAf = (kort: readonly number[]) => kort.reduce((sum, c) => sum + Math.max(0, vaerdiAf(c) - 10), 0);

/** Egne, Syds og Nords mindste (slem: parrets mindste) trukket fra 40, og tallet med de højeste i stedet. */
export function makkersHp(id: SituationId, vest: readonly number[]): { egne: number; facit: number; medMax: number } {
  const k = KRAV.get(id)!;
  const egne = hpAf(vest);
  const [min, max] = k.par ? k.par.hp : [k.krav.S.hp[0] + k.krav.N.hp[0], k.krav.S.hp[1] + k.krav.N.hp[1]];
  return { egne, facit: 40 - egne - min, medMax: 40 - egne - max };
}

/** Fire tal i stigende orden: facit og tre nærliggende, ingen negative, og tallet med de højeste point med, når det kan. */
export function hpMuligheder(facit: number, medMax: number, seed: number): number[] {
  const rng = mulberry32((seed ^ 0x4870) >>> 0);
  const fejl = medMax >= 0 && medMax !== facit ? medMax : null;
  // Pladsen for facit (antallet af mindre tal): mindst 1, når tallet med de højeste point er med, og aldrig flere end findes.
  const mindst = fejl === null ? 0 : 1;
  const plads = mindst + rng.int(Math.max(1, Math.min(3, facit) - mindst + 1));
  const under = new Set<number>(fejl === null ? [] : [fejl]);
  for (let n = facit - 2; under.size < plads && n >= 0; n -= 2) under.add(n);
  for (let n = facit - 1; under.size < plads && n >= 0; n -= 2) under.add(n);
  const over: number[] = [];
  for (let n = facit + 2; over.length < 3 - under.size; n += 2) over.push(n);
  return [...under, facit, ...over].sort((a, b) => a - b);
}

function udsagnTrin(o: Pick<FindUdspilOpgave, 'situation' | 'seed'>): UdsagnTrin {
  return { type: 'udsagn', ...UDSAGN[o.situation][mulberry32((o.seed ^ 0x5544) >>> 0).int(3)] };
}

function antagelse(id: SituationId): Tekst {
  const k = KRAV.get(id)!;
  if (k.par) return { da: `Syd og Nord har tilsammen mindst ${k.par.hp[0]} hp.`, en: `South and North have at least ${k.par.hp[0]} HCP together.` };
  const [[a, b], [c, d]] = [k.krav.S.hp, k.krav.N.hp];
  return { da: `Syd har ${a}–${b} hp, og Nord har ${c}–${d} hp.`, en: `South has ${a}–${b} HCP and North ${c}–${d} HCP.` };
}

function hpTrin(o: Pick<FindUdspilOpgave, 'situation' | 'seed' | 'vest'>): HpTrin {
  const id = o.situation;
  const k = KRAV.get(id)!;
  const { egne, facit, medMax } = makkersHp(id, o.vest);
  const regne: Tekst = k.par
    ? { da: `40 − dine ${egne} − parrets mindste ${k.par.hp[0]} = ${facit}.`, en: `40 − your ${egne} − their minimum ${k.par.hp[0]} = ${facit}.` }
    : {
        da: `40 − dine ${egne} − Syds mindste ${k.krav.S.hp[0]} − Nords mindste ${k.krav.N.hp[0]} = ${facit}.`,
        en: `40 − your ${egne} − South’s minimum ${k.krav.S.hp[0]} − North’s minimum ${k.krav.N.hp[0]} = ${facit}.`,
      };
  // Har makker passet: hvor sjældent makker så har 12 hp eller mere. I S6 tjekkes makkers senere pas ikke.
  const vis = k.krav.E.pas !== undefined && id !== 'S6-trumf';
  const p = DATA[id].tolvPlus;
  return {
    type: 'hp',
    antagelse: antagelse(id),
    muligheder: hpMuligheder(facit, medMax, o.seed),
    facit,
    forklaring: vis
      ? { da: `${regne.da} Makker har passet og har i appens fordelinger 12 hp eller mere i ${p} % af tilfældene.`, en: `${regne.en} Partner has passed and in the app’s deals has 12 HCP or more in ${p}% of cases.` }
      : regne,
  };
}

/** Makkers længder i snit og farven, der skiller sig ud med mindst 0,5 kort, eller grunden til, at der ikke spørges. */
export function makkersFarve(id: SituationId, indeks: number): { snit: number[]; facit: number } | { udeladt: 'ingen' | 'meldt' } {
  if (id === 'S7-makker-aabnet') return { udeladt: 'meldt' };
  const d = DATA[id];
  const antal = d.laengder[indeks];
  const [a, b] = [...antal].sort((x, y) => y - x);
  if ((a - b) * 2 < d.fordelinger) return { udeladt: 'ingen' };
  return { snit: antal.map((n) => n / d.fordelinger), facit: antal.indexOf(a) };
}

/** Analysen til en opgave: to eller tre trin. */
export function lavAnalyse(o: Pick<FindUdspilOpgave, 'situation' | 'seed' | 'vest' | 'indeks'>): Analyse {
  const trin: AnalyseTrin[] = [udsagnTrin(o), hpTrin(o)];
  const f = makkersFarve(o.situation, o.indeks);
  if ('udeladt' in f) return { trin, udeladt: f.udeladt };
  const linje = (sprog: 'da' | 'en') => f.snit.map((x, farve) => `${SYMBOLER[farve]} ${tiendedele(x, sprog)}`).join(' · ');
  trin.push({
    type: 'farve',
    facit: f.facit,
    forklaring: {
      da: `Makker har i snit ${linje('da')} kort. ${SYMBOLER[f.facit]} er værd at overveje, men dine egne kort tæller også.`,
      en: `Partner has on average ${linje('en')} cards. ${SYMBOLER[f.facit]} is worth considering, but your own cards count too.`,
    },
  });
  return { trin };
}
