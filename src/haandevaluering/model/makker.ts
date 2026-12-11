import type { Hands } from '../../domain/dealer';
import { mulberry32 } from '../../engine/rng';
import pulje from '../content/dd-makker.json';
import type { HandTask } from './generator';
import { parseHand } from './hand';

/**
 * Opgave 10 (G2, SPEC-haandevaluering-v2-g2.md): du er åbner, makker har meldt en række med et kendt hp-interval, og hånden
 * er ukendt. Facit er frekvensen over de fordelinger, der passer til meldingerne (`content/dd-makker.json`, skrevet af
 * `tools/haandevaluering/byg_g2_pulje.py`): holder udgangen (10 stik i major, 9 i sans)?
 */

export type Raekke = '1M-2M' | '1M-3M' | '1NT-2NT';
export type MakkerSvar = 'pas' | 'invit' | 'udgang';

/** Rækkernes meldinger og det, makker har vist (SPEC-haandevaluering-v2-g2.md, kildetjekket 11. dec. 2026). */
export const RAEKKER: Record<Raekke, { hp: [number, number]; trumf: number; svar: readonly MakkerSvar[] }> = {
  '1M-2M': { hp: [6, 9], trumf: 3, svar: ['pas', 'invit', 'udgang'] },
  '1M-3M': { hp: [10, 12], trumf: 4, svar: ['pas', 'udgang'] },
  '1NT-2NT': { hp: [8, 9], trumf: 0, svar: ['pas', 'udgang'] },
};

export interface MakkerDeal {
  id: string;
  raekke: Raekke;
  trumf: 'S' | 'H' | 'NT';
  aabner: string;
  /** Nord–Syds stik over alle (makker, Øst–Vest)-fordelinger: 14 felter. */
  fordeling: number[];
  makkerHpSnit: number;
  klasse: MakkerSvar;
}

export const makkerPulje = (): readonly MakkerDeal[] => pulje.poster as MakkerDeal[];

export const MAKKER_PREFIX = 'm:';

/** Opgave 10 fra puljen; samme seed giver samme opgave. Nord, Øst og Vest er kun udfyld (resten af kortene i tre dele). */
export function makeInviteTask(seed: number): HandTask {
  const rng = mulberry32(seed);
  const rows = makkerPulje();
  const deal = rows[rng.int(rows.length)];
  const S = parseHand(deal.aabner);
  const rest = Array.from({ length: 52 }, (_, c) => c).filter((c) => !S.includes(c));
  const hands: Hands = { S, N: rest.slice(0, 13), E: rest.slice(13, 26), W: rest.slice(26) };
  return { exercise: 'invite', seed, hands, trump: deal.trumf === 'S' ? 0 : deal.trumf === 'H' ? 1 : null, model: 'normal', pool: MAKKER_PREFIX + deal.id, raekke: deal.raekke };
}

export interface MakkerFacit {
  deal: MakkerDeal;
  antal: number;
  /** Fordelinger, hvor udgangen holder. */
  game: number;
  kravStik: number;
  right: MakkerSvar;
}

export function makkerFacit(task: HandTask): MakkerFacit {
  const id = (task.pool ?? '').slice(MAKKER_PREFIX.length);
  const deal = makkerPulje().find((d) => d.id === id);
  if (!deal) throw new Error(`Fordelingen ${task.pool} findes ikke i puljen`);
  const antal = deal.fordeling.reduce((a, b) => a + b, 0);
  const kravStik = deal.trumf === 'NT' ? 9 : 10;
  const game = deal.fordeling.slice(kravStik).reduce((a, b) => a + b, 0);
  const andel = game / antal;
  const right: MakkerSvar = andel < 0.35 ? 'pas' : andel > 0.65 ? 'udgang' : 'invit';
  return { deal, antal, game, kravStik, right };
}
