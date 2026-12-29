/**
 * De 10 hyppigste (SPEC-de-10-hyppigste.md): situationerne som data. Skrevet i hånden og kontrolleret af løseren i
 * `univers.test.ts`; alle tal (hyppighed og chancer) står i `tal.json`, som `scripts/univers.ts` skriver.
 *
 * Kortene skrives A K Q J T 9 … 2. En plan er trin adskilt af komma:
 *   `N>Q`  småt fra Nord til damen hos Syd; lægger 2. hånd en honnør, lægges der småt
 *   `N>Q!` det samme, men en honnør fra 2. hånd tages med det højeste kort
 *   `N>-`  småt fra begge hænder
 *   `N=K`  et bestemt kort fra Nord
 * Et stik i et sit er `N 2 T Q 7`: hånden, der spiller ud, og de fire kort i spillerækkefølge (`-` er ingen kort i farven).
 */
export interface Tekst {
  da: string;
  en: string;
}

export interface Sit {
  navn: Tekst;
  vest: string;
  oest: string;
  stik: readonly string[];
  forklaring: Tekst;
}

/** En farve, der spilles efter situationens plan: eksemplet, "Gælder også" og spørgsmålene i Spørg mig. */
export interface Farve {
  nord: string;
  syd: string;
  maal: number;
  plan: string;
  /** Planens næste trin, når linjeformatet ikke kan bære dem (den anden knibning med E D B og E B 10). */
  derefter?: string;
}

export interface Spoergsmaal extends Farve {
  /** De to forkerte planer i samme rækkefølge som situationens `forkerte`. */
  forkerte: readonly [string, string];
  /** Sittet, planen vises i efter svaret. */
  vest: string;
  oest: string;
}

export interface Situation {
  /** Nøglen i de gemte data; den ændres aldrig. */
  id: string;
  navn: Tekst;
  /** Honnørerne, I har, fx "E D (B)". */
  har: Tekst;
  /** Planen i en eller to sætninger; det vigtigste på skærmen. */
  regel: Tekst;
  eksempel: Farve;
  sits: readonly Sit[];
  hvorfor: readonly Tekst[];
  /** Den fejl, situationen skal fjerne. */
  faelde: Tekst;
  ogsaa: readonly Farve[];
  rigtig: Tekst;
  forkerte: readonly [Tekst, Tekst];
  spoergsmaal: readonly Spoergsmaal[];
}

const t = (da: string, en: string): Tekst => ({ da, en });

