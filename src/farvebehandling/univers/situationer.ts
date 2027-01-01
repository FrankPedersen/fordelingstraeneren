/**
 * De 10 hyppigste (SPEC-de-10-hyppigste.md): situationerne som data. Skrevet i hånden og kontrolleret af løseren i
 * `univers.test.ts`; alle tal (hyppighed og chancer) står i `tal.json`, som `scripts/univers.ts` skriver.
 *
 * Kortene skrives A K Q J T 9 … 2. En plan er trin adskilt af komma:
 *   `N>Q`  småt fra Nord til damen hos Syd; lægger 2. hånd en honnør, lægges der småt
 *   `N>Q!` det samme, men en honnør fra 2. hånd tages med det højeste kort
 *   `N>T*` det samme, men en honnør fra 2. hånd tages med det billigste kort, der slår den; ellers lægges der småt
 *   `N>T?` som `N>T*`, men kun når modspilleren efter 3. hånd har vist renonce (kun i `derefter`)
 *   `N>-`  småt fra begge hænder
 *   `N=K`  et bestemt kort fra Nord
 *   `S=Q!` damen løber fra Syd; dækker 2. hånd, tages den med det højeste kort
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
  /** Det rigtige svar, når kortene er andre end i situationens `rigtig`: kongen toppes først i stedet for esset. */
  rigtig?: Tekst;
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

const KONGEN_FOERST = (da: string, en: string): Tekst =>
  t(`Kongen toppes først, og så småt fra bordet til ${da}`, `The king is cashed first, and then low from dummy to the ${en}`);

