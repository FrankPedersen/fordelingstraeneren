import { tx } from '../../../i18n';
import type { InfoTopic } from '../../../ui/Info';
import type { Tekst } from '../../model/forklaring';

/** Al tekst til "Indgange og blokader". */
export const BT = {
  titel: () => tx('Indgange og blokader', 'Entries and blocked suits'),
  intro: () => tx('Stikkene er der, men farven kan blokere, eller indgangen kan gå tabt. Du vælger, hvordan de første stik spilles.', 'The tricks are there, but the suit can block or the entry can be lost. You choose how to play the first tricks.'),
  hjaelp: (): InfoTopic[] => [
    {
      id: 'hvad',
      title: tx('Hvad øves?', 'What is practised?'),
      text: tx('Rækkefølgen, så en lang farve kan løbe. Du er Syd og spilfører i 3NT eller en udgang i farve.', 'The order of play that lets a long suit run. You are South, declarer in 3NT or a suit game.'),
    },
    {
      id: 'regel',
      title: tx('Huskereglen', 'The rule of thumb'),
      text: tx('De høje kort fra den korte hånd spilles først. Indgangen til den lange farve gemmes, til der er brug for den.', 'The high cards from the short hand go first. The entry to the long suit is kept until it is needed.'),
    },
    {
      id: 'dyk',
      title: tx('Hvad er et dyk?', 'What is ducking?'),
      text: tx('Første runde af en lang farve gives væk med et lavt kort fra begge hænder. De høje kort er så stadig indgang til resten af farven.', 'The first round of a long suit is given up with a low card from both hands. The high cards then still provide the entry to the rest of the suit.'),
    },
    {
      id: 'tal',
      title: tx('Hvor kommer tallene fra?', 'Where do the numbers come from?'),
      text: tx('Hver plan er prøvet i tilfældige fordelinger af modpartens kort med bedste modspil. Resten af spillet er regnet med åbne kort, så tallene er lidt i spilførerens favør.', "Each plan is tried on random layouts of the defenders' cards against best defence. The rest of the play is computed with open cards, so the numbers favour declarer slightly."),
    },
  ],
  spoergsmaal: () => tx('Hvordan spilles de første stik?', 'How are the first tricks played?'),
  forkert: (s: string) => tx(`✗ Ikke her. Svaret er: ${s}.`, `✗ Not here. The answer is: ${s}.`),
};

interface SpilTekst {
  /** Svarmulighederne i datafilens rækkefølge. */
  valg: Tekst[];
  hvorfor: Tekst;
}

const t = (da: string, en: string): Tekst => ({ da, en });

