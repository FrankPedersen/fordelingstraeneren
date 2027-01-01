import { tx } from '../../../i18n';
import type { InfoTopic } from '../../../ui/Info';
import type { Tekst } from '../../model/forklaring';

/** Al tekst til "Indgange og blokader". */
export const BT = {
  titel: () => tx('Indgange og blokader', 'Entries and blocked suits'),
  intro: () => tx('Stikkene er der, men farven kan blokere eller sidde skævt, og indgangen kan gå tabt. Du vælger, hvordan de første stik spilles.', 'The tricks are there, but the suit can block or break badly, and the entry can be lost. You choose how to play the first tricks.'),
  hjaelp: (): InfoTopic[] => [
    {
      id: 'hvad',
      title: tx('Hvad øves?', 'What is practised?'),
      text: tx('Rækkefølgen, så en lang farve kan løbe, også når den sidder skævt. Du er Syd og spilfører i en udgang eller en lilleslem.', 'The order of play that lets a long suit run, even when it breaks badly. You are South, declarer in a game or a small slam.'),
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
      id: 'sikkerhed',
      title: tx('Hvad er et sikkerhedsspil?', 'What is a safety play?'),
      text: tx('Farven spilles, så kontrakten også holder, når modpartens kort sidder skævt. Det kan koste et overstik, og i en parturnering er det ikke altid prisen værd.', "The suit is played so that the contract also makes when the defenders' cards break badly. It can cost an overtrick, and at matchpoints that is not always worth the price."),
    },
    {
      id: 'trumfkup',
      title: tx('Hvad er en trumfkup?', 'What is a trump coup?'),
      text: tx('Bordet har ingen trumf til en knibning, så hånden trumfer sig ned på lige så mange trumfer som Øst. Til sidst spilles der ud fra bordet, og Øst må trumfe foran dig.', 'Dummy has no trump for a finesse, so declarer ruffs down to as many trumps as East. At the end the lead comes from dummy, and East has to ruff in front of you.'),
    },
    {
      id: 'fork',
      title: tx("Hvad er Morton's Fork?", "What is Morton's Fork?"),
      text: tx('Der spilles et lavt kort mod konge og dame på bordet, mens et afkast er gemt. Vest har esset og kan stikke eller lægge lavt, og begge dele koster et stik.', 'A low card is led towards the king and queen in dummy while a discard is kept in reserve. West has the ace and can win or play low, and either choice costs a trick.'),
    },
    {
      id: 'tal',
      title: tx('Hvor kommer tallene fra?', 'Where do the numbers come from?'),
      text: tx('Hver plan er prøvet i tilfældige fordelinger af modpartens kort med bedste modspil. Resten af spillet er regnet med åbne kort, så tallene er lidt i spilførerens favør.', "Each plan is tried on random layouts of the defenders' cards against best defence. The rest of the play is computed with open cards, so the numbers favour declarer slightly."),
    },
  ],
  fortsaettes: () => tx('Hvordan fortsættes der?', 'How do you continue?'),
  spoergsmaal: () => tx('Hvordan spilles de første stik?', 'How are the first tricks played?'),
  forkert: (s: string) => tx(`✗ Ikke her. Svaret er: ${s}.`, `✗ Not here. The answer is: ${s}.`),
};