/** Den første pakke. Rækkefølgen er hyppigheden i `tal.json` (testet). */
export const SITUATIONER: readonly Situation[] = [
  {
    id: 'knib-konge',
    navn: t('Knibning mod kongen', 'Finesse against the king'),
    har: t('E D (B)', 'A Q (J)'),
    regel: t(
      'Der spilles småt fra bordet til damen. Holder den, spilles der småt til knægten bagefter.',
      'A low card is led from dummy to the queen. If it holds, a low card is led to the jack next.',
    ),
    eksempel: { nord: '5432', syd: 'AQJ6', maal: 4, plan: 'N>Q!', derefter: 'N>J!' },
    sits: [
      {
        navn: t('Øst har kongen anden', 'East has K x'),
        vest: '987',
        oest: 'KT',
        stik: ['N 2 T Q 7', 'N 3 K A 8', 'S J 9 4 -', 'S 6 - 5 -'],
        forklaring: t('Damen holder, kongen falder under esset, og 6’eren er god til sidst.', 'The queen holds, the king falls under the ace, and the 6 is good at the end.'),
      },
      {
        navn: t('Vest har kongen anden', 'West has K x'),
        vest: 'KT',
        oest: '987',
        stik: ['N 2 7 Q K', 'S A T 3 8', 'S J - 4 9', 'S 6 - 5 -'],
        forklaring: t('Knibningen mislykkes, og kongen tager et stik. Der er kun 3 stik i farven.', 'The finesse loses, and the king takes a trick. There are only 3 tricks in the suit.'),
      },
      {
        navn: t('Vest har kongen fjerde', 'West has K x x x'),
        vest: 'KT98',
        oest: '7',
        stik: ['N 2 7 Q K', 'S A 8 3 -', 'S J 9 4 -', 'S 6 T 5 -'],
        forklaring: t('Knibningen mislykkes, og Vest har også 10’eren tilbage til sidst. Der er kun 2 stik i farven.', 'The finesse loses, and West still has the 10 at the end. There are only 2 tricks in the suit.'),
      },
      {
        navn: t('Øst har kongen fjerde', 'East has K x x x'),
        vest: '7',
        oest: 'KT98',
        stik: ['N 2 8 Q 7', 'N 3 9 J -', 'S A - 4 T', 'S 6 - 5 K'],
        forklaring: t('Begge knibninger lykkes, men kongen falder ikke, og Øst får det sidste stik.', 'Both finesses win, but the king does not fall, and East gets the last trick.'),
      },
    ],
    hvorfor: [
      t('Kongen skal sidde hos Øst, foran damen. Så kan Øst ikke bruge den: lægges den, tager esset den, og ellers holder damen.', 'The king has to be with East, in front of the queen. East cannot use it: if it is played, the ace takes it, and otherwise the queen holds.'),
      t('For at få alle 4 stik skal modpartens 5 kort også sidde 3-2, så kongen falder i anden runde.', 'To get all 4 tricks, the 5 missing cards also have to split 3-2, so the king falls on the second round.'),
    ],
    faelde: t('Damen ud fra hånden giver altid Vest eller Øst et stik på kongen.', 'Leading the queen from hand always gives West or East a trick with the king.'),
    ogsaa: [
      { nord: '432', syd: 'AQJ65', maal: 5, plan: 'N>Q!' },
      { nord: '5432', syd: 'AQ76', maal: 3, plan: 'N>Q' },
      { nord: '32', syd: 'AQJ654', maal: 6, plan: 'N>Q!' },
    ],
    rigtig: t('Småt fra bordet til damen', 'Low from dummy to the queen'),
    forkerte: [t('Damen ud fra hånden', 'The queen from hand'), t('Esset ud fra hånden', 'The ace from hand')],
    spoergsmaal: [
      { nord: '5432', syd: 'AQJ6', maal: 4, plan: 'N>Q!', forkerte: ['S=Q', 'S=A'], vest: '987', oest: 'KT' },
      { nord: '432', syd: 'AQJ65', maal: 5, plan: 'N>Q!', forkerte: ['S=Q', 'S=A'], vest: 'T87', oest: 'K9' },
      { nord: '32', syd: 'AQJ654', maal: 6, plan: 'N>Q!', forkerte: ['S=Q', 'S=A'], vest: 'T98', oest: 'K7' },
    ],
  },
  {
    id: 'smaat-foerst',
    navn: t('Læg småt først', 'Play low first'),
    har: t('K, D eller B alene', 'A lone K, Q or J'),
    regel: t(
      'Der spilles småt fra begge hænder, og til sidst småt fra bordet mod honnøren. Honnøren spilles aldrig selv ud.',
      'Low cards are played from both hands, and finally a low card is led from dummy towards the honour. The honour is never led.',
    ),
    eksempel: { nord: '432', syd: 'K765', maal: 1, plan: 'N>-,N>-,N>K' },
    sits: [
      {
        navn: t('Vest har esset anden', 'West has A x'),
        vest: 'A9',
        oest: 'QJT8',
        stik: ['N 2 8 5 9', 'N 3 T 6 A', 'S K - 4 J', 'S 7 - - Q'],
        forklaring: t('Esset falder på to små kort, og kongen er god. Spilles kongen for tidligt, tager Vest den.', 'The ace falls on two low cards, and the king is good. If the king is played too early, West takes it.'),
      },
      {
        navn: t('Øst har esset fjerde', 'East has A x x x'),
        vest: '98',
        oest: 'AQJT',
        stik: ['N 2 T 5 8', 'N 3 J 6 9', 'N 4 Q K -', 'S 7 - - A'],
        forklaring: t('Øst sidder foran kongen. I tredje runde holder kongen, fordi Øst lægger til før den.', 'East sits in front of the king. On the third round the king holds, because East plays before it.'),
      },
      {
        navn: t('3-3', '3-3'),
        vest: 'QJT',
        oest: 'A98',
        stik: ['N 2 8 5 T', 'N 3 9 6 J', 'N 4 A 7 Q', 'S K - - -'],
        forklaring: t('Efter tre runder har ingen flere kort i farven, og kongen er god.', 'After three rounds nobody has any cards left in the suit, and the king is good.'),
      },
      {
        navn: t('Vest har esset fjerde', 'West has A x x x'),
        vest: 'AJT9',
        oest: 'Q8',
        stik: ['N 2 8 5 9', 'N 3 Q 6 T', 'N 4 - 7 J', 'S K A - -'],
        forklaring: t('Esset sidder bag kongen og har kort nok til at vente. Kongen får intet stik.', 'The ace sits behind the king with cards enough to wait. The king takes no trick.'),
      },
    ],
    hvorfor: [
      t('Kongen får et stik, når Øst har esset, når esset falder på de små kort, eller når farven sidder 3-3. De små runder koster intet, for de to første stik tabes alligevel.', 'The king takes a trick when East has the ace, when the ace falls on the low cards, or when the suit is 3-3. The low rounds cost nothing, because the first two tricks are lost anyway.'),
      t('Med damen eller knægten er der flere høje kort ude. Så er det ofte bedst at spille småt mod honnøren med det samme.', 'With the queen or the jack more high cards are missing. Then it is often best to lead low towards the honour at once.'),
    ],
    faelde: t('Kongen ud fra hånden taber til esset, uanset hvem der har det.', 'Leading the king from hand loses to the ace, no matter who has it.'),
    ogsaa: [
      { nord: '5432', syd: 'K76', maal: 1, plan: 'N>-,N>K' },
      { nord: '32', syd: 'K7654', maal: 2, plan: 'N>-,N>K' },
      { nord: '5432', syd: 'Q76', maal: 1, plan: 'N>Q' },
      { nord: '432', syd: 'J765', maal: 1, plan: 'N>J' },
    ],
    rigtig: t('Småt fra begge hænder, og senere småt mod kongen', 'Low from both hands, and later low towards the king'),
    forkerte: [t('Kongen ud fra hånden', 'The king from hand'), t('Kun små kort hele vejen, så esset måske falder', 'Only low cards all the way, hoping the ace falls')],
    spoergsmaal: [
      { nord: '432', syd: 'K765', maal: 1, plan: 'N>-,N>-,N>K', forkerte: ['S=K', 'N>-,N>-,N>-'], vest: '98', oest: 'AQJT' },
      { nord: '5432', syd: 'K76', maal: 1, plan: 'N>-,N>K', forkerte: ['S=K', 'N>-,N>-,N>-'], vest: 'J98', oest: 'AQT' },
      { nord: '32', syd: 'K7654', maal: 2, plan: 'N>-,N>K', forkerte: ['S=K', 'N>-,N>-'], vest: 'J98', oest: 'AQT' },
    ],
  },
  {
    id: 'op-mod-damen-to-gange',
    navn: t('Spil to gange op mod dem', 'Lead towards them twice'),
    har: t('D og B', 'Q and J'),
    regel: t(
      'Der spilles småt fra bordet mod damen, og næste gang småt mod knægten. Honnørerne spilles aldrig selv ud.',
      'A low card is led from dummy towards the queen, and next time towards the jack. The honours are never led.',
    ),
    eksempel: { nord: '5432', syd: 'QJ76', maal: 2, plan: 'N>Q,N>J' },
    sits: [
      {
        navn: t('Øst har begge toppe', 'East has both top cards'),
        vest: 'T9',
        oest: 'AK8',
        stik: ['N 2 8 Q 9', 'N 3 K 6 T', 'N 4 A 7 -', 'S J - 5 -'],
        forklaring: t('Damen holder, og Østs konge og es falder på små kort. Knægten er god.', 'The queen holds, and East’s king and ace fall on low cards. The jack is good.'),
      },
      {
        navn: t('Honnørerne er delt', 'The honours are split'),
        vest: 'A9',
        oest: 'KT8',
        stik: ['N 2 8 Q A', 'N 3 T J 9', 'N 4 K 6 -', 'S 7 - 5 -'],
        forklaring: t('Damen taber, men knægten holder i anden runde, og farven sidder 3-2.', 'The queen loses, but the jack holds on the second round, and the suit splits 3-2.'),
      },
      {
        navn: t('Vest har begge toppe, 3-2', 'West has both top cards, 3-2'),
        vest: 'AK8',
        oest: 'T9',
        stik: ['N 2 9 Q K', 'N 3 T J A', 'S 7 8 4 -', 'S 6 - 5 -'],
        forklaring: t('Begge honnører taber til Vest, der lægger til bagefter. Der er kun ét stik.', 'Both honours lose to West, who plays after them. There is only one trick.'),
      },
      {
        navn: t('Vest har begge toppe, 4-1', 'West has both top cards, 4-1'),
        vest: 'AKT9',
        oest: '8',
        stik: ['N 2 8 Q K', 'N 3 - J A', 'S 7 9 4 -', 'S 6 T 5 -'],
        forklaring: t('Begge honnører taber til Vest, der også har de to højeste småkort. Der er intet stik i farven.', 'Both honours lose to West, who also has the two highest low cards. There is no trick in the suit.'),
      },
    ],
    hvorfor: [
      t('Øst skal lægge sit kort, før honnøren vælges. Har Øst en af toppene, får mindst én af honnørerne et stik.', 'East has to play before the honour is chosen. If East has one of the top cards, at least one of the honours takes a trick.'),
      t('Det går kun galt, når Vest har både es og konge, eller når farven sidder skævt.', 'It only fails when West has both the ace and the king, or when the suit splits badly.'),
    ],
    faelde: t('Damen ud fra hånden lader esset eller kongen tage den, og så er der kun knægten tilbage.', 'Leading the queen from hand lets the ace or king take it, and then only the jack is left.'),
    ogsaa: [
      { nord: '432', syd: 'QJ765', maal: 3, plan: 'N>Q,N>J' },
      { nord: '432', syd: 'QJ65', maal: 2, plan: 'N>Q,N>J' },
      { nord: 'J432', syd: 'Q765', maal: 2, plan: 'N>Q' },
    ],
    rigtig: t('Småt fra bordet mod damen, næste gang mod knægten', 'Low from dummy towards the queen, next time towards the jack'),
    forkerte: [t('Damen ud fra hånden', 'The queen from hand'), t('Småt fra begge hænder to gange', 'Low from both hands twice')],
    spoergsmaal: [
      { nord: '5432', syd: 'QJ76', maal: 2, plan: 'N>Q,N>J', forkerte: ['S=Q', 'N>-,N>-'], vest: 'A9', oest: 'KT8' },
      { nord: '432', syd: 'QJ765', maal: 3, plan: 'N>Q,N>J', forkerte: ['S=Q', 'N>-,N>-'], vest: 'K9', oest: 'AT8' },
      { nord: '432', syd: 'QJ65', maal: 2, plan: 'N>Q,N>J', forkerte: ['S=Q', 'N>-,N>-'], vest: 'A87', oest: 'KT9' },
    ],
  },
  {
    id: 'knib-dame',
    navn: t('Knibning mod damen', 'Finesse against the queen'),
    har: t('E K B, 7-8 kort', 'A K J, 7-8 cards'),
    regel: t(
      'Kongen spilles først fra bordet. Så spilles der småt fra bordet til knægten.',
      'The king is cashed in dummy first. Then a low card is led from dummy to the jack.',
    ),
    eksempel: { nord: 'K432', syd: 'AJ65', maal: 4, plan: 'N=K,N>J!' },
    sits: [
      {
        navn: t('Øst har damen tredje', 'East has Q x x'),
        vest: '97',
        oest: 'QT8',
        stik: ['N K 8 5 7', 'N 2 T J 9', 'S A - 3 Q', 'S 6 - 4 -'],
        forklaring: t('Knægten holder, damen falder under esset, og 6’eren er god.', 'The jack holds, the queen falls under the ace, and the 6 is good.'),
      },
      {
        navn: t('Vest har damen tredje', 'West has Q x x'),
        vest: 'QT8',
        oest: '97',
        stik: ['N K 7 5 8', 'N 2 9 J Q', 'S A T 3 -', 'S 6 - 4 -'],
        forklaring: t('Knibningen mislykkes, og damen tager et stik. Der er 3 stik i farven.', 'The finesse loses, and the queen takes a trick. There are 3 tricks in the suit.'),
      },
      {
        navn: t('Vest har damen fjerde', 'West has Q x x x'),
        vest: 'QT98',
        oest: '7',
        stik: ['N K 7 5 8', 'N 2 - J Q', 'S A 9 3 -', 'S 6 T 4 -'],
        forklaring: t('Øst bekender ikke i anden runde, så Vest har damen og 10’eren tilbage. Esset og kongen er de eneste stik, også med åbne kort.', 'East shows out on the second round, so West has the queen and the 10 left. The ace and king are the only tricks, even with all cards open.'),
      },
      {
        navn: t('Øst har damen fjerde', 'East has Q x x x'),
        vest: '7',
        oest: 'QT98',
        stik: ['N K 8 5 7', 'N 2 9 J -', 'S A - 3 T', 'S 6 - 4 Q'],
        forklaring: t('Knibningen lykkes, men damen falder ikke, og Øst får det sidste stik.', 'The finesse wins, but the queen does not fall, and East gets the last trick.'),
      },
    ],
    hvorfor: [
      t('Med 8 kort mangler der 5, og damen er kun sjældent alene eller anden. Derfor er knibningen bedre end at toppe esset og kongen.', 'With 8 cards 5 are missing, and the queen is rarely singleton or doubleton. That is why the finesse is better than cashing the ace and king.'),
      t('Kongen først koster intet og tager damen, når den sidder alene hos Vest.', 'Cashing the king first costs nothing and catches the queen when it is singleton with West.'),
      t('Med 9 kort skifter planen: så er det bedst at toppe esset og kongen. Den situation kommer i en senere pakke.', 'With 9 cards the plan changes: then it is best to cash the ace and king. That situation comes in a later set.'),
    ],
    faelde: t('Knægten ud fra hånden giver et stik væk, når Vest dækker med damen, eller når Øst har den.', 'Leading the jack from hand gives a trick away when West covers with the queen, or when East has it.'),
    ogsaa: [
      { nord: 'K32', syd: 'AJ654', maal: 5, plan: 'N=K,N>J!' },
      { nord: '432', syd: 'AKJ65', maal: 5, plan: 'S=A,N>J!' },
      { nord: '5432', syd: 'AKJ6', maal: 4, plan: 'S=A,N>J!' },
    ],
    rigtig: t('En topper først, og så småt fra bordet til knægten', 'A top card first, and then low from dummy to the jack'),
    forkerte: [t('Knægten ud fra hånden', 'The jack from hand'), t('Esset og kongen toppes', 'The ace and king are cashed')],
    spoergsmaal: [
      { nord: 'K432', syd: 'AJ65', maal: 4, plan: 'N=K,N>J!', forkerte: ['S=J', 'N=K,S=A'], vest: '97', oest: 'QT8' },
      { nord: '432', syd: 'AKJ65', maal: 5, plan: 'S=A,N>J!', forkerte: ['S=J', 'S=A,S=K'], vest: 'T7', oest: 'Q98' },
      { nord: 'K32', syd: 'AJ654', maal: 5, plan: 'N=K,N>J!', forkerte: ['S=J', 'N=K,S=A'], vest: 'T8', oest: 'Q97' },
    ],
  },
  {
    id: 'op-mod-kongen',
    navn: t('Spil op mod kongen og damen', 'Lead towards the king and queen'),
    har: t('K D (B)', 'K Q (J)'),
    regel: t(
      'Der spilles småt fra bordet mod kongen. Holder den, spilles der småt fra bordet igen, nu mod damen.',
      'A low card is led from dummy towards the king. If it holds, a low card is led from dummy again, now towards the queen.',
    ),
    eksempel: { nord: '32', syd: 'KQ654', maal: 3, plan: 'N>K,N>Q' },
    sits: [
      {
        navn: t('Øst har esset fjerde', 'East has A x x x'),
        vest: '87',
        oest: 'AJT9',
        stik: ['N 2 9 K 7', 'N 3 T Q 8', 'S 4 - - J', 'S 5 - - A', 'S 6 - - -'],
        forklaring: t('Kongen og damen holder begge, fordi Øst lægger til før dem. 6’eren er det tredje stik.', 'The king and queen both hold, because East plays before them. The 6 is the third trick.'),
      },
      {
        navn: t('Øst har esset tredje', 'East has A x x'),
        vest: 'J98',
        oest: 'AT7',
        stik: ['N 2 7 K 8', 'N 3 T Q 9', 'S 4 J - A', 'S 5 - - -', 'S 6 - - -'],
        forklaring: t('Kongen og damen holder begge, og esset falder på et lille kort. Der er 4 stik, ét mere end målet.', 'The king and queen both hold, and the ace falls on a low card. There are 4 tricks, one more than the goal.'),
      },
      {
        navn: t('Vest har esset, 3-3', 'West has the ace, 3-3'),
        vest: 'A98',
        oest: 'JT7',
        stik: ['N 2 7 K A', 'S Q 8 3 T', 'S 4 9 - J', 'S 5 - - -', 'S 6 - - -'],
        forklaring: t('Kongen taber, men farven sidder 3-3, og de to små kort er gode.', 'The king loses, but the suit splits 3-3, and the two low cards are good.'),
      },
      {
        navn: t('Vest har esset fjerde', 'West has A x x x'),
        vest: 'AT98',
        oest: 'J7',
        stik: ['N 2 7 K A', 'S Q 8 3 J', 'S 4 9 - -', 'S 5 T - -', 'S 6 - - -'],
        forklaring: t('Kongen taber, og Vest har også to småstik. Der er kun 2 stik i farven.', 'The king loses, and West also has two small tricks. There are only 2 tricks in the suit.'),
      },
    ],
    hvorfor: [
      t('Har Øst esset, skal det lægges på et lille kort, eller også holder kongen. Derfor skal hvert udspil komme fra bordet.', 'If East has the ace, it has to be played on a low card, or the king holds. That is why each lead has to come from dummy.'),
      t('Har Vest esset, får det kun ét stik, og en jævn fordeling giver resten.', 'If West has the ace, it takes only one trick, and an even split gives the rest.'),
    ],
    faelde: t('Kongen ud fra hånden giver esset et stik, også når Øst har det.', 'Leading the king from hand gives the ace a trick, even when East has it.'),
    ogsaa: [
      { nord: '432', syd: 'KQ765', maal: 4, plan: 'N>K,N>Q' },
      { nord: '5432', syd: 'KQ76', maal: 3, plan: 'N>K,N>Q' },
      { nord: '432', syd: 'KQJ65', maal: 4, plan: 'N>K' },
    ],
    rigtig: t('Småt fra bordet mod kongen, og bagefter mod damen', 'Low from dummy towards the king, and then towards the queen'),
    forkerte: [t('Kongen ud fra hånden', 'The king from hand'), t('Småt fra begge hænder først', 'Low from both hands first')],
    spoergsmaal: [
      { nord: '32', syd: 'KQ654', maal: 3, plan: 'N>K,N>Q', forkerte: ['S=K', 'N>-'], vest: '87', oest: 'AJT9' },
      { nord: '432', syd: 'KQ765', maal: 4, plan: 'N>K,N>Q', forkerte: ['S=K', 'N>-'], vest: 'JT8', oest: 'A9' },
      { nord: '5432', syd: 'KQ76', maal: 3, plan: 'N>K,N>Q', forkerte: ['S=K', 'N>-'], vest: 'J8', oest: 'AT9' },
    ],
  },
  {
    id: 'es-saa-dame',
    navn: t('Esset først, så mod damen', 'Ace first, then towards the queen'),
    har: t('E over for D (B)', 'A opposite Q (J)'),
    regel: t(
      'Esset spilles fra bordet. Så spilles der småt fra bordet mod damen.',
      'The ace is cashed in dummy. Then a low card is led from dummy towards the queen.',
    ),
    eksempel: { nord: 'A432', syd: 'Q765', maal: 2, plan: 'N=A,N>Q' },
    sits: [
      {
        navn: t('Øst har kongen fjerde', 'East has K x x x'),
        vest: '8',
        oest: 'KJT9',
        stik: ['N A 9 5 8', 'N 2 T Q -', 'S 6 - 3 J', 'S 7 - 4 K'],
        forklaring: t('Damen holder, fordi Øst lægger til før den. Der er 2 stik trods 4-1.', 'The queen holds, because East plays before it. There are 2 tricks despite the 4-1 split.'),
      },
      {
        navn: t('Øst har kongen tredje', 'East has K x x'),
        vest: 'J8',
        oest: 'KT9',
        stik: ['N A 9 5 8', 'N 2 T Q J', 'S 6 - 3 K', 'S 7 - 4 -'],
        forklaring: t('Damen holder, og kongen falder på et lille kort. Der er 3 stik, ét mere end målet.', 'The queen holds, and the king falls on a low card. There are 3 tricks, one more than the goal.'),
      },
      {
        navn: t('Vest har kongen anden', 'West has K x'),
        vest: 'K9',
        oest: 'JT8',
        stik: ['N A 8 5 9', 'N 2 T Q K', 'S 6 - 3 J', 'S 7 - 4 -'],
        forklaring: t('Damen taber til kongen, men farven sidder 3-2, og 7’eren er god til sidst.', 'The queen loses to the king, but the suit splits 3-2, and the 7 is good at the end.'),
      },
      {
        navn: t('Vest har kongen fjerde', 'West has K x x x'),
        vest: 'KJT9',
        oest: '8',
        stik: ['N A 8 5 9', 'N 2 - 6 T', 'N 3 - 7 J', 'N 4 - Q K'],
        forklaring: t('Kongen sidder bag damen, og farven er skæv. Der er kun essets stik.', 'The king sits behind the queen, and the suit splits badly. There is only the ace’s trick.'),
      },
    ],
    hvorfor: [
      t('Esset først tager kongen, når den sidder alene. Bagefter får damen et stik, når Øst har kongen.', 'The ace first catches a singleton king. After that the queen takes a trick when East has the king.'),
      t('Har Vest kongen, er der stadig 2 stik, når farven sidder 3-2.', 'If West has the king, there are still 2 tricks when the suit splits 3-2.'),
    ],
    faelde: t('Damen ud ligner en knibning, men uden knægten er den det ikke: Vest dækker, og damen er væk.', 'Leading the queen looks like a finesse, but without the jack it is not one: West covers, and the queen is gone.'),
    ogsaa: [
      { nord: 'A32', syd: 'Q7654', maal: 3, plan: 'N=A,N>Q' },
      { nord: 'A432', syd: 'Q765', maal: 3, plan: 'N=A,N>Q' },
      { nord: 'A32', syd: 'QJ654', maal: 4, plan: 'N=A,N>Q' },
    ],
    rigtig: t('Esset først, og så småt fra bordet mod damen', 'The ace first, and then low from dummy towards the queen'),
    forkerte: [t('Damen ud fra hånden', 'The queen from hand'), t('Esset først, og så damen ud fra hånden', 'The ace first, and then the queen from hand')],
    spoergsmaal: [
      { nord: 'A432', syd: 'Q765', maal: 2, plan: 'N=A,N>Q', forkerte: ['S=Q', 'N=A,S=Q'], vest: '8', oest: 'KJT9' },
      { nord: 'A32', syd: 'Q7654', maal: 3, plan: 'N=A,N>Q', forkerte: ['S=Q', 'N=A,S=Q'], vest: 'J8', oest: 'KT9' },
    ],
  },
  {
    id: 'op-mod-knaegten',
    navn: t('Spil op mod knægten først', 'Lead towards the jack first'),
    har: t('K B', 'K J'),
    regel: t(
      'Der spilles småt fra bordet til knægten, og næste gang småt mod kongen.',
      'A low card is led from dummy to the jack, and next time towards the king.',
    ),
    eksempel: { nord: '5432', syd: 'KJ6', maal: 1, plan: 'N>J,N>K' },
    sits: [
      {
        navn: t('Øst har damen', 'East has the queen'),
        vest: 'AT7',
        oest: 'Q98',
        stik: ['N 2 8 J A', 'N 3 9 K 7', 'N 4 Q 6 T', 'N 5 - - -'],
        forklaring: t('Knægten tvinger esset frem, og så er kongen god.', 'The jack forces out the ace, and then the king is good.'),
      },
      {
        navn: t('Øst har esset', 'East has the ace'),
        vest: 'QT7',
        oest: 'A98',
        stik: ['N 2 8 J Q', 'N 3 9 K 7', 'N 4 A 6 T', 'N 5 - - -'],
        forklaring: t('Knægten taber til damen, men i anden runde holder kongen, fordi Øst lægger til før den.', 'The jack loses to the queen, but on the second round the king holds, because East plays before it.'),
      },
      {
        navn: t('Honnørerne er delt, 4-2', 'The honours are split, 4-2'),
        vest: 'AT87',
        oest: 'Q9',
        stik: ['N 2 9 J A', 'N 3 Q K 7', 'N 4 - 6 8', 'N 5 - - T'],
        forklaring: t('Knægten tvinger esset frem, og kongen holder. Farven er skæv, så der kommer ikke flere stik.', 'The jack forces out the ace, and the king holds. The suit splits badly, so there are no more tricks.'),
      },
      {
        navn: t('Vest har begge, 4-2', 'West has both, 4-2'),
        vest: 'AQ87',
        oest: 'T9',
        stik: ['N 2 9 J Q', 'N 3 T K A', 'N 4 - 6 7', 'N 5 - - 8'],
        forklaring: t('Både es og dame sidder bag K B, og farven er skæv. Der er intet stik.', 'Both the ace and the queen sit behind K J, and the suit splits badly. There is no trick.'),
      },
    ],
    hvorfor: [
      t('Det er nok, at Øst har enten esset eller damen. Så får kongen eller knægten et stik, når der spilles mod dem to gange.', 'It is enough that East has either the ace or the queen. Then the king or the jack takes a trick when low cards are led towards them twice.'),
      t('Har Vest begge, kan en 3-3-fordeling stadig redde et stik på bordets sidste lille kort.', 'If West has both, a 3-3 split can still save a trick with dummy’s last low card.'),
    ],
    faelde: t('Kongen eller knægten ud fra hånden taber et stik, som Øst ellers ikke kan tage.', 'Leading the king or the jack from hand loses a trick that East could not otherwise take.'),
    ogsaa: [
      { nord: '432', syd: 'KJT5', maal: 2, plan: 'N>J' },
      { nord: '5432', syd: 'KJT6', maal: 2, plan: 'N>J' },
      { nord: '5432', syd: 'KJ76', maal: 1, plan: 'N>J' },
    ],
    rigtig: t('Småt fra bordet til knægten', 'Low from dummy to the jack'),
    forkerte: [t('Kongen ud fra hånden', 'The king from hand'), t('Knægten ud fra hånden', 'The jack from hand')],
    spoergsmaal: [
      { nord: '5432', syd: 'KJ6', maal: 1, plan: 'N>J,N>K', forkerte: ['S=K', 'S=J'], vest: 'QT7', oest: 'A98' },
      { nord: '432', syd: 'KJT5', maal: 2, plan: 'N>J', forkerte: ['S=K', 'S=J'], vest: 'A87', oest: 'Q96' },
    ],
  },
  {
    id: 'es-saa-knaegt',
    navn: t('Esset først, så mod knægten', 'Ace first, then towards the jack'),
    har: t('E over for B', 'A opposite J'),
    regel: t(
      'Esset spilles fra bordet. Så spilles der småt fra bordet mod knægten.',
      'The ace is cashed in dummy. Then a low card is led from dummy towards the jack.',
    ),
    eksempel: { nord: 'A432', syd: 'J765', maal: 2, plan: 'N=A,N>J' },
    sits: [
      {
        navn: t('Øst har K D fjerde', 'East has K Q x x'),
        vest: '9',
        oest: 'KQT8',
        stik: ['N A 8 5 9', 'N 2 T J -', 'N 3 Q 6 -', 'N 4 K 7 -'],
        forklaring: t('Knægten holder, fordi begge honnører sidder foran den.', 'The jack holds, because both honours sit in front of it.'),
      },
      {
        navn: t('Honnørerne er delt, 3-2', 'The honours are split, 3-2'),
        vest: 'Q9',
        oest: 'KT8',
        stik: ['N A 8 5 9', 'N 2 T J Q', 'S 6 - 3 K', 'S 7 - 4 -'],
        forklaring: t('Knægten taber, men farven sidder 3-2, og 7’eren er god til sidst.', 'The jack loses, but the suit splits 3-2, and the 7 is good at the end.'),
      },
      {
        navn: t('Vest har K D fjerde', 'West has K Q x x'),
        vest: 'KQT9',
        oest: '8',
        stik: ['N A 8 5 9', 'N 2 - 6 T', 'N 3 - 7 Q', 'N 4 - J K'],
        forklaring: t('Begge honnører sidder bag knægten. Der er kun essets stik.', 'Both honours sit behind the jack. There is only the ace’s trick.'),
      },
    ],
    hvorfor: [
      t('Sidder farven 3-2, er der altid 2 stik. Planen er til de skæve fordelinger: her får knægten et stik, når Øst har både konge og dame.', 'With a 3-2 split there are always 2 tricks. The plan is for the bad splits: then the jack takes a trick when East has both the king and the queen.'),
      t('Esset først hjælper også, når kongen eller damen sidder alene og falder.', 'The ace first also helps when the king or the queen is singleton and falls.'),
    ],
    faelde: t('Knægten ud fra hånden bliver dækket, og så er der kun esset og fordelingen tilbage.', 'Leading the jack from hand gets it covered, and then only the ace and the split are left.'),
    ogsaa: [
      { nord: 'A32', syd: 'J7654', maal: 3, plan: 'N=A,N>J' },
      { nord: 'A32', syd: 'J654', maal: 2, plan: 'N=A' },
    ],
    rigtig: t('Esset først, og så småt fra bordet mod knægten', 'The ace first, and then low from dummy towards the jack'),
    forkerte: [t('Knægten ud fra hånden', 'The jack from hand'), t('Esset først, og så knægten ud fra hånden', 'The ace first, and then the jack from hand')],
    spoergsmaal: [
      { nord: 'A432', syd: 'J765', maal: 2, plan: 'N=A,N>J', forkerte: ['S=J', 'N=A,S=J'], vest: '9', oest: 'KQT8' },
      { nord: 'A32', syd: 'J7654', maal: 3, plan: 'N=A,N>J', forkerte: ['S=J', 'N=A,S=J'], vest: '9', oest: 'KQT8' },
    ],
  },
  {
    id: 'giv-et-stik',
    navn: t('Giv et stik først', 'Give up a trick first'),
    har: t('K over for D', 'K opposite Q'),
    regel: t(
      'Der spilles småt fra begge hænder i første runde. Så spilles der småt fra bordet mod kongen.',
      'Low cards are played from both hands on the first round. Then a low card is led from dummy towards the king.',
    ),
    eksempel: { nord: 'Q432', syd: 'K765', maal: 2, plan: 'N>-,N>K' },
    sits: [
      {
        navn: t('Vest har esset alene', 'West has a singleton ace'),
        vest: 'A',
        oest: 'JT98',
        stik: ['N 2 8 5 A', 'N 3 9 K -', 'S 6 - Q T', 'N 4 J 7 -'],
        forklaring: t('Esset falder på to små kort, og kongen og damen er begge gode.', 'The ace falls on two low cards, and the king and queen are both good.'),
      },
      {
        navn: t('Øst har esset anden', 'East has A x'),
        vest: 'JT9',
        oest: 'A8',
        stik: ['N 2 8 5 9', 'N 3 A 6 T', 'S K J 4 -', 'S 7 - Q -'],
        forklaring: t('Esset falder i anden runde på et lille kort. Kongen og damen får hver sit stik.', 'The ace falls on a low card on the second round. The king and queen take a trick each.'),
      },
      {
        navn: t('Øst har esset fjerde', 'East has A x x x'),
        vest: '8',
        oest: 'AJT9',
        stik: ['N 2 9 5 8', 'N 3 T K -', 'S 6 - Q A', 'S 7 - 4 J'],
        forklaring: t('Kongen holder, men Øst har stadig både es og knægt. Der er kun ét stik.', 'The king holds, but East still has both the ace and the jack. There is only one trick.'),
      },
    ],
    hvorfor: [
      t('Et stik skal tabes til esset under alle omstændigheder. Når der spilles småt først, kan esset ikke tage en honnør med sig.', 'A trick has to be lost to the ace in any case. When low cards are played first, the ace cannot take an honour with it.'),
      t('Det gør en forskel, når esset sidder alene. Sidder farven 3-2, er der 2 stik på begge måder.', 'It makes a difference when the ace is singleton. With a 3-2 split there are 2 tricks either way.'),
    ],
    faelde: t('Kongen eller damen ud lader et enligt es tage en honnør.', 'Leading the king or the queen lets a singleton ace take an honour.'),
    ogsaa: [
      { nord: 'Q32', syd: 'K7654', maal: 3, plan: 'N>-,N>K' },
      { nord: 'Q32', syd: 'K654', maal: 2, plan: 'N>-,N>K' },
    ],
    rigtig: t('Småt fra begge hænder, og så småt mod kongen', 'Low from both hands, and then low towards the king'),
    forkerte: [t('Kongen ud fra hånden', 'The king from hand'), t('Damen ud fra bordet', 'The queen from dummy')],
    spoergsmaal: [
      { nord: 'Q432', syd: 'K765', maal: 2, plan: 'N>-,N>K', forkerte: ['S=K', 'N=Q'], vest: 'A', oest: 'JT98' },
      { nord: 'Q32', syd: 'K7654', maal: 3, plan: 'N>-,N>K', forkerte: ['S=K', 'N=Q'], vest: 'A', oest: 'JT98' },
      { nord: 'Q32', syd: 'K654', maal: 2, plan: 'N>-,N>K', forkerte: ['S=K', 'N=Q'], vest: 'JT98', oest: 'A7' },
    ],
  },
  {
    id: 'to-knibninger',
    navn: t('To knibninger', 'Two finesses'),
    har: t('E B (10)', 'A J (10)'),
    regel: t(
      'Der spilles småt fra bordet til knægten. Taber den, spilles der småt fra bordet til 10’eren næste gang.',
      'A low card is led from dummy to the jack. If it loses, a low card is led from dummy to the 10 next time.',
    ),
    eksempel: { nord: '5432', syd: 'AJT6', maal: 3, plan: 'N>J!', derefter: 'N>T!' },
    sits: [
      {
        navn: t('Honnørerne er delt', 'The honours are split'),
        vest: 'Q8',
        oest: 'K97',
        stik: ['N 2 7 J Q', 'N 3 9 T 8', 'S A - 4 K', 'S 6 - 5 -'],
        forklaring: t('Den første knibning mislykkes, den anden lykkes, og kongen falder under esset.', 'The first finesse loses, the second wins, and the king falls under the ace.'),
      },
      {
        navn: t('Øst har begge', 'East has both'),
        vest: '98',
        oest: 'KQ7',
        stik: ['N 2 7 J 8', 'N 3 Q A 9', 'S T - 4 K', 'S 6 - 5 -'],
        forklaring: t('Knægten holder, og damen falder under esset. Kun kongen får et stik.', 'The jack holds, and the queen falls under the ace. Only the king takes a trick.'),
      },
      {
        navn: t('Vest har begge, 3-2', 'West has both, 3-2'),
        vest: 'KQ8',
        oest: '97',
        stik: ['N 2 7 J Q', 'N 3 9 T K', 'S A 8 4 -', 'S 6 - 5 -'],
        forklaring: t('Begge knibninger mislykkes. Der er 2 stik i farven.', 'Both finesses lose. There are 2 tricks in the suit.'),
      },
      {
        navn: t('Vest har begge, 4-1', 'West has both, 4-1'),
        vest: 'KQ98',
        oest: '7',
        stik: ['N 2 7 J Q', 'N 3 - T K', 'S A 8 4 -', 'S 6 9 5 -'],
        forklaring: t('Begge knibninger mislykkes, og Vest har også 9’eren tilbage til sidst. Der er kun essets stik.', 'Both finesses lose, and West still has the 9 at the end. There is only the ace’s trick.'),
      },
    ],
    hvorfor: [
      t('Kun én af de to knibninger skal lykkes. Det går galt, når Vest har både konge og dame, eller når farven sidder skævt.', 'Only one of the two finesses has to win. It fails when West has both the king and the queen, or when the suit splits badly.'),
      t('Uden 10’eren er der kun én knibning. Planen begynder ens, men 3 stik kræver så, at Øst har både konge og dame.', 'Without the 10 there is only one finesse. The plan starts the same way, but 3 tricks then need East to have both the king and the queen.'),
    ],
    faelde: t('Esset først koster den ene knibning, og knægten ud fra hånden giver dækningen væk.', 'Cashing the ace first gives up one of the finesses, and leading the jack from hand lets it be covered.'),
    ogsaa: [
      { nord: '432', syd: 'AJT65', maal: 4, plan: 'N>J!' },
      { nord: '432', syd: 'AJT5', maal: 3, plan: 'N>J!' },
      { nord: '5432', syd: 'AJ76', maal: 3, plan: 'N>J!' },
    ],
    rigtig: t('Småt fra bordet til knægten, næste gang til 10’eren', 'Low from dummy to the jack, next time to the 10'),
    forkerte: [t('Knægten ud fra hånden', 'The jack from hand'), t('Esset først, og så småt til knægten', 'The ace first, and then low to the jack')],
    spoergsmaal: [
      { nord: '5432', syd: 'AJT6', maal: 3, plan: 'N>J!', forkerte: ['S=J', 'S=A,N>J'], derefter: 'N>T!', vest: 'Q8', oest: 'K97' },
      { nord: '432', syd: 'AJT65', maal: 4, plan: 'N>J!', forkerte: ['S=J', 'S=A,N>J'], derefter: 'N>T!', vest: 'K8', oest: 'Q97' },
      { nord: '432', syd: 'AJT5', maal: 3, plan: 'N>J!', forkerte: ['S=J', 'S=A,N>J'], derefter: 'N>T!', vest: 'Q87', oest: 'K96' },
    ],
  },
];