/** Teksterne pr. spil. Honnører skrives E K D B. */
export const SPILTEKST: Record<string, SpilTekst> = {
  k01: {
    valg: [
      t('♣K og ♣D først, derefter til bordet på ♥E', 'The ♣K and ♣Q first, then over to the ♥A'),
      t('Til bordet på ♥E og derfra ♣E', 'Over to the ♥A and then the ♣A from dummy'),
      t('♣K, overtaget med ♣E på bordet', 'The ♣K, overtaken by the ♣A in dummy'),
    ],
    hvorfor: t('♣K D står alene på hånden og skal væk først. ♥E er bordets eneste indgang til ♣E B 10 og må ikke bruges før.', "The ♣K Q are alone in hand and must go first. The ♥A is dummy's only entry to the ♣A J 10 and must not be used before."),
  },
  k02: {
    valg: [
      t('Til bordet på ♣E og derfra ♦D', 'Over to the ♣A and then the ♦Q from dummy'),
      t('♦E og ♦K først, derefter til bordet på ♣E', 'The ♦A and ♦K first, then over to the ♣A'),
      t('♦E, til bordet på ♣E og derfra ♦D', 'The ♦A, over to the ♣A and then the ♦Q'),
    ],
    hvorfor: t('♦E og ♦K blokerer farven, hvis de bliver siddende. Når begge er spillet, giver ♣E adgang til resten af ruderne.', 'The ♦A and ♦K block the suit if they stay in hand. Once both are gone, the ♣A reaches the rest of the diamonds.'),
  },
  k03: {
    valg: [
      t('Til bordet på ♠E og derfra ♥B', 'Over to the ♠A and then the ♥J from dummy'),
      t('♥E, til bordet på ♠E og derfra ♥B', 'The ♥A, over to the ♠A and then the ♥J'),
      t('♥E, ♥K og ♥D først, derefter til bordet på ♠E', 'The ♥A, ♥K and ♥Q first, then over to the ♠A'),
    ],
    hvorfor: t('Alle tre hjerterhonnører på hånden skal spilles, før bordet får stikket. Bliver en af dem siddende, vinder den over ♥B, og bordet nås ikke igen.', 'All three heart honours in hand must go before dummy gets in. If one stays, it beats the ♥J and dummy cannot be reached again.'),
  },
  o01: {
    valg: [
      t('♣E, derefter ♣B med lille fra bordet', 'The ♣A, then the ♣J with a low card from dummy'),
      t('♣E, derefter ♣B overtaget med ♣D', 'The ♣A, then the ♣J overtaken by the ♣Q'),
      t('♣B først med lille fra bordet, derefter ♣E', 'The ♣J first with a low card from dummy, then the ♣A'),
    ],
    hvorfor: t('Bordet har ingen indgang uden for klør. Overtagelsen koster intet stik, og derefter løber resten af farven.', 'Dummy has no entry outside clubs. Overtaking costs no trick, and then the rest of the suit runs.'),
  },
  o02: {
    valg: [
      t('♦E, derefter ♦D overtaget med ♦K', 'The ♦A, then the ♦Q overtaken by the ♦K'),
      t('♦E og ♦D med lille fra bordet', 'The ♦A and ♦Q with low cards from dummy'),
      t('♦D først med lille fra bordet, derefter ♦E', 'The ♦Q first with a low card from dummy, then the ♦A'),
    ],
    hvorfor: t('Bordet har ingen indgang uden for ruder. ♦D skal overtages, så udspillet ligger på bordet, når farven løber.', 'Dummy has no entry outside diamonds. The ♦Q must be overtaken so that dummy is on lead while the suit runs.'),
  },
  o03: {
    valg: [
      t('♥D og ♥B med lille fra bordet', 'The ♥Q and ♥J with low cards from dummy'),
      t('♥B og ♥D med lille fra bordet', 'The ♥J and ♥Q with low cards from dummy'),
      t('♥D, derefter ♥B overtaget med ♥K', 'The ♥Q, then the ♥J overtaken by the ♥K'),
    ],
    hvorfor: t('Bordet har ingen indgang uden for hjerter. Den anden honnør på hånden overtages, selv om det ligner spild.', 'Dummy has no entry outside hearts. The second honour in hand is overtaken, although it looks wasteful.'),
  },
  a01: {
    valg: [
      t('♥E, ♥K og ♥D, hvor ♣E kastes af', 'The ♥A, ♥K and ♥Q, throwing the ♣A on them'),
      t('♥E, derefter ♣9 til ♣E', 'The ♥A, then the ♣9 to the ♣A'),
      t('♥E, ♥K og ♥D, hvor to ruder kastes af', 'The ♥A, ♥K and ♥Q, throwing two diamonds on them'),
    ],
    hvorfor: t('♣E blokerer klørfarven, og bordet har kun hjerterne som indgang. Esset kastes på en hjerter, og derefter løber ♣K D B 10 9.', 'The ♣A blocks the clubs, and dummy has only the hearts as an entry. The ace goes on a heart, and then ♣K Q J 10 9 run.'),
  },
  a02: {
    valg: [
      t('♠E, derefter ♦9 til ♦E', 'The ♠A, then the ♦9 to the ♦A'),
      t('♠E, ♠K og ♠D, hvor ♦E kastes af', 'The ♠A, ♠K and ♠Q, throwing the ♦A on them'),
      t('♠E, ♠K og ♠D, hvor to klør kastes af', 'The ♠A, ♠K and ♠Q, throwing two clubs on them'),
    ],
    hvorfor: t('♦E er alene på hånden og lukker ruderne inde på bordet. Den kastes på en spar, og bordet beholder udspillet.', 'The ♦A is alone in hand and locks the diamonds up. It goes on a spade, and dummy stays on lead.'),
  },
  a03: {
    valg: [
      t('♠E, derefter klør til ♣E og ♣K', 'The ♠A, then a club to the ♣A and ♣K'),
      t('♠E, ♠K og ♠D, hvor ♣E og en ruder kastes af', 'The ♠A, ♠K and ♠Q, throwing the ♣A and a diamond'),
      t('♠E, ♠K og ♠D, hvor ♣E og ♣K kastes af', 'The ♠A, ♠K and ♠Q, throwing the ♣A and ♣K'),
    ],
    hvorfor: t('Både ♣E og ♣K står i vejen, og sparerne er bordets eneste indgang. Begge kastes på sparerne.', "Both the ♣A and ♣K are in the way, and the spades are dummy's only entry. Both go on the spades."),
  },
  v01: {
    valg: [
      t('Udspillet vindes med ♠K på hånden, derefter ruder', 'Win the lead with the ♠K in hand, then diamonds'),
      t('Udspillet vindes med ♠E på bordet, derefter ♦K', 'Win the lead with the ♠A in dummy, then the ♦K'),
      t('Udspillet vindes med ♠E, ind på ♣K og derefter ruder', 'Win with the ♠A, cross to the ♣K and then diamonds'),
    ],
    hvorfor: t('Ruderne skal have ♦E ud, og ♠E er indgangen til dem bagefter. Derfor vindes udspillet på hånden.', 'The ♦A must be knocked out, and the ♠A is the entry afterwards. So the lead is won in hand.'),
  },
  v02: {
    valg: [
      t('Udspillet vindes med ♥E på hånden, derefter ♦K', 'Win the lead with the ♥A in hand, then the ♦K'),
      t('Udspillet vindes med ♥K på bordet, derefter ruder mod hånden', 'Win the lead with the ♥K in dummy, then diamonds towards hand'),
      t('Udspillet vindes med ♥E, ind på ♠K og derefter ruder', 'Win with the ♥A, cross to the ♠K and then diamonds'),
    ],
    hvorfor: t('Ruderne sidder på hånden, så det er hånden, der skal have en indgang tilbage. ♥E gemmes til det.', 'The diamonds are in hand, so it is the hand that needs an entry. The ♥A is kept for that.'),
  },
  v03: {
    valg: [
      t('Udspillet vindes med ♦K på hånden, derefter klør', 'Win the lead with the ♦K in hand, then clubs'),
      t('Udspillet vindes med ♦E på bordet, derefter ♣D', 'Win the lead with the ♦A in dummy, then the ♣Q'),
      t('Udspillet vindes med ♦E, så ♠E og derefter ♣D', 'Win with the ♦A, then the ♠A and the ♣Q'),
    ],
    hvorfor: t('Klørene mangler både es og konge, så modspillet får to chancer for at angribe bordets indgange. Både ♠E og ♦E skal gemmes, og derfor vindes udspillet på hånden.', "The clubs are missing the ace and king, so the defenders get two chances to attack dummy's entries. Both the ♠A and ♦A must be kept, so the lead is won in hand."),
  },
  d01: {
    valg: [
      t('♦E og ♦K med det samme', 'The ♦A and ♦K straight away'),
      t('Et lavt kort fra begge hænder i første ruderrunde', 'A low card from both hands on the first round of diamonds'),
      t('♦E først, derefter et lavt kort fra begge hænder', 'The ♦A first, then a low card from both hands'),
    ],
    hvorfor: t('Bordet har ingen anden indgang end ruderne selv. Gives første runde væk, er ♦E og ♦K stadig på bordet. Har en modspiller fire ruder, kan der så dykkes en gang til. Tages ♦E først, er der kun ♦K tilbage, og så rækker det kun, når ruderne sidder 3-2.', "Dummy's only entry is the diamonds themselves. If the first round is given up, the ♦A and ♦K are still in dummy. If a defender has four diamonds, there is then room to duck once more. If the ♦A goes first, only the ♦K is left, and that is enough only when the diamonds break 3-2."),
  },
  d02: {
    valg: [
      t('Et lavt kort fra begge hænder i første ruderrunde', 'A low card from both hands on the first round of diamonds'),
      t('♦K, derefter ♦E og en tredje runde', 'The ♦K, then the ♦A and a third round'),
      t('♦E, derefter ♦K og en tredje runde', 'The ♦A, then the ♦K and a third round'),
    ],
    hvorfor: t('Der er seks sikre stik, og ruderne skal give de sidste tre. Sidder modpartens fire rudere 3-1, får de et stik i farven. Gives det væk først, er ♦E stadig indgang til de lange rudere. Det er lige så godt at tage ♦K først og give anden runde væk.', 'There are six sure tricks, and the diamonds must provide the last three. If the four missing diamonds break 3-1, the defenders win a trick in the suit. If it is given up first, the ♦A is still the entry to the long diamonds. It is just as good to cash the ♦K first and give up the second round.'),
  },
  d03: {
    valg: [
      t('♦K, derefter ♦E og en tredje runde', 'The ♦K, then the ♦A and a third round'),
      t('♦E, derefter ♦K og en tredje runde', 'The ♦A, then the ♦K and a third round'),
      t('Et lavt kort fra begge hænder i første ruderrunde', 'A low card from both hands on the first round of diamonds'),
    ],
    hvorfor: t('Der er seks sikre stik, og ruderne skal give de sidste tre. Sidder modpartens fire rudere 3-1, får de et stik i farven. Gives det væk først, er ♦E stadig indgang til de lange rudere. Det er lige så godt at tage ♦K først og give anden runde væk.', 'There are six sure tricks, and the diamonds must provide the last three. If the four missing diamonds break 3-1, the defenders win a trick in the suit. If it is given up first, the ♦A is still the entry to the long diamonds. It is just as good to cash the ♦K first and give up the second round.'),
  },
  d04: {
    valg: [
      t('Et lavt kort fra begge hænder i første ruderrunde', 'A low card from both hands on the first round of diamonds'),
      t('De ni topstik med det samme, klørene først', 'The nine top tricks straight away, clubs first'),
      t('♦E først, derefter et lavt kort fra begge hænder', 'The ♦A first, then a low card from both hands'),
    ],
    hvorfor: t('Der er ni sikre stik: ♠E, tre hjertere, ♦E, ♦K og tre klør. ♠E er det eneste hold i spar, så et dyk giver modparten tid til at tage sparstikkene.', 'There are nine sure tricks: the ♠A, three hearts, the ♦A, the ♦K and three clubs. The ♠A is the only stopper in spades, so a duck gives the defenders time to cash their spades.'),
  },
  v04: {
    valg: [
      t('Udspillet vindes med ♣E på bordet', 'Win the lead with the ♣A in dummy'),
      t('Udspillet vindes med ♣K, derefter klør til ♣E', 'Win the lead with the ♣K, then a club to the ♣A'),
      t('Udspillet vindes med ♣K, derefter ♦K', 'Win the lead with the ♣K, then the ♦K'),
    ],
    hvorfor: t('♦K er alene på hånden og skal væk, før bordets indgang bruges. Bagefter giver ♣E adgang til ♦E og ♦D, hvor to tabere kastes.', "The ♦K is alone in hand and must go before dummy's entry is used. The ♣A then reaches the ♦A and ♦Q, which take care of two losers."),
  },
  v05: {
    valg: [
      t('Udspillet vindes med ♥K på hånden', 'Win the lead with the ♥K in hand'),
      t('Udspillet vindes med ♥E på bordet', 'Win the lead with the ♥A in dummy'),
      t('Udspillet vindes med ♥K, derefter ♥E og ♥D før trumf', 'Win the lead with the ♥K, then the ♥A and ♥Q before trumps'),
    ],
    hvorfor: t('♥K er høj på den korte hånd og blokerer hjerterne, hvis den bliver siddende. Når trumf er trukket, er bordets trumf indgang til ♥E og ♥D, hvor to tabere kastes. Tages de før trumf, kan modparten trumfe.', "The ♥K is the high card in the short hand and blocks the hearts if it stays there. Once trumps are drawn, dummy's trumps are the entry to the ♥A and ♥Q, which take care of two losers. If they are cashed before trumps are drawn, a defender can ruff."),
  },
};