interface SpilTekst {
  /** Svarmulighederne i datafilens rækkefølge. */
  valg: Tekst[];
  /** Det, der er vist eller spillet, før valget står. */
  foer?: Tekst;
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
    hvorfor: t('Bordet har ingen anden indgang end ruderne selv. Gives første runde væk, er ♦E og ♦K stadig på bordet. Har en modspiller fire ruder, gives også anden runde væk: bordet har ingen anden indgang, så ♦E og ♦K gemmes, til resten af farven kan løbe. Det giver tre ruderstik, ♦E, ♦K og den femte ruder. Tages ♦E først, er der kun ♦K tilbage, og så rækker det kun, når ruderne sidder 3-2.', "Dummy's only entry is the diamonds themselves. If the first round is given up, the ♦A and ♦K are still in dummy. If a defender has four diamonds, the second round is given up too: dummy has no other entry, so the ♦A and ♦K are kept until the rest of the suit can run. That makes three diamond tricks, the ♦A, the ♦K and the fifth diamond. If the ♦A goes first, only the ♦K is left, and that is enough only when the diamonds break 3-2."),
  },
  d02: {
    valg: [
      t('Et lavt kort fra begge hænder i første ruderrunde', 'A low card from both hands on the first round of diamonds'),
      t('♦K, derefter ♦E og en tredje runde', 'The ♦K, then the ♦A and a third round'),
      t('♦E, derefter ♦K og en tredje runde', 'The ♦A, then the ♦K and a third round'),
    ],
    hvorfor: t('Der er seks sikre stik, og ruderne skal give de sidste tre. Sidder modpartens fire rudere 3-1, får de et stik i farven. Gives det væk først, er ♦E stadig indgang til de lange rudere. Det gælder også, hvis ♦K tages først, og anden runde gives væk. Fejlen er at tage begge de høje rudere, før der er givet et stik væk, for så er der ingen indgang tilbage.', 'There are six sure tricks, and the diamonds must provide the last three. If the four missing diamonds break 3-1, the defenders win a trick in the suit. If it is given up first, the ♦A is still the entry to the long diamonds. It also works to cash the ♦K first and give up the second round. The mistake is to take both high diamonds before a trick has been given up, because then no entry is left.'),
  },
  d03: {
    valg: [
      t('♦K, derefter ♦E og en tredje runde', 'The ♦K, then the ♦A and a third round'),
      t('♦E, derefter ♦K og en tredje runde', 'The ♦A, then the ♦K and a third round'),
      t('Et lavt kort fra begge hænder i første ruderrunde', 'A low card from both hands on the first round of diamonds'),
    ],
    hvorfor: t('Der er seks sikre stik, og ruderne skal give de sidste tre. Sidder modpartens fire rudere 3-1, får de et stik i farven. Gives det væk først, er ♦E stadig indgang til de lange rudere. Det gælder også, hvis ♦K tages først, og anden runde gives væk. Fejlen er at tage begge de høje rudere, før der er givet et stik væk, for så er der ingen indgang tilbage.', 'There are six sure tricks, and the diamonds must provide the last three. If the four missing diamonds break 3-1, the defenders win a trick in the suit. If it is given up first, the ♦A is still the entry to the long diamonds. It also works to cash the ♦K first and give up the second round. The mistake is to take both high diamonds before a trick has been given up, because then no entry is left.'),
  },
  d04: {
    valg: [
      t('Et lavt kort fra begge hænder i første ruderrunde', 'A low card from both hands on the first round of diamonds'),
      t('De ni topstik med det samme, klørene først', 'The nine top tricks straight away, clubs first'),
      t('♦E først, derefter et lavt kort fra begge hænder', 'The ♦A first, then a low card from both hands'),
    ],
    hvorfor: t('Der er ni sikre stik: ♠E, tre hjertere, ♦E, ♦K og tre klør. ♠E er det eneste hold i spar, så et dyk giver modparten tid til at tage sparstikkene.', 'There are nine sure tricks: the ♠A, three hearts, the ♦A, the ♦K and three clubs. The ♠A is the only stopper in spades, so a duck gives the defenders time to cash their spades.'),
  },
  s01: {
    valg: [
      t('♣E og ♣K, derefter en tredje runde', 'The ♣A and ♣K, then a third round'),
      t('♣E, derefter ♣4 mod ♣B på bordet', 'The ♣A, then the ♣4 towards the ♣J in dummy'),
      t('♣E, derefter et lavt kort fra begge hænder', 'The ♣A, then a low card from both hands'),
    ],
    hvorfor: t('Der er syv sikre stik, og klørene skal give to mere, så der må kun tabes ét klørstik. Har Vest ♣D 10 og to mere, tager ♣B et stik. Har Øst dem, vinder ♣D over ♣B, og bagefter giver en knibning mod ♣10 resten. Kontrakten går kun ned, når alle fem klør sidder på én hånd. ♣E og ♣K går også ned, når en modspiller har fire klør med ♣D og ♣10.', 'There are seven sure tricks, and the clubs must provide two more, so only one club can be lost. If West has the ♣Q 10 and two more, the ♣J wins a trick. If East has them, the ♣Q beats the ♣J, and the ♣10 can be finessed later. The contract fails only when all five clubs are in one hand. The ♣A and ♣K also fail when a defender has four clubs with the ♣Q and ♣10.'),
  },
  s02: {
    valg: [
      t('♦3 mod ♦B på bordet, og bagefter ♦4 mod ♦D', 'The ♦3 towards the ♦J in dummy, and later the ♦4 towards the ♦Q'),
      t('♦E, derefter ♦3 mod bordet', 'The ♦A, then the ♦3 towards dummy'),
      t('♦D fra bordet, derefter ♦9 mod hånden', 'The ♦Q from dummy, then the ♦9 towards hand'),
    ],
    hvorfor: t('Der er ni sikre stik, og ruderne skal give tre mere, så der må kun tabes ét ruderstik. Bliver ♦E på hånden, kan ♦10 fanges, også når Øst har ♦K 10 og to mere. Det kan de to andre måder ikke. Har Vest de fire med ♦K og ♦10, går alle tre ned. ♦E først er kun bedre, når Øst har ♦K alene.', 'There are nine sure tricks, and the diamonds must provide three more, so only one diamond can be lost. If the ♦A stays in hand, the ♦10 can be caught even when East has the ♦K 10 and two more. The other two ways cannot do that. If West has the four with the ♦K and ♦10, all three fail. The ♦A first is better only when East has the ♦K alone.'),
  },
  s03: {
    valg: [
      t('♦E og ♦K, derefter en tredje runde', 'The ♦A and ♦K, then a third round'),
      t('♦E, derefter et lavt kort fra begge hænder', 'The ♦A, then a low card from both hands'),
      t('♦E, derefter ♦5 mod ♦B på bordet', 'The ♦A, then the ♦5 towards the ♦J in dummy'),
    ],
    hvorfor: t('Der er otte sikre stik, og ruderne skal give ét mere. Har Vest ♦D, bliver ♦B et stik. Har Øst ♦D, vinder den over ♦B, og bagefter giver en knibning mod ♦10 resten. Derfor holder kontrakten, uanset hvordan ruderne sidder. ♦E og ♦K kan gå ned, når Øst har mindst fire ruder med ♦D og ♦10.', 'There are eight sure tricks, and the diamonds must provide one more. If West has the ♦Q, the ♦J becomes a trick. If East has the ♦Q, it beats the ♦J, and the ♦10 can be finessed later. So the contract makes however the diamonds lie. The ♦A and ♦K can fail when East has at least four diamonds with the ♦Q and ♦10.'),
  },
  t01: {
    foer: t('Vest tager ♦E, ♦K og ♦D og skifter til ♣3, som du vinder med ♣E. Du spiller ♠E og ♠K, og Vest bekender ikke anden gang. Øst har ♠B og én ♠ mere tilbage.', 'West cashes the ♦A, ♦K and ♦Q and switches to the ♣3, which you win with the ♣A. You play the ♠A and ♠K, and West shows out the second time. East has the ♠J and one more ♠ left.'),
    valg: [
      t('♥E og ♥K, derefter en ♥ trumfet på hånden', 'The ♥A and ♥K, then a ♥ ruffed in hand'),
      t('♣K og en ♣ trumfet på hånden, derefter ♥E og endnu en ♣ trumfet', 'The ♣K and a ♣ ruffed in hand, then the ♥A and another ♣ ruffed'),
      t('♠D, og Øst får stik på ♠B', 'The ♠Q, letting East win the ♠J'),
    ],
    hvorfor: t('Der er ikke råd til at tabe til ♠B, og bordet har ingen ♠ til en knibning. Du har fire ♠ mod Østs to og skal ned på to ved at trumfe to ♣. Bagefter skal der spilles ud fra bordet. Det kræver alle tre indgange, ♣K, ♥E og ♥K, så hver af dem skal bruges til noget. Tages ♥E og ♥K i træk, mangler der én. Det hedder en trumfkup, og den går kun ned, når Øst er for kort i ♣ eller ♥.', 'You cannot afford to lose to the ♠J, and dummy has no ♠ for a finesse. You have four ♠ against the two that East holds and must come down to two by ruffing two ♣. After that the lead must come from dummy. This takes all three entries, the ♣K, ♥A and ♥K, so each must do a job. If the ♥A and ♥K are cashed in a row, one is missing. This is a trump coup, and it fails only when East is too short in ♣ or ♥.'),
  },
  t02: {
    foer: t('Vest tager ♦E, ♦K og ♦D og skifter til ♣3, som du vinder med ♣E. Du spiller ♥E og ♥K, og Vest bekender ikke anden gang. Øst har ♥B og én ♥ mere tilbage.', 'West cashes the ♦A, ♦K and ♦Q and switches to the ♣3, which you win with the ♣A. You play the ♥A and ♥K, and West shows out the second time. East has the ♥J and one more ♥ left.'),
    valg: [
      t('♣K og ♣D, hvor en ♠ kastes på ♣D', 'The ♣K and ♣Q, throwing a ♠ on the ♣Q'),
      t('♥D, og Øst får stik på ♥B', 'The ♥Q, letting East win the ♥J'),
      t('♣K, derefter ♣D trumfet på hånden, ♠E og endnu en ♣ trumfet', 'The ♣K, then the ♣Q ruffed in hand, the ♠A and another ♣ ruffed'),
    ],
    hvorfor: t('Der er stik nok, men du har for mange ♥: fire mod Østs to. Derfor trumfes to ♣, også selv om den ene er ♣D. Bordets indgange er ♣K, ♠E og ♠K, og den sidste bruges til at spille ud fra bordet, når I begge kun har to ♥. Kastes en ♠ på ♣D, er der ikke indgange nok til to trumfninger. Når det trumfede kort selv er højt, hedder det en Grand Coup.', 'There are tricks enough, but you have too many ♥: four against the two that East holds. So two ♣ are ruffed, even though one of them is the ♣Q. The entries to dummy are the ♣K, ♠A and ♠K, and the last one is used to lead from dummy when you and East both have just two ♥. If a ♠ is thrown on the ♣Q, there are not enough entries for two ruffs. When the card you ruff is itself a winner, it is called a Grand Coup.'),
  },
  t03: {
    foer: t('Vest tager ♦E, ♦K og ♦D og skifter til ♣3, som du vinder med ♣E. Du spiller ♠E og ♠K, og Vest bekender ikke anden gang. Øst har ♠B og én ♠ mere tilbage.', 'West cashes the ♦A, ♦K and ♦Q and switches to the ♣3, which you win with the ♣A. You play the ♠A and ♠K, and West shows out the second time. East has the ♠J and one more ♠ left.'),
    valg: [
      t('♣K og derfra en knibning i ♠', 'The ♣K, then a ♠ finesse from dummy'),
      t('♣K og en ♣ trumfet på hånden', 'The ♣K and a ♣ ruffed in hand'),
      t('♠D, og Øst får stik på ♠B', 'The ♠Q, letting East win the ♠J'),
    ],
    hvorfor: t('Bordet har stadig en ♠, så ♠B fanges med en almindelig knibning. ♣K er bordets eneste indgang. Trumfes en ♣, er du tilbage på hånden og kan ikke komme til bordet igen. En trumfkup er kun nødvendig, når bordet ikke har flere trumfer.', 'Dummy still has a ♠, so a simple finesse catches the ♠J. The ♣K is the only entry to dummy. If a ♣ is ruffed, you are back in hand and cannot reach dummy again. A trump coup is needed only when dummy has run out of trumps.'),
  },
  m01: {
    foer: t('Meldingerne har vist, at Vest har ♣E.', 'The auction has shown that West has the ♣A.'),
    valg: [
      t('♥E med det samme, hvor en ♣ kastes', 'The ♥A at once, throwing a ♣'),
      t('Udspillet trumfes, trumfen trækkes, og ♣4 spilles mod bordet', 'Ruff the lead, draw trumps and lead the ♣4 towards dummy'),
      t('♥E med det samme, hvor en ♦ kastes, derefter knibning i ♦', 'The ♥A at once, throwing a ♦, then a ♦ finesse'),
    ],
    hvorfor: t("♥E giver ét afkast, og det skal vente, til Vest har valgt. Stikker Vest med ♣E, er ♣K og ♣D begge høje, og du kan kaste to ♦ på ♣D og ♥E. Lægger Vest lavt, vinder ♣K, og din sidste ♣ kastes på ♥E. Så tabes højst en ♦. Det hedder Morton's Fork: begge valg koster Vest et stik. Kastes en ♣ straks, kan bordet ikke nås igen, når Vest har taget ♣E. Kastes en ♦, afhænger kontrakten af ♦K.", "The ♥A gives one discard, and it must wait until West has chosen. If West wins the ♣A, the ♣K and ♣Q are both good, and you can throw two ♦ on the ♣Q and ♥A. If West plays low, the ♣K wins, and your last ♣ goes on the ♥A. Then at most one ♦ is lost. This is Morton's Fork: either choice costs West a trick. If a ♣ is thrown at once, dummy cannot be reached again after West has won the ♣A. If a ♦ is thrown, the contract depends on the ♦K."),
  },
  m02: {
    foer: t('Meldingerne har vist, at Vest har ♣E.', 'The auction has shown that West has the ♣A.'),
    valg: [
      t('♠E og ♠K, hvor en ♣ kastes', 'The ♠A and ♠K, throwing a ♣'),
      t('♠E og ♠K, hvor en ♦ kastes, derefter knibning i ♦', 'The ♠A and ♠K, throwing a ♦, then a ♦ finesse'),
      t('♠E, trumfen trækkes, og ♣4 spilles mod bordet', 'The ♠A, draw trumps and lead the ♣4 towards dummy'),
    ],
    hvorfor: t("Syd har kun ♠4, så på ♠K i stik 2 kan der kastes et kort, og det afkast skal vente, til Vest har valgt. Stikker Vest med ♣E, kastes to ♦ på ♣D og ♠K, og ♦K betyder ikke noget. Lægger Vest lavt, vinder ♣K, og din sidste ♣ kastes på ♠K. Så tabes højst en ♦. Det er en Morton's Fork. Kastes en ♣ straks, kan bordet ikke nås igen. Kastes en ♦, afhænger kontrakten af ♦K.", "South has only the ♠4, so a card can be thrown on the ♠K in trick two, and that discard must wait until West has chosen. If West wins the ♣A, two ♦ go on the ♣Q and ♠K, and the ♦K does not matter. If West plays low, the ♣K wins, and your last ♣ goes on the ♠K. Then at most one ♦ is lost. This is Morton's Fork. If a ♣ is thrown at once, dummy cannot be reached again. If a ♦ is thrown, the contract depends on the ♦K."),
  },
  m03: {
    foer: t('Meldingerne har vist, at Vest har ♣E.', 'The auction has shown that West has the ♣A.'),
    valg: [
      t('♥E og ♥K, hvor en ♦ kastes', 'The ♥A and ♥K, throwing a ♦'),
      t('♥E, trumfen trækkes, og ♣4 spilles mod bordet', 'The ♥A, draw trumps and lead the ♣4 towards dummy'),
      t('♥E og ♥K, hvor en ♣ kastes', 'The ♥A and ♥K, throwing a ♣'),
    ],
    hvorfor: t("Du kan tabe tre ♦ og ♣E, og det er ét stik for meget. Her er der ikke tid til en Morton's Fork: stikker Vest med ♣E, tager modparten de tre ♦ med det samme. Derfor kastes en ♦ nu, og så tabes præcis tre stik. Kastes en ♣, tabes der stadig tre ♦ og ♣E.", "You can lose three ♦ and the ♣A, and that is one trick too many. There is no time for Morton's Fork here: if West wins the ♣A, the opponents cash three ♦ at once. So a ♦ is thrown now, and exactly three tricks are lost. If a ♣ is thrown, three ♦ and the ♣A are still lost."),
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
