/**
 * Forsidens menupunkter og grupper (SPEC-navigation.md). Én linje pr. menupunkt: spor, gruppe, titel og ⓘ-tekst på
 * begge sprog og skærmen, knappen åbner. Et nyt spor med ét menupunkt tilføjes med én linje her; forsiden skal ikke
 * ændres. Listen har ingen logik fra sporene.
 */

export type GroupId = 'counting' | 'play' | 'defense' | 'evaluation';

/** Tekst på begge sprog. */
export interface Both {
  da: string;
  en: string;
}

export interface Group {
  id: GroupId;
  title: Both;
  help: Both;
}

export interface TrackItem {
  id: string;
  /** Sporet, menupunktet hører til; fordelingssporets punkter står under overskriften Fordeling. */
  track: string;
  group: GroupId;
  /** Skærmen i `App.tsx`, som knappen åbner. */
  screen: string;
  title: Both;
  /** Undertitel på én linje under knappens titel: hvad kortet bruges til. */
  sub?: Both;
  help: Both;
}

/** Grupperne i den rækkefølge, de står på forsiden. Tomme grupper vises ikke. */
export const GROUPS: readonly Group[] = [
  {
    id: 'counting',
    title: { da: 'Optælling', en: 'Counting' },
    help: {
      da: 'Træner at tælle hænder ud: fordelingernes mønstre og hyppighed, 13-sudokuen i den daglige session og honnørpoint i Pointregnskab.',
      en: 'Trains counting out hands: the patterns and frequencies of distributions, the 13-sudoku in the daily session and high-card points in Point count.',
    },
  },
  {
    id: 'play',
    title: { da: 'Spilføring', en: 'Declarer play' },
    help: {
      da: 'Træner spilføring: hvilken linje i én farve, der giver størst chance for de stik, du skal bruge, og i Spilplan regnskabet før første stik med de sikre stik, taberne og kilden til det manglende stik.',
      en: 'Trains declarer play: which line in one suit gives the best chance of the tricks you need, and in Game plan the count before the first trick with the sure tricks, the losers and the source of the missing trick.',
    },
  },
  {
    id: 'defense',
    title: { da: 'Modspil', en: 'Defence' },
    help: {
      da: 'Træner modspil: makkers point, regel 11 og 12, udspillets længde og markeringerne efter de metoder, du vælger i Modspil.',
      en: "Trains defence: partner's points, the rule of 11 and 12, the length from the lead and signals by the methods you choose in Defence.",
    },
  },
  {
    id: 'evaluation',
    title: { da: 'Vurdering', en: 'Hand evaluation' },
    help: {
      da: 'Træner vurdering af egen og makkers hånd i Håndevaluering med hp og støttepoint eller Franks P-model: hvordan hånden regnes, hvornår fordelingen må lægges til, og niveaubeslutningen ud fra parrets samlede point.',
      en: "Trains evaluating your own and your partner's hand in Hand evaluation with HCP and support points or Frank's P model: how the hand is counted, when distribution may be added, and the level decision from the pair's total points.",
    },
  },
];

/** Fordelingssporets id; dets punkter står først i Optælling under overskriften Fordeling. */
export const DISTRIBUTION_TRACK = 'fordeling';

