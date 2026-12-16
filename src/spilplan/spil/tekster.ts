import type { Tekst } from '../model/forklaring';
import type { Art, Bedoemmelse } from './spil';

/**
 * Teksterne efter hvert kort og i slutregnskabet (SPEC-spilplan-v2.md, trin 2): én linje pr. kort, i beskrivende
 * form og husets ord. "Åbne kort" er skellet fra Franks svar 2 (16. december 2026).
 */

const FARVE = '♠♥♦♣';
const RANG_NAVN: Record<string, string> = { T: '10' };
const RANG_DA: Record<string, string> = { A: 'E', K: 'K', Q: 'D', J: 'B', T: '10' };
/** Kortet som "♠E" på dansk (E K D B 10) og "♠A" på engelsk (A K Q J 10). */
export const kortTekst = (k: string, da = true) => `${FARVE['SHDC'.indexOf(k[0])]}${(da ? RANG_DA[k[1]] : RANG_NAVN[k[1]]) ?? k[1]}`;

const TAL = ['ingen', 'ét', 'to', 'tre', 'fire', 'fem', 'seks', 'syv', 'otte', 'ni', 'ti', 'elleve', 'tolv', 'tretten'];
const TAL_EN = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen'];
const stik = (n: number) => `${TAL[n]} stik`;
const stikEn = (n: number) => `${TAL_EN[n]} ${n === 1 ? 'trick' : 'tricks'}`;

/** Linjen under et spillet kort. */
export function kortLinje(b: Bedoemmelse): Tekst {
  const k = kortTekst(b.kort);
  const bedste = kortTekst(b.bedste);
  const kEn = kortTekst(b.kort, false);
  const bedsteEn = kortTekst(b.bedste, false);
  const art: Record<Art, Tekst> = {
    tvunget: { da: `${k} var det eneste lovlige kort.`, en: `${kEn} was the only legal card.` },
    ok: { da: `${k} er blandt de bedste kort.`, en: `${kEn} is among the best cards.` },
    reel: {
      da: `${k} kostede ${stik(b.kostede)} mod ${bedste}.`,
      en: `${kEn} cost ${stikEn(b.kostede)} against ${bedsteEn}.`,
    },
    aabne: {
      da: `${k} kostede ${stik(b.kostede)} mod ${bedste} med åbne kort, men det kan ikke ses fra din plads: det rigtige kort afhænger af Vests og Østs kort.`,
      en: `${kEn} cost ${stikEn(b.kostede)} against ${bedsteEn} with all cards open, but you cannot see that from your seat: the right card depends on West's and East's cards.`,
    },
  };
  return art[b.art];
}

/** Slutregnskabet: stikkene og hvad kortene kostede. */
export function slutTekst(ns: number, krav: number, tabte: number, reelle: number): Tekst {
  const vundet = ns >= krav;
  return {
    da: `${vundet ? 'Kontrakten holder' : 'Kontrakten går ned'} med ${ns} stik af ${krav}. Kortene kostede ${stik(tabte)} med åbne kort, og ${reelle === 0 ? 'ingen' : TAL[reelle]} af dem ${reelle === 1 ? 'var en reel fejl' : 'var reelle fejl'}.`,
    en: `The contract ${vundet ? 'makes' : 'fails'} with ${ns} of ${krav} tricks. The cards cost ${stikEn(tabte)} with all cards open, and ${reelle === 0 ? 'none' : TAL_EN[reelle]} of them ${reelle === 1 ? 'was a real mistake' : 'were real mistakes'}.`,
  };
}

/** Forbeholdet, som facit viser én gang: dobbeltdummy ser alle fire hænder. */
export const FORBEHOLD: Tekst = {
  da: 'Dobbeltdummy ser alle fire hænder, så "kostede" er målt mod det bedste spil med åbne kort. Et kort kaldes en reel fejl, når et andet kort er bedre i snit over de fordelinger, du kunne have gættet på.',
  en: 'Double dummy sees all four hands, so "cost" is measured against the best play with all cards open. A card is called a real mistake when another card is better on average over the deals you could have guessed.',
};