/** Den første pakke. Rækkefølgen er hyppigheden i `tal.json` (testet). */
const PAKKE_1: readonly Situation[] = [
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
      { nord: '5432', syd: 'AQJ6', maal: 4, plan: 'N>Q!', derefter: 'N>J!', forkerte: ['S=Q', 'S=A'], vest: '987', oest: 'KT' },
      { nord: '432', syd: 'AQJ65', maal: 5, plan: 'N>Q!', derefter: 'N>J!', forkerte: ['S=Q', 'S=A'], vest: 'T87', oest: 'K9' },
      { nord: '32', syd: 'AQJ654', maal: 6, plan: 'N>Q!', derefter: 'N>J!', forkerte: ['S=Q', 'S=A'], vest: 'T98', oest: 'K7' },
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
        forklaring: t('Begge honnører taber til Vest, der også har 10’eren og 9’eren. Der er intet stik i farven.', 'Both honours lose to West, who also has the 10 and the 9. There is no trick in the suit.'),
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
      t('Med 8 kort mangler der 5, og damen sidder oftest i en hånd med mindst tre kort. Derfor er knibningen bedre end at toppe esset og kongen.', 'With 8 cards 5 are missing, and the queen is most often in a hand with at least three cards. That is why the finesse is better than cashing the ace and king.'),
      t('Kongen først koster intet og tager damen, når den sidder alene hos Vest.', 'Cashing the king first costs nothing and catches the queen when it is singleton with West.'),
      t('Med 9 kort skifter planen: så er det bedst at toppe esset og kongen. Det er nr. 13.', 'With 9 cards the plan changes: then it is best to cash the ace and king. That is no. 13.'),
    ],
    faelde: t('Knægten ud fra hånden giver et stik væk, når Vest dækker med damen, eller når Øst har den.', 'Leading the jack from hand gives a trick away when West covers with the queen, or when East has it.'),
    ogsaa: [
      { nord: 'K32', syd: 'AJ654', maal: 5, plan: 'N=K,N>J!' },
      { nord: '432', syd: 'AKJ65', maal: 5, plan: 'S=A,N>J!' },
      { nord: '5432', syd: 'AKJ6', maal: 4, plan: 'S=A,N>J!' },
    ],
    rigtig: t('Esset toppes først, og så småt fra bordet til knægten', 'The ace is cashed first, and then low from dummy to the jack'),
    forkerte: [t('Knægten ud fra hånden', 'The jack from hand'), t('Esset og kongen toppes', 'The ace and king are cashed')],
    spoergsmaal: [
      { nord: 'K432', syd: 'AJ65', maal: 4, plan: 'N=K,N>J!', forkerte: ['S=J', 'N=K,S=A'], vest: '97', oest: 'QT8', rigtig: KONGEN_FOERST('knægten', 'jack') },
      { nord: '432', syd: 'AKJ65', maal: 5, plan: 'S=A,N>J!', forkerte: ['S=J', 'S=A,S=K'], vest: 'T7', oest: 'Q98' },
      { nord: 'K32', syd: 'AJ654', maal: 5, plan: 'N=K,N>J!', forkerte: ['S=J', 'N=K,S=A'], vest: 'T8', oest: 'Q97', rigtig: KONGEN_FOERST('knægten', 'jack') },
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

/**
 * Den anden pakke, nr. 11 til 15. Nye pakker lægges til som en liste mere; rækkefølgen er hyppigheden på tværs af
 * pakkerne (testet), så en ny situation kan komme ind foran en gammel. Teksterne nævner numre ("Det er nr. 10").
 */
const PAKKE_2: readonly Situation[] = [
  {
    id: 'dyb-knibning',
    navn: t('Knibning mod knægten', 'Finesse against the jack'),
    har: t('E K 10', 'A K 10'),
    regel: t(
      'Esset spilles først fra hånden. Så spilles der småt fra bordet til 10’eren.',
      'The ace is cashed in hand first. Then a low card is led from dummy to the 10.',
    ),
    eksempel: { nord: '432', syd: 'AKT65', maal: 4, plan: 'S=A,N>T!' },
    sits: [
      {
        navn: t('Øst har D B fjerde', 'East has Q J x x'),
        vest: '9',
        oest: 'QJ87',
        stik: ['S A 9 2 7', 'N 3 8 T -', 'S K - 4 J', 'S 6 - - Q', 'S 5 - - -'],
        forklaring: t('10’eren holder, fordi både damen og knægten sidder foran den. Kun damen får et stik.', 'The 10 holds, because both the queen and the jack sit in front of it. Only the queen takes a trick.'),
      },
      {
        navn: t('Øst har D B tredje', 'East has Q J x'),
        vest: '98',
        oest: 'QJ7',
        stik: ['S A 8 2 7', 'N 3 J K 9', 'S T - 4 Q', 'S 6 - - -', 'S 5 - - -'],
        forklaring: t('Øst lægger knægten, og kongen tager den. Damen er det eneste stik, der tabes.', 'East plays the jack, and the king takes it. The queen is the only trick lost.'),
      },
      {
        navn: t('Vest har D B tredje', 'West has Q J x'),
        vest: 'QJ9',
        oest: '87',
        stik: ['S A 9 2 7', 'N 3 8 T J', 'S K Q 4 -', 'S 6 - - -', 'S 5 - - -'],
        forklaring: t('10’eren taber, men damen falder under kongen, og de små kort er gode.', 'The 10 loses, but the queen falls under the king, and the low cards are good.'),
      },
      {
        navn: t('Vest har D B fjerde', 'West has Q J x x'),
        vest: 'QJ98',
        oest: '7',
        stik: ['S A 8 2 7', 'N 3 - T J', 'S K 9 4 -', 'S 6 Q - -', 'S 5 - - -'],
        forklaring: t('Både damen og knægten sidder bag 10’eren, og farven er skæv. Der er 3 stik.', 'Both the queen and the jack sit behind the 10, and the suit splits badly. There are 3 tricks.'),
      },
    ],
    hvorfor: [
      t('Sidder farven 3-2, er der altid 4 stik. Planen er til de skæve fordelinger: har Øst damen og knægten fjerde, holder 10’eren.', 'With a 3-2 split there are always 4 tricks. The plan is for the bad splits: when East has the queen and jack fourth, the 10 holds.'),
      t('Esset først koster intet og fanger en dame eller knægt, der sidder alene.', 'The ace first costs nothing and catches a singleton queen or jack.'),
    ],
    faelde: t('Toppes både esset og kongen, får Øst to stik med damen og knægten fjerde.', 'If both the ace and the king are cashed, East gets two tricks with the queen and jack fourth.'),
    ogsaa: [
      { nord: 'K32', syd: 'AT654', maal: 4, plan: 'N=K,N>T!' },
      { nord: '5432', syd: 'AKT6', maal: 3, plan: 'S=A,N>T!' },
      { nord: 'K432', syd: 'AT65', maal: 3, plan: 'N=K,N>T!' },
    ],
    rigtig: t('Esset toppes først, og så småt fra bordet til 10’eren', 'The ace is cashed first, and then low from dummy to the 10'),
    forkerte: [t('Esset og kongen toppes', 'The ace and king are cashed'), t('10’eren ud fra hånden', 'The 10 from hand')],
    spoergsmaal: [
      { nord: '432', syd: 'AKT65', maal: 4, plan: 'S=A,N>T!', forkerte: ['S=A,S=K', 'S=T'], vest: '9', oest: 'QJ87' },
      { nord: 'K32', syd: 'AT654', maal: 4, plan: 'N=K,N>T!', forkerte: ['N=K,S=A', 'S=T'], vest: '98', oest: 'QJ7', rigtig: KONGEN_FOERST('10’eren', '10') },
      { nord: '5432', syd: 'AKT6', maal: 3, plan: 'S=A,N>T!', forkerte: ['S=A,S=K', 'S=T'], vest: '9', oest: 'QJ87' },
    ],
  },
  {
    id: 'op-mod-hver-sin',
    navn: t('Spil op mod dem hver for sig', 'Lead towards each of them'),
    har: t('K over for B', 'K opposite J'),
    regel: t(
      'Der spilles småt fra bordet mod kongen, og næste gang småt fra hånden mod knægten.',
      'A low card is led from dummy towards the king, and next time from hand towards the jack.',
    ),
    eksempel: { nord: 'J432', syd: 'K765', maal: 2, plan: 'N>K*,S>J*' },
    sits: [
      {
        navn: t('Øst har esset, 3-2', 'East has the ace, 3-2'),
        vest: 'QT9',
        oest: 'A8',
        stik: ['N 2 8 K 9', 'S 5 T J A', 'S 7 Q 3 -', 'S 6 - 4 -'],
        forklaring: t('Kongen holder. Knægten taber til esset, men farven sidder 3-2, og 6’eren er god til sidst.', 'The king holds. The jack loses to the ace, but the suit splits 3-2, and the 6 is good at the end.'),
      },
      {
        navn: t('Vest har begge, 3-2', 'West has both, 3-2'),
        vest: 'AQ9',
        oest: 'T8',
        stik: ['N 2 8 K A', 'S 5 9 J T', 'S 7 Q 3 -', 'S 6 - 4 -'],
        forklaring: t('Kongen taber, men knægten holder, fordi Vest lægger til før den.', 'The king loses, but the jack holds, because West plays before it.'),
      },
      {
        navn: t('Vest har esset, og Øst har damen', 'West has the ace, East has the queen'),
        vest: 'AT9',
        oest: 'Q8',
        stik: ['N 2 8 K A', 'S 5 9 J Q', 'S 7 T 3 -', 'S 6 - 4 -'],
        forklaring: t('Begge honnører sidder bag jeres. Kun det sidste lille kort får et stik.', 'Both honours sit behind yours. Only the last low card takes a trick.'),
      },
      {
        navn: t('Øst har begge, 4-1', 'East has both, 4-1'),
        vest: '9',
        oest: 'AQT8',
        stik: ['N 2 8 K 9', 'S 5 - J Q', 'S 7 - 3 T', 'S 6 - 4 A'],
        forklaring: t('Kongen holder, men farven er skæv, og Øst får resten.', 'The king holds, but the suit splits badly, and East gets the rest.'),
      },
    ],
    hvorfor: [
      t('Kongen holder, når Øst har esset, og knægten holder, når Vest har både es og dame. Derfor skal hvert udspil komme fra den modsatte hånd.', 'The king holds when East has the ace, and the jack holds when West has both the ace and the queen. That is why each lead has to come from the opposite hand.'),
      t('Det andet stik kommer som regel fra det sidste lille kort, når farven sidder 3-2.', 'The second trick usually comes from the last low card when the suit splits 3-2.'),
    ],
    faelde: t('Kongen ud fra hånden taber til esset, uanset hvem der har det, og så er knægten alene tilbage.', 'Leading the king from hand loses to the ace, no matter who has it, and then the jack is left alone.'),
    ogsaa: [
      { nord: 'J32', syd: 'K7654', maal: 3, plan: 'N>K*,S>J*' },
      { nord: 'J5432', syd: 'K6', maal: 2, plan: 'N>K*,S>J*' },
      { nord: 'J32', syd: 'K654', maal: 2, plan: 'N>K*,S>J*' },
    ],
    rigtig: t('Småt fra bordet mod kongen, næste gang småt fra hånden mod knægten', 'Low from dummy towards the king, next time low from hand towards the jack'),
    forkerte: [t('Kongen ud fra hånden', 'The king from hand'), t('Knægten ud fra bordet', 'The jack from dummy')],
    spoergsmaal: [
      { nord: 'J432', syd: 'K765', maal: 2, plan: 'N>K*,S>J*', forkerte: ['S=K', 'N=J'], vest: 'AQ9', oest: 'T8' },
      { nord: 'J32', syd: 'K7654', maal: 3, plan: 'N>K*,S>J*', forkerte: ['S=K', 'N=J'], vest: 'QT9', oest: 'A8' },
      { nord: 'J5432', syd: 'K6', maal: 2, plan: 'N>K*,S>J*', forkerte: ['S=K', 'N=J'], vest: 'QT9', oest: 'A87' },
    ],
  },
  {
    id: 'ni-kort',
    navn: t('Top farven med 9 kort', 'Cash from the top with 9 cards'),
    har: t('E K B, 9 kort', 'A K J, 9 cards'),
    regel: t(
      'Esset spilles først og så kongen, uden knibning mod damen.',
      'The ace is cashed first and then the king. There is no finesse against the queen.',
    ),
    eksempel: { nord: '5432', syd: 'AKJ76', maal: 5, plan: 'S=A,S=K' },
    sits: [
      {
        navn: t('Vest har damen anden', 'West has Q x'),
        vest: 'Q9',
        oest: 'T8',
        stik: ['S A 9 2 8', 'S K Q 3 T', 'S J - 4 -', 'S 7 - 5 -', 'S 6 - - -'],
        forklaring: t('Damen falder under kongen. En knibning ville have tabt til den.', 'The queen falls under the king. A finesse would have lost to it.'),
      },
      {
        navn: t('Øst har damen anden', 'East has Q x'),
        vest: 'T9',
        oest: 'Q8',
        stik: ['S A 9 2 8', 'S K T 3 Q', 'S J - 4 -', 'S 7 - 5 -', 'S 6 - - -'],
        forklaring: t('Damen falder under kongen, og resten af farven er god.', 'The queen falls under the king, and the rest of the suit is good.'),
      },
      {
        navn: t('Øst har damen tredje', 'East has Q x x'),
        vest: '9',
        oest: 'QT8',
        stik: ['S A 9 2 8', 'S K - 3 T', 'S J - 4 Q', 'S 7 - 5 -', 'S 6 - - -'],
        forklaring: t('Damen falder ikke, og Øst får ét stik. Her havde knibningen været bedre, men det ses først bagefter.', 'The queen does not fall, and East gets one trick. Here the finesse would have been better, but that only shows afterwards.'),
      },
      {
        navn: t('Vest har damen tredje', 'West has Q x x'),
        vest: 'QT9',
        oest: '8',
        stik: ['S A 9 2 8', 'S K T 3 -', 'S J Q 4 -', 'S 7 - 5 -', 'S 6 - - -'],
        forklaring: t('Damen falder ikke, og Vest får ét stik på begge måder.', 'The queen does not fall, and West gets one trick either way.'),
      },
    ],
    hvorfor: [
      t('Med 9 kort mangler der kun 4. Damen sidder oftere alene eller anden, end den sidder rigtigt til en knibning.', 'With 9 cards only 4 are missing. The queen is singleton or doubleton more often than it is well placed for a finesse.'),
      t('Forskellen er lille, når esset er spillet først. Ved man noget om fordelingen, fx at Øst har mange kort i farven, kan knibningen være bedst.', 'The difference is small once the ace has been cashed. If something is known about the distribution, for example that East is long in the suit, the finesse can be best.'),
      t('Med 7 eller 8 kort er knibningen bedst. Det er nr. 4.', 'With 7 or 8 cards the finesse is best. That is no. 4.'),
    ],
    faelde: t('Knibningen med det samme taber til damen hos Vest, også når den ville være faldet af sig selv.', 'The immediate finesse loses to the queen with West, even when it would have fallen by itself.'),
    ogsaa: [
      { nord: 'K5432', syd: 'AJ76', maal: 5, plan: 'N=K,S=A' },
      { nord: '432', syd: 'AKJ765', maal: 6, plan: 'S=A,S=K' },
      { nord: 'J432', syd: 'AK765', maal: 5, plan: 'S=A,S=K' },
    ],
    rigtig: t('Esset og kongen toppes', 'The ace and king are cashed'),
    forkerte: [t('Småt fra bordet til knægten med det samme', 'Low from dummy to the jack at once'), t('Knægten ud fra hånden', 'The jack from hand')],
    spoergsmaal: [
      { nord: '5432', syd: 'AKJ76', maal: 5, plan: 'S=A,S=K', forkerte: ['N>J!', 'S=J'], vest: 'Q9', oest: 'T8' },
      { nord: 'K5432', syd: 'AJ76', maal: 5, plan: 'N=K,S=A', forkerte: ['N>J!', 'S=J'], vest: 'T9', oest: 'Q8' },
      { nord: '432', syd: 'AKJ765', maal: 6, plan: 'S=A,S=K', forkerte: ['N>J!', 'S=J'], vest: 'Q8', oest: 'T9' },
    ],
  },
  {
    id: 'gem-dame-ti',
    navn: t('Damen og 10’eren bliver sammen', 'Keep the queen and 10 together'),
    har: t('E K D 10, to i hver hånd', 'A K Q 10, two in each hand'),
    regel: t(
      'Esset og kongen spilles først fra hånden, så damen og 10’eren bliver sammen på bordet. Viser Øst renonce, spilles der småt til 10’eren.',
      'The ace and king are cashed first from hand, so that the queen and 10 stay together in dummy. If East shows out, a low card is led to the 10.',
    ),
    eksempel: { nord: 'QT32', syd: 'AK54', maal: 4, plan: 'S=A,S=K', derefter: 'S>T?' },
    sits: [
      {
        navn: t('Vest har knægten fjerde', 'West has J x x x'),
        vest: 'J987',
        oest: '6',
        stik: ['S A 7 2 6', 'S K 8 3 -', 'S 4 9 T -', 'N Q - 5 J'],
        forklaring: t('Øst bekender ikke i andet stik, så Vest har knægten. 10’eren holder, og damen tager knægten til sidst.', 'East shows out on the second trick, so West has the jack. The 10 holds, and the queen takes the jack at the end.'),
      },
      {
        navn: t('Farven sidder 3-2', 'The suit splits 3-2'),
        vest: '98',
        oest: 'J76',
        stik: ['S A 8 2 6', 'S K 9 3 7', 'N Q J 4 -', 'N T - 5 -'],
        forklaring: t('Knægten falder i tredje stik, og alle fire stik er jeres.', 'The jack falls on the third trick, and all four tricks are yours.'),
      },
      {
        navn: t('Øst har knægten fjerde', 'East has J x x x'),
        vest: '9',
        oest: 'J876',
        stik: ['S A 9 2 6', 'S K - 3 7', 'N Q 8 4 -', 'N T J 5 -'],
        forklaring: t('Vest bekender ikke. Knægten sidder bag damen og 10’eren og får et stik. Der er 3 stik i farven.', 'West shows out. The jack sits behind the queen and 10 and takes a trick. There are 3 tricks in the suit.'),
      },
    ],
    hvorfor: [
      t('Kun knægten mangler. Sidder farven 3-2, falder den af sig selv. Planen er til de skæve fordelinger.', 'Only the jack is missing. If the suit splits 3-2, it falls by itself. The plan is for the bad splits.'),
      t('Med damen og 10’eren sammen er Vests knægt fanget: Lægger Vest den, tager damen den, og ellers holder 10’eren.', 'With the queen and 10 together, West’s jack is caught: if West plays it, the queen takes it, and otherwise the 10 holds.'),
      t('Honnøren sammen med 10’eren kan også være kongen eller esset. De to topkort i den anden hånd spilles altid først.', 'The honour together with the 10 can also be the king or the ace. The two top cards in the other hand are always cashed first.'),
    ],
    faelde: t('Er bordets topkort spillet først, har 10’eren ingen honnør ved siden af sig. Så lægger Vest knægten på, og den får et stik.', 'If dummy’s top card is cashed first, the 10 has no honour beside it. Then West plays the jack, and it takes a trick.'),
    ogsaa: [
      { nord: 'KT32', syd: 'AQ54', maal: 4, plan: 'S=A,S=Q' },
      { nord: 'AT432', syd: 'KQ5', maal: 5, plan: 'S=K,S=Q' },
      { nord: 'QT32', syd: 'AK5', maal: 4, plan: 'S=A,S=K' },
    ],
    rigtig: t('De to topkort fra hånden først', 'The two top cards from hand first'),
    forkerte: [t('Topkortet fra bordet først', 'The top card from dummy first'), t('Småt fra hånden til 10’eren', 'Low from hand to the 10')],
    spoergsmaal: [
      { nord: 'QT32', syd: 'AK54', maal: 4, plan: 'S=A,S=K', derefter: 'S>T?', forkerte: ['N=Q', 'S>T*'], vest: 'J987', oest: '6' },
      { nord: 'KT32', syd: 'AQ54', maal: 4, plan: 'S=A,S=Q', derefter: 'S>T?', forkerte: ['N=K', 'S>T*'], vest: 'J986', oest: '7' },
      { nord: 'AT432', syd: 'KQ5', maal: 5, plan: 'S=K,S=Q', derefter: 'S>T?', forkerte: ['N=A', 'S>T*'], vest: 'J976', oest: '8' },
    ],
  },
  {
    id: 'damen-loeber',
    navn: t('Lad damen løbe', 'Run the queen'),
    har: t('D B 10 over for E', 'Q J 10 opposite A'),
    regel: t(
      'Damen spilles fra hånden. Dækker Vest med kongen, tager esset den. Ellers lægges der småt fra bordet, og damen løber.',
      'The queen is led from hand. If West covers with the king, the ace takes it. Otherwise dummy plays low, and the queen runs.',
    ),
    eksempel: { nord: 'A432', syd: 'QJT6', maal: 4, plan: 'S=Q!', derefter: 'S=J!' },
    sits: [
      {
        navn: t('Vest har kongen anden', 'West has K x'),
        vest: 'K9',
        oest: '875',
        stik: ['S Q K A 5', 'S J 9 2 7', 'S T - 3 8', 'S 6 - 4 -'],
        forklaring: t('Vest dækker, og esset tager kongen. Knægten og 10’eren er nu de højeste kort.', 'West covers, and the ace takes the king. The jack and 10 are now the highest cards.'),
      },
      {
        navn: t('Vest har kongen tredje', 'West has K x x'),
        vest: 'K98',
        oest: '75',
        stik: ['S Q K A 5', 'S J 8 2 7', 'S T 9 3 -', 'S 6 - 4 -'],
        forklaring: t('Kongen er fanget igen. Farven sidder 3-2, så 6’eren er god til sidst.', 'The king is caught again. The suit splits 3-2, so the 6 is good at the end.'),
      },
      {
        navn: t('Øst har kongen tredje', 'East has K x x'),
        vest: '98',
        oest: 'K75',
        stik: ['S Q 8 2 K', 'S J 9 3 5', 'N A 7 6 -', 'S T - 4 -'],
        forklaring: t('Knibningen mislykkes, og kongen får ét stik. Der er 3 stik i farven.', 'The finesse loses, and the king takes one trick. There are 3 tricks in the suit.'),
      },
      {
        navn: t('Vest har kongen fjerde', 'West has K x x x'),
        vest: 'K987',
        oest: '5',
        stik: ['S Q K A 5', 'S J 7 2 -', 'S T 8 3 -', 'S 6 9 4 -'],
        forklaring: t('Kongen er fanget, men Vest har også 9’eren tilbage til sidst.', 'The king is caught, but West still has the 9 at the end.'),
      },
    ],
    hvorfor: [
      t('Kongen skal sidde hos Vest, foran esset. Vest kan dække eller lade være, men kongen får intet stik.', 'The king has to be with West, in front of the ace. West can cover or not, but the king takes no trick.'),
      t('10’eren gør planen mulig. Dækker Vest, er knægten og 10’eren stadig høje. Uden 10’eren giver en dækket dame et stik væk, og så er esset først bedre, som i nr. 6.', 'The 10 makes the plan possible. If West covers, the jack and 10 are still high. Without the 10 a covered queen gives a trick away, and then the ace first is better, as in no. 6.'),
    ],
    faelde: t('Esset først lader kongen få sit stik bagefter, også når den sidder hos Vest, medmindre den er alene.', 'Cashing the ace first lets the king take its trick later, even when it is with West, unless it is singleton.'),
    ogsaa: [
      { nord: 'A432', syd: 'QJT65', maal: 5, plan: 'S=Q!' },
      { nord: 'A32', syd: 'QJT65', maal: 5, plan: 'S=Q!' },
      { nord: 'A32', syd: 'QJT6', maal: 4, plan: 'S=Q!' },
    ],
    rigtig: t('Damen fra hånden, og esset kun hvis Vest dækker', 'The queen from hand, and the ace only if West covers'),
    forkerte: [t('Esset først', 'The ace first'), t('Småt fra bordet til damen', 'Low from dummy to the queen')],
    spoergsmaal: [
      { nord: 'A432', syd: 'QJT6', maal: 4, plan: 'S=Q!', derefter: 'S=J!', forkerte: ['N=A', 'N>Q'], vest: 'K98', oest: '75' },
      { nord: 'A432', syd: 'QJT65', maal: 5, plan: 'S=Q!', derefter: 'S=J!', forkerte: ['N=A', 'N>Q'], vest: 'K9', oest: '87' },
      { nord: 'A32', syd: 'QJT65', maal: 5, plan: 'S=Q!', derefter: 'S=J!', forkerte: ['N=A', 'N>Q'], vest: 'K9', oest: '874' },
    ],
  },
];

/** Den tredje pakke, nr. 16 til 20: farver, hvor 10'eren betyder noget. */
const PAKKE_3: readonly Situation[] = [
  {
    id: 'smaat-mod-ti',
    navn: t('Småt mod 10’eren først', 'Low towards the 10 first'),
    har: t('10 over for D eller B', '10 opposite Q or J'),
    regel: t(
      'Der spilles småt fra hånden til 10’eren. Så lægges der småt fra begge hænder, og til sidst spilles der småt fra bordet mod honnøren på hånden.',
      'A low card is led from hand to the 10. Then both hands play low, and finally a low card is led from dummy towards the honour in hand.',
    ),
    eksempel: { nord: 'T32', syd: 'J654', maal: 1, plan: 'S>T*', derefter: 'N>-,N>J*' },
    sits: [
      {
        navn: t('Vest har esset anden', 'West has A x'),
        vest: 'A9',
        oest: 'KQ87',
        stik: ['S 4 9 T Q', 'N 2 7 5 A', 'N 3 8 J -', 'S 6 - - K'],
        forklaring: t('10’eren henter damen, og esset falder i en lille runde. Kongen sidder foran knægten, så knægten holder.', 'The 10 fetches the queen, and the ace falls on a low round. The king sits in front of the jack, so the jack holds.'),
      },
      {
        navn: t('Vest har alle tre honnører', 'West has all three honours'),
        vest: 'AKQ9',
        oest: '87',
        stik: ['S 4 9 T 7', 'N 2 8 5 Q', 'N 3 - J K', 'S 6 A - -'],
        forklaring: t('10’eren holder med det samme, fordi alle tre honnører sidder foran den.', 'The 10 holds at once, because all three honours sit in front of it.'),
      },
      {
        navn: t('Farven sidder 3-3', 'The suit splits 3-3'),
        vest: 'AK9',
        oest: 'Q87',
        stik: ['S 4 9 T Q', 'N 2 7 5 K', 'N 3 8 J A', 'S 6 - - -'],
        forklaring: t('De tre honnører tager hver et stik, og så er håndens sidste kort godt.', 'The three honours take a trick each, and then the last card in hand is good.'),
      },
      {
        navn: t('Vest har esset og kongen fjerde', 'West has A K x x'),
        vest: 'AK98',
        oest: 'Q7',
        stik: ['S 4 8 T Q', 'N 2 7 5 9', 'N 3 - J K', 'S 6 A - -'],
        forklaring: t('Esset og kongen sidder bag knægten, og farven er skæv. Der er intet stik i farven.', 'The ace and king sit behind the jack, and the suit splits badly. There is no trick in the suit.'),
      },
    ],
    hvorfor: [
      t('Tre honnører er ude, og de skal væk, før honnøren på hånden får sit stik. 10’eren henter den ene uden at bruge den.', 'Three honours are out, and they have to go before the honour in hand takes its trick. The 10 fetches one of them without spending it.'),
      t('En lille runde bagefter henter tit en honnør til, især når den sidder med ét lille kort.', 'A low round afterwards often fetches another honour, especially when it is with one low card.'),
      t('Med damen i stedet for knægten er planen den samme.', 'With the queen instead of the jack the plan is the same.'),
    ],
    faelde: t('Småt til håndens honnør i første stik bruger den, mens de tre andre honnører alle er ude.', 'Low to the honour in hand on the first trick spends it while the three other honours are all out.'),
    ogsaa: [
      { nord: 'T32', syd: 'Q654', maal: 1, plan: 'S>T*' },
      { nord: 'T32', syd: 'J7654', maal: 2, plan: 'S>T*' },
    ],
    rigtig: t('Småt fra hånden til 10’eren', 'Low from hand to the 10'),
    forkerte: [t('Småt fra bordet til håndens honnør', 'Low from dummy to the honour in hand'), t('10’eren ud fra bordet', 'The 10 from dummy')],
    spoergsmaal: [
      { nord: 'T32', syd: 'J654', maal: 1, plan: 'S>T*', derefter: 'N>-,N>J*', forkerte: ['N>J*', 'N=T'], vest: 'K9', oest: 'AQ87' },
      { nord: 'T32', syd: 'Q654', maal: 1, plan: 'S>T*', derefter: 'N>-,N>Q*', forkerte: ['N>Q*', 'N=T'], vest: 'A9', oest: 'KJ87' },
      { nord: 'T32', syd: 'J7654', maal: 2, plan: 'S>T*', derefter: 'N>J*', forkerte: ['N>J*', 'N=T'], vest: 'AK9', oest: 'Q8' },
    ],
  },
  {
    id: 'dame-ti',
    navn: t('10’eren før damen', 'The 10 before the queen'),
    har: t('D 10', 'Q 10'),
    regel: t(
      'Der spilles småt fra bordet til 10’eren, og næste gang småt mod damen. Lægger Øst knægten, lægges damen på.',
      'A low card is led from dummy to the 10, and next time towards the queen. If East plays the jack, the queen covers it.',
    ),
    eksempel: { nord: '432', syd: 'QT765', maal: 3, plan: 'N>T*', derefter: 'N>Q*' },
    sits: [
      {
        navn: t('Øst har kongen og knægten', 'East has the king and jack'),
        vest: 'A9',
        oest: 'KJ8',
        stik: ['N 2 8 T A', 'N 3 J Q 9', 'S 7 - 4 K', 'S 6 - - -', 'S 5 - - -'],
        forklaring: t('10’eren tvinger esset frem. Så lægger Øst knægten, og damen tager stikket. Til sidst er de to små kort gode.', 'The 10 forces out the ace. Then East plays the jack, and the queen takes the trick. In the end the two low cards are good.'),
      },
      {
        navn: t('Vest har esset og kongen', 'West has the ace and king'),
        vest: 'AK9',
        oest: 'J8',
        stik: ['N 2 8 T K', 'N 3 J Q A', 'S 7 9 4 -', 'S 6 - - -', 'S 5 - - -'],
        forklaring: t('Både 10’eren og damen taber. Farven sidder 3-2, så de to sidste små kort er gode.', 'Both the 10 and the queen lose. The suit splits 3-2, so the last two low cards are good.'),
      },
      {
        navn: t('Vest har alle tre honnører', 'West has all three honours'),
        vest: 'AKJ9',
        oest: '8',
        stik: ['N 2 8 T J', 'N 3 - Q K', 'S 7 9 4 -', 'S 6 A - -', 'S 5 - - -'],
        forklaring: t('Alle modpartens honnører sidder bag jeres. Kun det femte kort er godt.', 'All the missing honours sit behind yours. Only the fifth card is good.'),
      },
    ],
    hvorfor: [
      t('Har Øst knægten, tvinger 10’eren esset eller kongen frem, og damen kommer tættere på et stik.', 'If East has the jack, the 10 forces out the ace or king, and the queen gets closer to a trick.'),
      t('Begge udspil kommer fra bordet, så Øst skal lægge til, før honnøren vælges.', 'Both leads come from dummy, so East has to play before the honour is chosen.'),
    ],
    faelde: t('Damen ud fra hånden taber til esset eller kongen, og så er knægten højere end 10’eren.', 'Leading the queen from hand loses to the ace or king, and then the jack is higher than the 10.'),
    ogsaa: [
      { nord: '432', syd: 'QT65', maal: 1, plan: 'N>T*' },
      { nord: '32', syd: 'QT654', maal: 2, plan: 'N>T*' },
      { nord: '5432', syd: 'QT6', maal: 1, plan: 'N>T*' },
    ],
    rigtig: t('Småt fra bordet til 10’eren, næste gang mod damen', 'Low from dummy to the 10, next time towards the queen'),
    forkerte: [t('Damen ud fra hånden', 'The queen from hand'), t('10’eren ud fra hånden', 'The 10 from hand')],
    spoergsmaal: [
      { nord: '432', syd: 'QT65', maal: 1, plan: 'N>T*', derefter: 'N>Q*', forkerte: ['S=Q', 'S=T'], vest: 'A98', oest: 'KJ7' },
      { nord: '32', syd: 'QT654', maal: 2, plan: 'N>T*', derefter: 'N>Q*', forkerte: ['S=Q', 'S=T'], vest: 'A98', oest: 'KJ7' },
      { nord: '432', syd: 'QT765', maal: 3, plan: 'N>T*', derefter: 'N>Q*', forkerte: ['S=Q', 'S=T'], vest: 'K9', oest: 'AJ8' },
    ],
  },
  {
    id: 'konge-ti',
    navn: t('10’eren før kongen', 'The 10 before the king'),
    har: t('K 10', 'K 10'),
    regel: t(
      'Der spilles småt fra bordet til 10’eren, og næste gang småt mod kongen. Lægger Øst damen eller knægten, lægges kongen på.',
      'A low card is led from dummy to the 10, and next time towards the king. If East plays the queen or jack, the king covers it.',
    ),
    eksempel: { nord: '432', syd: 'KT765', maal: 3, plan: 'N>T*', derefter: 'N>K*' },
    sits: [
      {
        navn: t('Øst har damen og knægten', 'East has the queen and jack'),
        vest: 'A9',
        oest: 'QJ8',
        stik: ['N 2 8 T A', 'N 3 J K 9', 'S 7 - 4 Q', 'S 6 - - -', 'S 5 - - -'],
        forklaring: t('10’eren tvinger esset frem. Så tager kongen knægten, og Øst får kun ét stik mere på damen.', 'The 10 forces out the ace. Then the king takes the jack, and East gets only one more trick with the queen.'),
      },
      {
        navn: t('Øst har esset og damen', 'East has the ace and queen'),
        vest: 'J9',
        oest: 'AQ8',
        stik: ['N 2 8 T J', 'N 3 Q K 9', 'S 7 - 4 A', 'S 6 - - -', 'S 5 - - -'],
        forklaring: t('10’eren taber til knægten, men esset og damen sidder foran kongen. De små kort er gode til sidst.', 'The 10 loses to the jack, but the ace and queen sit in front of the king. The low cards are good at the end.'),
      },
      {
        navn: t('Vest har esset og damen', 'West has the ace and queen'),
        vest: 'AQ9',
        oest: 'J8',
        stik: ['N 2 8 T Q', 'N 3 J K A', 'S 7 9 4 -', 'S 6 - - -', 'S 5 - - -'],
        forklaring: t('Både 10’eren og kongen taber. Farven sidder 3-2, så de to sidste små kort giver 2 stik.', 'Both the 10 and the king lose. The suit splits 3-2, so the last two low cards give 2 tricks.'),
      },
      {
        navn: t('Vest har alle tre honnører', 'West has all three honours'),
        vest: 'AQJ9',
        oest: '8',
        stik: ['N 2 8 T J', 'N 3 - K A', 'S 7 9 4 -', 'S 6 Q - -', 'S 5 - - -'],
        forklaring: t('Alt sidder bag jeres honnører. Kun det femte kort er godt.', 'Everything sits behind your honours. Only the fifth card is good.'),
      },
    ],
    hvorfor: [
      t('10’eren tvinger esset, damen eller knægten frem fra Vest. Så er kun to af dem ude, når kongen skal have sit stik.', 'The 10 forces out the ace, queen or jack from West. Then only two of them are out when the king has to take its trick.'),
      t('Begge udspil kommer fra bordet, så Øst skal lægge til først. Det er samme idé som med damen og 10’eren i nr. 17.', 'Both leads come from dummy, so East has to play first. It is the same idea as with the queen and 10 in no. 17.'),
    ],
    faelde: t('Taber kongen til esset i første stik, er damen og knægten begge højere end 10’eren.', 'If the king loses to the ace on the first trick, the queen and jack are both higher than the 10.'),
    ogsaa: [
      { nord: '5432', syd: 'KT6', maal: 1, plan: 'N>T*' },
      { nord: '32', syd: 'KT654', maal: 2, plan: 'N>T*' },
      { nord: '432', syd: 'KT65', maal: 2, plan: 'N>T*' },
    ],
    rigtig: t('Småt fra bordet til 10’eren, næste gang mod kongen', 'Low from dummy to the 10, next time towards the king'),
    forkerte: [t('Småt fra bordet til kongen', 'Low from dummy to the king'), t('Kongen ud fra hånden', 'The king from hand')],
    spoergsmaal: [
      { nord: '432', syd: 'KT765', maal: 3, plan: 'N>T*', derefter: 'N>K*', forkerte: ['N>K*', 'S=K'], vest: 'A9', oest: 'QJ8' },
      { nord: '5432', syd: 'KT6', maal: 1, plan: 'N>T*', derefter: 'N>K*', forkerte: ['N>K*', 'S=K'], vest: 'J98', oest: 'AQ7' },
      { nord: '432', syd: 'KT65', maal: 2, plan: 'N>T*', derefter: 'N>K*', forkerte: ['N>K*', 'S=K'], vest: 'Q98', oest: 'AJ7' },
    ],
  },
  {
    id: 'konge-ti-knaegt',
    navn: t('Knibning med 10’eren', 'Finesse with the 10'),
    har: t('K 10 over for B', 'K 10 opposite J'),
    regel: t(
      'Der spilles småt fra bordet til 10’eren. Næste gang spilles der småt fra bordet mod kongen, og knægten gemmes.',
      'A low card is led from dummy to the 10. Next time a low card is led from dummy towards the king, and the jack is kept.',
    ),
    eksempel: { nord: 'J432', syd: 'KT65', maal: 3, plan: 'N>T*', derefter: 'N>K*' },
    sits: [
      {
        navn: t('Øst har damen anden', 'East has Q x'),
        vest: 'A98',
        oest: 'Q7',
        stik: ['N 2 7 T A', 'N 3 Q K 8', 'N J - 5 9', 'S 6 - 4 -'],
        forklaring: t('Damen sidder foran 10’eren og får intet stik. Kun esset tager et.', 'The queen sits in front of the 10 and takes no trick. Only the ace does.'),
      },
      {
        navn: t('Vest har damen tredje', 'West has Q x x'),
        vest: 'Q98',
        oest: 'A7',
        stik: ['N 2 7 T Q', 'N 3 A 5 8', 'S K 9 4 -', 'N J - 6 -'],
        forklaring: t('10’eren taber til damen, og esset tager også et stik. Der er 2 stik i farven.', 'The 10 loses to the queen, and the ace takes a trick too. There are 2 tricks in the suit.'),
      },
      {
        navn: t('Øst har damen tredje', 'East has Q x x'),
        vest: 'A9',
        oest: 'Q87',
        stik: ['N 2 7 T A', 'N 3 8 K 9', 'N J Q 5 -', 'S 6 - 4 -'],
        forklaring: t('Damen sidder rigtigt, men den er tredje og falder ikke. Den får sit stik til sidst.', 'The queen is well placed, but it is third and does not fall. It takes its trick at the end.'),
      },
      {
        navn: t('Vest har esset og damen fjerde', 'West has A Q x x'),
        vest: 'AQ98',
        oest: '7',
        stik: ['N 2 7 T Q', 'N 3 - K A', 'N J - 5 8', 'S 6 9 4 -'],
        forklaring: t('Begge honnører sidder bag jeres, og farven er skæv. Kun knægten får et stik.', 'Both honours sit behind yours, and the suit splits badly. Only the jack takes a trick.'),
      },
    ],
    hvorfor: [
      t('Esset får altid sit stik. Spørgsmålet er damen, og den fanges kun, når den sidder hos Øst, foran 10’eren.', 'The ace always takes its trick. The question is the queen, and it is only caught when it is with East, in front of the 10.'),
      t('Uden 10’eren spilles der op mod kongen og knægten hver for sig. Det er nr. 12.', 'Without the 10 you lead towards the king and the jack separately. That is no. 12.'),
      t('Har bordet kun knægten og et lille kort, spilles der i anden runde fra hånden til knægten.', 'If dummy has only the jack and one low card, the second round is led from hand to the jack.'),
      t('Med 7 kort og 2 stik som mål er det lidt bedre at spille småt mod kongen først og bagefter mod 10’eren.', 'With 7 cards and a target of 2 tricks it is slightly better to lead towards the king first and then towards the 10.'),
    ],
    faelde: t('Er kongen brugt først, er damen højere end både knægten og 10’eren, og knibningen mod den er væk.', 'If the king is spent first, the queen is higher than both the jack and the 10, and the finesse against it is gone.'),
    ogsaa: [
      { nord: 'J32', syd: 'KT654', maal: 4, plan: 'N>T*' },
      { nord: 'J2', syd: 'KT6543', maal: 4, plan: 'N>T*' },
      { nord: 'J2', syd: 'KT543', maal: 3, plan: 'N>T*' },
    ],
    rigtig: t('Småt fra bordet til 10’eren', 'Low from dummy to the 10'),
    forkerte: [t('Småt fra bordet til kongen', 'Low from dummy to the king'), t('Knægten ud fra bordet', 'The jack from dummy')],
    spoergsmaal: [
      { nord: 'J432', syd: 'KT65', maal: 3, plan: 'N>T*', derefter: 'N>K*', forkerte: ['N>K*', 'N=J'], vest: 'A98', oest: 'Q7' },
      { nord: 'J32', syd: 'KT654', maal: 4, plan: 'N>T*', derefter: 'N>K*', forkerte: ['N>K*', 'N=J'], vest: '98', oest: 'AQ7' },
      { nord: 'J2', syd: 'KT6543', maal: 4, plan: 'N>T*', derefter: 'S>J*', forkerte: ['N>K*', 'N=J'], vest: 'A9', oest: 'Q87' },
    ],
  },
  {
    id: 'es-saa-ti',
    navn: t('Esset først, så mod 10’eren', 'Ace first, then towards the 10'),
    har: t('E over for D 10', 'A opposite Q 10'),
    regel: t(
      'Esset spilles først fra bordet. Så spilles der småt fra bordet til 10’eren. Lægger Øst knægten, lægges damen på.',
      'The ace is cashed in dummy first. Then a low card is led from dummy to the 10. If East plays the jack, the queen covers it.',
    ),
    eksempel: { nord: 'A432', syd: 'QT65', maal: 3, plan: 'N=A,N>T*', derefter: 'N>Q*' },
    sits: [
      {
        navn: t('Øst har knægten tredje', 'East has J x x'),
        vest: 'K9',
        oest: 'J87',
        stik: ['N A 7 5 9', 'N 2 8 T K', 'N 3 J Q -', 'S 6 - 4 -'],
        forklaring: t('10’eren tvinger kongen frem, og damen tager knægten bagefter. Var damen lagt først, havde knægten fået et stik.', 'The 10 forces out the king, and the queen takes the jack afterwards. With the queen played first, the jack would have taken a trick.'),
      },
      {
        navn: t('Øst har knægten anden', 'East has J x'),
        vest: 'K98',
        oest: 'J7',
        stik: ['N A 7 5 8', 'N 2 J Q K', 'N 3 - T 9', 'S 6 - 4 -'],
        forklaring: t('Øst må lægge knægten, og damen lægges på. Kongen er det eneste stik, der tabes.', 'East has to play the jack, and the queen covers it. The king is the only trick lost.'),
      },
      {
        navn: t('Øst har kongen tredje', 'East has K x x'),
        vest: 'J9',
        oest: 'K87',
        stik: ['N A 7 5 9', 'N 2 8 T J', 'N 3 K 6 -', 'S Q - 4 -'],
        forklaring: t('10’eren taber til knægten, og kongen får også et stik. Der er 2 stik i farven.', 'The 10 loses to the jack, and the king takes a trick too. There are 2 tricks in the suit.'),
      },
      {
        navn: t('Vest har kongen og knægten fjerde', 'West has K J x x'),
        vest: 'KJ98',
        oest: '7',
        stik: ['N A 7 5 8', 'N 2 - T J', 'N 3 - Q K', 'S 6 9 4 -'],
        forklaring: t('Begge honnører sidder bag jeres, og farven er skæv. Kun esset får et stik.', 'Both honours sit behind yours, and the suit splits badly. Only the ace takes a trick.'),
      },
    ],
    hvorfor: [
      t('Kongen får sit stik, medmindre den er alene. Planen er at undgå, at knægten også får et: 10’eren holder den ude, når den sidder hos Øst.', 'The king takes its trick unless it is singleton. The plan is to stop the jack from taking one too: the 10 keeps it out when it is with East.'),
      t('Esset først koster intet og fanger en konge eller knægt, der sidder alene.', 'The ace first costs nothing and catches a singleton king or jack.'),
      t('Uden 10’eren spilles der mod damen i stedet. Det er nr. 6.', 'Without the 10 you lead towards the queen instead. That is no. 6.'),
    ],
    faelde: t('Taber damen til kongen hos Vest, er knægten højere end 10’eren og kan også få et stik.', 'If the queen loses to the king with West, the jack is higher than the 10 and can take a trick too.'),
    ogsaa: [
      { nord: 'A32', syd: 'QT654', maal: 4, plan: 'N=A,N>T*' },
      { nord: 'A32', syd: 'QT54', maal: 3, plan: 'N=A,N>T*' },
      { nord: 'A2', syd: 'QT543', maal: 3, plan: 'N=A,N>T*' },
    ],
    rigtig: t('Esset toppes først, og så småt fra bordet til 10’eren', 'The ace is cashed first, and then low from dummy to the 10'),
    forkerte: [t('Esset toppes først, og så småt fra bordet til damen', 'The ace is cashed first, and then low from dummy to the queen'), t('Damen ud fra hånden', 'The queen from hand')],
    spoergsmaal: [
      { nord: 'A432', syd: 'QT65', maal: 3, plan: 'N=A,N>T*', derefter: 'N>Q*', forkerte: ['N=A,N>Q*', 'S=Q'], vest: 'K9', oest: 'J87' },
      { nord: 'A32', syd: 'QT54', maal: 3, plan: 'N=A,N>T*', derefter: 'N>Q*', forkerte: ['N=A,N>Q*', 'S=Q'], vest: 'K98', oest: 'J76' },
      { nord: 'A32', syd: 'QT654', maal: 4, plan: 'N=A,N>T*', derefter: 'N>Q*', forkerte: ['N=A,N>Q*', 'S=Q'], vest: 'K98', oest: 'J7' },
    ],
  },
];

/** Den fjerde pakke, nr. 21 til 25: de sjældne (`erSjaelden` i `tekster.ts` giver dem mærket). */
const PAKKE_4: readonly Situation[] = [
  {
    id: 'es-ti-knaegt',
    navn: t('10’eren før esset', 'The 10 before the ace'),
    har: t('E 10 over for B', 'A 10 opposite J'),
    regel: t(
      'Der spilles småt fra bordet til 10’eren. Lægger Øst damen eller kongen, tager esset den. Ellers toppes esset bagefter.',
      'A low card is led from dummy to the 10. If East plays the queen or king, the ace takes it. Otherwise the ace is cashed next.',
    ),
    eksempel: { nord: 'J432', syd: 'AT65', maal: 3, plan: 'N>T!' },
    sits: [
      {
        navn: t('Øst har damen anden', 'East has Q x'),
        vest: 'K98',
        oest: 'Q7',
        stik: ['N 2 7 T K', 'S A 8 3 Q', 'N J - 5 9', 'S 6 - 4 -'],
        forklaring: t('10’eren tvinger kongen frem, og damen falder under esset. Knægten er nu det højeste kort.', 'The 10 forces out the king, and the queen falls under the ace. The jack is now the highest card.'),
      },
      {
        navn: t('Øst har kongen og damen', 'East has the king and queen'),
        vest: '98',
        oest: 'KQ7',
        stik: ['N 2 7 T 8', 'S A 9 3 Q', 'N J K 5 -', 'S 6 - 4 -'],
        forklaring: t('10’eren holder, fordi begge honnører sidder foran den. Kun kongen får et stik.', 'The 10 holds, because both honours sit in front of it. Only the king takes a trick.'),
      },
      {
        navn: t('Øst har damen tredje', 'East has Q x x'),
        vest: 'K9',
        oest: 'Q87',
        stik: ['N 2 7 T K', 'S A 9 3 8', 'N J Q 5 -', 'S 6 - 4 -'],
        forklaring: t('Damen falder ikke under esset og får sit stik. Der er 2 stik i farven.', 'The queen does not fall under the ace and takes its trick. There are 2 tricks in the suit.'),
      },
      {
        navn: t('Vest har kongen og damen', 'West has the king and queen'),
        vest: 'KQ9',
        oest: '87',
        stik: ['N 2 7 T Q', 'S A 9 3 8', 'N J - 5 K', 'S 6 - 4 -'],
        forklaring: t('Begge honnører sidder bag 10’eren og får hver et stik.', 'Both honours sit behind the 10 and take a trick each.'),
      },
    ],
    hvorfor: [
      t('Kongen og damen mangler begge. For at tabe kun ét stik skal den ene tages af esset, og 10’eren skal hente den anden.', 'The king and queen are both missing. To lose only one trick, the ace has to take one of them, and the 10 has to fetch the other.'),
      t('Er målet kun 2 stik med de samme 8 kort, toppes esset først. Så er de 2 stik helt sikre.', 'If the target is only 2 tricks with the same 8 cards, the ace is cashed first. Then the 2 tricks are certain.'),
    ],
    faelde: t('Esset først giver næsten altid to tabere: både kongen og damen er stadig ude, og ingen af dem er fanget.', 'The ace first nearly always gives two losers: the king and queen are both still out, and neither is caught.'),
    ogsaa: [
      { nord: 'J32', syd: 'AT654', maal: 4, plan: 'N>T!' },
      { nord: 'J5432', syd: 'AT6', maal: 4, plan: 'N>T!' },
    ],
    rigtig: t('Småt fra bordet til 10’eren', 'Low from dummy to the 10'),
    forkerte: [t('Esset først', 'The ace first'), t('Småt fra hånden til knægten', 'Low from hand to the jack')],
    spoergsmaal: [
      { nord: 'J432', syd: 'AT65', maal: 3, plan: 'N>T!', forkerte: ['S=A', 'S>J*'], vest: 'K98', oest: 'Q7' },
      { nord: 'J32', syd: 'AT654', maal: 4, plan: 'N>T!', forkerte: ['S=A', 'S>J*'], vest: '98', oest: 'KQ7' },
      { nord: 'J5432', syd: 'AT6', maal: 4, plan: 'N>T!', forkerte: ['S=A', 'S>J*'], vest: 'Q98', oest: 'K7' },
    ],
  },
  {
    id: 'es-dame-ti',
    navn: t('10’eren først, så damen', 'The 10 first, then the queen'),
    har: t('E D 10', 'A Q 10'),
    regel: t(
      'Der spilles småt fra bordet til 10’eren, og næste gang småt fra bordet til damen. Lægger Øst knægten eller kongen, tages den med det billigste kort, der slår den.',
      'A low card is led from dummy to the 10, and next time a low card from dummy to the queen. If East plays the jack or king, the cheapest card that beats it takes the trick.',
    ),
    eksempel: { nord: '32', syd: 'AQT54', maal: 4, plan: 'N>T*', derefter: 'N>Q*' },
    sits: [
      {
        navn: t('Øst har knægten tredje', 'East has J x x'),
        vest: 'K98',
        oest: 'J76',
        stik: ['N 2 6 T K', 'N 3 7 Q 8', 'S A 9 - J', 'S 5 - - -', 'S 4 - - -'],
        forklaring: t('10’eren tvinger kongen frem. Så er damen og esset høje, og knægten falder.', 'The 10 forces out the king. Then the queen and ace are high, and the jack falls.'),
      },
      {
        navn: t('Øst har begge, 4-2', 'East has both, 4-2'),
        vest: '98',
        oest: 'KJ76',
        stik: ['N 2 6 T 8', 'N 3 7 Q 9', 'S A - - J', 'S 5 - - K', 'S 4 - - -'],
        forklaring: t('Både 10’eren og damen holder. Kongen får sit stik til sidst.', 'Both the 10 and the queen hold. The king takes its trick at the end.'),
      },
      {
        navn: t('Øst har knægten fjerde', 'East has J x x x'),
        vest: 'K9',
        oest: 'J876',
        stik: ['N 2 6 T K', 'N 3 7 Q 9', 'S A - - 8', 'S 5 - - J', 'S 4 - - -'],
        forklaring: t('Knægten falder ikke under esset. Der er 3 stik i farven.', 'The jack does not fall under the ace. There are 3 tricks in the suit.'),
      },
      {
        navn: t('Vest har begge, 4-2', 'West has both, 4-2'),
        vest: 'KJ98',
        oest: '76',
        stik: ['N 2 6 T J', 'N 3 7 Q K', 'S A 8 - -', 'S 5 9 - -', 'S 4 - - -'],
        forklaring: t('Begge knibninger mislykkes, og farven er skæv. Der er 2 stik.', 'Both finesses lose, and the suit splits badly. There are 2 tricks.'),
      },
    ],
    hvorfor: [
      t('Der er to kort at spille imod. Sidder både kongen og knægten hos Øst, holder både 10’eren og damen. Sidder den ene der, taber kun den ene knibning.', 'There are two cards to play against. If both the king and jack are with East, both the 10 and the queen hold. If one of them is, only one finesse loses.'),
      t('10’eren kommer først, så damen er tilbage til at tage knægten, hvis Øst lægger den næste gang.', 'The 10 comes first, so that the queen is left to take the jack if East plays it next time.'),
      t('Med knægten i stedet for 10’eren spilles der til damen først. Det er nr. 1.', 'With the jack instead of the 10 you lead to the queen first. That is no. 1.'),
    ],
    faelde: t('Er damen brugt først, må esset tage knægten, når Øst lægger den. Så er kongen højere end 10’eren.', 'If the queen is used first, the ace has to take the jack when East plays it. Then the king is higher than the 10.'),
    ogsaa: [
      { nord: '5432', syd: 'AQT', maal: 3, plan: 'N>T*' },
      { nord: '32', syd: 'AQT654', maal: 5, plan: 'N>T*' },
      { nord: '32', syd: 'AQT54', maal: 3, plan: 'N>T*' },
    ],
    rigtig: t('Småt fra bordet til 10’eren, næste gang til damen', 'Low from dummy to the 10, next time to the queen'),
    forkerte: [t('Småt fra bordet til damen', 'Low from dummy to the queen'), t('Esset først', 'The ace first')],
    spoergsmaal: [
      { nord: '32', syd: 'AQT54', maal: 4, plan: 'N>T*', derefter: 'N>Q*', forkerte: ['N>Q*', 'S=A'], vest: 'K98', oest: 'J76' },
      { nord: '5432', syd: 'AQT', maal: 3, plan: 'N>T*', derefter: 'N>Q*', forkerte: ['N>Q*', 'S=A'], vest: '98', oest: 'KJ76' },
      { nord: '32', syd: 'AQT654', maal: 5, plan: 'N>T*', derefter: 'N>Q*', forkerte: ['N>Q*', 'S=A'], vest: 'K98', oest: 'J7' },
    ],
  },
  {
    id: 'es-knaegt-over-ti',
    navn: t('Småt til 10’eren, så esset', 'Low to the 10, then the ace'),
    har: t('E B over for 10', 'A J opposite 10'),
    regel: t(
      'Der spilles småt fra hånden til 10’eren. Bagefter toppes esset, og så spilles knægten.',
      'A low card is led from hand to the 10. Next the ace is cashed, and then the jack is led.',
    ),
    eksempel: { nord: 'T2', syd: 'AJ543', maal: 3, plan: 'S>T*', derefter: 'S=A' },
    sits: [
      {
        navn: t('Vest har kongen anden', 'West has K x'),
        vest: 'K9',
        oest: 'Q876',
        stik: ['S 3 9 T Q', 'S A K 2 6', 'S J - - 7', 'S 5 - - 8', 'S 4 - - -'],
        forklaring: t('10’eren henter damen, og kongen falder under esset. Kun ét lille kort tabes bagefter.', 'The 10 fetches the queen, and the king falls under the ace. Only one low card is lost afterwards.'),
      },
      {
        navn: t('Vest har kongen og damen fjerde', 'West has K Q x x'),
        vest: 'KQ98',
        oest: '76',
        stik: ['S 3 8 T 6', 'S A 9 2 7', 'S J Q - -', 'S 5 K - -', 'S 4 - - -'],
        forklaring: t('10’eren holder, fordi både kongen og damen sidder foran den. Vest får kun to stik.', 'The 10 holds, because both the king and queen sit in front of it. West gets only two tricks.'),
      },
      {
        navn: t('Vest har kongen og damen tredje', 'West has K Q x'),
        vest: 'KQ9',
        oest: '876',
        stik: ['S 3 9 T 6', 'S A Q 2 7', 'S J K - 8', 'S 5 - - -', 'S 4 - - -'],
        forklaring: t('10’eren holder, og farven sidder 3-3. Der er 4 stik.', 'The 10 holds, and the suit splits 3-3. There are 4 tricks.'),
      },
      {
        navn: t('Vest har kongen fjerde', 'West has K x x x'),
        vest: 'K987',
        oest: 'Q6',
        stik: ['S 3 7 T Q', 'S A 8 2 6', 'S J K - -', 'S 5 9 - -', 'S 4 - - -'],
        forklaring: t('10’eren henter damen, men kongen falder ikke, og Vest har også 9’eren. Der er 2 stik.', 'The 10 fetches the queen, but the king does not fall, and West also has the 9. There are 2 tricks.'),
      },
    ],
    hvorfor: [
      t('Kongen og damen mangler. 10’eren henter den ene, og esset fanger den anden, når den kun har ét lille kort med hos Vest.', 'The king and queen are missing. The 10 fetches one of them, and the ace catches the other when it has only one low card with it in West.'),
      t('Har Vest dem begge, holder 10’eren.', 'If West has both, the 10 holds.'),
      t('Sidder 10’eren sammen med esset og knægten, er der to knibninger i stedet. Det er nr. 10.', 'If the 10 is in the same hand as the ace and jack, there are two finesses instead. That is no. 10.'),
    ],
    faelde: t('Knibning med knægten hjælper kun, når Øst har både kongen og damen. Ellers taber knægten, og 10’eren står alene tilbage.', 'The finesse with the jack only helps when East has both the king and queen. Otherwise the jack loses, and the 10 is left on its own.'),
    ogsaa: [
      { nord: 'T2', syd: 'AJ6543', maal: 4, plan: 'S>T*' },
      { nord: 'T2', syd: 'AJ543', maal: 2, plan: 'S>T*' },
    ],
    rigtig: t('Småt fra hånden til 10’eren', 'Low from hand to the 10'),
    forkerte: [t('Småt fra bordet til knægten', 'Low from dummy to the jack'), t('Esset først, og så småt til 10’eren', 'The ace first, and then low to the 10')],
    spoergsmaal: [
      { nord: 'T2', syd: 'AJ543', maal: 3, plan: 'S>T*', derefter: 'S=A', forkerte: ['N>J*', 'S=A,S>T*'], vest: 'K9', oest: 'Q876' },
      { nord: 'T2', syd: 'AJ6543', maal: 4, plan: 'S>T*', derefter: 'S=A', forkerte: ['N>J*', 'S=A,S>T*'], vest: 'KQ98', oest: '7' },
      { nord: 'T3', syd: 'AJ542', maal: 3, plan: 'S>T*', derefter: 'S=A', forkerte: ['N>J*', 'S=A,S>T*'], vest: 'KQ97', oest: '86' },
    ],
  },
  {
    id: 'es-konge-over-knaegt',
    navn: t('Esset, så småt til knægten', 'Ace, then low to the jack'),
    har: t('E K over for B', 'A K opposite J'),
    regel: t(
      'Esset spilles først fra hånden. Så spilles der småt fra hånden til knægten, og kongen gemmes.',
      'The ace is cashed in hand first. Then a low card is led from hand to the jack, and the king is kept.',
    ),
    eksempel: { nord: 'J32', syd: 'AK54', maal: 3, plan: 'S=A,S>J*' },
    sits: [
      {
        navn: t('Vest har damen fjerde', 'West has Q x x x'),
        vest: 'Q987',
        oest: 'T6',
        stik: ['S A 7 2 6', 'S 4 8 J T', 'S K 9 3 -', 'S 5 Q - -'],
        forklaring: t('Damen sidder foran knægten, så knægten holder. Med begge topkort først havde damen fået stikket.', 'The queen sits in front of the jack, so the jack holds. With both top cards cashed first, the queen would have taken that trick.'),
      },
      {
        navn: t('Vest har damen anden', 'West has Q x'),
        vest: 'Q9',
        oest: 'T876',
        stik: ['S A 9 2 6', 'S 4 Q 3 7', 'S 5 - J 8', 'S K - - T'],
        forklaring: t('Vest må lægge damen, og så er knægten og kongen begge høje.', 'West has to play the queen, and then the jack and king are both high.'),
      },
      {
        navn: t('Vest har damen tredje, 3-3', 'West has Q x x, 3-3'),
        vest: 'Q98',
        oest: 'T76',
        stik: ['S A 8 2 6', 'S 4 9 J 7', 'S K Q 3 T', 'S 5 - - -'],
        forklaring: t('Knægten holder, og farven sidder 3-3. Alle fire stik er jeres.', 'The jack holds, and the suit splits 3-3. All four tricks are yours.'),
      },
      {
        navn: t('Øst har damen fjerde', 'East has Q x x x'),
        vest: 'T9',
        oest: 'Q876',
        stik: ['S A 9 2 6', 'S 4 T J Q', 'S K - 3 7', 'S 5 - - 8'],
        forklaring: t('Damen sidder bag knægten, og farven er skæv. Der er kun esset og kongen.', 'The queen sits behind the jack, and the suit splits badly. There are only the ace and king.'),
      },
    ],
    hvorfor: [
      t('En knibning med knægten virker kun, når Vest lægger til før den. Derfor kommer det lille kort fra hånden, og knægten spilles ikke ud fra bordet, hvor Øst dækker den.', 'A finesse with the jack only works when West plays before it. That is why the low card comes from hand, and the jack is not led from dummy, where East covers it.'),
      t('Esset først koster intet og fanger en dame, der sidder alene hos Øst.', 'The ace first costs nothing and catches a singleton queen with East.'),
      t('Har bordet kun to kort, spilles der småt til knægten med det samme. Har bordet fire, og hånden kun tre, toppes både esset og kongen.', 'If dummy has only two cards, a low card is led to the jack at once. If dummy has four and hand only three, the ace and king are both cashed.'),
    ],
    faelde: t('Toppes både esset og kongen, får knægten intet stik, når Vest har damen med to eller flere små kort.', 'If the ace and king are both cashed, the jack takes no trick when West has the queen with two or more low cards.'),
    ogsaa: [
      { nord: 'J32', syd: 'AK654', maal: 4, plan: 'S=A,S>J*' },
      { nord: 'J2', syd: 'AK543', maal: 4, plan: 'S>J*' },
    ],
    rigtig: t('Esset toppes først, og så småt fra hånden til knægten', 'The ace is cashed first, and then low from hand to the jack'),
    forkerte: [t('Esset og kongen toppes', 'The ace and king are cashed'), t('Knægten ud fra bordet', 'The jack from dummy')],
    spoergsmaal: [
      { nord: 'J32', syd: 'AK54', maal: 3, plan: 'S=A,S>J*', forkerte: ['S=A,S=K', 'N=J'], vest: 'Q987', oest: 'T6' },
      { nord: 'J32', syd: 'AK654', maal: 4, plan: 'S=A,S>J*', derefter: 'S=K', forkerte: ['S=A,S=K', 'N=J'], vest: 'QT98', oest: '7' },
      { nord: 'J2', syd: 'AK543', maal: 4, plan: 'S>J*', forkerte: ['S=A,S=K', 'N=J'], vest: 'Q98', oest: 'T76', rigtig: t('Småt fra hånden til knægten med det samme', 'Low from hand to the jack at once') },
    ],
  },
  {
    id: 'es-dame-over-ti',
    navn: t('Småt til 10’eren før knibningen', 'Low to the 10 before the finesse'),
    har: t('E D over for 10', 'A Q opposite 10'),
    regel: t(
      'Der spilles småt fra hånden til 10’eren. Næste gang spilles der småt fra bordet til damen.',
      'A low card is led from hand to the 10. Next time a low card is led from dummy to the queen.',
    ),
    eksempel: { nord: 'T2', syd: 'AQ6543', maal: 4, plan: 'S>T*', derefter: 'N>Q*' },
    sits: [
      {
        navn: t('Vest har kongen og knægten fjerde', 'West has K J x x'),
        vest: 'KJ98',
        oest: '7',
        stik: ['S 3 8 T 7', 'N 2 - Q K', 'S A 9 - -', 'S 6 J - -', 'S 5 - - -', 'S 4 - - -'],
        forklaring: t('10’eren holder, fordi både kongen og knægten sidder foran den. Knibningen taber bagefter, men der er 4 stik.', 'The 10 holds, because both the king and jack sit in front of it. The finesse loses afterwards, but there are 4 tricks.'),
      },
      {
        navn: t('Øst har kongen og knægten tredje', 'East has K J x'),
        vest: '98',
        oest: 'KJ7',
        stik: ['S 3 8 T J', 'N 2 7 Q 9', 'S A - - K', 'S 6 - - -', 'S 5 - - -', 'S 4 - - -'],
        forklaring: t('10’eren taber til knægten, men knibningen med damen lykkes bagefter, og kongen falder. Der er 5 stik.', 'The 10 loses to the jack, but the finesse with the queen wins afterwards, and the king falls. There are 5 tricks.'),
      },
      {
        navn: t('Vest har kongen tredje', 'West has K x x'),
        vest: 'K98',
        oest: 'J7',
        stik: ['S 3 8 T J', 'N 2 7 Q K', 'S A 9 - -', 'S 6 - - -', 'S 5 - - -', 'S 4 - - -'],
        forklaring: t('Både 10’eren og damen taber, men farven sidder 3-2, og resten er jeres.', 'Both the 10 and the queen lose, but the suit splits 3-2, and the rest is yours.'),
      },
      {
        navn: t('Vest har kongen fjerde', 'West has K x x x'),
        vest: 'K987',
        oest: 'J',
        stik: ['S 3 7 T J', 'N 2 - Q K', 'S A 8 - -', 'S 6 9 - -', 'S 5 - - -', 'S 4 - - -'],
        forklaring: t('10’eren taber til den enlige knægt, og Vest får både kongen og 9’eren. Der er 3 stik.', 'The 10 loses to the singleton jack, and West gets both the king and the 9. There are 3 tricks.'),
      },
    ],
    hvorfor: [
      t('Har Vest både kongen og knægten, får 10’eren sit eget stik, eller Vest må bruge en honnør på den.', 'If West has both the king and jack, the 10 takes a trick of its own, or West has to spend an honour on it.'),
      t('Bordet har et kort mere, så knibningen med damen er der stadig bagefter. Det koster kun et stik, når Øst har knægten alene.', 'Dummy has one more card, so the finesse with the queen is still there afterwards. It only costs a trick when East has the singleton jack.'),
      t('Sidder 10’eren sammen med esset og damen, spilles der fra bordet begge gange. Det er nr. 22.', 'If the 10 is in the same hand as the ace and queen, both leads come from dummy. That is no. 22.'),
    ],
    faelde: t('Er damen brugt først, står 10’eren alene tilbage på bordet og får intet stik, når Vest har både kongen og knægten.', 'If the queen is spent first, the 10 is left alone in dummy and takes no trick when West has both the king and jack.'),
    ogsaa: [
      { nord: 'T2', syd: 'AQ543', maal: 3, plan: 'S>T*' },
    ],
    rigtig: t('Småt fra hånden til 10’eren, næste gang fra bordet til damen', 'Low from hand to the 10, next time from dummy to the queen'),
    forkerte: [t('Småt fra bordet til damen', 'Low from dummy to the queen'), t('Esset først', 'The ace first')],
    spoergsmaal: [
      { nord: 'T2', syd: 'AQ543', maal: 3, plan: 'S>T*', derefter: 'N>Q*', forkerte: ['N>Q*', 'S=A'], vest: 'KJ98', oest: '76' },
      { nord: 'T2', syd: 'AQ6543', maal: 4, plan: 'S>T*', derefter: 'N>Q*', forkerte: ['N>Q*', 'S=A'], vest: 'KJ87', oest: '9' },
      { nord: 'T3', syd: 'AQ542', maal: 3, plan: 'S>T*', derefter: 'N>Q*', forkerte: ['N>Q*', 'S=A'], vest: 'J97', oest: 'K86' },
    ],
  },
];

/** Pakkerne i rækkefølge: de 10 hyppigste og de næste. */
export const PAKKER: readonly (readonly Situation[])[] = [PAKKE_1, PAKKE_2, PAKKE_3, PAKKE_4];
/** Alle situationer; nummeret på skærmen og i adressen er pladsen her (fra 1). */
export const SITUATIONER: readonly Situation[] = PAKKER.flat();