/** Menupunkterne. Inden for en gruppe står de som i dag, med nye spor sidst. */
export const TRACK_ITEMS: readonly TrackItem[] = [
  { id: 'palace', track: 'fordeling', group: 'counting', screen: 'palace', title: { da: 'Huskepalads', en: 'Memory palace' }, sub: { da: 'Din rute af rum og stationer', en: 'Your route of rooms and stations' }, help: { da: 'De 13 mest almindelige mønstre ligger på 13 stationer på en rute, du kender udenad, fx hjemmet eller klubben. Hver station får et navn og en scene med mønstrets billede, og paladset hjælper i starten og trappes ud.', en: 'The 13 most common patterns lie on 13 stations along a route you know by heart, such as your home or the club. Each station gets a name and a scene with the pattern’s image, and the palace helps at first and is faded out.' } },
  { id: 'album', track: 'fordeling', group: 'counting', screen: 'album', title: { da: 'Album', en: 'Album' }, sub: { da: 'De hænder, du har fundet', en: 'The hands you have found' }, help: { da: 'Albummet har 39 pladser, én pr. mønster, og et mønster samles, første gang det optræder i en tilfældig hånd i Lynaflæsning. Sjældne fund fejres med deres odds, og legendariske kan også låses op med tre rigtige svar.', en: 'The album has 39 slots, one per pattern, and a pattern is collected the first time it appears in a random hand in Lightning reading. Rare finds are celebrated with their odds, and legendary ones can also be unlocked with three right answers.' } },
  { id: 'club', track: 'fordeling', group: 'counting', screen: 'club', title: { da: 'Klubaften', en: 'Club evening' }, sub: { da: 'Hvor ofte hvert mønster kommer', en: 'How often each pattern occurs' }, help: { da: 'En klubaften er 25 spil × 4 hænder = 100 hænder, og her ser du, hvor mange af dem der i gennemsnit har hvert mønster. Et tryk på et mønster fremhæver dets hænder.', en: 'A club evening is 25 boards × 4 hands = 100 hands, and here you see how many of them have each pattern on average. Tapping a pattern highlights its hands.' } },
  { id: 'curves', track: 'fordeling', group: 'counting', screen: 'curves', title: { da: 'Kurver', en: 'Charts' }, sub: { da: 'Din udvikling uge for uge', en: 'Your progress week by week' }, help: { da: 'Kurverne viser din udvikling uge for uge: rigtige svar pr. minut i lynrunden og træfsikkerheden pr. grad.', en: 'The charts show your progress week by week: correct answers per minute in the lightning round and accuracy per grade.' } },
  { id: 'pointregnskab', track: 'pointregnskab', group: 'counting', screen: 'pointregnskab', title: { da: 'Pointregnskab', en: 'Point count' }, help: { da: 'Et selvstændigt spor om at tælle honnørpoint under spillet: hvor mange point har modparten, hvem har vist hvad, og hvor sidder de manglende honnører? Med egen daglig session, streak og XP.', en: 'A separate track about counting high-card points during play: how many points do the opponents have, who has shown what, and where are the missing honours? With its own daily session, streak and XP.' } },
  { id: 'farvebehandling', track: 'farvebehandling', group: 'play', screen: 'farvebehandling', title: { da: 'Farvebehandling', en: 'Suit combinations' }, help: { da: 'Et selvstændigt spor om at spille én farve: hvilken linje giver størst chance for de stik, du skal bruge? Med egen daglig session, streak og XP, selvvalgt træning, analyse af 657 kombinationer og en løser.', en: 'A separate track about playing one suit: which line gives the best chance of the tricks you need? With its own daily session, streak and XP, free practice, analysis of 657 combinations and a solver.' } },
  { id: 'spilplan', track: 'spilplan', group: 'play', screen: 'spilplan', title: { da: 'Spilplan', en: 'Game plan' }, help: { da: 'Et selvstændigt spor om regnskabet før første stik bygget på kapitel 2 i Planen der vinder: de sikre stik i sans, trumfhåndens tabere i farve og kilden til det manglende stik. Med egen daglig session, streak og XP.', en: 'A separate track about the count before the first trick, based on chapter 2 of Planen der vinder: the sure tricks in notrump, the trump hand’s losers in a suit contract and the source of the missing trick. With its own daily session, streak and XP.' } },
  { id: 'modspil', track: 'modspil', group: 'defense', screen: 'modspil', title: { da: 'Modspil', en: 'Defence' }, help: { da: 'Et selvstændigt spor om at tælle og aflæse som modspiller: makkers point, regel 11 og 12, udspillets længde og markeringerne efter de metoder, du vælger. Med egen daglig session, streak og XP.', en: "A separate track about counting and reading the cards as a defender: partner's points, the rule of 11 and 12, the length from the lead and signals by the methods you choose. With its own daily session, streak and XP." } },
  { id: 'haandevaluering', track: 'haandevaluering', group: 'evaluation', screen: 'haandevaluering', title: { da: 'Håndevaluering', en: 'Hand evaluation' }, help: { da: 'Et selvstændigt spor om at vurdere hånden med hp og støttepoint (standard) eller Franks P-model: hvordan hånden regnes, hvornår fordelingen må lægges til, og niveaubeslutningen ud fra parrets samlede point. Med egen daglig session, streak og XP.', en: "A separate track about valuing your hand with HCP and support points (the default) or Frank's P model: how the hand is counted, when distribution may be added, and the level decision from the pair's total points. With its own daily session, streak and XP." } },
];

