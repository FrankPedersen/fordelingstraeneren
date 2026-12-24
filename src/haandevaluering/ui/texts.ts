import type { Card } from '../../domain/cards';
import { getLang } from '../../i18n';
import type { Exercise } from '../model/generator';
import { NORMAL_LIMITS, NORMAL_MODEL, type Model } from '../model/normalmodel';
import type { Decision, Form } from '../model/pmodel';
import type { HeImportError } from '../storage';
import type { RuleChoice } from '../training/deck';
import type { Terms } from '../training/scoring';

/** Den normale models grænser og støttepoint fra normal-model.json, så teksterne følger filen. */
const NL = NORMAL_LIMITS;
const SP = NORMAL_MODEL.stoettepoint;

const SUITS = ['♠', '♥', '♦', '♣'];
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const upperFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Kortets værdi: 0 = 2 … 8 = 10, 9 = knægt, 10 = dame, 11 = konge, 12 = es. */
const rankWith = (letters: readonly string[]) => (rank: number) => (rank >= 9 ? letters[rank - 9] : `${rank + 2}`);
const rankDa = rankWith(['B', 'D', 'K', 'E']);
const rankEn = rankWith(['J', 'Q', 'K', 'A']);

const MONTHS_DA = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayParts = (day: string) => day.split('-').map(Number);

/** Genvejens led og deres navne i ental og flertal. */
export type ShortcutKind = 'ace' | 'queen' | 'jack' | 'ten';

/** Leitner-bunkens grupper (nøglens første del). */
export type DeckGroup = 'anker' | 'korthed' | 'genvej' | 'moenster' | 'makker' | 'stik';

/** Den normale models grupper: nøglens del efter `normal:` og de fælles grupper korthed og moenster. */
export type NormalDeckGroup = 'anker' | 'korthed' | 'regel' | 'moenster' | 'makker';

/** Honnørerne i hp med den normale model (4-3-2-1). */
export type HonorKind = 'ace' | 'king' | 'queen' | 'jack';

/** Hvorfra skærmen "Hvilken model?" er åbnet; tilbage-knappen fører dertil. */
export type ModelFrom = 'home' | 'settings' | 'session';

/** Bordet i den normale models regnestykke: dig eller makker. */
export type Who = 'you' | 'partner';

