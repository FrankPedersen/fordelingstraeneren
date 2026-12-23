import { getLang } from '../../i18n';
import type { TaskType } from '../storage';
import type { LedigeHonor, LedigeQuestion, LedigeSeat } from '../training/ledige';
import type { DropCard, SplitHonor, SplitQuestion, SplitSeat } from '../training/split';

const MONTHS_DA = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];
/** Splitprocenter: honnøren og modspilleren i niveau 4's spørgsmål. */
const DA_HONOR: Record<SplitHonor, string> = { E: 'esset', K: 'kongen', D: 'damen', B: 'knægten' };
const DA_SEAT: Record<SplitSeat, string> = { W: 'Vest', E: 'Øst' };
const EN_HONOR: Record<SplitHonor, string> = { E: 'ace', K: 'king', D: 'queen', B: 'jack' };
const EN_SEAT: Record<SplitSeat, string> = { W: 'West', E: 'East' };
/** Ledige pladser (SPEC-ledige-pladser.md): honnørernes bogstaver og farvesymbolerne ♠♥♦♣. */
const LP_LETTER_DA: Record<LedigeHonor, string> = { E: 'E', K: 'K', D: 'D', B: 'B' };
const LP_LETTER_EN: Record<LedigeHonor, string> = { E: 'A', K: 'K', D: 'Q', B: 'J' };
const LP_NAME_DA: Record<LedigeHonor, string> = { E: 'esset', K: 'kongen', D: 'damen', B: 'knægten' };
const LP_NAME_EN: Record<LedigeHonor, string> = { E: 'the ace', K: 'the king', D: 'the queen', B: 'the jack' };
const LP_SUIT = ['♠', '♥', '♦', '♣'];
const LP_SEAT_DA: Record<LedigeSeat, string> = { W: 'Vest', E: 'Øst' };
const LP_SEAT_EN: Record<LedigeSeat, string> = { W: 'West', E: 'East' };
const lpCards = (q: LedigeQuestion, letter: Record<LedigeHonor, string>) => q.honors.map((h) => `${LP_SUIT[q.suit]}${letter[h]}`);
const EN_HONOR_LETTER: Record<SplitHonor, string> = { E: 'A', K: 'K', D: 'Q', B: 'J' };
/** Splitprocenter, "I praksis": kortet under topkortene, der falder, når farven toppes. */
const DA_DROP: Record<DropCard, string> = { K: 'kongen', D: 'damen', B: 'knægten', '10': "10'eren" };
const EN_DROP: Record<DropCard, string> = { K: 'king', D: 'queen', B: 'jack', '10': 'ten' };
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Al ordlyd i farvebehandlingens brugerflade på dansk. Ret her uden at røre layoutet; EN nedenfor har samme form. */
const DA = {
  title: 'Farvebehandling',
  /** Analyse som selvstændigt modul (SPEC-analyse-modul.md). */
  analysisModule: 'Farvebehandling – Analyse',
  /** Guiden til Analyse (SPEC-analyse-modul.md, trin 3). */
  guide: {
    button: 'Guide',
    back: 'Tilbage til analysen',
    contents: 'Indhold',
    loading: 'Henter guiden …',
    failed: 'Guiden kunne ikke hentes. Den kan hentes, når du er på nettet igen.',
  },
  back: 'Tilbage til forsiden',
  backToTraining: 'Tilbage til Træning',
  loading: 'Indlæser farvebehandling …',
  loadFailed: 'Banken kunne ikke hentes. Den kan hentes, når du er på nettet igen.',
  tabs: { training: 'Træning', practice: 'Selvvalgt', analysis: 'Analyse' },

  problem: 'Problemet',
  lines: 'Linjerne',
  difference: 'Forskellen',
  details: 'Sidningerne',
  north: 'Nord · bordet',
  south: 'Syd · hånden',
  west: 'Vest',
  east: 'Øst',
  unknown: '?',
  /** Kompasset i bordets midte og de kort, modparten har. */
  compass: { N: 'N', W: 'V', E: 'Ø', S: 'S' },
  missing: (cards: string) => `${cards} mangler`,
  suit: '♠',
  goalLabel: 'Mål',
  goal: (n: number) => `${n} stik`,
  firstLead: (text: string) => `Første udspil: ${text}`,
  assumptions: 'a priori · ubegrænsede forbindelser · optimalt modspil',

  line: (letter: string) => `Linje ${letter}`,
  best: '✓ Bedste linje',
  equal: 'lige god',
  mixed: 'Chancen kræver, at du blander mellem to linjer.',
  mixedTable: (letters: string) =>
    `Linje ${letters} kræver blandet spil. Søjlerne og sidningstabellen viser kun én af spillemåderne; chancen på linjekortet er den rigtige.`,
  chanceOf: (goal: number) => `Chance for ${goal} stik`,

  reaches: 'målet nås',
  misses: 'målet nås ikke',
  hit: '✓',
  miss: '✕',
  legend: 'Hvert felt er en sidning; bredden er chancen.',
  disagree: (n: number, list: string, more: number) =>
    `Linjerne er uenige i ${n === 1 ? '1 sidning' : `${n} sidninger`}: ${list}${more ? ` og ${more} til` : ''}.`,
  agree: 'Linjerne giver samme resultat i alle sidninger.',
  decisive: 'De afgørende sidninger',
  /** Gennemsnittet på linjekortet (SPEC-analysevindue-layout.md, punkt 2). */
  average: (tricks: string) => `Flest stik i snit: ${tricks}`,
  /** Sidningstabellen (punkt 3). */
  chanceHeader: 'Chance',
  /** Mellemoverskrifternes navne (SPEC-notation-sidninger.md): fordelingen som 2–2 og Vests honnører som K. */
  groupCount: (west: number, east: number) => `${west}–${east}`,
  groupHonors: (honors: string) => honors || 'ingen honnører',
  /** Mellemoverskriften med gruppens samlede chance og antal sidninger, fx "2–2 · 40,70 % · 6 sidninger". */
  groupSummary: (name: string, chance: string, count: number) => `${name} · ${chance} · ${count === 1 ? '1 sidning' : `${count} sidninger`}`,
  /** Over de afgørende sidninger, ved mærket "afgør": "4 sidninger · 25,00 %". */
  decisiveSummary: (count: number, chance: string) => `${count === 1 ? '1 sidning' : `${count} sidninger`} · ${chance}`,
  /** Under rækkens samlede chance, når den samler flere sidninger: "3 × 6,78 %". */
  eachChance: (count: number, each: string) => `${count} × ${each}`,
  /** Antallet i Øst-cellen, når rækken samler flere sidninger: "x x (3)". */
  countSuffix: (text: string, count: number) => (count > 1 ? `${text} (${count})` : text),
  /** Rækkens knap for skærmlæsere. */
  layoutRow: (west: string, east: string, count: number, each: string, total: string) =>
    count > 1 ? `Vest ${west}, Øst ${east}, ${count} sidninger på hver ${each}, i alt ${total}` : `Vest ${west}, Øst ${east}, ${total}`,
  /** Mærket ved en sidning, hvor linjerne giver forskelligt resultat. */
  decides: 'afgør',
  groupBy: 'Gruppér',
  byDistribution: 'fordeling',
  byHonors: 'honnører',
  showAll: 'Vis alle sidninger',
  showFewer: 'Vis kun de afgørende',
  layout: (west: string, east: string) => `Vest ${west} – Øst ${east}`,
  fieldLabel: (west: string, east: string, chance: string, result: string) => `Vest ${west}, Øst ${east}: ${chance}, ${result}`,
  selected: 'Valgt sidning',

  result: 'Resultatet',
  bestChance: (goal: number, letter: string, chance: string) => `Bedste chance for ${goal} stik: ${chance} med linje ${letter}.`,
  resultBig: (chance: string, goal: number) => `${chance} for ${goal} stik`,
  bestWith: (letter: string) => `Bedste chance med linje ${letter}.`,
  pairs: (tricks: string, text: string) => `Bedst i parturnering: ${text} (${tricks} stik i gennemsnit).`,
  frequency: 'Hvor tit?',
  combination: (text: string) => `Kombinationen: ${text}.`,
  situation: (label: string, cards: number, text: string) => `${label} med ${cards} kort: ${text}.`,
  /** Situationen bag kombinationen, fx "Es og konge uden damen" eller "Uden esset". */
  situationLabel: (ours: readonly number[], theirs: readonly number[]) => {
    const some: Record<number, string> = { 14: 'es', 13: 'konge', 12: 'dame', 11: 'knægt' };
    const the: Record<number, string> = { 14: 'esset', 13: 'kongen', 12: 'damen', 11: 'knægten' };
    const names = ours.map((r) => some[r]);
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} og ${names[names.length - 1]}` : (names[0] ?? '');
    const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
    if (!theirs.length) return capital(list);
    return list ? `${capital(list)} uden ${the[theirs[0]]}` : `Uden ${the[theirs[0]]}`;
  },
  verified: 'Tallene stemmer med de klassiske farvebehandlinger.',
  unverified: 'Tallene afviger fra de klassiske farvebehandlinger; appen bruger sin egen beregning.',

  choose: 'Vælg kombination',
  changeCombination: 'Skift',
  closeChooser: 'Luk',
  bank: 'Banken',
  bankHelp: 'De klassiske farvebehandlinger, hyppigste først.',
  pageFilter: 'Modpartens honnørpoint',
  pageFilterShort: 'Modpartens hp',
  hp: (points: number) => (points === 0 ? 'ingen' : `${points} hp`),
  picker: 'Kortvælger',
  pickerHelp: 'Ét tryk på et kort giver det til bordet, to tryk til din hånd, og tre tryk fjerner det.',
  pickerCard: (card: string, owner: string) => `${card}: ${owner}`,
  owners: { none: 'ingen', N: 'bordet', S: 'din hånd' },
  clear: 'Ryd',
  notInBank: 'Kombinationen findes ikke i banken. Løseren kan regne den her på telefonen; det tager typisk sekunder, store kombinationer op til et par minutter.',
  solveCustom: 'Regn den ud',
  solving: (seconds: number) => `Regner … ${seconds} s`,
  stopSolving: 'Stop',
  solveFailed: (message: string) => `Beregningen mislykkedes: ${message}`,
  goalNotSolved: 'Målet er ikke regnet endnu.',
  computedInApp: 'Regnet i appen; der er ingen kilde at sammenligne med.',

  /** Panelet Situationen i Analyse (SPEC-analyse-situation.md). */
  situationPanel: {
    title: 'Situationen',
    standard: 'A priori · ubegrænsede forbindelser',
    open: 'Angiv situationen',
    close: 'Fold sammen',
    reset: 'Nulstil',
    known: 'Kendte kort i andre farver',
    maxHp: 'Maks. hp i farven',
    less: (field: string, seat: string) => `${field}, ${seat}: én mindre`,
    more: (field: string, seat: string) => `${field}, ${seat}: én mere`,
    known1: (seat: string, n: number) => `${seat} ${n} ${n === 1 ? 'kendt kort' : 'kendte kort'}`,
    knownBoth: (west: number, east: number) => `Vest ${west} og Øst ${east} kendte kort`,
    hp1: (seat: string, n: number) => `${seat} maks. ${n} hp`,
    hpBoth: (west: number, east: number) => `Vest maks. ${west} og Øst maks. ${east} hp`,
    // Forbindelserne (SPEC-forbindelser.md).
    connections: 'Forbindelser',
    hands: { N: 'Nord', S: 'Syd' } as Record<'N' | 'S', string>,
    unlimited: 'ubegrænset',
    entriesTo: (hand: string) => `Indgange til ${hand}`,
    entriesLess: (hand: string) => `Indgange til ${hand}: én mindre`,
    entriesMore: (hand: string) => `Indgange til ${hand}: én mere`,
    lead: 'Inde',
    leadChip: (hand: string) => `${hand} inde`,
    entries1: (hand: string, n: number) => `${hand} ${n} ${n === 1 ? 'indgang' : 'indgange'}`,
    unlimitedHand: (hand: string) => `${hand} ubegrænset`,
    connectionsText: (lead: string, north: string, south: string) => `${lead} inde, ${north} og ${south}`,
    apriori: 'a priori',
    unlimitedConnections: 'ubegrænsede forbindelser',
    assumptions: (situation: string, connections: string) => `${situation} · ${connections} · optimalt modspil`,
    excluded: (n: number) => (n === 1 ? '1 sidning er udelukket af situationen' : `${n} sidninger er udelukket af situationen`),
    pending: 'Chancerne regnes med situationen.',
    stopped: 'Beregningen blev stoppet, så chancerne med situationen er ikke regnet.',
    compute: 'Regn med situationen',
  },

  /** Valg af linjer i Analyse (SPEC-analyse-situation.md, leverancetrin 4). */
  lineChoice: {
    showAll: 'Vis alle udspil',
    showMain: 'Vis kun de vigtigste udspil',
    compare: 'Sammenlign',
    compareLine: (letter: string) => `Sammenlign linje ${letter}`,
    unique: (a: string, na: number, pa: string, b: string, nb: number, pb: string) =>
      `Linje ${a} vinder alene i ${na} ${na === 1 ? 'sidning' : 'sidninger'} (${pa}), linje ${b} i ${nb} (${pb})`,
  },

  /** Import over kortvælgeren i Analyse (SPEC-analyse-situation.md, leverancetrin 3). */
  importer: {
    label: 'Kombination eller spil',
    placeholder: 'EK65-B43, LIN eller BBO-adresse',
    button: 'Importér',
    choose: 'Kombinationerne i spillet',
    pairs: { NS: 'Nord–Syd', EW: 'Øst–Vest' } as Record<'NS' | 'EW', string>,
    choice: (label: string, pair: string) => `${label} (${pair})`,
    unusable: 'En af hænderne har ingen kort i farven, eller modparten har ingen.',
    seats: { N: 'Nord', S: 'Syd', E: 'Øst', W: 'Vest' } as Record<'N' | 'S' | 'E' | 'W', string>,
    errors: {
      empty: 'Feltet tager imod en kombination, fx EK65-B43, eller et spil fra BBO.',
      shortLink: 'Adressen er et kort link. Handviewerens lange adresse virker også; den står i adresselinjen, når spillet er åbnet dér.',
      unknownSymbol: (symbol: string) => `Tegnet "${symbol}" kan ikke læses. Kortene skrives som E K D B 10 9 … 2 eller A K Q J T 9 … 2.`,
      duplicate: (card: string) => `Kortet ${card} står to gange. Når det er rettet, kan teksten importeres.`,
      separator: 'Bordet og hånden skrives med en streg imellem, fx EK65-B43.',
      emptyHand: 'Både bordet og hånden skal have mindst ét kort.',
      noOpponents: 'Bordet og hånden har alle 13 kort, så modparten har ingen. Et kort skal fjernes.',
      handSize: (seat: string, n: number) => `${seat} har ${n} kort, men en hånd har 13. Hele spillet skal kopieres igen.`,
      noDeal: 'Teksten indeholder intet spil. Hele LIN-teksten med md|… virker, og det gør handviewerens lange adresse også.',
    },
  },

  ownLines: 'Dine linjer',
  addOwnLine: '+ Egen linje',
  ownLineTitle: (letter: string) => `Din linje ${letter}`,
  computeOwnLine: 'Regn',
  deleteOwnLine: 'Slet',
  ownLineNotComputed: 'Ikke regnet for dette mål endnu.',
  editorTitle: 'Egen linje',
  editorHelp: 'Linjen bygges trin for trin. Efter sidste trin spiller løseren videre optimalt.',
  editorStep: (n: number) => `Trin ${n}`,
  editorLeadFrom: (n: number) => `Trin ${n}: udspil fra`,
  editorLeadFromShort: 'Udspil fra',
  editorNorth: 'bordet',
  editorSouth: 'hånden',
  editorCardShort: 'Kort',
  editorThirdLowShort: '3. hånd, når 2. hånd lægger lavt',
  editorThirdHighShort: '3. hånd, når 2. hånd lægger en honnør',
  editorCard: (n: number) => `Trin ${n}: kort`,
  editorThirdLow: (n: number) => `Trin ${n}: 3. hånd, når 2. hånd lægger lavt`,
  editorThirdHigh: (n: number) => `Trin ${n}: 3. hånd, når 2. hånd lægger en honnør`,
  editorRemove: (n: number) => `Fjern trin ${n}`,
  editorAdd: '+ Trin',
  editorName: 'Navn (valgfrit)',
  editorSave: 'Gem og regn',
  editorLow: 'lille',
  editorHigh: 'højt',
  /** Linjeeditorens navn på en linje: "Lille fra hånden; 3. hånd lægger …". */
  editorStepText: (lead: string, hand: 'N' | 'S', third?: { play: string; else: string }, branches: { fallen: string[]; play: string; else: string }[] = []) =>
    `${lead.charAt(0).toUpperCase()}${lead.slice(1)} fra ${hand === 'N' ? 'bordet' : 'hånden'}${third ? `; 3. hånd lægger ${third.play}, men ${third.else}, hvis 2. hånd lægger en honnør` : ''}${branches
      .map((b) => `; er ${b.fallen.join(' og ')} faldet, lægger 3. hånd ${b.play}, men ${b.else}, hvis 2. hånd lægger en honnør`)
      .join('')}.`,
  editorCardName: (card: string) => (card === 'low' ? 'lille' : card === 'high' ? 'højt' : card),
  pickMore: 'Bordet og din hånd mangler kort.',
  bankEntry: (rank: number, holding: string, often: string) => `${rank}. ${holding} · ${often}`,

  // Træning
  streak: 'Streak',
  daysInRow: (n: number): string => (n === 1 ? 'dag i træk' : 'dage i træk'),
  xp: 'XP',
  today: 'I dag',
  todayPlan: (due: number, fresh: number) =>
    `${due === 1 ? '1 emne' : `${due} emner`} til repetition · ${fresh === 1 ? '1 ny kombination' : `${fresh} nye kombinationer`}`,
  doneToday: 'Dagens session er gennemført. Du kan tage en til.',
  ownTrack: 'Farvebehandling har sin egen streak og XP, adskilt fra fordelingssporet.',
  start: 'Start dagens session',
  palace: 'Paladset',
  data: 'Dine data',
  phases: { repetition: 'Repetition', niveau: 'Niveau', lynrunde: 'Lynrunde', status: 'Status' },
  sessionMeta: (xp: number, combo: number) => `${xp} XP${combo >= 2 ? ` · combo ${combo}` : ''}`,
  stop: 'Afbryd sessionen',

  // Opgaverne
  goalPrompt: (n: number) => `Mål: ${n} stik`,
  chooseLine: 'Vælg linjen',
  guessPrompt: (n: number) => `Hvor stor er chancen for ${n} stik?`,
  guessOptional: 'Gæt chancen (valgfrit)',
  intervals: ['under 25 %', '25–50 %', '50–75 %', '75–100 %'],
  answer: 'Svar',
  theLine: 'Linjen',
  pickBest: 'Hvilken linje er bedst?',
  newGoal: (before: number, now: number) => `Før var målet ${before} stik. Nu skal du have ${now} stik.`,
  findHole: 'Hvor taber linjen? Svaret er en af sidningerne.',
  whatNow: 'Hvad nu?',
  firstRound: 'Første runde',
  guessNow: (n: number) => `Hvor stor er chancen nu for ${n} stik?`,
  seats: { N: 'Nord', Ø: 'Øst', S: 'Syd', V: 'Vest' } as Record<string, string>,
  posteriorNote: 'Båndet viser kun de sidninger, der stadig er mulige, med deres chance efter første runde. Lagde en modspiller ét af to ligeværdige kort, tæller den sidning kun halvt (begrænset valg).',
  counting: 'Optællingen',
  countingHelp: 'Modspillerne har vist deres længder i de tre andre farver.',
  shown: (seat: string, suits: string, vacant: number) => `${seat}: ${suits} – ${vacant === 1 ? '1 ledig plads' : `${vacant} ledige pladser`}`,
  countingNote: 'Chancerne regnes med de ledige pladser.',
  suitSymbols: ['♠', '♥', '♦', '♣'],

  // Facit
  right: 'Rigtigt',
  half: 'Halvt rigtigt',
  wrong: 'Forkert',
  goodDecision: 'God beslutning.',
  halfDecision: 'Rigtig linje – chancen ligger i et andet interval.',
  betterLine: (letter: string) => `Linje ${letter} giver mere her.`,
  yourLine: (letter: string, ok: boolean) => `Du valgte linje ${letter} ${ok ? '✓' : '✕'}`,
  bestLine: (letter: string, chance: string) => `Bedst: linje ${letter} – ${chance}`,
  yourGuess: (interval: string, ok: boolean) => `Dit gæt: ${interval} ${ok ? '✓' : '✕'}`,
  noGuess: 'Intet gæt',
  chanceIs: (chance: string, interval: string) => `Chancen er ${chance}, altså ${interval}.`,
  holeIs: (layout: string) => `Linjen taber, når ${layout}.`,
  yourHole: (layout: string, ok: boolean) => `Dit valg: ${layout} ${ok ? '✓' : '✕'}`,
  gained: (xp: number, combo: number) => `+${xp} XP${combo >= 2 ? ` · ${combo} rigtige i træk` : ''}`,
  yourChoice: 'dit valg',
  why: 'Hvorfor →',
  back2: '← Facit',
  next: 'Næste opgave',
  memory: 'Huskeregel',
  image: 'Billede',
  room: (name: string, station: number | null) => (station ? `Rum: ${name} · station ${station}` : `Rum: ${name}`),
  scene: 'Din scene',
  allLayouts: 'Alle sidninger',

  // Ledige pladser (SPEC-ledige-pladser.md)
  ledigeShown: 'Det, Vest og Øst har vist',
  ledigeShownColumn: 'Viste',
  ledigeVacantColumn: 'Ledige',
  ledigeOneColumn: 'Ét kort',
  ledigeBothColumn: 'Begge',
  ledigeHand: 'Hånd',
  ledigeSeat: (s: LedigeSeat) => LP_SEAT_DA[s],
  ledigeOneEach: 'En hos hver',
  ledigeFacitTitle: 'Ledige pladser',
  ledigeNote: (q: LedigeQuestion) => {
    const missing = q.honors.length ? ` og mangler ${q.honors.map((h) => LP_NAME_DA[h]).join(' og ')}` : '';
    return `Du og makker har ${13 - q.n} ${LP_SUIT[q.suit]}${missing}. Uden anden viden end længderne.`;
  },
  ledigeQuestion: (q: LedigeQuestion) => {
    const cards = lpCards(q, LP_LETTER_DA);
    switch (q.level) {
      case 1:
        return `Hvor mange ledige pladser har ${LP_SEAT_DA[q.seat]} i ${LP_SUIT[q.suit]}?`;
      case 2:
        return `Hvem har oftest ${cards[0]}?`;
      case 3:
        return `Hvor ofte sidder ${cards[0]} hos ${LP_SEAT_DA[q.seat]}?`;
      case 4:
        return `Hvor ofte sidder både ${cards[0]} og ${cards[1]} hos ${LP_SEAT_DA[q.seat]}?`;
    }
  },
  ledigeSide: { W: 'Vest', E: 'Øst', lige: 'Lige ofte' },
  /** Facit: svaret i en sætning; `chance` er med én decimal. */
  ledigeAnswer: (q: LedigeQuestion, chance: string) => {
    const mine = q.seat === 'W' ? q.vacant.west : q.vacant.east;
    switch (q.level) {
      case 1:
        return `${LP_SEAT_DA[q.seat]} har ${mine} ledige pladser: 13 minus de viste kort.`;
      case 2:
        return q.vacant.west === q.vacant.east
          ? `Vest og Øst har ${q.vacant.west} ledige pladser hver.`
          : `${q.vacant.west > q.vacant.east ? 'Vest' : 'Øst'} har flest ledige pladser (${Math.max(q.vacant.west, q.vacant.east)} af ${q.n}): ${chance}.`;
      case 3:
        return `${LP_SEAT_DA[q.seat]} har ${mine} af de ${q.n} ledige pladser: ${mine}/${q.n} = ${chance}.`;
      case 4:
        return `Begge hos ${LP_SEAT_DA[q.seat]}: ${mine}/${q.n} · ${mine - 1}/${q.n - 1} = ${chance}.`;
    }
  },
  ledigeChoice: (choice: string, ok: boolean) => `Dit valg: ${choice} ${ok ? '✓' : '✕'}`,
  ledigeWhy: 'Forklaring',
  ledigeRule: 'Antal ledige pladser delt med alle ledige pladser.',
  ledigeEqual: (v: number) => `Ingen side er bedre: begge har ${v} ledige pladser, så kortet sidder lige ofte hos begge. Her må melding og udspil afgøre.`,
  ledigeAtTable: (q: LedigeQuestion) => `Kortet sidder oftest hos ${q.vacant.west > q.vacant.east ? 'Vest' : 'Øst'}, så en knibning går mod ${q.vacant.west > q.vacant.east ? 'Vest' : 'Øst'}.`,
  ledigePrior: 'Uden optælling var chancen 50 %.',
  ledigePracticeStart: 'Ledige pladser · fire niveauer',
  ledigeChoose: 'Vælg niveau',
  ledigeChooseText: 'En session med fire opgaver af ét niveau.',
  ledigeLevelButton: (n: number) => `Niveau ${n}`,
  ledigeMixed: 'Blandet',
  ledigeLevels: '1 Tæl pladserne · 2 Hvem har den? · 3 Hvor ofte? · 4 To kort',
  ledigeTaskOf: (i: number) => `Opgave ${i} af 4`,

  // Splitprocenter (SPEC-splitprocenter.md)
  splitQuestion: (q: SplitQuestion) => {
    switch (q.level) {
      case 1:
        return `Modparten har ${q.n} kort i farven. Hvor ofte sidder de ${q.splits[0]}?`;
      case 2:
        return `Hvilken sidning er den hyppigste med ${q.n} kort ude?`;
      case 3:
        return `Hvor ofte sidder ${q.n} kort ${q.splits[0]} eller ${q.splits[1]}?`;
      case 4:
        return `Modparten har ${q.n} kort i farven. Hvor ofte sidder ${DA_HONOR[q.honor!]} alene hos ${DA_SEAT[q.seat!]}?`;
    }
  },
  /** Det rigtige svar i facit; `top` er den hyppigste sidning (niveau 2). */
  splitAnswer: (q: SplitQuestion, top: string, chance: string) => {
    switch (q.level) {
      case 1:
        return `${q.splits[0]} med ${q.n} kort ude: ${chance}.`;
      case 2:
        return `Den hyppigste med ${q.n} kort ude er ${top}: ${chance}.`;
      case 3:
        return `${q.splits[0]} eller ${q.splits[1]} med ${q.n} kort ude: ${chance}.`;
      case 4: {
        const honor = DA_HONOR[q.honor!];
        return `${honor[0].toUpperCase()}${honor.slice(1)} alene hos ${DA_SEAT[q.seat!]} med ${q.n} kort ude: ${chance}.`;
      }
    }
  },
  splitChoice: (choice: string, ok: boolean) => `Dit valg: ${choice} ${ok ? '✓' : '✕'}`,
  splitRowsTitle: (n: number) => `Sidningerne med ${n} kort ude`,
  splitColumn: 'Sidning',
  splitChanceColumn: 'Chance',
  splitWhy: 'Forklaring',
  splitRule: 'Et ulige antal deler sig oftest så jævnt som muligt (3-2, 4-3). Et lige antal deler sig oftest ujævnt (4-2, 5-3), undtagen 2 kort.',
  /** Niveau 4: sidningen (n−1)-1 delt på de n kort, der kan sidde alene, og på begge hænder; med 2 kort ude 1-1 delt på 2. */
  splitSingleton: (q: SplitQuestion, split: string, chance: string) =>
    q.n === 2
      ? `Sidningen 1-1 er ${split}, og ${DA_HONOR[q.honor!]} sidder hos ${DA_SEAT[q.seat!]} i halvdelen: ${split} / 2 = ${chance}.`
      : `Sidningen ${q.splits[0]} er ${split}. Det single kort kan være hvert af de ${q.n} kort, og det kan sidde hos Vest eller Øst: ${split} / ${2 * q.n} = ${chance}.`,
  splitInPractice: 'I praksis',
  /**
   * Hvad tallet betyder: med topkortene falder kortet lige under dem, når den, der har det, har højst så mange kort,
   * som der er topkort, fx damen ved 2-2 eller single dame (Franks rettelse 21. nov. 2026; før "går den" med den
   * jævneste sidning).
   */
  splitMeaning: (n: number, honors: readonly SplitHonor[], card: DropCard, chance: string) =>
    `Med ${n} kort ude og ${honors.join(' ')}: toppes farven, falder ${DA_DROP[card]} i ${chance}.`,

  // Spil den selv
  playTitle: 'Spil den selv',
  playTrick: 'Stikket',
  playButton: 'Spil den selv ▶',
  // Forbindelserne i Spil den selv (SPEC-forbindelser.md).
  playNoLead: 'Ingen hånd er inde',
  playStranded: 'Ingen hånd med kort kan nås, så resten af kortene kan ikke hjemtages.',
  playLeadPrompt: 'Udspillet kan komme fra bordet eller hånden.',
  playThirdPrompt: (hand: string) => `${hand === 'bordet' ? 'Bordet' : 'Hånden'} er i turen.`,
  // Antallet af kort under "♠ ?" i Spil den selv (SPEC-forside-bred.md, Afklaret 22).
  playCount: (n: number) => (n === 1 ? '1 kort' : `${n} kort`),
  playScore: (won: number, goal: number) => `Dine stik: ${won} · mål ${goal}`,
  playTrickWon: (n: number, seat: string) => `Stik ${n}: ${seat} vandt.`,
  playResult: (won: number, goal: number, made: boolean) =>
    made ? `${won} stik – målet på ${goal} er nået` : `${won} stik – målet var ${goal}`,
  playGoodMade: 'God beslutning – og målet blev nået.',
  playGoodUnlucky: 'God beslutning – sidningen var imod dig.',
  playLuckyMade: 'Målet blev nået, men en anden linje giver mere.',
  playFollowed: 'Du fulgte en af de bedste linjer ✓',
  playNotFollowed: 'Du fulgte ikke en af de bedste linjer ✕',
  playLayoutNote: 'Fordelingen, du spillede mod, lyser op i båndet.',
  playAgain: 'Ny fordeling',
  close: 'Luk',

  // Introduktion
  newCombination: 'Ny kombination',
  goalsText: (goals: readonly number[]) => `Mål: ${goals.map((g) => `${g} stik`).join(' og ')}`,
  newStation: (name: string, station: number) => `Rum: ${name} · ny station ${station}`,
  tryIt: 'Prøv den',

  // Status
  sessionDone: 'Dagens session er færdig',
  sessionScore: (correct: string, total: number) => `${correct} af ${total} rigtige`,
  sessionXp: (xp: number) => `+${xp} XP i dag`,
  tomorrow: (n: number) => `I morgen: ${n === 1 ? '1 emne' : `${n} emner`} til repetition.`,
  toHome: 'Færdig',

  // Selvvalgt
  practiceTitle: 'Vælg selv',
  practiceHelp: 'Her øver du det, du vil. Svarene logges, men ændrer ikke dagsplanen. Facit vises, når du har valgt linje.',
  filters: { technique: 'Teknik', cards: 'Antal kort', missing: 'Manglende honnører', goal: 'Mål' },
  all: 'Alle',
  option: (label: string, count: number) => `${label} (${count})`,
  cardsOption: (n: number) => `${n} kort`,
  goalOption: (n: number) => `${n} stik`,
  noHonors: 'ingen',
  startPractice: (n: number) => `Start · ${n === 1 ? '1 kombination' : `${n} kombinationer`}`,
  changeFilter: 'Skift filter',
  practiceTypes: 'Opgavetyper',
  splitStart: (n: number) => `Splitprocenter · ${n} sidninger`,

  // Paladset
  palaceHelp: 'Hvert rum er en teknik, og stationerne er kombinationerne i den rækkefølge, du har mødt dem.',
  closedRooms: 'Lukkede rum',
  closedHelp: 'Et rum åbner, når dets første kombination dukker op i Træning.',
  edit: 'Ret',
  save: 'Gem',
  cancel: 'Annullér',
  standard: 'standard',
  own: 'dit eget',
  resetHint: 'Tom tekst giver standarden tilbage.',
  noScene: 'Ingen scene endnu.',
  editLabel: (what: string) => `Ret ${what.toLowerCase()}`,

  // Klubaften
  club: 'Klubaften',
  clubIntro: 'En klubaften er 25 spil. Felterne er de 100 kombinationer, du oftest møder, i rangorden.',
  clubGrid: 'De 100 hyppigste kombinationer',
  clubCell: (rank: number, holding: string, often: string) => `${rank}. ${holding}: ${often}`,
  clubHint: 'Et tryk på et felt viser kombinationen og hyppigheden.',
  clubName: (rank: number, holding: string) => `${rank}. ${holding}`,
  clubOften: (often: string, deals: string) => `${often} (1 ud af ${deals} spil)`,
  clubTechnique: (name: string, count: number) => `${name}: ${count} af de 100 kombinationer`,
  clubChip: (name: string, count: number) => `${name} × ${count}`,
  clubCards: (cards: readonly (readonly [number, number])[]) => `Kort i farven: ${cards.map(([n, c]) => `${n} kort ${c}`).join(' · ')}.`,
  clubList: 'Hyppighed',
  clubListFor: (name: string) => `Hyppighed · ${name}`,
  openInAnalysis: 'Åbn i Analyse',

  // Hold eller par
  formsHelp: 'I holdkamp gælder det om at nå målet, i parturnering om flest stik i gennemsnit. Hvilken linje spiller du hvor?',
  formName: (form: 'hold' | 'par', goal: number) => (form === 'hold' ? `Holdkamp, ${goal} stik` : 'Parturnering, flest stik'),
  lineName: (letter: string) => `Linje ${letter}`,
  yourForm: (form: string, chosen: string, right: string, ok: boolean) =>
    `${form}: du valgte linje ${chosen} ${ok ? '✓' : `✗ – linje ${right} er bedst`}`,
  formsTitle: 'Holdkamp og parturnering',
  formsLine: 'Linje',
  formsChance: (goal: number) => `${goal} stik`,
  formsTricks: 'Stik i gennemsnit',
  safetyCost: (letter: string, goal: number, gain: string, cost: string) =>
    `Linje ${letter} er sikkerhedsspillet: den giver ${goal} stik ${gain} procentpoint oftere, men koster ${cost} stik i gennemsnit.`,

  // Statistik
  stats: 'Statistik',
  statsHelp: 'Træfsikkerhed i Træning og Selvvalgt. Lynrunden tæller ikke med, og et halvt rigtigt svar tæller som et halvt.',
  statsEmpty: 'Ingen svar endnu. Statistikken tæller dine svar i Træning og Selvvalgt.',
  statsWeakest: (name: string, pct: string, n: number) => `Dit svageste punkt: ${name} med ${pct} rigtige af ${n} svar.`,
  statsPractice: 'Øv i Selvvalgt',
  statsPracticeOne: (name: string) => `Øv ${name.toLowerCase()} i Selvvalgt`,
  statsTechniques: 'Teknik',
  statsTasks: 'Opgavetype',
  statsAll: (pct: string, n: number) => `${pct} af ${n === 1 ? '1 svar' : `${n} svar`}`,
  statsNone: 'Ingen svar',
  statsRecent: (pct: string, n: number) => (n ? `Seneste 30 dage: ${pct} af ${n}` : 'Seneste 30 dage: ingen svar'),
  statsFew: (min: number) => `For få svar til at vurdere (mindst ${min}).`,
  taskNames: {
    'vælg-linjen': 'Vælg linjen',
    chancen: 'Hvor stor er chancen?',
    'linje-mod-linje': 'Linje mod linje',
    'nyt-mål': 'Samme farve, nyt mål',
    'hvad-nu': 'Hvad nu?',
    'find-hullet': 'Find hullet',
    'spil-selv': 'Spil den selv',
    optælling: 'Med optælling',
    'hold-eller-par': 'Hold eller par',
    splitprocenter: 'Splitprocenter',
    'ledige-pladser': 'Ledige pladser',
  } as Record<TaskType, string>,
  practiceSuggestion: (name: string, pct: string, n: number) => `Forslag: ${name} er dit svageste punkt med ${pct} rigtige af ${n} svar.`,
  practiceSuggestionPick: (name: string) => `Vælg ${name.toLowerCase()}`,

  // Dine data
  /** En dag som "4. oktober 2026". */
  dateText: (day: string) => {
    const [y, m, d] = day.split('-').map(Number);
    return `${d}. ${MONTHS_DA[m - 1]} ${y}`;
  },
  newPerDay: 'Nye kombinationer om dagen',
  newPerDayLess: 'Færre nye kombinationer om dagen',
  newPerDayMore: 'Flere nye kombinationer om dagen',
  persistTitle: 'Fast lagring',
  persistFast: 'Fast lagring: ja. Browseren rydder ikke dine data af sig selv.',
  persistTemporary: 'Fast lagring: nej. Browseren kan rydde dine data, fx hvis telefonen mangler plads. En jævnlig eksport sikrer dem.',
  persistUnknown: 'Browseren oplyser ikke, om dine data gemmes fast. En jævnlig eksport sikrer dem.',
  persistAsk: 'Bed om fast lagring',
  lastExport: (date: string) => `Seneste eksport: ${date}.`,
  neverExported: 'Du har ikke eksporteret dine data endnu.',
  exportReminder: 'Det er over en måned siden, du sidst gemte en kopi af dine data. En kopi beskytter dem, hvis browseren rydder op.',
  exportNow: 'Eksportér nu',
  dataHelp: 'Farvebehandling gemmer alt i din browser under sin egen nøgle. Fordelingssporets data røres ikke.',
  exportData: 'Eksportér',
  importData: 'Importér',
  importFile: 'Vælg fil',
  importSummary: (xp: number, items: number, sessions: number, streak: number) =>
    `Filen har ${xp} XP, ${items} emner, ${sessions} sessioner og en streak på ${streak}.`,
  replace: 'Erstat mine data',
  imported: 'Dine data er importeret.',
  exported: 'Filen er gemt.',
  saveFailed: 'Dine data kunne ikke gemmes i browseren.',
  /** Importens fejlbeskeder fra storage.ts (på dansk); på engelsk oversættes de. */
  importError: (message: string) => message,

  // ⓘ: hjælp ved elementerne
  help: {
    // Én ⓘ pr. kort (SPEC-design-som-forsiden.md, Del 3): fed overskrift pr. emne og højst to sætninger.
    chooseList: [
      { id: 'bank', title: 'Banken', text: 'De klassiske farvebehandlinger, hyppigste først, som kan filtreres efter modpartens honnørpoint, med inspiration fra Suit Combinations in Bridge (Jethalal M. Shah). Alle chancer er regnet i appen.' },
      { id: 'picker', title: 'Kortvælgeren', text: 'Her bygger du selv kombinationen: ét tryk på et kort giver det til bordet, to tryk til din hånd, og tre tryk fjerner det. Findes kombinationen ikke i banken, kan løseren regne den på telefonen.' },
      { id: 'importer', title: 'Kombination eller spil', text: "Feltet tager imod en kombination som bordet-hånden (EK65-B43 eller AK65-J43), en LIN-tekst eller adressen fra BBO's handviewer, og fra et spil vælger du en af de 8 kombinationer: hver farve for Nord–Syd og Øst–Vest, hvor den første hånd bliver bordet. Kun teksten læses, appen henter intet fra nettet, og situationen sætter du selv." },
    ],
    problemList: [
      { id: 'goal', title: 'Mål', text: 'Målet er det antal stik, du skal have. Den bedste linje kan skifte med målet; det er kernen i sikkerhedsspil.' },
      { id: 'situation', title: 'Situationen', text: 'Det, du ved fra meldingerne og spillet ved bordet, gør chancerne betingede: procenten er chancen givet situationen, og sidninger, situationen udelukker, står ikke i båndet og tabellen. Bankens tal er a priori, så løseren regner her i appen; det kan tage et stykke tid, og du kan stoppe den.' },
      { id: 'known', title: 'Kendte kort i andre farver', text: 'Hvor mange kort Vest og Øst har vist i de andre farver; de ledige pladser er 13 minus de kendte kort og skal tilsammen kunne rumme farvens manglende kort. En knap er grået ud, når den ville gøre situationen umulig.' },
      { id: 'maxHp', title: 'Maks. hp i farven', text: 'De fleste honnørpoint i farven (E 4, K 3, D 2, B 1), Vest eller Øst kan have, fx efter et pas; grænserne skal tilsammen give plads til modpartens honnører. En knap er grået ud, når den ville gøre situationen umulig.' },
      { id: 'connections', title: 'Forbindelser', text: 'Sikre indgange til bordet (Nord) og hånden (Syd) i de andre farver; "Ubegrænset" står over 5 og er som i banken. Et udspil fra hånden, der er inde, er gratis, og et udspil fra den anden hånd bruger en indgang; vinder modspillet et stik, er ingen hånd inde, og næste udspil bruger en indgang.' },
      { id: 'lead', title: 'Inde', text: 'Hånden, der spiller ud til første stik i farven; feltet vises kun, når en hånd har begrænsede indgange. Vinder du et stik, er hånden med det vindende kort inde.' },
    ],
    linesList: [
      { id: 'lines', title: 'Linjerne', text: 'Linjerne står med nummererede trin; "✓ Bedste linje" markerer den bedste, og linjer inden for 0,5 procentpoint er lige gode. Tallene forudsætter optimalt modspil og ubegrænsede forbindelser.' },
      { id: 'allLeads', title: 'Vis alle udspil', text: 'Alle første udspil i løserens resultat, også dem langt under den bedste og dem med 0 %. Hvert udspil vises med sin bedste fortsættelse.' },
      { id: 'compare', title: 'Sammenlign', text: 'Med præcis to linjer krydset af viser båndet og tabellen kun de to, "afgør" gælder dem, og over tabellen står, i hvor mange sidninger hver linje vinder alene. Ellers sammenlignes de viste linjer.' },
      { id: 'ownLines', title: 'Dine linjer', text: 'Din egen linje bygges trin for trin, og dens chance står ved siden af løserens. Efter sidste trin spiller løseren videre optimalt.' },
      { id: 'average', title: 'Flest stik i snit', text: 'Gennemsnittet over alle sidninger, vægtet efter chance. Det er det tal, der tæller i parturnering.' },
      { id: 'result', title: 'Resultatet', text: 'Bedste chance for målet, bedste linje i parturnering (flest stik i gennemsnit) og hvor tit kombinationen og situationen bag den forekommer.' },
    ],
    layoutsList: [
      { id: 'layouts', title: 'Sidningerne', text: 'Alle sidninger af modpartens kort med chance og resultat for hver linje. Sidningerne kan grupperes efter fordeling (Vests antal kort) eller efter honnørernes placering.' },
      { id: 'decides', title: 'afgør', text: 'Linjerne giver forskelligt resultat i denne sidning.' },
      { id: 'chance', title: 'Chance', text: 'Rækken samler sidninger, der kun adskiller sig i små kort (x). Tallet i parentes er antallet af sidninger; under chancen står chancen for hver af dem.' },
    ],
    playList: [
      { id: 'play', title: 'Spil den selv', text: 'Du spiller ud fra bordet eller hånden og lægger 3. håndens kort, og modspillet lægger efter normalt modspil. Bagefter lyser fordelingen op i båndet, og du ser, om du fulgte en af de bedste linjer.' },
      { id: 'average', title: 'Flest stik i snit', text: 'Gennemsnittet over alle sidninger, vægtet efter chance. Det er det tal, der tæller i parturnering.' },
      { id: 'connections', title: 'Forbindelser i spillet', text: 'Et udspil fra hånden, der er inde, er gratis, og et udspil fra den anden hånd bruger en indgang, som tælles ned. Vinder modspillet et stik, er ingen hånd inde, og knapperne er grået ud, når hånden ikke kan nås.' },
    ],
    // Fanerne som tre emner i titlens ⓘ, ét pr. fane (../SPEC-navigation-og-layout.md, del 4, rådgiverens svar 3).
    tabs: {
      training: 'Din daglige session på ca. 5 minutter med nye kombinationer og repetition.',
      practice: 'Du vælger selv, hvad du vil øve, uden at dagsplanen ændres.',
      analysis: 'Enhver kombination kan slås op med linjerne, chancerne og sidningerne.',
    },
    today: 'Repetition er emner (kombination × mål), som Leitner-systemet har sat til i dag. Nye kombinationer kommer i hyppighedsorden, højst så mange om dagen, som du har valgt under Dine data (standard 2), og øves straks i hvert mål; før du har mødt 4, kommer der flere samme dag.',
    start: 'Sessionen: repetition (ca. 60 s), niveau med nye kombinationer og de senest introducerede, lynrunde med linje mod linje (60 s) og status. Dagen tæller i farvebehandlings egen streak.',
    palace: 'Hvert rum er en teknik med en huskeregel og et billede; stationerne er kombinationerne i den rækkefølge, du har mødt dem. Du kan skrive din egen huskeregel, dit eget billede og en scene til hver station.',
    club: 'De 100 kombinationer, du oftest møder, som 10 × 10 felter med hyppighed pr. klubaften. Et tryk på et felt viser detaljerne; tekniknapperne fremhæver deres felter, og listen nedenunder har hyppigheden for alle.',
    stats: 'Træfsikkerhed pr. teknik og opgavetype, svageste først, for alle svar og de seneste 30 dage. Dit svageste punkt kan øves direkte i Selvvalgt.',
    data: 'Eksport og import af farvebehandlings data, antallet af nye kombinationer om dagen, fast lagring og hvornår du sidst eksporterede. Fordelingssporet har sin egen eksport under Indstillinger.',
    newPerDay: 'Så mange nye kombinationer kommer der højst om dagen (1–10). Før du har mødt 4, kommer der flere samme dag, når dagens nye er øvet i alle mål.',
    practice: 'Filtrene afgrænser opgaverne; tallet i parentes er antallet af kombinationer, og valg med 0 er grået ud. Start giver opgaver af blandede typer. Svarene logges til statistikken, men ændrer ikke dagsplanen.',
    band: 'Sandsynlighedsbåndet har én vandret søjle pr. linje, delt i sidninger efter deres chance. Mørkt felt med ✓: målet nås; lyst felt med ✕: målet nås ikke. Et tryk på et felt viser sidningen ved bordet.',
    tasks: {
      'vælg-linjen': 'Opgaven er at finde den linje, der giver størst chance for målet, og gætte chancen. Rigtig linje og rigtigt interval giver fuld score, rigtig linje og forkert interval halv.',
      chancen: 'Linjen er givet, og chancen for målet skal gættes. Grænsen hører til intervallet over: 50,0 % er 50–75 %.',
      'linje-mod-linje': 'Opgaven er at finde den bedste af to linjer. Lynrunden bruger denne opgave.',
      'nyt-mål': 'Samme kombination, nyt mål: skifter den bedste linje med målet? Det er indgangen til sikkerhedsspil.',
      'hvad-nu': 'Første runde er spillet, og et kort er faldet. Opgaven er at finde den bedste fortsættelse og gætte chancen nu. Faldt en honnør, kan begrænset valg være nøglen.',
      'find-hullet': 'Linjen er givet, og svaret er den sidning (fordelingen af modpartens kort), hvor den taber.',
      'spil-selv': 'Farven spilles kort for kort mod normalt modspil. Du bedømmes på beslutningen, ikke på resultatet: fulgte du en af de bedste linjer?',
      optælling: 'Modspillernes længder i de tre andre farver er kendt. Den med flest ledige pladser har oftest et bestemt kort, så chancerne ændrer sig.',
      'hold-eller-par': 'Opgaven er at finde linjen til holdkamp (målet nås) og linjen til parturnering (flest stik i gennemsnit). Begge skal være rigtige.',
      splitprocenter: 'Hvor ofte sidder modpartens kort i farven på en bestemt måde? Chancerne er a priori med 13 ledige pladser hos hver modspiller, og de hyppigste er grundlaget for at vælge mellem at toppe farven og en knibning.',
      'ledige-pladser': 'Vest og Øst har vist, hvor mange kort de har i de tre andre farver. Det, de ikke har vist, er ledige pladser, og et bestemt kort sidder oftest hos den, der har flest.',
    } as Record<TaskType, string>,
    ledigePractice: 'Fire niveauer: antal ledige pladser, hvem der oftest har kortet, chancen for ét kort og chancen for to kort. Svarene logges til statistikken, men ændrer ikke dagsplanen, og en session består af fire opgaver af det niveau, du vælger.',
    splitPractice: 'Spørgsmål om sidningerne med 2–8 kort ude på fire niveauer: chancen for én sidning, den hyppigste sidning, to sidninger lagt sammen og en bestemt honnør alene. Filtrene gælder ikke her, og svarene logges til statistikken, men ændrer ikke dagsplanen.',
  },
};

type Texts = typeof DA;

/** Al ordlyd på engelsk, i samme form som DA. */
const EN: Texts = {
  title: 'Suit combinations',
  analysisModule: 'Suit combinations – Analysis',
  guide: {
    button: 'Guide',
    back: 'Back to the analysis',
    contents: 'Contents',
    loading: 'Loading the guide …',
    failed: 'The guide could not be loaded. It can be loaded when you are online again.',
  },
  back: 'Back to the front page',
  backToTraining: 'Back to Training',
  loading: 'Loading suit combinations …',
  loadFailed: 'The bank could not be loaded. It can be loaded when you are online again.',
  tabs: { training: 'Training', practice: 'Free practice', analysis: 'Analysis' },

  problem: 'The problem',
  lines: 'The lines',
  difference: 'The difference',
  details: 'The layouts',
  north: 'North · dummy',
  south: 'South · hand',
  west: 'West',
  east: 'East',
  unknown: '?',
  compass: { N: 'N', W: 'W', E: 'E', S: 'S' },
  missing: (cards: string) => `${cards} missing`,
  suit: '♠',
  goalLabel: 'Goal',
  goal: (n: number) => `${n} ${n === 1 ? 'trick' : 'tricks'}`,
  firstLead: (text: string) => `First lead: ${text}`,
  assumptions: 'a priori · unlimited entries · best defence',

  line: (letter: string) => `Line ${letter}`,
  best: '✓ Best line',
  equal: 'equally good',
  mixed: 'The chance requires you to mix between two lines.',
  mixedTable: (letters: string) =>
    `Line ${letters} requires mixed play. The bars and the layout table show only one way of playing; the chance on the line card is the right one.`,
  chanceOf: (goal: number) => `Chance of ${goal} ${goal === 1 ? 'trick' : 'tricks'}`,

  reaches: 'goal made',
  misses: 'goal not made',
  hit: '✓',
  miss: '✕',
  legend: 'Each field is a layout; the width is its chance.',
  disagree: (n: number, list: string, more: number) =>
    `The lines disagree in ${n === 1 ? '1 layout' : `${n} layouts`}: ${list}${more ? ` and ${more} more` : ''}.`,
  agree: 'The lines give the same result in every layout.',
  decisive: 'The decisive layouts',
  average: (tricks: string) => `Avg. tricks: ${tricks}`,
  chanceHeader: 'Chance',
  groupCount: (west: number, east: number) => `${west}–${east}`,
  groupHonors: (honors: string) => honors || 'no honours',
  groupSummary: (name: string, chance: string, count: number) => `${name} · ${chance} · ${count === 1 ? '1 layout' : `${count} layouts`}`,
  decisiveSummary: (count: number, chance: string) => `${count === 1 ? '1 layout' : `${count} layouts`} · ${chance}`,
  eachChance: (count: number, each: string) => `${count} × ${each}`,
  countSuffix: (text: string, count: number) => (count > 1 ? `${text} (${count})` : text),
  layoutRow: (west: string, east: string, count: number, each: string, total: string) =>
    count > 1 ? `West ${west}, East ${east}, ${count} layouts at ${each} each, ${total} in all` : `West ${west}, East ${east}, ${total}`,
  decides: 'decides',
  groupBy: 'Group',
  byDistribution: 'distribution',
  byHonors: 'honours',
  showAll: 'Show all layouts',
  showFewer: 'Show only the decisive ones',
  layout: (west: string, east: string) => `West ${west} – East ${east}`,
  fieldLabel: (west: string, east: string, chance: string, result: string) => `West ${west}, East ${east}: ${chance}, ${result}`,
  selected: 'Chosen layout',

  result: 'The result',
  bestChance: (goal: number, letter: string, chance: string) => `Best chance of ${goal} ${goal === 1 ? 'trick' : 'tricks'}: ${chance} with line ${letter}.`,
  resultBig: (chance: string, goal: number) => `${chance} for ${goal} ${goal === 1 ? 'trick' : 'tricks'}`,
  bestWith: (letter: string) => `Best chance with line ${letter}.`,
  pairs: (tricks: string, text: string) => `Best at pairs: ${text} (${tricks} tricks on average).`,
  frequency: 'How often?',
  combination: (text: string) => `The combination: ${text}.`,
  situation: (label: string, cards: number, text: string) => `${label} with ${cards} cards: ${text}.`,
  situationLabel: (ours: readonly number[], theirs: readonly number[]) => {
    const some: Record<number, string> = { 14: 'ace', 13: 'king', 12: 'queen', 11: 'jack' };
    const the: Record<number, string> = { 14: 'the ace', 13: 'the king', 12: 'the queen', 11: 'the jack' };
    const names = ours.map((r) => some[r]);
    const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : (names[0] ?? '');
    const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
    if (!theirs.length) return capital(list);
    return list ? `${capital(list)} without ${the[theirs[0]]}` : `Without ${the[theirs[0]]}`;
  },
  verified: 'The figures agree with the classic suit combinations.',
  unverified: 'The figures differ from the classic suit combinations; the app uses its own calculation.',

  choose: 'Choose a combination',
  changeCombination: 'Change',
  closeChooser: 'Close',
  bank: 'The bank',
  bankHelp: 'The classic suit combinations, most frequent first.',
  pageFilter: "Opponents' high-card points",
  pageFilterShort: "Opponents' HCP",
  hp: (points: number) => (points === 0 ? 'none' : `${points} HCP`),
  picker: 'Card picker',
  pickerHelp: 'One tap on a card gives it to dummy, two taps to your hand, and three taps remove it.',
  pickerCard: (card: string, owner: string) => `${card}: ${owner}`,
  owners: { none: 'none', N: 'dummy', S: 'your hand' },
  clear: 'Clear',
  notInBank: 'The combination is not in the bank. The solver can work it out here on your phone; it usually takes seconds, large combinations up to a couple of minutes.',
  solveCustom: 'Work it out',
  solving: (seconds: number) => `Working … ${seconds} s`,
  stopSolving: 'Stop',
  solveFailed: (message: string) => `The calculation failed: ${message}`,
  goalNotSolved: 'This goal has not been worked out yet.',
  computedInApp: 'Worked out in the app; there is no source to compare with.',

  situationPanel: {
    title: 'The situation',
    standard: 'A priori · unlimited entries',
    open: 'Set the situation',
    close: 'Collapse',
    reset: 'Reset',
    known: 'Known cards in other suits',
    maxHp: 'Max. HCP in the suit',
    less: (field: string, seat: string) => `${field}, ${seat}: one less`,
    more: (field: string, seat: string) => `${field}, ${seat}: one more`,
    known1: (seat: string, n: number) => `${seat} ${n} known ${n === 1 ? 'card' : 'cards'}`,
    knownBoth: (west: number, east: number) => `West ${west} and East ${east} known cards`,
    hp1: (seat: string, n: number) => `${seat} max. ${n} HCP`,
    hpBoth: (west: number, east: number) => `West max. ${west} and East max. ${east} HCP`,
    connections: 'Entries',
    hands: { N: 'North', S: 'South' },
    unlimited: 'unlimited',
    entriesTo: (hand: string) => `Entries to ${hand}`,
    entriesLess: (hand: string) => `Entries to ${hand}: one less`,
    entriesMore: (hand: string) => `Entries to ${hand}: one more`,
    lead: 'On lead',
    leadChip: (hand: string) => `${hand} on lead`,
    entries1: (hand: string, n: number) => `${hand} ${n} ${n === 1 ? 'entry' : 'entries'}`,
    unlimitedHand: (hand: string) => `${hand} unlimited`,
    connectionsText: (lead: string, north: string, south: string) => `${lead} on lead, ${north} and ${south}`,
    apriori: 'a priori',
    unlimitedConnections: 'unlimited entries',
    assumptions: (situation: string, connections: string) => `${situation} · ${connections} · best defence`,
    excluded: (n: number) => (n === 1 ? '1 layout is excluded by the situation' : `${n} layouts are excluded by the situation`),
    pending: 'The chances are being worked out for the situation.',
    stopped: 'The calculation was stopped, so the chances for the situation have not been worked out.',
    compute: 'Work it out for the situation',
  },

  lineChoice: {
    showAll: 'Show all first leads',
    showMain: 'Show only the main first leads',
    compare: 'Compare',
    compareLine: (letter: string) => `Compare line ${letter}`,
    unique: (a: string, na: number, pa: string, b: string, nb: number, pb: string) =>
      `Line ${a} wins alone in ${na} ${na === 1 ? 'layout' : 'layouts'} (${pa}), line ${b} in ${nb} (${pb})`,
  },

  importer: {
    label: 'Combination or deal',
    placeholder: 'AK65-J43, LIN or BBO address',
    button: 'Import',
    choose: 'The combinations in the deal',
    pairs: { NS: 'North–South', EW: 'East–West' },
    choice: (label: string, pair: string) => `${label} (${pair})`,
    unusable: 'One of the hands has no cards in the suit, or the opponents have none.',
    seats: { N: 'North', S: 'South', E: 'East', W: 'West' },
    errors: {
      empty: 'The field accepts a combination, e.g. AK65-J43, or a deal from BBO.',
      shortLink: "The address is a short link. The hand viewer's long address works too; it is in the address bar when the deal is open there.",
      unknownSymbol: (symbol: string) => `The character "${symbol}" can't be read. The cards are written as A K Q J T 9 … 2.`,
      duplicate: (card: string) => `The card ${card} appears twice. Once it is corrected, the text can be imported.`,
      separator: 'Dummy and your hand are written with a dash between them, e.g. AK65-J43.',
      emptyHand: 'Both dummy and your hand need at least one card.',
      noOpponents: 'Dummy and your hand hold all 13 cards, so the opponents have none. One card has to be removed.',
      handSize: (seat: string, n: number) => `${seat} has ${n} cards, but a hand has 13. The whole deal has to be copied again.`,
      noDeal: 'The text contains no deal. The whole LIN text with md|… works, and so does the long address from the hand viewer.',
    },
  },

  ownLines: 'Your lines',
  addOwnLine: '+ Own line',
  ownLineTitle: (letter: string) => `Your line ${letter}`,
  computeOwnLine: 'Work out',
  deleteOwnLine: 'Delete',
  ownLineNotComputed: 'Not worked out for this goal yet.',
  editorTitle: 'Own line',
  editorHelp: 'The line is built step by step. After the last step the solver plays on optimally.',
  editorStep: (n: number) => `Step ${n}`,
  editorLeadFrom: (n: number) => `Step ${n}: lead from`,
  editorLeadFromShort: 'Lead from',
  editorNorth: 'dummy',
  editorSouth: 'hand',
  editorCardShort: 'Card',
  editorThirdLowShort: '3rd hand when 2nd hand plays low',
  editorThirdHighShort: '3rd hand when 2nd hand plays an honour',
  editorCard: (n: number) => `Step ${n}: card`,
  editorThirdLow: (n: number) => `Step ${n}: 3rd hand when 2nd hand plays low`,
  editorThirdHigh: (n: number) => `Step ${n}: 3rd hand when 2nd hand plays an honour`,
  editorRemove: (n: number) => `Remove step ${n}`,
  editorAdd: '+ Step',
  editorName: 'Name (optional)',
  editorSave: 'Save and work out',
  editorLow: 'low',
  editorHigh: 'high',
  editorStepText: (lead: string, hand: 'N' | 'S', third?: { play: string; else: string }, branches: { fallen: string[]; play: string; else: string }[] = []) =>
    `${lead.charAt(0).toUpperCase()}${lead.slice(1)} from ${hand === 'N' ? 'dummy' : 'hand'}${third ? `; 3rd hand plays ${third.play}, but ${third.else} if 2nd hand plays an honour` : ''}${branches
      .map((b) => `; if ${b.fallen.join(' and ')} has fallen, 3rd hand plays ${b.play}, but ${b.else} if 2nd hand plays an honour`)
      .join('')}.`,
  editorCardName: (card: string) => (card === 'low' ? 'low' : card === 'high' ? 'high' : card),
  pickMore: 'Dummy and your hand need cards.',
  bankEntry: (rank: number, holding: string, often: string) => `${rank}. ${holding} · ${often}`,

  streak: 'Streak',
  daysInRow: (n: number) => (n === 1 ? 'day in a row' : 'days in a row'),
  xp: 'XP',
  today: 'Today',
  todayPlan: (due: number, fresh: number) =>
    `${due === 1 ? '1 item' : `${due} items`} to review · ${fresh === 1 ? '1 new combination' : `${fresh} new combinations`}`,
  doneToday: "Today's session is complete. You can take another one.",
  ownTrack: 'Suit combinations has its own streak and XP, separate from the distribution track.',
  start: "Start today's session",
  palace: 'The palace',
  data: 'Your data',
  phases: { repetition: 'Review', niveau: 'Level', lynrunde: 'Lightning round', status: 'Status' },
  sessionMeta: (xp: number, combo: number) => `${xp} XP${combo >= 2 ? ` · combo ${combo}` : ''}`,
  stop: 'Stop the session',

  goalPrompt: (n: number) => `Goal: ${n} ${n === 1 ? 'trick' : 'tricks'}`,
  chooseLine: 'Choose the line',
  guessPrompt: (n: number) => `How big is the chance of ${n} ${n === 1 ? 'trick' : 'tricks'}?`,
  guessOptional: 'Guess the chance (optional)',
  intervals: ['under 25 %', '25–50 %', '50–75 %', '75–100 %'],
  answer: 'Answer',
  theLine: 'The line',
  pickBest: 'Which line is better?',
  newGoal: (before: number, now: number) => `Before, the goal was ${before} tricks. Now you need ${now} tricks.`,
  findHole: 'Where does the line fail? The answer is one of the layouts.',
  whatNow: 'What now?',
  firstRound: 'First round',
  guessNow: (n: number) => `How big is the chance of ${n} ${n === 1 ? 'trick' : 'tricks'} now?`,
  seats: { N: 'North', Ø: 'East', S: 'South', V: 'West' } as Record<string, string>,
  posteriorNote: 'The band shows only the layouts that are still possible, with their chance after the first round. If a defender played one of two equal cards, that layout counts only half (restricted choice).',
  counting: 'The count',
  countingHelp: 'The defenders have shown their lengths in the other three suits.',
  shown: (seat: string, suits: string, vacant: number) => `${seat}: ${suits} – ${vacant === 1 ? '1 vacant place' : `${vacant} vacant places`}`,
  countingNote: 'The chances are calculated with the vacant places.',
  suitSymbols: ['♠', '♥', '♦', '♣'],

  right: 'Right',
  half: 'Half right',
  wrong: 'Wrong',
  goodDecision: 'Good decision.',
  halfDecision: 'Right line – the chance is in another interval.',
  betterLine: (letter: string) => `Line ${letter} gives more here.`,
  yourLine: (letter: string, ok: boolean) => `You chose line ${letter} ${ok ? '✓' : '✕'}`,
  bestLine: (letter: string, chance: string) => `Best: line ${letter} – ${chance}`,
  yourGuess: (interval: string, ok: boolean) => `Your guess: ${interval} ${ok ? '✓' : '✕'}`,
  noGuess: 'No guess',
  chanceIs: (chance: string, interval: string) => `The chance is ${chance}, so ${interval}.`,
  holeIs: (layout: string) => `The line fails when ${layout}.`,
  yourHole: (layout: string, ok: boolean) => `Your choice: ${layout} ${ok ? '✓' : '✕'}`,
  gained: (xp: number, combo: number) => `+${xp} XP${combo >= 2 ? ` · ${combo} right in a row` : ''}`,
  yourChoice: 'your choice',
  why: 'Why →',
  back2: '← Answer',
  next: 'Next task',
  memory: 'Memory rule',
  image: 'Image',
  room: (name: string, station: number | null) => (station ? `Room: ${name} · station ${station}` : `Room: ${name}`),
  scene: 'Your scene',
  allLayouts: 'All layouts',

  // Ledige pladser (SPEC-ledige-pladser.md)
  ledigeShown: 'What West and East have shown',
  ledigeShownColumn: 'Shown',
  ledigeVacantColumn: 'Vacant',
  ledigeOneColumn: 'One card',
  ledigeBothColumn: 'Both',
  ledigeHand: 'Hand',
  ledigeSeat: (s: LedigeSeat) => LP_SEAT_EN[s],
  ledigeOneEach: 'One with each',
  ledigeFacitTitle: 'Vacant places',
  ledigeNote: (q: LedigeQuestion) => {
    const missing = q.honors.length ? ` and are missing ${q.honors.map((h) => LP_NAME_EN[h]).join(' and ')}` : '';
    return `You and partner hold ${13 - q.n} ${LP_SUIT[q.suit]}${missing}. No information beyond the lengths.`;
  },
  ledigeQuestion: (q: LedigeQuestion) => {
    const cards = lpCards(q, LP_LETTER_EN);
    switch (q.level) {
      case 1:
        return `How many vacant places does ${LP_SEAT_EN[q.seat]} have in ${LP_SUIT[q.suit]}?`;
      case 2:
        return `Who is more likely to hold ${cards[0]}?`;
      case 3:
        return `How often is ${cards[0]} with ${LP_SEAT_EN[q.seat]}?`;
      case 4:
        return `How often are both ${cards[0]} and ${cards[1]} with ${LP_SEAT_EN[q.seat]}?`;
    }
  },
  ledigeSide: { W: 'West', E: 'East', lige: 'Equally often' },
  ledigeAnswer: (q: LedigeQuestion, chance: string) => {
    const mine = q.seat === 'W' ? q.vacant.west : q.vacant.east;
    switch (q.level) {
      case 1:
        return `${LP_SEAT_EN[q.seat]} has ${mine} vacant places: 13 minus the cards shown.`;
      case 2:
        return q.vacant.west === q.vacant.east
          ? `West and East have ${q.vacant.west} vacant places each.`
          : `${q.vacant.west > q.vacant.east ? 'West' : 'East'} has the most vacant places (${Math.max(q.vacant.west, q.vacant.east)} of ${q.n}): ${chance}.`;
      case 3:
        return `${LP_SEAT_EN[q.seat]} has ${mine} of the ${q.n} vacant places: ${mine}/${q.n} = ${chance}.`;
      case 4:
        return `Both with ${LP_SEAT_EN[q.seat]}: ${mine}/${q.n} · ${mine - 1}/${q.n - 1} = ${chance}.`;
    }
  },
  ledigeChoice: (choice: string, ok: boolean) => `Your choice: ${choice} ${ok ? '✓' : '✕'}`,
  ledigeWhy: 'Explanation',
  ledigeRule: 'Number of vacant places divided by all vacant places.',
  ledigeEqual: (v: number) => `Neither side is better: both have ${v} vacant places, so the card is equally likely with either. Here the bidding and the lead must decide.`,
  ledigeAtTable: (q: LedigeQuestion) => `The card is most often with ${q.vacant.west > q.vacant.east ? 'West' : 'East'}, so a finesse goes towards ${q.vacant.west > q.vacant.east ? 'West' : 'East'}.`,
  ledigePrior: 'Without counting, the chance would be 50%.',
  ledigePracticeStart: 'Vacant places · four levels',
  ledigeChoose: 'Choose a level',
  ledigeChooseText: 'A session of four tasks at one level.',
  ledigeLevelButton: (n: number) => `Level ${n}`,
  ledigeMixed: 'Mixed',
  ledigeLevels: '1 Count the places · 2 Who has it? · 3 How often? · 4 Two cards',
  ledigeTaskOf: (i: number) => `Task ${i} of 4`,

  // Splitprocenter (SPEC-splitprocenter.md)
  splitQuestion: (q: SplitQuestion) => {
    switch (q.level) {
      case 1:
        return `The opponents hold ${q.n} cards in the suit. How often do they split ${q.splits[0]}?`;
      case 2:
        return `Which split is the most frequent with ${q.n} cards out?`;
      case 3:
        return `How often do ${q.n} cards split ${q.splits[0]} or ${q.splits[1]}?`;
      case 4:
        return `The opponents hold ${q.n} cards in the suit. How often does ${EN_SEAT[q.seat!]} hold the singleton ${EN_HONOR[q.honor!]}?`;
    }
  },
  splitAnswer: (q: SplitQuestion, top: string, chance: string) => {
    switch (q.level) {
      case 1:
        return `${q.splits[0]} with ${q.n} cards out: ${chance}.`;
      case 2:
        return `The most frequent with ${q.n} cards out is ${top}: ${chance}.`;
      case 3:
        return `${q.splits[0]} or ${q.splits[1]} with ${q.n} cards out: ${chance}.`;
      case 4:
        return `Singleton ${EN_HONOR[q.honor!]} with ${EN_SEAT[q.seat!]}, ${q.n} cards out: ${chance}.`;
    }
  },
  splitChoice: (choice: string, ok: boolean) => `Your choice: ${choice} ${ok ? '✓' : '✕'}`,
  splitRowsTitle: (n: number) => `The splits with ${n} cards out`,
  splitColumn: 'Split',
  splitChanceColumn: 'Chance',
  splitWhy: 'Explanation',
  splitRule: 'An odd number of cards most often splits as evenly as possible (3-2, 4-3). An even number most often splits unevenly (4-2, 5-3), except 2 cards.',
  splitSingleton: (q: SplitQuestion, split: string, chance: string) =>
    q.n === 2
      ? `The 1-1 split is ${split}, and the ${EN_HONOR[q.honor!]} is with ${EN_SEAT[q.seat!]} half the time: ${split} / 2 = ${chance}.`
      : `The ${q.splits[0]} split is ${split}. The singleton can be any of the ${q.n} cards, and it can be with West or East: ${split} / ${2 * q.n} = ${chance}.`,
  splitInPractice: 'In practice',
  splitMeaning: (n: number, honors: readonly SplitHonor[], card: DropCard, chance: string) =>
    `With ${n} cards out and ${honors.map((h) => EN_HONOR_LETTER[h]).join(' ')}: playing for the drop, the ${EN_DROP[card]} falls ${chance} of the time.`,

  playTitle: 'Play it yourself',
  playTrick: 'The trick',
  playButton: 'Play it yourself ▶',
  playNoLead: 'Neither hand is on lead',
  playStranded: 'No hand with cards can be reached, so the remaining cards cannot be cashed.',
  playLeadPrompt: 'The lead can come from dummy or from your hand.',
  // Hånden kommer som TEXT.owners: "dummy" eller "your hand".
  playThirdPrompt: (hand: string) => `It is ${hand === 'dummy' ? "dummy's" : "your hand's"} turn.`,
  playCount: (n: number) => (n === 1 ? '1 card' : `${n} cards`),
  playScore: (won: number, goal: number) => `Your tricks: ${won} · goal ${goal}`,
  playTrickWon: (n: number, seat: string) => `Trick ${n}: ${seat} won.`,
  playResult: (won: number, goal: number, made: boolean) =>
    made ? `${won} ${won === 1 ? 'trick' : 'tricks'} – the goal of ${goal} is made` : `${won} ${won === 1 ? 'trick' : 'tricks'} – the goal was ${goal}`,
  playGoodMade: 'Good decision – and the goal was made.',
  playGoodUnlucky: 'Good decision – the layout was against you.',
  playLuckyMade: 'The goal was made, but another line gives more.',
  playFollowed: 'You followed one of the best lines ✓',
  playNotFollowed: 'You did not follow one of the best lines ✕',
  playLayoutNote: 'The layout you played against lights up in the band.',
  playAgain: 'New deal',
  close: 'Close',

  newCombination: 'New combination',
  goalsText: (goals: readonly number[]) => `Goal: ${goals.map((g) => `${g} ${g === 1 ? 'trick' : 'tricks'}`).join(' and ')}`,
  newStation: (name: string, station: number) => `Room: ${name} · new station ${station}`,
  tryIt: 'Try it',

  sessionDone: "Today's session is finished",
  sessionScore: (correct: string, total: number) => `${correct} of ${total} right`,
  sessionXp: (xp: number) => `+${xp} XP today`,
  tomorrow: (n: number) => `Tomorrow: ${n === 1 ? '1 item' : `${n} items`} to review.`,
  toHome: 'Done',

  practiceTitle: 'Choose yourself',
  practiceHelp: 'Here you practise what you want. Answers are logged but do not change the daily plan. The answer is shown once you have chosen a line.',
  filters: { technique: 'Technique', cards: 'Number of cards', missing: 'Missing honours', goal: 'Goal' },
  all: 'All',
  option: (label: string, count: number) => `${label} (${count})`,
  cardsOption: (n: number) => `${n} cards`,
  goalOption: (n: number) => `${n} ${n === 1 ? 'trick' : 'tricks'}`,
  noHonors: 'none',
  startPractice: (n: number) => `Start · ${n === 1 ? '1 combination' : `${n} combinations`}`,
  changeFilter: 'Change filter',
  practiceTypes: 'Task types',
  splitStart: (n: number) => `Split percentages · ${n} splits`,

  palaceHelp: 'Each room is a technique, and the stations are the combinations in the order you met them.',
  closedRooms: 'Closed rooms',
  closedHelp: 'A room opens when its first combination turns up in Training.',
  edit: 'Edit',
  save: 'Save',
  cancel: 'Cancel',
  standard: 'standard',
  own: 'your own',
  resetHint: 'Empty text restores the standard.',
  noScene: 'No scene yet.',
  editLabel: (what: string) => `Edit ${what.toLowerCase()}`,

  club: 'Club evening',
  clubIntro: 'A club evening is 25 boards. The fields are the 100 combinations you meet most often, in order of rank.',
  clubGrid: 'The 100 most frequent combinations',
  clubCell: (rank: number, holding: string, often: string) => `${rank}. ${holding}: ${often}`,
  clubHint: 'Tapping a field shows the combination and how often it occurs.',
  clubName: (rank: number, holding: string) => `${rank}. ${holding}`,
  clubOften: (often: string, deals: string) => `${often} (1 in ${deals} boards)`,
  clubTechnique: (name: string, count: number) => `${name}: ${count} of the 100 combinations`,
  clubChip: (name: string, count: number) => `${name} × ${count}`,
  clubCards: (cards: readonly (readonly [number, number])[]) => `Cards in the suit: ${cards.map(([n, c]) => `${n} cards ${c}`).join(' · ')}.`,
  clubList: 'Frequency',
  clubListFor: (name: string) => `Frequency · ${name}`,
  openInAnalysis: 'Open in Analysis',

  formsHelp: 'At teams the point is to make the goal, at pairs to make the most tricks on average. Which line do you play where?',
  formName: (form: 'hold' | 'par', goal: number) => (form === 'hold' ? `Teams, ${goal} tricks` : 'Pairs, most tricks'),
  lineName: (letter: string) => `Line ${letter}`,
  yourForm: (form: string, chosen: string, right: string, ok: boolean) =>
    `${form}: you chose line ${chosen} ${ok ? '✓' : `✗ – line ${right} is best`}`,
  formsTitle: 'Teams and pairs',
  formsLine: 'Line',
  formsChance: (goal: number) => `${goal} tricks`,
  formsTricks: 'Tricks on average',
  safetyCost: (letter: string, goal: number, gain: string, cost: string) =>
    `Line ${letter} is the safety play: it makes ${goal} tricks ${gain} percentage points more often, but costs ${cost} tricks on average.`,

  stats: 'Statistics',
  statsHelp: 'Accuracy in Training and Free practice. The lightning round does not count, and a half-right answer counts as a half.',
  statsEmpty: 'No answers yet. The statistics count your answers in Training and Free practice.',
  statsWeakest: (name: string, pct: string, n: number) => `Your weakest spot: ${name} with ${pct} right of ${n} answers.`,
  statsPractice: 'Practise in Free practice',
  statsPracticeOne: (name: string) => `Practise ${name.toLowerCase()} in Free practice`,
  statsTechniques: 'Technique',
  statsTasks: 'Task type',
  statsAll: (pct: string, n: number) => `${pct} of ${n === 1 ? '1 answer' : `${n} answers`}`,
  statsNone: 'No answers',
  statsRecent: (pct: string, n: number) => (n ? `Last 30 days: ${pct} of ${n}` : 'Last 30 days: no answers'),
  statsFew: (min: number) => `Too few answers to judge (at least ${min}).`,
  taskNames: {
    'vælg-linjen': 'Choose the line',
    chancen: 'How big is the chance?',
    'linje-mod-linje': 'Line against line',
    'nyt-mål': 'Same suit, new goal',
    'hvad-nu': 'What now?',
    'find-hullet': 'Find the hole',
    'spil-selv': 'Play it yourself',
    optælling: 'With counting',
    'hold-eller-par': 'Teams or pairs',
    splitprocenter: 'Split percentages',
    'ledige-pladser': 'Vacant places',
  } as Record<TaskType, string>,
  practiceSuggestion: (name: string, pct: string, n: number) => `Suggestion: ${name} is your weakest spot with ${pct} right of ${n} answers.`,
  practiceSuggestionPick: (name: string) => `Choose ${name.toLowerCase()}`,

  dateText: (day: string) => {
    const [y, m, d] = day.split('-').map(Number);
    return `${d} ${MONTHS_EN[m - 1]} ${y}`;
  },
  newPerDay: 'New combinations per day',
  newPerDayLess: 'Fewer new combinations per day',
  newPerDayMore: 'More new combinations per day',
  persistTitle: 'Persistent storage',
  persistFast: 'Persistent storage: yes. The browser will not clear your data on its own.',
  persistTemporary: 'Persistent storage: no. The browser may clear your data, e.g. if the phone runs out of space. A regular export keeps it safe.',
  persistUnknown: 'The browser does not say whether your data is stored persistently. A regular export keeps it safe.',
  persistAsk: 'Ask for persistent storage',
  lastExport: (date: string) => `Last export: ${date}.`,
  neverExported: 'You have not exported your data yet.',
  exportReminder: 'It has been more than a month since you last saved a copy of your data. A copy protects it if the browser clears its storage.',
  exportNow: 'Export now',
  dataHelp: 'Suit combinations saves everything in your browser under its own key. The distribution track’s data is not touched.',
  exportData: 'Export',
  importData: 'Import',
  importFile: 'Choose file',
  importSummary: (xp: number, items: number, sessions: number, streak: number) =>
    `The file has ${xp} XP, ${items} items, ${sessions} sessions and a streak of ${streak}.`,
  replace: 'Replace my data',
  imported: 'Your data has been imported.',
  exported: 'The file has been saved.',
  saveFailed: 'Your data could not be saved in the browser.',
  importError: (message: string) =>
    ({
      'Filen er ikke gyldig JSON.': 'The file is not valid JSON.',
      'Filen indeholder ikke data fra farvebehandling.': 'The file does not contain suit combinations data.',
      'Filen er fra en nyere version af appen.': 'The file is from a newer version of the app.',
    })[message] ?? message.replace(/^Filen er ugyldig: /, 'The file is invalid: '),

  help: {
    // One ⓘ per card (SPEC-design-som-forsiden.md, Del 3): a bold heading per topic and at most two sentences.
    chooseList: [
      { id: 'bank', title: 'The bank', text: "The classic suit combinations, most frequent first, which can be filtered by the opponents' high-card points, inspired by Suit Combinations in Bridge (Jethalal M. Shah). All chances are worked out in the app." },
      { id: 'picker', title: 'The card picker', text: 'Here you build the combination yourself: one tap on a card gives it to dummy, two taps to your hand, and three taps remove it. If the combination is not in the bank, the solver can work it out on your phone.' },
      { id: 'importer', title: 'Combination or deal', text: "The field accepts a combination as dummy-hand (AK65-J43), a LIN text or the address from BBO's hand viewer, and from a deal you choose one of the 8 combinations: each suit for North–South and East–West, where the first hand becomes dummy. Only the text is read, the app fetches nothing from the internet, and you set the situation yourself." },
    ],
    problemList: [
      { id: 'goal', title: 'Goal', text: 'The goal is the number of tricks you need. The best line can change with the goal; that is the heart of safety play.' },
      { id: 'situation', title: 'The situation', text: 'What you know from the bidding and the play at the table makes the chances conditional: the percentage is the chance given the situation, and layouts the situation rules out are left out of the band and the table. The bank figures are a priori, so the solver works it out here in the app; this can take a while, and you can stop it.' },
      { id: 'known', title: 'Known cards in other suits', text: 'How many cards West and East have shown in the other suits; the vacant places are 13 minus the known cards and must together be able to hold the missing cards of the suit. A button is greyed out when it would make the situation impossible.' },
      { id: 'maxHp', title: 'Max. HCP in the suit', text: "The most high-card points in the suit (A 4, K 3, Q 2, J 1) West or East can hold, for instance after a pass; together the limits must leave room for the opponents' honours. A button is greyed out when it would make the situation impossible." },
      { id: 'connections', title: 'Entries', text: 'Sure entries to dummy (North) and your hand (South) in the other suits; "Unlimited" comes after 5 and is as in the bank. A lead from the hand that is on lead is free, and a lead from the other hand uses an entry; if the defenders win a trick, neither hand is on lead, and the next lead uses an entry.' },
      { id: 'lead', title: 'On lead', text: 'The hand that leads to the first trick in the suit; the field is shown only when a hand has limited entries. When you win a trick, the hand with the winning card is on lead.' },
    ],
    linesList: [
      { id: 'lines', title: 'The lines', text: 'The lines have numbered steps; "✓ Best line" marks the best one, and lines within 0.5 percentage points are equally good. The figures assume best defence and unlimited entries.' },
      { id: 'allLeads', title: 'Show all first leads', text: "All first leads in the solver's result, also those far below the best and those with 0 %. Each lead is shown with its best continuation." },
      { id: 'compare', title: 'Compare', text: 'With exactly two lines ticked, the band and the table show only those two, "decides" applies to them, and above the table you see in how many layouts each line wins alone. Otherwise the lines shown are compared.' },
      { id: 'ownLines', title: 'Your lines', text: "Your own line is built step by step, and its chance is shown next to the solver's. After the last step the solver plays on optimally." },
      { id: 'average', title: 'Avg. tricks', text: 'The average over all layouts, weighted by chance. This is what counts at pairs.' },
      { id: 'result', title: 'The result', text: 'The best chance of the goal, the best line at pairs (most tricks on average) and how often the combination and the situation behind it occur.' },
    ],
    layoutsList: [
      { id: 'layouts', title: 'The layouts', text: "All layouts of the opponents' cards with the chance and result for each line. The layouts can be grouped by distribution (West's number of cards) or by where the honours are." },
      { id: 'decides', title: 'decides', text: 'The lines give different results in this layout.' },
      { id: 'chance', title: 'Chance', text: 'The row collects layouts that differ only in small cards (x). The number in brackets is the number of layouts; under the chance is the chance of each of them.' },
    ],
    playList: [
      { id: 'play', title: 'Play it yourself', text: 'You lead from dummy or your hand and play the 3rd-hand card, and the defenders play normal defence. Afterwards the layout lights up in the band, and you see whether you followed one of the best lines.' },
      { id: 'average', title: 'Avg. tricks', text: 'The average over all layouts, weighted by chance. This is what counts at pairs.' },
      { id: 'connections', title: 'Entries in play', text: 'A lead from the hand that is on lead is free, and a lead from the other hand uses an entry, which is counted down. If the defenders win a trick, neither hand is on lead, and the buttons are greyed out when the hand cannot be reached.' },
    ],
    tabs: {
      training: 'Your daily session of about 5 minutes with new combinations and review.',
      practice: 'You choose for yourself what to practise without changing the daily plan.',
      analysis: 'Any combination can be looked up with the lines, the chances and the layouts.',
    },
    today: 'Review is the items (combination × goal) the Leitner system has scheduled for today. New combinations arrive in order of frequency, at most as many a day as you have chosen under Your data (2 by default), and are practised at once in each goal; until you have met 4, more arrive the same day.',
    start: 'The session: review (about 60 s), level with new combinations and the most recently introduced ones, a lightning round with line against line (60 s) and status. The day counts in the suit combinations streak.',
    palace: 'Each room is a technique with a memory rule and an image; the stations are the combinations in the order you met them. You can write your own memory rule, your own image and a scene for each station.',
    club: 'The 100 combinations you meet most often, as 10 × 10 fields with their frequency per club evening. Tapping a field shows the details; the technique buttons highlight their fields, and the list below has the frequency of all of them.',
    stats: 'Accuracy per technique and task type, weakest first, for all answers and the last 30 days. Your weakest spot can be practised directly in Free practice.',
    data: 'Export and import of the suit combinations data, the number of new combinations per day, persistent storage and when you last exported. The distribution track has its own export under Settings.',
    newPerDay: 'At most this many new combinations arrive each day (1–10). Until you have met 4, more arrive the same day once the day’s new ones have been practised in every goal.',
    practice: 'The filters narrow down the tasks; the number in brackets is the number of combinations, and choices with 0 are greyed out. Start gives tasks of mixed types. Answers are logged for the statistics but do not change the daily plan.',
    band: 'The probability band has one horizontal bar per line, divided into layouts by their chance. Dark field with ✓: goal made; light field with ✕: goal not made. Tapping a field shows the layout at the table.',
    tasks: {
      'vælg-linjen': 'The task is to find the line that gives the best chance of the goal and to guess the chance. Right line and right interval give a full score, right line and wrong interval half.',
      chancen: 'The line is given, and the chance of the goal is to be guessed. A boundary belongs to the interval above: 50.0 % is 50–75 %.',
      'linje-mod-linje': 'The task is to find the better of two lines. The lightning round uses this task.',
      'nyt-mål': 'Same combination, new goal: does the best line change with the goal? This is the way into safety play.',
      'hvad-nu': 'The first round has been played, and a card has fallen. The task is to find the best continuation and guess the chance now. If an honour fell, restricted choice may be the key.',
      'find-hullet': "The line is given, and the answer is the layout (distribution of the opponents' cards) where it fails.",
      'spil-selv': 'The suit is played card by card against normal defence. You are judged on the decision, not the result: did you follow one of the best lines?',
      optælling: "The defenders' lengths in the other three suits are known. The one with more vacant places is more likely to hold a given card, so the chances change.",
      'hold-eller-par': 'The task is to find the line for teams (making the goal) and the line for pairs (most tricks on average). Both must be right.',
      splitprocenter: "How often do the opponents' cards in the suit split in a given way? The chances are a priori, with 13 vacant places for each defender, and the most frequent splits are the basis for choosing between playing for the drop and a finesse.",
      'ledige-pladser': 'West and East have shown how many cards they hold in the other three suits. What they have not shown are vacant places, and a given card is most often with the one who has the most.',
    } as Record<TaskType, string>,
    ledigePractice: 'Four levels: count the vacant places, find who most often holds the card, work out the chance for one card and for two cards. Answers are logged for the statistics but do not change the daily plan, and a session is four tasks at the level you choose.',
    splitPractice: 'Questions on the splits with 2–8 cards out at four levels: the chance of one split, the most frequent split, two splits added together and a particular honour alone. The filters do not apply here, and answers are logged for the statistics but do not change the daily plan.',
  },
};

/** Ordlyden på det aktuelle sprog (dansk eller engelsk). */
export const TEXT: Texts = new Proxy(DA, {
  get: (_target, key) => (getLang() === 'en' ? EN : DA)[key as keyof Texts],
});