const helpOf = (id: string): Both => TRACK_ITEMS.find((item) => item.id === id)!.help;

/** Et spor på forsiden (SPEC-forside-spor.md): ét kort pr. spor med navn, kort beskrivelse og skærmen, kortet åbner. */
export interface TrackCard {
  track: string;
  group: GroupId;
  /** Skærmen i `App.tsx`; den er også sporets adresse (`#fordeling` osv.). */
  screen: string;
  title: Both;
  description: Both;
  /** Kortets ⓘ. */
  help: Both;
  /**
   * `false`: kortet har ingen status (SPEC-analyse-modul.md): ingen streak, intet niveau og intet mærke, og det tælles
   * ikke med i I dag eller Velkomst og kommer aldrig med i forslaget til dagens session.
   */
  status?: false;
}

/**
 * Sporene i forsidens rækkefølge. Rækkefølgen afgør også, hvilket spor der er "næste" i I dag; kort uden status
 * (modulet Analyse) springes over.
 */
export const TRACK_CARDS: readonly TrackCard[] = [
  { track: 'fordeling', group: 'counting', screen: 'fordeling', title: { da: 'Fordeling', en: 'Distribution' }, description: { da: 'De 39 mønstre og deres hyppighed', en: 'The 39 patterns and how often they occur' }, help: { da: 'Fordelingssporet: de 39 mønstre og deres hyppighed. Den daglige session tager ca. 5 minutter, og på sporets skærm finder du også huskepaladset, albummet, klubaftenen og kurverne.', en: 'The distribution track: the 39 patterns and how often they occur. The daily session takes about 5 minutes, and on the track’s screen you also find the memory palace, the album, the club evening and the charts.' } },
  { track: 'pointregnskab', group: 'counting', screen: 'pointregnskab', title: { da: 'Pointregnskab', en: 'Point count' }, description: { da: 'Honnørpoint under spillet', en: 'High-card points during play' }, help: helpOf('pointregnskab') },
  { track: 'farvebehandling', group: 'play', screen: 'farvebehandling', title: { da: 'Farvebehandling', en: 'Suit combinations' }, description: { da: 'Den bedste linje i én farve · 657 kombinationer', en: 'The best line in one suit · 657 combinations' }, help: helpOf('farvebehandling') },
  {
    track: 'analyse',
    group: 'play',
    screen: 'analyse',
    title: { da: 'Analyse', en: 'Analysis' },
    description: { da: 'Opslag af kombinationer · linjer, chancer og sidninger', en: 'Combination look-up · lines, chances and layouts' },
    help: {
      da: 'Analysen fra Farvebehandling som selvstændigt modul: enhver kombination kan slås op med linjerne, chancerne og sidningerne, også med kendte kort, hp-grænser og forbindelser. Den findes også som fanen Analyse i Farvebehandling.',
      en: 'The analysis from Suit combinations as a separate module: any combination can be looked up with the lines, the chances and the layouts, also with known cards, HCP limits and entries. It is also the Analysis tab in Suit combinations.',
    },
    status: false,
  },
  { track: 'spilplan', group: 'play', screen: 'spilplan', title: { da: 'Spilplan', en: 'Game plan' }, description: { da: 'Sikre stik, tabere og kilden til det manglende stik', en: 'Sure tricks, losers and the source of the missing trick' }, help: helpOf('spilplan') },
  { track: 'modspil', group: 'defense', screen: 'modspil', title: { da: 'Modspil', en: 'Defence' }, description: { da: 'Aflæsning og markeringer som modspiller', en: 'Reading the cards and signalling as a defender' }, help: helpOf('modspil') },
  { track: 'haandevaluering', group: 'evaluation', screen: 'haandevaluering', title: { da: 'Håndevaluering', en: 'Hand evaluation' }, description: { da: 'Hp og støttepoint eller P-modellen', en: 'HCP and support points or the P model' }, help: helpOf('haandevaluering') },
];