/** Al ordlyd i Håndevalueringens brugerflade på dansk. EN nedenfor har samme type. */
const DA = {
  title: 'Håndevaluering',
  back: 'Tilbage til forsiden',
  backToHome: 'Tilbage til Håndevaluering',
  saveFailed: 'Dine data kunne ikke gemmes i browseren. En kopi kan eksporteres under Indstillinger.',

  rank: rankDa,
  card: (card: Card) => `${SUITS[Math.floor(card / 13)]}${rankDa(card % 13)}`,
  you: 'Dig',
  partner: 'Makker',

  // Forsiden
  level: (n: number) => `Niveau ${n}`,
  levelNames: {
    1: 'honnørpoint og makkers krav',
    2: 'fordelingsled, og hvornår de må lægges til',
    3: 'niveaubeslutningen og spildte værdier',
    4: 'farve eller sans og sammenlign metoder',
    5: 'turneringsform og blandede opgaver',
  } as Record<number, string>,
  streak: 'Streak',
  daysInRow: (n: number): string => (n === 1 ? 'dag i træk' : 'dage i træk'),
  xp: 'XP',
  today: 'I dag',
  todayPlan: (cards: number, level: number) =>
    `${cards === 1 ? '1 kort' : `${cards} kort`} til opvarmning · lynrunde med honnørpoint · niveau ${level}`,
  doneToday: 'Dagens session er gennemført. Du kan tage en til.',
  ownTrack: 'Håndevaluering har sin egen streak og XP, adskilt fra de andre spor.',
  start: 'Start dagens session',
  chooseLevel: 'Vælg niveau',
  levelsTitle: 'Niveauerne',
  chooseLevelText: 'Eller fire opgaver af et valgt niveau:',
  levelButton: (n: number) => `Niveau ${n}`,
  yourLevel: 'Dit niveau',
  chosenMeta: (level: number, n: number, total: number) => `Niveau ${level} · opgave ${Math.min(n, total)} af ${total}`,
  chosenDone: (level: number) => `Niveau ${level} er gennemført`,
  chosenNote: (level: number) => `Svarene tæller i statistikken, men giver ingen XP og flytter ikke dit niveau (${level}).`,
  sameLevelAgain: 'Samme niveau igen',
  techniques: 'Husketeknikker',
  techniqueList: [
    { key: 'anchors', name: 'Ankre', text: 'Udgang, lilleslem og storeslem ved P = 28½ – 35 – 41.' },
    { key: 'tricks', name: 'Stik ≈ P/3', text: 'Huskeversionen af stikforventningen. Den ligger inden for 0,2 stik af tabellen fra P = 24 til 32.' },
    { key: 'shortcut', name: 'Genvejen', text: 'Honnørpoint = hp + 1 pr. es − ½ pr. dame − ½ pr. knægt + ¼ pr. tier.' },
    { key: 'shortness', name: 'Korthed 5-3-1', text: 'Renonce 5, singleton 3 og doubleton 1, i begge hænder, men kun i sidefarverne.' },
    { key: 'rules', name: 'Tre huskeregler', text: '"Fit først", "Kun kongen spildes" og "Sans tæller stoppere, ikke længde".' },
    { key: 'patterns', name: 'Kortfarvepoint pr. mønster', text: 'Koblingen til fordelingssporet: 4-4-3-2 giver 1, 5-4-3-1 giver 3 og 6-4-3-0 giver 5.' },
  ],
  settings: 'Indstillinger',
  data: 'Dine data',
  exportReminder: 'Det er over en måned siden, du sidst gemte en kopi af Håndevalueringens data.',
  exportNow: 'Eksportér nu',

  // Sessionen
  phases: { warmup: 'Opvarmning', lightning: 'Lynrunde', level: 'Niveau', status: 'Status' },
  sessionMeta: (xp: number) => `${xp} XP`,
  stop: 'Afbryd sessionen',
  exercises: {
    honors: 'Honnørpoint',
    distribution: 'Fordelingsled',
    add: 'Må det lægges til?',
    decision: 'Niveaubeslutningen',
    partner: 'Hvad makker skal have',
    strain: 'Farve eller sans',
    wasted: 'Spildte værdier',
    compare: 'Sammenlign metoder',
    form: 'Turneringsform',
    invite: 'Meld videre',
    open: 'Skal du åbne?',
  } as Record<Exercise, string>,

  // Meldingerne
  auction: 'Meldinger',
  fitFound: (suit: string) => `Fit fundet i ${suit}`,
  partnerOpens: (call: string, range: string) => `Makker åbner ${call} (${range} hp)`,
  shortnessShown: (suit: string) => `Makker har vist korthed i ${suit}`,

  // Regnskabet
  count: 'Regnskab',
  rows: { honors: 'Honnørpoint', trump: 'Trumflængde', shortness: 'Korthed', wasted: 'Spildte værdier', p: 'p' },
  total: (P: string, tricks: string) => `P = ${P} · stik ≈ ${tricks}`,

  // Spørgsmålene
  honorsPrompt: 'Hvor mange honnørpoint har du?',
  distributionPrompt: (suit: string) => `Fittet i ${suit} er bekræftet. Hvad er din p nu?`,
  addPrompt: 'Hvilke led gælder for din hånd nu?',
  terms: { honors: 'Kun honnørpoint', distribution: 'Honnørpoint + fordeling', notrump: 'Sansmodellen' } as Record<Terms, string>,
  decisionPrompt: 'Hvilket niveau?',
  // Opgave 8: Sammenlign metoder.
  methods: { hcp: 'hp', zar: 'Zar' },
  pointUnits: { hcp: 'hp', zar: 'ZP' },
  methodLine: (name: string, you: number, partner: number, total: number, unit: string, decision: string, limit: number) =>
    `${upperFirst(name)}: ${you} + ${partner} = ${total} ${unit} → ${decision} (grænse ${limit})`,
  comparePrompt: 'Hp og Zar er uenige. Hvem har ret?',
  // Opgave 9: Turneringsform.
  forms: { impVulnerable: 'Holdturnering (IMP) i zonen', impNotVulnerable: 'Holdturnering (IMP) uden for zonen', pairs: 'Parturnering' } as Record<Form, string>,
  decisions: { partscore: 'Delkontrakt', game: 'Udgang', slam: 'Lilleslem', grand: 'Storeslem' } as Record<Decision, string>,
  partnerPrompt: (p: string) => `Du har ${p}. Hvad skal makker have til udgang?`,
  strainPrompt: 'Hvilken udgang?',
  wastedPrompt: (suit: string) => `Makker har vist korthed i ${suit}. Hvad er din p nu?`,
  answers: 'Svar',
  half: 'En halv',
  quarter: 'En kvart',
  erase: 'Slet',
  ok: 'OK',

  // Facit
  facit: 'Facit',
  right: 'Rigtigt',
  rightSlow: 'Rigtigt, men over tidsgrænsen',
  wrong: 'Forkert',
  gained: (xp: number) => `+${xp} XP`,
  next: 'Næste',
  yourAnswer: (text: string) => `Dit svar: ${text}`,
  shortcutFacit: (hcp: number, parts: readonly string[], total: string) =>
    `Genvejen: ${hcp} hp${parts.length ? ` ${parts.join(' ')}` : ''} = ${total} honnørpoint.`,
  shortcutPart: (kind: ShortcutKind, count: number, value: string) => {
    const names = { ace: ['es', 'es'], queen: ['dame', 'damer'], jack: ['knægt', 'knægte'], ten: ['tier', 'tiere'] }[kind];
    return `${value} (${count === 1 ? names[0] : `${count} ${names[1]}`})`;
  },
  honorsPart: (points: string) => `Honnørpoint ${points}`,
  trumpPart: (points: string, trumps: number) => `trumflængde ${points} (${trumps} trumf)`,
  shortnessPart: (points: string, suits: readonly string[]) => `korthed ${points} (${suits.join(', ')})`,
  shortSuit: (length: number, suit: string) => `${['renonce', 'singleton', 'doubleton'][length]} i ${suit}`,
  wastedPart: (points: string, kings: readonly string[]) => `spildte værdier ${points} (${kings.join(' og ')} over for makkers korthed)`,
  pFacit: (parts: readonly string[], p: string) => `${parts.join(', ')}: p = ${p}.`,
  pHand: (who: string, parts: readonly string[], p: string) => `${who}: ${lowerFirst(parts.join(', '))}, p = ${p}.`,
  compareRight: (method: string) => `${upperFirst(method)} har ret.`,
  hcpTooHigh: (dist: string, adj: string, hcp: number, P: string) =>
    `Hp overså, at fordelingen giver for lidt: trumflængde og korthed giver ${dist} og esser, damer, knægte og tiere ${adj}, så ${hcp} hp bliver kun P = ${P}.`,
  hcpTooLow: (dist: string, adj: string, hcp: number, P: string) =>
    `Hp overså fordelingen: trumflængde og korthed giver ${dist} og esser, damer, knægte og tiere ${adj}, så ${hcp} hp bliver P = ${P}.`,
  zarTooHigh: (length: number, controls: number, dist: string) =>
    `Zar overså, at længde og kontroller ikke er det samme som et fit: Zar giver ${length} ZP for længde og ${controls} ZP for kontroller, men P giver kun ${dist} for trumflængde og korthed i sidefarverne.`,
  zarTooLow: (length: number, controls: number, dist: string) =>
    `Zar overså fittet: P giver ${dist} for trumflængde og korthed i sidefarverne, mens Zar kun giver ${length} ZP for længde og ${controls} ZP for kontroller.`,
  formFacit: (form: string, percent: number, contract: string, limit: string) => `${form}: udgang er rigtig fra ca. ${percent} % for ${contract}, dvs. P ≥ ${limit}.`,
  trumpShortNote: 'Korthed i trumffarven tæller ikke: en kort trumffarve giver ingen stjælestik.',
  onlyKingNote: 'Kun kongen spildes: en dame eller knægt over for makkers korthed koster ikke noget.',
  partnerFacit: (game: string, you: string, needs: string) => `${game} − ${you} = ${needs}: makker skal have ${needs}.`,
  addFacit: {
    honors: 'Fittet er ikke bekræftet, så kun honnørpointene tæller. Fordelingen lægges først til, når fittet er fundet.',
    distribution: 'Makker har mindst 5 kort i farven, og du har mindst 3, så fittet er bekræftet: honnørpoint + trumflængde og korthed.',
    notrump: 'Efter 1NT og uden firekortsmajor spilles der sans: hp + ¼ pr. tier, ingen længdepoint, og stopperne tæller.',
  } as Record<Terms, string>,
  decisionFacit: (you: string, partner: string, P: string, decision: string) => `P = ${you} + ${partner} = ${P}: ${decision}.`,
  tricksLine: (tricks: string) => `Forventet antal stik: ca. ${tricks}.`,
  chanceLine: (contract: string, k: number, n: number) =>
    k === 0 ? `${contract} holder næsten aldrig.` : k === n ? `${contract} holder næsten altid.` : `${contract} holder ca. ${k} ud af ${n} gange.`,
  neighbours: (limit: string, below: string, at: string) =>
    `P ligger inden for ½ point af grænsen ${limit}, så både ${below.toLowerCase()} og ${at.toLowerCase()} er rigtige.`,
  keyCardsNote: (missing: number, king: string | null, aces: number) => {
    const parts = [king, aces ? ['et es', 'to es', 'tre es', 'fire es'][aces - 1] : null].filter(Boolean);
    return `Parret mangler ${missing} nøglekort (${parts.join(' og ')}), så lilleslem er for meget.`;
  },
  caveat: (lo: string, hi: string) => `Tallene er dobbeltdummy (perfekt spil med alle kort synlige) og typisk ${lo}–${hi} stik for optimistiske.`,
  strainMajor: (contract: string, trumps: number, gain: string) => `Fit først: med ${trumps} trumf giver ${contract} ca. ${gain} stik mere end sans.`,
  strainNotrump: (lo: number, hi: number, k: number, n: number) =>
    `Ingen major-fit, og alle fire farver er stoppet: 3NT. Ved ${lo}–${hi} hp holder 3NT ca. ${k} ud af ${n} gange med alle farver stoppet.`,

  // Opvarmningen
  deckGroups: {
    anker: 'Ankre',
    korthed: 'Korthed 5-3-1',
    genvej: 'Genvejen',
    moenster: 'Kortfarvepoint pr. mønster',
    makker: 'Hvad makker skal have',
    stik: 'Stikforventning',
  } as Record<DeckGroup, string>,
  anchorPrompt: { game: 'Grænsen for udgang: P ≥ ?', slam: 'Grænsen for lilleslem: P ≥ ?', grand: 'Grænsen for storeslem: P ≥ ?' } as Record<string, string>,
  shortnessPrompt: (length: number) => `Kortfarvepoint for en ${['renonce', 'singleton', 'doubleton'][length]}?`,
  shortcutPrompt: (kind: ShortcutKind) => `Genvejen: hvad lægges til hp pr. ${{ ace: 'es', queen: 'dame', jack: 'knægt', ten: 'tier' }[kind]}?`,
  patternPrompt: (pattern: string) => `Kortfarvepoint for mønstret ${pattern}?`,
  tricksPrompt: (P: string) => `P = ${P}. Hvor mange stik i gennemsnit?`,
  deckFacit: (answer: string) => `Facit: ${answer}`,
  mnemonic: (value: string) => `Huskeversionen P/3 giver ${value}.`,

  // Status
  sessionDone: 'Sessionen er gennemført',
  sessionScore: (correct: number, total: number) => `${correct} af ${total} rigtige`,
  sessionXp: (xp: number) => `${xp} XP i denne session`,
  levelNow: (n: number, name: string) => `Niveau ${n}: ${name}`,
  toHome: 'Til Håndevalueringens forside',

  // Indstillinger og data
  levelInfo: 'Niveau',
  dataHelp: 'Håndevalueringens data ligger kun i denne browser. En kopi kan gemmes som fil og hentes igen på en anden enhed.',
  exportData: 'Eksportér data',
  importData: 'Importér data',
  importFile: 'Vælg en fil med Håndevalueringens data',
  exported: 'Filen er gemt.',
  imported: 'Dataene er importeret.',
  importErrors: {
    json: 'Filen er ikke gyldig JSON.',
    'not-haandevaluering': 'Filen indeholder ikke data fra Håndevaluering.',
    newer: 'Filen er fra en nyere version af appen.',
    invalid: 'Filen er ugyldig.',
  } as Record<HeImportError, string>,
  importSummary: (xp: number, items: number, sessions: number, streak: number) =>
    `Filen har ${xp} XP, ${items} kort i bunken, ${sessions} sessioner og en streak på ${streak}. Skal dataene her erstattes?`,
  cancel: 'Annullér',
  replace: 'Erstat',
  lastExport: (date: string) => `Seneste eksport: ${date}.`,
  neverExported: 'Du har ikke eksporteret endnu.',
  dateText: (day: string) => {
    const [y, m, d] = dayParts(day);
    return `${d}. ${MONTHS_DA[m - 1]} ${y}`;
  },

  // Modelvalget (SPEC-modelvalg.md): kortet Model i Indstillinger og skærmen "Hvilken model?"
  models: { normal: 'hp og støttepoint', p: 'P-modellen' } as Record<Model, string>,
  modelCard: 'Model',
  standardModel: (name: string) => `${name} (standard)`,
  whichModel: 'Hvilken model?',
  modelBack: { home: 'Tilbage til Håndevaluering', settings: 'Tilbage til Indstillinger', session: 'Tilbage til sessionen' } as Record<ModelFrom, string>,
  modelNextSession: 'Det nye valg gælder fra næste session.',
  modelScreen: {
    intro: 'Håndevaluering kan regne med to modeller. Begge vurderer parrets samlede point, når fittet er fundet, og vælger niveau efter faste grænser.',
    how: {
      normal: `Hp for begge hænder. Bordet, hånden med færrest trumf, lægger støttepoint til, når det har mindst ${SP.mindstTrumf} trumf: renonce ${SP.renonce}, singleton ${SP.singleton} og doubleton ${SP.doubleton} i sidefarverne. Den lange hånd tæller kun hp, og der er ingen længdepoint.`,
      p: 'Honnørpoint (E 5, K 3, D 1½, B ½ og 10 ¼) for begge hænder, og når fittet er fundet, lægger begge trumflængde (1½ pr. trumf ud over 4) og korthed 5-3-1 i sidefarverne til. Parrets P er de to p lagt sammen.',
    } as Record<Model, string>,
    limits: (game: string, slam: string, grand: string) => `Udgang, lilleslem og storeslem: ${game} – ${slam} – ${grand}.`,
    exampleTitle: 'Eksemplet',
    example: (suit: string) => `De samme to hænder med fit i ${suit}, regnet med hver model:`,
    numbersTitle: 'Tallene fra Franks simuleringer',
    rows: {
      // Blød bindestreg: uden den er tabellen bredere end kortet ved 320 px.
      game: 'Rigtige udgangs­beslutninger (4M)',
      slamPrecision: 'Lilleslem: holder, når modellen melder den',
      slamCoverage: 'Lilleslem: andel af de slemmer, der holder, som modellen finder',
      grand: 'Storeslem over grænsen',
    },
    atLimit: (percent: string, limit: string) => `${percent} % ved ${limit}`,
    overLimit: (percent: string, limit: string) => `${percent} % (≥ ${limit})`,
    percent: (percent: string) => `${percent} %`,
    ofTotal: (k: number, n: number, percent: string) => `${k} af ${n} (${percent} %)`,
    withoutKeyCards:
      'Alle tal i tabellen er regnet uden nøglekortreglen: dataene har ingen nøglekort, så alle modeller, også P, er regnet uden den. I opgaverne er nøglekortreglen en regneregel, som ved bordet. Ved storeslem er tallene fordelinger over grænsen, ikke en chance.',
    source: (deals: string, date: string) => `Kilde: Franks simuleringer (bridge-model, resultater-normal-model.md, ${date}) med ${deals} dobbeltdummy-fordelinger med majorfit.`,
    meaningTitle: 'Hvad tallene betyder',
    meaning: (points: string) =>
      `P giver ca. ${points} procentpoint flere rigtige udgangsbeslutninger og finder næsten dobbelt så mange lilleslemmer med samme præcision. Den normale model er lettere at regne ved bordet og er den, de fleste makkere bruger.`,
    caveatsTitle: 'Forbehold',
    caveats: 'Tallene er dobbeltdummy (perfekt spil med alle kort synlige), dataene har kun majorfit, nøglekortene er ikke med i dataene, og ved storeslem er der få fordelinger.',
    bergenTitle: 'Og Bergen-point?',
    bergen:
      'Marty Bergens metode lægger flere justeringer oven på hp: es og tier tæller op og damer og knægte ned (Adjust-3), tvivlsomme korte honnører trækker fra, og længde og kvalitetsfarver lægger til. Med fit bliver det dummypoint og Bergen-point. Den vægter honnører som P og støttepoint som den normale model, men kræver fire eller fem justeringer pr. hånd. Den er ikke med som egen model, fordi den ikke er lettere at regne ved bordet, og en hurtig prøve på dobbeltdummy-fordelingerne gav ikke bedre udgangsbeslutninger end de to modeller her.',
  },

  /** Ordlyden med den normale model, hp og støttepoint (SPEC-modelvalg.md); resten er fælles med P-modellen. */
  normal: {
    levelNames: {
      1: 'hp og makkers krav',
      2: 'støttepoint, og hvornår de må lægges til',
      3: 'niveaubeslutningen',
      4: 'farve eller sans og sammenlign metoder',
      5: 'blandede opgaver',
    } as Record<number, string>,
    todayPlan: (cards: number, level: number) => `${cards === 1 ? '1 kort' : `${cards} kort`} til opvarmning · lynrunde med hp · niveau ${level}`,
    techniqueList: [
      { key: 'anchors', name: 'Ankre', text: `Udgang, lilleslem og storeslem ved ${NL.game} – ${NL.slam} – ${NL.grand} point.` },
      {
        key: 'dummy',
        name: 'Kun bordet',
        text: `Kun bordet tæller støttepoint, og kun med mindst ${SP.mindstTrumf} trumf. Bordet er hånden med færrest trumf; den lange hånd tæller kun hp.`,
      },
      { key: 'shortness', name: 'Støttepoint 5-3-1', text: 'Renonce 5, singleton 3 og doubleton 1, kun i sidefarverne.' },
      { key: 'rules', name: 'To huskeregler', text: '"Fit først" og "Sans tæller stoppere, ikke længde".' },
      { key: 'patterns', name: 'Kortfarvepoint pr. mønster', text: 'Koblingen til fordelingssporet: 4-4-3-2 giver 1, 5-4-3-1 giver 3 og 6-4-3-0 giver 5.' },
    ],

    // Opgaverne
    honorsPrompt: 'Hvor mange hp har du?',
    fitCounts: (suit: string, you: number, partner: number) => `Fit fundet i ${suit}: du har ${you}, makker ${partner}`,
    distributionPrompt: 'Hvad er dine point nu?',
    terms: { honors: 'Kun hp', distribution: 'hp + støttepoint', notrump: 'Sansmodellen' } as Record<Terms, string>,
    partnerPrompt: (points: number) => `Du har ${points} point. Hvad skal makker have til udgang?`,

    // Facit
    hpFacit: (parts: readonly string[], hp: number) => (parts.length ? `${parts.join(' + ')} = ${hp} hp.` : 'Ingen honnører: 0 hp.'),
    hpPart: (kind: HonorKind, count: number, value: number) => {
      const names = { ace: ['es', 'es'], king: ['konge', 'konger'], queen: ['dame', 'damer'], jack: ['knægt', 'knægte'] }[kind];
      return `${count} ${count === 1 ? names[0] : names[1]} (${value})`;
    },
    distributionFacit: {
      dummy: (you: number, partner: number, hp: number, support: string, suits: readonly string[], total: number) =>
        `Du har ${you} trumf og makker ${partner}, så du er bordet: ${hp} hp + støttepoint ${support} (${suits.join(', ')}) = ${total} point.`,
      noShortness: (you: number, partner: number, hp: number) =>
        `Du har ${you} trumf og makker ${partner}, så du er bordet, men har ingen korthed i sidefarverne: ${hp} point.`,
      tooFew: (you: number, partner: number, hp: number) =>
        `Du har ${you} trumf og makker ${partner}, så du er bordet, men med kun ${you} trumf tæller du ingen støttepoint: ${hp} point.`,
      long: (you: number, partner: number, hp: number) => `Du har ${you} trumf og makker ${partner}, så makker er bordet, og du tæller kun hp: ${hp} point.`,
    },
    addFacit: {
      honors: 'Fittet er ikke bekræftet, så kun hp tæller. Støttepoint lægges først til, når fittet er fundet.',
      distribution: `Makker har mindst 5 kort i farven, og du har 3–4, så fittet er bekræftet, og du er bordet med mindst ${SP.mindstTrumf} trumf: hp + støttepoint.`,
      notrump: 'Efter 1NT og uden firekortsmajor spilles der sans: hp + ¼ pr. tier, ingen længdepoint, og stopperne tæller.',
    } as Record<Terms, string>,
    hands: (you: number, partner: number) => `Dig ${you} hp; makker ${partner} hp`,
    support: (who: Who, trumps: number, support: string, suits: readonly string[]) =>
      `${who === 'you' ? 'du' : 'makker'} er bordet med ${trumps} trumf og tæller støttepoint ${support} (${suits.join(', ')})`,
    noShortness: (who: Who, trumps: number) => `${who === 'you' ? 'du' : 'makker'} er bordet med ${trumps} trumf, men har ingen korthed i sidefarverne`,
    tooFewTrumps: (who: Who, trumps: number) => `${who === 'you' ? 'du' : 'makker'} er bordet, men har kun ${trumps} trumf, så der er ingen støttepoint`,
    decisionFacit: (parts: string, points: number, decision: string) => `${parts}: ${points} point. Kontrakten er ${decision}.`,
    neighbours: (points: number, limit: number, below: string, at: string) =>
      `${points} point ligger lige under grænsen ${limit}, så både ${below.toLowerCase()} og ${at.toLowerCase()} er rigtige.`,
    noGrandChance: 'Storeslem: for få fordelinger til en chance. Storeslem kræver alle fem nøglekort.',
    invite: {
      situation: (raekke: string, suit: string, lo: number, hi: number, trumps: number) =>
        raekke === '1M-2M'
          ? `Du åbner 1${suit}, og makker hæver til 2${suit} (${lo}–${hi} hp, mindst ${trumps} ${suit}).`
          : raekke === '1M-3M'
            ? `Du åbner 1${suit}, og makker hæver til 3${suit} (${lo}–${hi} hp, mindst ${trumps} ${suit}).`
            : `Du åbner 1NT (15–17 hp, jævn), og makker melder 2NT (${lo}–${hi} hp, jævn).`,
      prompt: 'Hvad melder du nu?',
      pass: 'Pas',
      invite: (bid: string) => `${bid} (invit)`,
      facit: (you: number, lo: number, hi: number, avg: string, limit: number) =>
        `Du har ${you} hp; makker har vist ${lo}–${hi} hp (i snit ${avg} i fordelingerne her), så parret har ${you + lo}–${you + hi} hp. Udgang kræver ca. ${limit}.`,
      frequency: (n: number, game: number, bid: string, pct: string, lo: string, hi: string) =>
        `Dobbeltdummy (perfekt spil med alle kort synlige, typisk ${lo}–${hi} stik for optimistisk): ${bid} holdt i ${game} af ${n} fordelinger af makkers mulige hænder og Øst–Vest (${pct} %).`,
      rule: 'Under 35 % er pas rigtigt, over 65 % udgang, og mellem 35 % og 65 % er det en invit.',
      right: (call: string) => `Rigtigt er ${call}.`,
    },
    open: {
      situation: (seat: 1 | 2): string => (seat === 1 ? 'Du er i 1. hånd og først til at melde.' : 'Du er i 2. hånd, og giveren har passet.'),
      prompt: 'Åbner du?',
      open: 'Åbn',
      pass: 'Pas',
      facit: (hp: number, a: number, b: number, sum: number) => `${hp} + ${a} + ${b} = ${sum} (hp plus de to længste farver).`,
      yes: 'Summen er mindst 20, så hånden kan åbnes.',
      no: 'Summen er under 20, så hånden passes.',
      differs: (hp: number, open: boolean) =>
        open
          ? `Med hp alene (${hp} hp) var hånden en pas, men længden i de to længste farver løfter den over 20.`
          : `Med hp alene (${hp} hp) var hånden en åbning, men de to længste farver er for korte til at nå 20.`,
      close: 'Så tæt på grænsen tæller kvaliteten: honnører i de lange farver og gode mellemkort tæller mere, mens singleton konge og doubleton dame eller knægt tæller mindre.',
      rule: 'Reglen er en tommelfingerregel, ikke en lov: uden for zonen kan du være lidt dristigere, og en tynd 5-4-hånd er ofte bedre at passe.',
      right: (call: string) => `Rigtigt er ${call}.`,
    },
    dd: {
      frequencies: (n: number, game: number, slam: number, trump: string, lo: string, hi: string) =>
        `Dobbeltdummy (perfekt spil med alle kort synlige, typisk ${lo}–${hi} stik for optimistisk): Nord–Syd fik mindst 10 stik i ${game} af ${n} fordelinger af Øst og Vest (4${trump}) og mindst 12 stik i ${slam} (6${trump}).`,
      gameFrequency: (n: number, game: number, trump: string, lo: string, hi: string) =>
        `Dobbeltdummy (perfekt spil med alle kort synlige, typisk ${lo}–${hi} stik for optimistisk): Nord–Syd fik mindst 10 stik i ${game} af ${n} fordelinger af Øst og Vest (4${trump}).`,
      wasted: (parts: string[]) => `Honnører over makkers korthed er ofte spildte: ${parts.join('; ')}.`,
      wastedPart: (cards: string, opposite: number) => `${cards} over makkers ${opposite} kort`,
      weakTrumps: (top: number) => `Parret har kun ${top} af de fem øverste trumfkort (E, K, D, B, 10).`,
      strongTrumps: (top: number) => `Parret har ${top} af de fem øverste trumfkort (E, K, D, B, 10).`,
      eightTrumps: 'Parret har kun 8 trumf.',
      extraTrumps: (trumps: number) => `Parret har ${trumps} trumf, mindst én ud over fittet på 8.`,
      agree: (contract: string) => `Dobbeltdummy og modellen er enige: ${contract.toLowerCase()}.`,
      disagree: (dd: string, model: string) => `Dobbeltdummy giver ${dd.toLowerCase()}, hvor modellen giver ${model.toLowerCase()}.`,
      neighbour: (next: string) => `${upperFirst(next)} holder i mindst 40 % af fordelingerne, så den er også rigtig.`,
      fit: (trumps: number) => `Parret har ${trumps} trumf.`,
      nearLimit: (points: number, limit: number) => `Parrets point (${points}) ligger tæt på grænsen ${limit}.`,
    },

    // Regnskabet
    rows: { hp: 'Hp', trumps: 'Trumf', support: 'Støttepoint', points: 'Point' },
    total: (points: number, who: string) => `Parrets point = ${points} · bordet: ${who}`,
    dummyWho: { you: 'dig', partner: 'makker' } as Record<Who, string>,

    // Opvarmningen
    deckGroups: {
      anker: 'Ankre',
      korthed: 'Støttepoint 5-3-1',
      regel: 'Reglen for støttepoint',
      moenster: 'Kortfarvepoint pr. mønster',
      makker: 'Hvad makker skal have',
    } as Record<NormalDeckGroup, string>,
    anchorPrompt: { game: 'Grænsen for udgang: point ≥ ?', slam: 'Grænsen for lilleslem: point ≥ ?', grand: 'Grænsen for storeslem: point ≥ ?' } as Record<string, string>,
    shortnessPrompt: (length: number) => `Støttepoint for en ${['renonce', 'singleton', 'doubleton'][length]}?`,
    rulePrompt: 'Hvem tæller støttepoint?',
    ruleChoices: {
      both: 'Begge hænder',
      dummy: 'Kun bordet',
      dummy3: `Kun bordet med mindst ${SP.mindstTrumf} trumf`,
      none: 'Ingen',
    } as Record<RuleChoice, string>,

    help: {
      // Niveauet står for sig i help.levelRule, så hvert emne i titlens ⓘ har højst to sætninger (../SPEC-navigation-og-layout.md, del 4).
      screen: `Håndevaluering træner at regne din hånd og at vælge niveau ud fra parrets point med hp og støttepoint: hp for begge hænder, og bordet tæller støttepoint, når det har mindst ${SP.mindstTrumf} trumf. Under Indstillinger kan Franks P-model vælges i stedet.`,
      today:
        'Dagens plan: opvarmning med nøgletal og kortfarvepoint pr. mønster (de kort, Leitner-systemet har sat til i dag, og op til 3 nye), en lynrunde med hp og opgaver på dit niveau.',
      techniques:
        'Nøgletallene og huskereglerne med hp og støttepoint. Ankrene, reglen for støttepoint, korthed, kortfarvepoint pr. mønster og hvad makker skal have øves i opvarmningen.',
      level:
        'Niveau 1: hp og hvad makker skal have. 2: støttepoint, og hvornår de må lægges til. 3: niveaubeslutningen. 4: farve eller sans og sammenlign metoder. 5: blandede opgaver. Spildte værdier og Turneringsform er kun med P-modellen.',
      exercises: {
        honors: 'Hp er E 4, K 3, D 2 og B 1. Inden for 8 s giver 10 XP, ellers 5.',
        distribution: `Fittet er bekræftet. Bordet er hånden med færrest trumf; har du færrest trumf og mindst ${SP.mindstTrumf}, er du bordet og lægger støttepoint til dine hp: renonce 5, singleton 3 og doubleton 1 i sidefarverne. Ellers er svaret dine hp. Inden for 20 s giver 10 XP.`,
        add: `Støttepoint må først lægges til, når fittet er bekræftet, og kun af bordet med mindst ${SP.mindstTrumf} trumf. Uden fit tæller kun hp, og i sans gælder sansmodellen: hp + ¼ pr. tier og stoppere i stedet for længde.`,
        decision: `Parrets point er begge hænders hp plus bordets støttepoint. Under ${NL.game} er delkontrakt, fra ${NL.game} udgang, fra ${NL.slam} lilleslem (højst ét nøglekort må mangle: de fire es og trumfkongen) og fra ${NL.grand} storeslem (alle fem nøglekort). Lige under en grænse (${NL.game - 1} og ${NL.slam - 1}) er begge nabovalg rigtige.`,
        partner: `Udgang kræver ${NL.game} point, så makker skal have ${NL.game} minus dine point. Dine point er dine hp, plus støttepoint, når du er bordet med mindst ${SP.mindstTrumf} trumf.`,
        invite: 'Du åbner, og makker har meldt et interval med kendt hp, men hånden kendes ikke. Svaret er frekvensen over de fordelinger, der passer til meldingerne, med dobbeltdummy: under 35 % udgang er pas rigtigt, over 65 % udgang, og imellem er det en invit (kun efter 1M-2M).',
        open: 'I 1. og 2. hånd er 20-reglen: hp plus længden af de to længste farver, og fra 20 åbner du. Den er en tommelfingerregel, hvor honnører i de lange farver tæller mere end i sidefarverne.',
      } as Partial<Record<Exercise, string>>,
      count: `Regnskabet med hp og støttepoint: hp for dig og makker, antal trumf og støttepoint. Bordet er hånden med færrest trumf (ved lige mange den, der giver flest støttepoint); det tæller støttepoint i sidefarverne, når det har mindst ${SP.mindstTrumf} trumf. Den lange hånd tæller kun hp. Parrets point er summen.`,
      facit: `Facit regnes med hp og støttepoint: hp, bordets støttepoint og parrets point mod grænserne ${NL.game} – ${NL.slam} – ${NL.grand}. Chancen er dobbeltdummy fra Franks simuleringer og vises som naturlig frekvens, fx 3 ud af 5 gange.`,
      deck: {
        anker: `Ankrene for niveaubeslutningen med hp og støttepoint: udgang ved ${NL.game} point, lilleslem ved ${NL.slam} og storeslem ved ${NL.grand}.`,
        korthed: `Støttepoint: renonce 5, singleton 3 og doubleton 1. Kun bordet tæller dem, kun med mindst ${SP.mindstTrumf} trumf og kun i sidefarverne.`,
        regel: `Bordet er hånden med færrest trumf. Kun bordet tæller støttepoint, og kun med mindst ${SP.mindstTrumf} trumf; den lange hånd tæller kun hp.`,
        moenster: 'Kortfarvepoint pr. mønster er summen over farverne: 5 for en renonce, 3 for en singleton og 1 for en doubleton.',
        makker: `Udgang kræver ${NL.game} point, så makker skal have ${NL.game} minus dine point.`,
      } as Record<NormalDeckGroup, string>,
    },
  },

  help: {
    chooseLevel: 'Her øver du ét niveau ad gangen: fire opgaver af det niveau, du vælger, uden opvarmning og lynrunde. Svarene tæller i statistikken, men giver ingen XP og ingen streak og ændrer ikke dit tilpassede niveau.',
    screen:
      'Håndevaluering træner at regne din hånd med Franks P-model: honnørpoint (E 5, K 3, D 1½, B ½, 10 ¼), og når fittet er fundet også trumflængde og korthed; parrets P afgør niveauet.',
    /** Emnet Niveau i titlens ⓘ, ens for de to modeller. */
    levelRule: 'Niveauet stiger, når over 90 % af de seneste 20 svar er rigtige, og falder under 80 %.',
    today:
      'Dagens plan: opvarmning med nøgletal og kortfarvepoint pr. mønster (de kort, Leitner-systemet har sat til i dag, og op til 3 nye), en lynrunde med honnørpoint og opgaver på dit niveau.',
    start:
      'En session tager ca. 5 minutter: opvarmning (45 s), lynrunde (45 s), niveauopgaver (150 s) og status. Timeren er blød, så opgaven, du er i gang med, gøres altid færdig, og dagen tæller i streaken, når status vises.',
    techniques: 'Nøgletallene og huskereglerne fra P-modellen. Ankrene, genvejen, korthed, stikforventningen og kortfarvepoint pr. mønster øves i opvarmningen.',
    settings: 'Modellen, dit niveau og Håndevalueringens egen eksport og import.',
    model:
      'Modellen, opgaverne regnes med. Hp og støttepoint er standard: hp for begge hænder og støttepoint for bordet. Franks P-model regner med honnørpoint, trumflængde og korthed i begge hænder og giver flere rigtige udgangsbeslutninger. Niveau, XP, streak og træfsikkerhed er fælles for de to modeller.',
    whichModel:
      'De to modeller side om side: hvordan point regnes, grænserne og tallene fra Franks simuleringer. Knapperne vælger modellen i opgaverne; det samme valg står under Indstillinger.',
    modelNumbers:
      'Rigtige udgangsbeslutninger er de fordelinger, hvor modellen melder 4M, og 4M holder, eller ikke melder den, og 4M går ned. Ved lilleslem er første række andelen af de meldte slemmer, der holder, og anden række andelen af de slemmer, der holder, som modellen finder.',
    data: 'Håndevaluering har sine egne data. En kopi kan eksporteres som fil; en import viser først et resumé og erstatter så dataene her. De andre spors data røres ikke.',
    level:
      'Niveau 1: honnørpoint og hvad makker skal have. 2: fordelingsled, og hvornår de må lægges til. 3: niveaubeslutningen og spildte værdier. 4: farve eller sans og sammenlign metoder. 5: turneringsform og blandede opgaver.',
    exercises: {
      honors: 'Honnørpointene er E 5, K 3, D 1½, B ½ og 10 ¼. Genvejen er hp + 1 pr. es − ½ pr. dame − ½ pr. knægt + ¼ pr. tier. Inden for 8 s giver 10 XP, ellers 5.',
      distribution:
        'Fittet er bekræftet, så fordelingen tæller: 1½ pr. trumf ud over 4, minus 1½ pr. trumf under 4, og korthed 5-3-1 (renonce, singleton, doubleton) i sidefarverne. Svaret er din p; inden for 20 s giver 10 XP.',
      add: 'Fordelingen må først lægges til, når fittet er bekræftet. Uden fit tæller kun honnørpointene, og i sans gælder sansmodellen: hp + ¼ pr. tier og stoppere i stedet for længde.',
      decision:
        'Parrets P er din og makkers p lagt sammen. Under 28½ er delkontrakt, fra 28½ udgang, fra 35 lilleslem (højst ét nøglekort må mangle: de fire es og trumfkongen) og fra 41 storeslem (alle fem nøglekort). Inden for ½ point af en grænse er begge nabovalg rigtige.',
      partner: 'Udgang kræver P = 28½, så makker skal have 28½ minus dine point. Du taster svaret med ½ og ¼.',
      strain: 'Fit først: med et 8+ major-fit giver farvekontrakten 2–4 stik mere end sans. Uden major-fit og med alle fire farver stoppet er 3NT rigtigt.',
      wasted: 'Makker har vist korthed. En konge i den farve er spildt og koster 1; en dame eller knægt koster ikke noget. Svaret er din nye p.',
      compare:
        'Begge hænder med fit, og hp og Zar med tal og beslutning. De to er uenige, og svaret er den metode, der giver P-modellens kontrakt. Udgang fra 23 hp, 52 ZP og P = 28½.',
      form: 'Niveaubeslutningen med turneringsformen: ved holdturnering i zonen er udgang rigtig fra P ≈ 27½ (ca. 37 % for 4M), uden for zonen fra 28 (45 %) og ved parturnering fra 28½ (50 %). Inden for ½ point af grænsen er begge nabovalg rigtige.',
      invite: 'Du åbner, og makker har meldt et interval med kendt hp, men hånden kendes ikke. Svaret er frekvensen over de fordelinger, der passer til meldingerne, med dobbeltdummy: under 35 % udgang er pas rigtigt, over 65 % udgang, og imellem er det en invit (kun efter 1M-2M).',
      open: 'I 1. og 2. hånd er 20-reglen: hp plus længden af de to længste farver, og fra 20 åbner du. Den er en tommelfingerregel, hvor honnører i de lange farver tæller mere end i sidefarverne.',
    } as Record<Exercise, string>,
    count:
      'Regnskabet for dig og makker: honnørpoint, trumflængde (1½ pr. trumf ud over 4, minus 1½ pr. trumf under 4), korthed i sidefarverne og spildte konger. p er summen, og P er parrets samlede p. Stikforventningen kommer fra tabellen i MODEL.md.',
    auction:
      'Meldingerne viser, hvad der er kendt: et bekræftet fit, makkers åbning med hp-intervallet fra systemfilen eller makkers viste korthed. Begge hænder er synlige i denne version.',
    facit:
      'Facit regnes af P-modellen: honnørpoint, trumflængde og korthed, parrets P og tabellen over stik og chancer. Chancen vises som naturlig frekvens, fx 3 ud af 5 gange.',
    status: 'Sessionens resultat. Streak og XP er Håndevalueringens egne, adskilt fra de andre spor.',
    deck: {
      anker: 'Ankrene for niveaubeslutningen: udgang ved P = 28½, lilleslem ved 35 og storeslem ved 41. Du taster tallet med ½.',
      korthed: 'Kortfarvepoint i farvekontrakt: renonce 5, singleton 3 og doubleton 1. De tælles i begge hænder, men kun i sidefarverne.',
      genvej: 'Genvejen fra hp til honnørpoint: + 1 pr. es, − ½ pr. dame, − ½ pr. knægt og + ¼ pr. tier. Kongen er den samme.',
      moenster: 'Kortfarvepoint pr. mønster er summen over farverne: 5 for en renonce, 3 for en singleton og 1 for en doubleton.',
      makker: 'Udgang kræver P = 28½, så makker skal have 28½ minus dine point.',
      stik: 'Stikforventningen er tabellen fra MODEL.md. Huskeversionen er P/3, som ligger inden for 0,2 stik fra P = 24 til 32.',
    } as Record<DeckGroup, string>,
  },
};

export type Texts = typeof DA;

const EN: Texts = {
  title: 'Hand evaluation',
  back: 'Back to the front page',
  backToHome: 'Back to Hand evaluation',
  saveFailed: 'Your data could not be saved in the browser. A copy can be exported under Settings.',

  rank: rankEn,
  card: (card: Card) => `${SUITS[Math.floor(card / 13)]}${rankEn(card % 13)}`,
  you: 'You',
  partner: 'Partner',

  level: (n: number) => `Level ${n}`,
  levelNames: {
    1: "honour points and partner's needs",
    2: 'distribution points, and when they may be added',
    3: 'the level decision and wasted values',
    4: 'suit or notrump and compare methods',
    5: 'form of scoring and mixed tasks',
  },
  streak: 'Streak',
  daysInRow: (n: number): string => (n === 1 ? 'day in a row' : 'days in a row'),
  xp: 'XP',
  today: 'Today',
  todayPlan: (cards: number, level: number) =>
    `${cards === 1 ? '1 card' : `${cards} cards`} in the warm-up · lightning round with honour points · level ${level}`,
  doneToday: "Today's session is complete. You can take another one.",
  ownTrack: 'Hand evaluation has its own streak and XP, separate from the other tracks.',
  start: "Start today's session",
  chooseLevel: 'Choose level',
  levelsTitle: 'The levels',
  chooseLevelText: 'Or four tasks of a chosen level:',
  levelButton: (n: number) => `Level ${n}`,
  yourLevel: 'Your level',
  chosenMeta: (level: number, n: number, total: number) => `Level ${level} · task ${Math.min(n, total)} of ${total}`,
  chosenDone: (level: number) => `Level ${level} is complete`,
  chosenNote: (level: number) => `The answers count in the statistics, but give no XP and do not move your level (${level}).`,
  sameLevelAgain: 'Same level again',
  techniques: 'Memory techniques',
  techniqueList: [
    { key: 'anchors', name: 'Anchors', text: 'Game, small slam and grand slam at P = 28½ – 35 – 41.' },
    { key: 'tricks', name: 'Tricks ≈ P/3', text: 'The short version of the expected tricks. It is within 0.2 tricks of the table from P = 24 to 32.' },
    { key: 'shortcut', name: 'The shortcut', text: 'Honour points = HCP + 1 per ace − ½ per queen − ½ per jack + ¼ per ten.' },
    { key: 'shortness', name: 'Shortness 5-3-1', text: 'Void 5, singleton 3 and doubleton 1, in both hands, but only in the side suits.' },
    { key: 'rules', name: 'Three rules', text: '"Fit first", "Only the king is wasted" and "Notrump counts stoppers, not length".' },
    { key: 'patterns', name: 'Shortness points per pattern', text: 'The link to the distribution track: 4-4-3-2 gives 1, 5-4-3-1 gives 3 and 6-4-3-0 gives 5.' },
  ],
  settings: 'Settings',
  data: 'Your data',
  exportReminder: 'It is more than a month since you last saved a copy of your Hand evaluation data.',
  exportNow: 'Export now',

  phases: { warmup: 'Warm-up', lightning: 'Lightning round', level: 'Level', status: 'Status' },
  sessionMeta: (xp: number) => `${xp} XP`,
  stop: 'Stop the session',
  exercises: {
    honors: 'Honour points',
    distribution: 'Distribution points',
    add: 'May it be added?',
    decision: 'The level decision',
    partner: 'What partner needs',
    strain: 'Suit or notrump',
    wasted: 'Wasted values',
    compare: 'Compare methods',
    form: 'Form of scoring',
    invite: 'Bid on',
    open: 'Open or pass?',
  },

  auction: 'Bidding',
  fitFound: (suit: string) => `Fit found in ${suit}`,
  partnerOpens: (call: string, range: string) => `Partner opens ${call} (${range} HCP)`,
  shortnessShown: (suit: string) => `Partner has shown shortness in ${suit}`,

  count: 'Count',
  rows: { honors: 'Honour points', trump: 'Trump length', shortness: 'Shortness', wasted: 'Wasted values', p: 'p' },
  total: (P: string, tricks: string) => `P = ${P} · tricks ≈ ${tricks}`,

  honorsPrompt: 'How many honour points do you have?',
  distributionPrompt: (suit: string) => `The fit in ${suit} is confirmed. What is your p now?`,
  addPrompt: 'Which terms count for your hand now?',
  terms: { honors: 'Honour points only', distribution: 'Honour points + distribution', notrump: 'The notrump model' },
  decisionPrompt: 'Which level?',
  methods: { hcp: 'HCP', zar: 'Zar' },
  pointUnits: { hcp: 'HCP', zar: 'ZP' },
  methodLine: (name: string, you: number, partner: number, total: number, unit: string, decision: string, limit: number) =>
    `${name}: ${you} + ${partner} = ${total} ${unit} → ${decision} (limit ${limit})`,
  comparePrompt: 'HCP and Zar disagree. Which is right?',
  forms: { impVulnerable: 'Teams (IMPs), vulnerable', impNotVulnerable: 'Teams (IMPs), not vulnerable', pairs: 'Pairs' } as Record<Form, string>,
  decisions: { partscore: 'Partscore', game: 'Game', slam: 'Small slam', grand: 'Grand slam' },
  partnerPrompt: (p: string) => `You have ${p}. What does partner need for game?`,
  strainPrompt: 'Which game?',
  wastedPrompt: (suit: string) => `Partner has shown shortness in ${suit}. What is your p now?`,
  answers: 'Answers',
  half: 'A half',
  quarter: 'A quarter',
  erase: 'Delete',
  ok: 'OK',

  facit: 'Answer',
  right: 'Right',
  rightSlow: 'Right, but over the time limit',
  wrong: 'Wrong',
  gained: (xp: number) => `+${xp} XP`,
  next: 'Next',
  yourAnswer: (text: string) => `Your answer: ${text}`,
  shortcutFacit: (hcp: number, parts: readonly string[], total: string) =>
    `The shortcut: ${hcp} HCP${parts.length ? ` ${parts.join(' ')}` : ''} = ${total} honour points.`,
  shortcutPart: (kind: ShortcutKind, count: number, value: string) => {
    const names = { ace: ['ace', 'aces'], queen: ['queen', 'queens'], jack: ['jack', 'jacks'], ten: ['ten', 'tens'] }[kind];
    return `${value} (${count === 1 ? names[0] : `${count} ${names[1]}`})`;
  },
  honorsPart: (points: string) => `Honour points ${points}`,
  trumpPart: (points: string, trumps: number) => `trump length ${points} (${trumps} trumps)`,
  shortnessPart: (points: string, suits: readonly string[]) => `shortness ${points} (${suits.join(', ')})`,
  shortSuit: (length: number, suit: string) => `${['void', 'singleton', 'doubleton'][length]} in ${suit}`,
  wastedPart: (points: string, kings: readonly string[]) => `wasted values ${points} (${kings.join(' and ')} opposite partner's shortness)`,
  pFacit: (parts: readonly string[], p: string) => `${parts.join(', ')}: p = ${p}.`,
  pHand: (who: string, parts: readonly string[], p: string) => `${who}: ${lowerFirst(parts.join(', '))}, p = ${p}.`,
  compareRight: (method: string) => `${method} is right.`,
  hcpTooHigh: (dist: string, adj: string, hcp: number, P: string) =>
    `HCP missed that the distribution adds too little: trump length and shortness add ${dist} and aces, queens, jacks and tens ${adj}, so ${hcp} HCP is only P = ${P}.`,
  hcpTooLow: (dist: string, adj: string, hcp: number, P: string) =>
    `HCP missed the distribution: trump length and shortness add ${dist} and aces, queens, jacks and tens ${adj}, so ${hcp} HCP becomes P = ${P}.`,
  zarTooHigh: (length: number, controls: number, dist: string) =>
    `Zar missed that length and controls are not the same as a fit: Zar gives ${length} ZP for length and ${controls} ZP for controls, but P gives only ${dist} for trump length and shortness in the side suits.`,
  zarTooLow: (length: number, controls: number, dist: string) =>
    `Zar missed the fit: P gives ${dist} for trump length and shortness in the side suits, while Zar gives only ${length} ZP for length and ${controls} ZP for controls.`,
  formFacit: (form: string, percent: number, contract: string, limit: string) => `${form}: game is right from about ${percent} % for ${contract}, i.e. P ≥ ${limit}.`,
  trumpShortNote: 'Shortness in the trump suit does not count: a short trump suit gives no ruffs.',
  onlyKingNote: "Only the king is wasted: a queen or jack opposite partner's shortness costs nothing.",
  partnerFacit: (game: string, you: string, needs: string) => `${game} − ${you} = ${needs}: partner needs ${needs}.`,
  addFacit: {
    honors: 'The fit is not confirmed, so only the honour points count. Distribution is added only once the fit is found.',
    distribution: 'Partner has at least 5 cards in the suit and you have at least 3, so the fit is confirmed: honour points + trump length and shortness.',
    notrump: 'After 1NT and without a four-card major you play notrump: HCP + ¼ per ten, no length points, and the stoppers count.',
  },
  decisionFacit: (you: string, partner: string, P: string, decision: string) => `P = ${you} + ${partner} = ${P}: ${decision}.`,
  tricksLine: (tricks: string) => `Expected tricks: about ${tricks}.`,
  chanceLine: (contract: string, k: number, n: number) =>
    k === 0 ? `${contract} almost never makes.` : k === n ? `${contract} almost always makes.` : `${contract} makes about ${k} times in ${n}.`,
  neighbours: (limit: string, below: string, at: string) =>
    `P is within ½ point of the limit ${limit}, so both ${below.toLowerCase()} and ${at.toLowerCase()} are right.`,
  keyCardsNote: (missing: number, king: string | null, aces: number) => {
    const parts = [king, aces ? ['an ace', 'two aces', 'three aces', 'four aces'][aces - 1] : null].filter(Boolean);
    return `The pair is missing ${missing} key cards (${parts.join(' and ')}), so small slam is too much.`;
  },
  caveat: (lo: string, hi: string) => `The figures are double dummy (perfect play with all cards visible) and typically ${lo}–${hi} tricks too optimistic.`,
  strainMajor: (contract: string, trumps: number, gain: string) => `Fit first: with ${trumps} trumps ${contract} takes about ${gain} tricks more than notrump.`,
  strainNotrump: (lo: number, hi: number, k: number, n: number) =>
    `No major fit, and all four suits are stopped: 3NT. With ${lo}–${hi} HCP, 3NT makes about ${k} times in ${n} with all suits stopped.`,

  deckGroups: {
    anker: 'Anchors',
    korthed: 'Shortness 5-3-1',
    genvej: 'The shortcut',
    moenster: 'Shortness points per pattern',
    makker: 'What partner needs',
    stik: 'Expected tricks',
  },
  anchorPrompt: { game: 'The limit for game: P ≥ ?', slam: 'The limit for small slam: P ≥ ?', grand: 'The limit for grand slam: P ≥ ?' },
  shortnessPrompt: (length: number) => `Shortness points for a ${['void', 'singleton', 'doubleton'][length]}?`,
  shortcutPrompt: (kind: ShortcutKind) => `The shortcut: what is added to HCP per ${kind}?`,
  patternPrompt: (pattern: string) => `Shortness points for the pattern ${pattern}?`,
  tricksPrompt: (P: string) => `P = ${P}. How many tricks on average?`,
  deckFacit: (answer: string) => `Answer: ${answer}`,
  mnemonic: (value: string) => `The short version P/3 gives ${value}.`,

  sessionDone: 'The session is complete',
  sessionScore: (correct: number, total: number) => `${correct} of ${total} right`,
  sessionXp: (xp: number) => `${xp} XP in this session`,
  levelNow: (n: number, name: string) => `Level ${n}: ${name}`,
  toHome: 'To the Hand evaluation front page',

  levelInfo: 'Level',
  dataHelp: 'Your Hand evaluation data is stored only in this browser. A copy can be saved as a file and loaded again on another device.',
  exportData: 'Export data',
  importData: 'Import data',
  importFile: 'Choose a file with Hand evaluation data',
  exported: 'The file has been saved.',
  imported: 'The data has been imported.',
  importErrors: {
    json: 'The file is not valid JSON.',
    'not-haandevaluering': 'The file does not contain Hand evaluation data.',
    newer: 'The file is from a newer version of the app.',
    invalid: 'The file is invalid.',
  },
  importSummary: (xp: number, items: number, sessions: number, streak: number) =>
    `The file has ${xp} XP, ${items} cards in the deck, ${sessions} sessions and a streak of ${streak}. Should the data here be replaced?`,
  cancel: 'Cancel',
  replace: 'Replace',
  lastExport: (date: string) => `Last export: ${date}.`,
  neverExported: 'You have not exported yet.',
  dateText: (day: string) => {
    const [y, m, d] = dayParts(day);
    return `${d} ${MONTHS_EN[m - 1]} ${y}`;
  },

  models: { normal: 'HCP and support points', p: 'The P model' },
  modelCard: 'Model',
  standardModel: (name: string) => `${name} (default)`,
  whichModel: 'Which model?',
  modelBack: { home: 'Back to Hand evaluation', settings: 'Back to Settings', session: 'Back to the session' },
  modelNextSession: 'The new choice applies from the next session.',
  modelScreen: {
    intro: "Hand evaluation can count with two models. Both value the pair's total points once the fit is found and choose the level by fixed limits.",
    how: {
      normal: `HCP for both hands. Dummy, the hand with fewer trumps, adds support points when it has at least ${SP.mindstTrumf} trumps: void ${SP.renonce}, singleton ${SP.singleton} and doubleton ${SP.doubleton} in the side suits. The long hand counts only HCP, and there are no length points.`,
      p: "Honour points (A 5, K 3, Q 1½, J ½ and 10 ¼) for both hands, and once the fit is found, both add trump length (1½ per trump beyond 4) and shortness 5-3-1 in the side suits. The pair's P is the two p added together.",
    },
    limits: (game: string, slam: string, grand: string) => `Game, small slam and grand slam: ${game} – ${slam} – ${grand}.`,
    exampleTitle: 'The example',
    example: (suit: string) => `The same two hands with a fit in ${suit}, counted with each model:`,
    numbersTitle: "The figures from Frank's simulations",
    rows: {
      game: 'Right game decisions (4M)',
      slamPrecision: 'Small slam: makes when the model bids it',
      slamCoverage: 'Small slam: share of the making slams that the model finds',
      grand: 'Grand slam above the limit',
    },
    atLimit: (percent: string, limit: string) => `${percent}% at ${limit}`,
    overLimit: (percent: string, limit: string) => `${percent}% (≥ ${limit})`,
    percent: (percent: string) => `${percent}%`,
    ofTotal: (k: number, n: number, percent: string) => `${k} of ${n} (${percent}%)`,
    withoutKeyCards:
      'All figures in the table are counted without the key card rule: the data has no key cards, so all models, P included, are counted without it. In the tasks the key card rule is a counting rule, as at the table. For grand slam the figures are deals above the limit, not a chance.',
    source: (deals: string, date: string) => `Source: Frank's simulations (bridge-model, resultater-normal-model.md, ${date}) with ${deals} double-dummy deals with a major fit.`,
    meaningTitle: 'What the figures mean',
    meaning: (points: string) =>
      `P gives about ${points} percentage points more right game decisions and finds almost twice as many small slams with the same precision. The normal model is easier to count at the table and is the one most partners use.`,
    caveatsTitle: 'Caveats',
    caveats: 'The figures are double dummy (perfect play with all cards visible), the data has only major fits, the key cards are not in the data, and for grand slam there are few deals.',
    bergenTitle: 'And Bergen points?',
    bergen:
      "Marty Bergen's method puts several adjustments on top of HCP: aces and tens count up and queens and jacks down (Adjust-3), dubious short honours subtract, and length and quality suits add. With a fit it becomes dummy points and Bergen points. It weighs honours like P and support points like the normal model, but needs four or five adjustments per hand. It is not included as a model of its own, because it is not easier to count at the table, and a quick test on the double-dummy deals gave no better game decisions than the two models here.",
  },

  normal: {
    levelNames: {
      1: 'HCP and what partner needs',
      2: 'support points, and when they may be added',
      3: 'the level decision',
      4: 'suit or notrump and compare methods',
      5: 'mixed tasks',
    },
    todayPlan: (cards: number, level: number) => `${cards === 1 ? '1 card' : `${cards} cards`} in the warm-up · lightning round with HCP · level ${level}`,
    techniqueList: [
      { key: 'anchors', name: 'Anchors', text: `Game, small slam and grand slam at ${NL.game} – ${NL.slam} – ${NL.grand} points.` },
      {
        key: 'dummy',
        name: 'Only dummy',
        text: `Only dummy counts support points, and only with at least ${SP.mindstTrumf} trumps. Dummy is the hand with fewer trumps; the long hand counts only HCP.`,
      },
      { key: 'shortness', name: 'Support points 5-3-1', text: 'Void 5, singleton 3 and doubleton 1, only in the side suits.' },
      { key: 'rules', name: 'Two rules', text: '"Fit first" and "Notrump counts stoppers, not length".' },
      { key: 'patterns', name: 'Shortness points per pattern', text: 'The link to the distribution track: 4-4-3-2 gives 1, 5-4-3-1 gives 3 and 6-4-3-0 gives 5.' },
    ],

    honorsPrompt: 'How many HCP do you have?',
    fitCounts: (suit: string, you: number, partner: number) => `Fit found in ${suit}: you have ${you}, partner ${partner}`,
    distributionPrompt: 'What are your points now?',
    terms: { honors: 'HCP only', distribution: 'HCP + support points', notrump: 'The notrump model' },
    partnerPrompt: (points: number) => `You have ${points} points. What does partner need for game?`,

    hpFacit: (parts: readonly string[], hp: number) => (parts.length ? `${parts.join(' + ')} = ${hp} HCP.` : 'No honours: 0 HCP.'),
    hpPart: (kind: HonorKind, count: number, value: number) => {
      const names = { ace: ['ace', 'aces'], king: ['king', 'kings'], queen: ['queen', 'queens'], jack: ['jack', 'jacks'] }[kind];
      return `${count} ${count === 1 ? names[0] : names[1]} (${value})`;
    },
    distributionFacit: {
      dummy: (you: number, partner: number, hp: number, support: string, suits: readonly string[], total: number) =>
        `You have ${you} trumps and partner ${partner}, so you are dummy: ${hp} HCP + support points ${support} (${suits.join(', ')}) = ${total} points.`,
      noShortness: (you: number, partner: number, hp: number) =>
        `You have ${you} trumps and partner ${partner}, so you are dummy, but you have no shortness in the side suits: ${hp} points.`,
      tooFew: (you: number, partner: number, hp: number) =>
        `You have ${you} trumps and partner ${partner}, so you are dummy, but with only ${you} trumps you count no support points: ${hp} points.`,
      long: (you: number, partner: number, hp: number) => `You have ${you} trumps and partner ${partner}, so partner is dummy, and you count only HCP: ${hp} points.`,
    },
    addFacit: {
      honors: 'The fit is not confirmed, so only HCP count. Support points are added only once the fit is found.',
      distribution: `Partner has at least 5 cards in the suit and you have 3–4, so the fit is confirmed and you are dummy with at least ${SP.mindstTrumf} trumps: HCP + support points.`,
      notrump: 'After 1NT and without a four-card major you play notrump: HCP + ¼ per ten, no length points, and the stoppers count.',
    },
    hands: (you: number, partner: number) => `You ${you} HCP; partner ${partner} HCP`,
    support: (who: Who, trumps: number, support: string, suits: readonly string[]) =>
      `${who === 'you' ? 'you are dummy' : 'partner is dummy'} with ${trumps} trumps and ${who === 'you' ? 'count' : 'counts'} support points ${support} (${suits.join(', ')})`,
    noShortness: (who: Who, trumps: number) =>
      `${who === 'you' ? 'you are dummy' : 'partner is dummy'} with ${trumps} trumps, but ${who === 'you' ? 'have' : 'has'} no shortness in the side suits`,
    tooFewTrumps: (who: Who, trumps: number) =>
      `${who === 'you' ? 'you are dummy' : 'partner is dummy'}, but ${who === 'you' ? 'have' : 'has'} only ${trumps} trumps, so there are no support points`,
    decisionFacit: (parts: string, points: number, decision: string) => `${parts}: ${points} points. The contract is ${decision}.`,
    neighbours: (points: number, limit: number, below: string, at: string) =>
      `${points} points is just below the limit ${limit}, so both ${below.toLowerCase()} and ${at.toLowerCase()} are right.`,
    noGrandChance: 'Grand slam: too few deals for a chance. Grand slam needs all five key cards.',
    invite: {
      situation: (raekke: string, suit: string, lo: number, hi: number, trumps: number) =>
        raekke === '1M-2M'
          ? `You open 1${suit} and partner raises to 2${suit} (${lo}–${hi} HCP, at least ${trumps} ${suit}).`
          : raekke === '1M-3M'
            ? `You open 1${suit} and partner raises to 3${suit} (${lo}–${hi} HCP, at least ${trumps} ${suit}).`
            : `You open 1NT (15–17 HCP, balanced) and partner bids 2NT (${lo}–${hi} HCP, balanced).`,
      prompt: 'What do you bid now?',
      pass: 'Pass',
      invite: (bid: string) => `${bid} (invitation)`,
      facit: (you: number, lo: number, hi: number, avg: string, limit: number) =>
        `You have ${you} HCP; partner has shown ${lo}–${hi} HCP (${avg} on average in these deals), so the pair has ${you + lo}–${you + hi} HCP. Game needs about ${limit}.`,
      frequency: (n: number, game: number, bid: string, pct: string, lo: string, hi: string) =>
        `Double dummy (perfect play with all cards visible, typically ${lo}–${hi} tricks optimistic): ${bid} made in ${game} of ${n} deals of partner's possible hands and East–West (${pct}%).`,
      rule: 'Under 35% pass is right, over 65% game, and between 35% and 65% it is an invitation.',
      right: (call: string) => `The right call is ${call}.`,
    },
    open: {
      situation: (seat: 1 | 2): string => (seat === 1 ? 'You are in 1st seat and first to bid.' : 'You are in 2nd seat, and the dealer has passed.'),
      prompt: 'Do you open?',
      open: 'Open',
      pass: 'Pass',
      facit: (hp: number, a: number, b: number, sum: number) => `${hp} + ${a} + ${b} = ${sum} (HCP plus the two longest suits).`,
      yes: 'The total is at least 20, so the hand can be opened.',
      no: 'The total is under 20, so the hand is passed.',
      differs: (hp: number, open: boolean) =>
        open
          ? `With HCP alone (${hp} HCP) the hand would be a pass, but the length of the two longest suits lifts it to 20.`
          : `With HCP alone (${hp} HCP) the hand would be an opening, but the two longest suits are too short to reach 20.`,
      close: 'This close to the line, quality counts: honors in the long suits and good middle cards count for more, while a singleton king and a doubleton queen or jack count for less.',
      rule: 'The rule is a rule of thumb, not a law: outside the zone you can be a little bolder, and a thin 5-4 hand is often better passed.',
      right: (call: string) => `The right call is ${call}.`,
    },
    dd: {
      frequencies: (n: number, game: number, slam: number, trump: string, lo: string, hi: string) =>
        `Double dummy (perfect play with all cards visible, typically ${lo}–${hi} tricks too optimistic): North–South took at least 10 tricks in ${game} of ${n} East–West layouts (4${trump}) and at least 12 tricks in ${slam} (6${trump}).`,
      gameFrequency: (n: number, game: number, trump: string, lo: string, hi: string) =>
        `Double dummy (perfect play with all cards visible, typically ${lo}–${hi} tricks too optimistic): North–South took at least 10 tricks in ${game} of ${n} East–West layouts (4${trump}).`,
      wasted: (parts: string[]) => `Honors opposite partner's shortage are often wasted: ${parts.join('; ')}.`,
      wastedPart: (cards: string, opposite: number) => `${cards} opposite partner's ${opposite} cards`,
      weakTrumps: (top: number) => `The pair has only ${top} of the five top trump cards (A, K, Q, J, 10).`,
      strongTrumps: (top: number) => `The pair has ${top} of the five top trump cards (A, K, Q, J, 10).`,
      eightTrumps: 'The pair has only 8 trumps.',
      extraTrumps: (trumps: number) => `The pair has ${trumps} trumps, at least one more than the 8-card fit.`,
      agree: (contract: string) => `Double dummy and the model agree: ${contract.toLowerCase()}.`,
      disagree: (dd: string, model: string) => `Double dummy gives ${dd.toLowerCase()}, where the model gives ${model.toLowerCase()}.`,
      neighbour: (next: string) => `${upperFirst(next)} makes in at least 40 % of the layouts, so it is also right.`,
      fit: (trumps: number) => `The pair has ${trumps} trumps.`,
      nearLimit: (points: number, limit: number) => `The pair's points (${points}) are close to the limit ${limit}.`,
    },

    rows: { hp: 'HCP', trumps: 'Trumps', support: 'Support points', points: 'Points' },
    total: (points: number, who: string) => `The pair's points = ${points} · dummy: ${who}`,
    dummyWho: { you: 'you', partner: 'partner' },

    deckGroups: {
      anker: 'Anchors',
      korthed: 'Support points 5-3-1',
      regel: 'The rule for support points',
      moenster: 'Shortness points per pattern',
      makker: 'What partner needs',
    },
    anchorPrompt: { game: 'The limit for game: points ≥ ?', slam: 'The limit for small slam: points ≥ ?', grand: 'The limit for grand slam: points ≥ ?' },
    shortnessPrompt: (length: number) => `Support points for a ${['void', 'singleton', 'doubleton'][length]}?`,
    rulePrompt: 'Who counts support points?',
    ruleChoices: {
      both: 'Both hands',
      dummy: 'Only dummy',
      dummy3: `Only dummy with at least ${SP.mindstTrumf} trumps`,
      none: 'Neither',
    },

    help: {
      screen: `Hand evaluation trains valuing your hand and choosing the level from the pair's points with HCP and support points: HCP for both hands, and dummy counts support points when it has at least ${SP.mindstTrumf} trumps. Frank's P model can be chosen under Settings instead.`,
      today:
        "Today's plan: a warm-up with key numbers and shortness points per pattern (the cards the Leitner system has scheduled for today, and up to 3 new ones), a lightning round with HCP and tasks at your level.",
      techniques:
        'The key numbers and rules with HCP and support points. The anchors, the rule for support points, shortness, shortness points per pattern and what partner needs are practised in the warm-up.',
      level:
        'Level 1: HCP and what partner needs. 2: support points, and when they may be added. 3: the level decision. 4: suit or notrump and compare methods. 5: mixed tasks. Wasted values and Form of scoring are only with the P model.',
      exercises: {
        honors: 'HCP are A 4, K 3, Q 2 and J 1. Within 8 s gives 10 XP, otherwise 5.',
        distribution: `The fit is confirmed. Dummy is the hand with fewer trumps; if you have fewer trumps and at least ${SP.mindstTrumf}, you are dummy and add support points to your HCP: void 5, singleton 3 and doubleton 1 in the side suits. Otherwise the answer is your HCP. Within 20 s gives 10 XP.`,
        add: `Support points may be added only once the fit is confirmed, and only by dummy with at least ${SP.mindstTrumf} trumps. Without a fit only HCP count, and in notrump the notrump model applies: HCP + ¼ per ten and stoppers instead of length.`,
        decision: `The pair's points are both hands' HCP plus dummy's support points. Below ${NL.game} is partscore, from ${NL.game} game, from ${NL.slam} small slam (at most one key card missing: the four aces and the trump king) and from ${NL.grand} grand slam (all five key cards). Just below a limit (${NL.game - 1} and ${NL.slam - 1}) both neighbouring choices are right.`,
        partner: `Game needs ${NL.game} points, so partner needs ${NL.game} minus your points. Your points are your HCP, plus support points when you are dummy with at least ${SP.mindstTrumf} trumps.`,
        invite: 'You open and partner has shown a range with a known HCP interval, but the hand is unknown. The answer is the frequency over the deals that fit the bidding, with double dummy: under 35% game holding is pass, over 65% game, and in between an invitation (only after 1M-2M).',
        open: 'In 1st and 2nd seat the rule of 20 says: HCP plus the lengths of the two longest suits, and from 20 you open. It is a rule of thumb, where honors in the long suits count for more than in the side suits.',
      },
      count: `The count with HCP and support points: HCP for you and partner, the number of trumps and support points. Dummy is the hand with fewer trumps (with equal numbers the one giving more support points); it counts support points in the side suits when it has at least ${SP.mindstTrumf} trumps. The long hand counts only HCP. The pair's points are the sum.`,
      facit: `The answer is worked out with HCP and support points: HCP, dummy's support points and the pair's points against the limits ${NL.game} – ${NL.slam} – ${NL.grand}. The chance is double dummy from Frank's simulations and is shown as a natural frequency, e.g. 3 times in 5.`,
      deck: {
        anker: `The anchors of the level decision with HCP and support points: game at ${NL.game} points, small slam at ${NL.slam} and grand slam at ${NL.grand}.`,
        korthed: `Support points: void 5, singleton 3 and doubleton 1. Only dummy counts them, only with at least ${SP.mindstTrumf} trumps and only in the side suits.`,
        regel: `Dummy is the hand with fewer trumps. Only dummy counts support points, and only with at least ${SP.mindstTrumf} trumps; the long hand counts only HCP.`,
        moenster: 'Shortness points per pattern are the sum over the suits: 5 for a void, 3 for a singleton and 1 for a doubleton.',
        makker: `Game needs ${NL.game} points, so partner needs ${NL.game} minus your points.`,
      },
    },
  },

  help: {
    chooseLevel: 'Here you practise one level at a time: four tasks of the level you choose, without the warm-up and the lightning round. The answers count in the statistics, but give no XP and no streak and do not change your adapted level.',
    screen:
      "Hand evaluation trains valuing your hand with Frank's P-model: honour points (A 5, K 3, Q 1½, J ½, 10 ¼), and once the fit is found also trump length and shortness; the pair's P decides the level.",
    levelRule: 'Your level rises when more than 90% of your last 20 answers are right, and falls below 80%.',
    today:
      "Today's plan: a warm-up with key numbers and shortness points per pattern (the cards the Leitner system has scheduled for today, and up to 3 new ones), a lightning round with honour points and tasks at your level.",
    start:
      'A session takes about 5 minutes: warm-up (45 s), lightning round (45 s), level tasks (150 s) and status. The timer is soft, so the task you are working on is always finished, and the day counts in your streak when the status is shown.',
    techniques: 'The key numbers and rules of the P-model. The anchors, the shortcut, shortness, the expected tricks and shortness points per pattern are practised in the warm-up.',
    settings: 'The model, your level and the separate export and import of your Hand evaluation data.',
    model:
      "The model the tasks are counted with. HCP and support points is the default: HCP for both hands and support points for dummy. Frank's P model counts honour points, trump length and shortness in both hands and gives more right game decisions. Level, XP, streak and accuracy are shared by the two models.",
    whichModel:
      "The two models side by side: how points are counted, the limits and the figures from Frank's simulations. The buttons choose the model in the tasks; the same choice is under Settings.",
    modelNumbers:
      'Right game decisions are the deals where the model bids 4M and 4M makes, or does not bid it and 4M fails. For small slam the first row is the share of the bid slams that make, and the second row the share of the making slams that the model finds.',
    data: 'Hand evaluation has its own data. A copy can be exported as a file; an import first shows a summary and then replaces the data here. The data of the other tracks is not touched.',
    level:
      "Level 1: honour points and what partner needs. 2: distribution points, and when they may be added. 3: the level decision and wasted values. 4: suit or notrump and compare methods. 5: form of scoring and mixed tasks.",
    exercises: {
      honors: 'The honour points are A 5, K 3, Q 1½, J ½ and 10 ¼. The shortcut is HCP + 1 per ace − ½ per queen − ½ per jack + ¼ per ten. Within 8 s gives 10 XP, otherwise 5.',
      distribution:
        'The fit is confirmed, so distribution counts: 1½ per trump beyond 4, minus 1½ per trump short of 4, and shortness 5-3-1 (void, singleton, doubleton) in the side suits. The answer is your p; within 20 s gives 10 XP.',
      add: 'Distribution may be added only once the fit is confirmed. Without a fit only the honour points count, and in notrump the notrump model applies: HCP + ¼ per ten and stoppers instead of length.',
      decision:
        "The pair's P is your p and partner's p added together. Below 28½ is partscore, from 28½ game, from 35 small slam (at most one key card missing: the four aces and the trump king) and from 41 grand slam (all five key cards). Within ½ point of a limit both neighbouring choices are right.",
      partner: 'Game needs P = 28½, so partner needs 28½ minus your points. You type the answer with ½ and ¼.',
      strain: 'Fit first: with an 8+ major fit the suit contract takes 2–4 tricks more than notrump. Without a major fit and with all four suits stopped, 3NT is right.',
      wasted: 'Partner has shown shortness. A king in that suit is wasted and costs 1; a queen or jack costs nothing. The answer is your new p.',
      compare:
        "Both hands with a fit, and HCP and Zar with their totals and decisions. The two disagree, and the answer is the method that gives the P-model's contract. Game from 23 HCP, 52 ZP and P = 28½.",
      form: 'The level decision with the form of scoring: at teams vulnerable, game is right from P ≈ 27½ (about 37% for 4M), not vulnerable from 28 (45%) and at pairs from 28½ (50%). Within ½ point of the limit both neighbouring choices are right.',
      invite: 'You open and partner has shown a range with a known HCP interval, but the hand is unknown. The answer is the frequency over the deals that fit the bidding, with double dummy: under 35% game holding is pass, over 65% game, and in between an invitation (only after 1M-2M).',
      open: 'In 1st and 2nd seat the rule of 20 says: HCP plus the lengths of the two longest suits, and from 20 you open. It is a rule of thumb, where honors in the long suits count for more than in the side suits.',
    },
    count:
      "The count for you and partner: honour points, trump length (1½ per trump beyond 4, minus 1½ per trump short of 4), shortness in the side suits and wasted kings. p is the sum, and P is the pair's total. The expected tricks come from the table in MODEL.md.",
    auction:
      "The bidding shows what is known: a confirmed fit, partner's opening with the HCP range from the system file or partner's shown shortness. Both hands are visible in this version.",
    facit:
      "The answer is worked out by the P-model: honour points, trump length and shortness, the pair's P and the table of tricks and chances. The chance is shown as a natural frequency, e.g. 3 times in 5.",
    status: 'The result of the session. The streak and XP belong to Hand evaluation, separate from the other tracks.',
    deck: {
      anker: 'The anchors of the level decision: game at P = 28½, small slam at 35 and grand slam at 41. You type the number with ½.',
      korthed: 'Shortness points in a suit contract: void 5, singleton 3 and doubleton 1. They count in both hands, but only in the side suits.',
      genvej: 'The shortcut from HCP to honour points: + 1 per ace, − ½ per queen, − ½ per jack and + ¼ per ten. The king is the same.',
      moenster: 'Shortness points per pattern are the sum over the suits: 5 for a void, 3 for a singleton and 1 for a doubleton.',
      makker: 'Game needs P = 28½, so partner needs 28½ minus your points.',
      stik: 'The expected tricks are the table from MODEL.md. The short version is P/3, which is within 0.2 tricks from P = 24 to 32.',
    },
  },
};

export const TEXT: Texts = new Proxy(DA, {
  get: (_target, key) => (getLang() === 'en' ? EN : DA)[key as keyof Texts],
});

/** Begge udgaver, til testene af, at de har samme form. */
export const TEXTS = { da: DA, en: EN } as const;
