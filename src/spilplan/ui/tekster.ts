import { getLang } from '../../i18n';
import type { KildeType } from '../model/kilder';
import type { OpgaveNr } from '../model/opgaver';
import type { SpImportError } from '../storage';

/**
 * Al ordlyd i Spilplans brugerflade (SPEC-spilplan.md, trin 3) på dansk; EN nedenfor har samme type. Instruktioner og
 * forklaringer står i beskrivende form; knapper og opgavernes navne må stå i bydeform (../CLAUDE.md). Farvesymbolerne
 * står i teksten, og brugerfladen gør ♥ og ♦ røde. Teksterne, modellen sætter sammen (regnskabet, kilderne, dommene og
 * opgave 0-linjen), står i `model/forklaring.ts`.
 */

const DATO_DA = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dagDele = (day: string) => day.split('-').map(Number);

const DA = {
  titel: 'Spilplan',
  tilbage: 'Tilbage til forsiden',
  tilbageTilSporet: 'Tilbage til Spilplan',
  intro: 'Regnskabet før første stik: de sikre stik i sans, trumfhåndens tabere i farve, og hvor det manglende stik kan komme fra. Efter kapitel 2 i',
  bog: 'Planen der vinder',
  dageITraek: (n: number): string => (n === 1 ? 'dag i træk' : 'dage i træk'),
  xp: 'XP',
  tilRepetition: 'til repetition',
  iDag: 'I dag',
  dagensSession: 'Dagens session',
  dagensPlan: (repetition: number) =>
    `4 opgaver blandet fra alle fire typer${repetition === 0 ? '' : `, heraf ${repetition === 1 ? 'én' : repetition} til repetition`}.`,
  gennemfoertIDag: 'Spilplan er trænet i dag; en ekstra session giver mere XP.',
  start: 'Start dagens session',
  egetSpor: 'Spilplan har sin egen streak og XP, adskilt fra de andre spor.',
  vaelgSelv: 'Vælg selv',
  vaelgSelvTekst: 'En session med fire opgaver af én type.',
  typer: ['Én farve', 'Tæl stikkene', 'Tæl taberne', 'Find kilden'] as Record<OpgaveNr, string>,
  typeTekst: ['sikre stik og tabere i én farve', 'sikre stik i 3NT', 'trumfhåndens tabere i 4♥ og 4♠', 'det manglende stik i 3NT og 4♥/4♠'] as Record<OpgaveNr, string>,
  bogensRegel: 'Sådan tælles stikkene',
  regler: [
    { navn: 'Sans', tekst: 'de sikre stik er de stik, der kan tages lige nu uden at afgive stikket.' },
    { navn: 'Farve', tekst: 'taberne tælles fra trumfhånden, korthold for korthold i de tre første kort, med bordets kort som dækning.' },
    { navn: 'Underskuddet', tekst: 'mangler der et stik, skal der en kilde til: etablering af en lang farve, trumfning i den korte hånd eller en knibning.' },
  ],
  indstillinger: 'Indstillinger',
  gemFejl: 'Dine svar kunne ikke gemmes i browseren, så de forsvinder, når siden lukkes.',

  // Sessionen
  afbryd: 'Afbryd sessionen',
  sessionMeta: (xp: number) => `${xp} XP`,
  henter: 'Opgaverne hentes …',
  hentFejl: 'Opgaverne kunne ikke hentes, så sessionen kan ikke starte lige nu.',
  hoved: (dagens: boolean, nummer: number, antal: number) => `${dagens ? 'Dagens session' : 'Vælg selv'} · opgave ${nummer} af ${antal}`,
  kontraktLinje: (kontrakt: string) => `${kontrakt} af Syd`,
  trumfhaand: (nord: boolean, flest: boolean) => `${nord ? 'Nord' : 'Syd'} er trumfhånd (${flest ? 'flest trumf' : 'lige mange trumf'}).`,
  farven: 'Farven',
  farvenFarve: (kontrakt: string, nord: boolean) => `Farven · ${kontrakt}, ${nord ? 'Nord' : 'Syd'} er trumfhånd`,
  kunFarven: (farve: string, sans: boolean) => `${sans ? 'Sans. ' : ''}Kun ${farve} vises; forbindelserne regnes ubegrænsede.`,
  mangler: (kort: string) => (kort ? `${kort} mangler` : 'ingen kort mangler'),
  nordBordet: 'Nord · bordet',
  sydDig: 'Syd · dig',
  vest: 'Vest',
  oest: 'Øst',
  kompas: ['N', 'V', 'Ø', 'S'],
  bordet: 'Bordet',
  honnoerer: ['E', 'K', 'D', 'B'],
  svar: 'Svar',
  slet: 'Slet',
  dinTal: 'Dit tal',
  flereFarver: 'Én eller flere farver.',
  farverne: 'Farverne',

  // Facit
  ikon: { rigtigt: '✓', halvt: '½', forkert: '✕' },
  ditSvar: (n: number) => `Dit svar: ${n}`,
  ditValg: (farver: string) => `Dit valg: ${farver || 'ingen farve'}`,
  tilstand: { kilde: '✓ kilde', mangler: 'kilde · mangler', 'ikke-kilde': 'ikke kilde', 'valgt-ikke-kilde': 'ikke kilde · valgt' },
  regnskabet: 'Regnskabet',
  nord: 'Nord',
  syd: 'Syd',
  sikre: 'Sikre',
  tabere: 'Tabere',
  iAlt: 'I alt',
  trumf: '(trumf)',
  kilderne: 'Farver, der kan give flere stik',
  farve: 'Farve',
  type: 'Måde',
  plusEt: '1 stik mere',
  plusTo: '2 stik mere',
  kildeType: { etablering: 'etablering', knibning: 'knibning', trumfning: 'trumfning' } as Record<KildeType, string>,
  afgiver: '(modparten kan få et stik i farven)',
  valgt: '✓ dit valg',
  ikkeValgt: 'ikke valgt',
  sikker: 'sikker',
  kolonner: 'Chancen for ét eller to stik mere, end der er talt med ovenfor. Hver farve er regnet for sig.',
  tempoet: 'Tempoet',
  pointen: 'Pointen',
  alleFireHaender: 'Alle fire hænder',
  omTallene: 'Om tallene',
  naeste: 'Næste opgave',

  // Spil spillet selv (SPEC-spilplan-v2.md, trin 3)
  spilKnap: 'Spil spillet selv',
  spilNote: 'Giver 5 XP, når spillet er spillet til ende. Intet andet gemmes.',
  spilTitel: 'Spil spillet selv',
  spilIgen: 'Spil det igen',
  spilTilbage: 'Tilbage til facit',
  spilDinTur: (hvem: string) => `Din tur, ${hvem}. De lovlige kort kan trykkes.`,
  spilModspil: 'Modspillet spiller.',
  spilStik: (n: number, ns: number, krav: number) => `Stik ${n} af 13. Nord–Syd har ${ns} af de ${krav} stik, kontrakten kræver.`,
  spilFeltet: 'Stikket',
  spilSidste: (tekst: string) => `Sidste stik: ${tekst}`,
  spilKortTal: (n: number) => `${n} kort`,
  spilDineKort: 'Dine kort indtil nu',
  spilIngenKort: 'Du har ikke spillet et kort endnu.',
  spilRegner: 'regner …',
  spilResultat: (ns: number, krav: number) => `${ns >= krav ? 'Kontrakten holder' : 'Kontrakten går ned'} med ${ns} stik af ${krav}.`,
  spilVenter: 'De sidste kort bedømmes stadig.',
  spilXp: '+5 XP for et gennemført spil.',
  spilIngenXp: 'Ingen ny XP, fordi spillet allerede har givet XP i denne session.',
  spilKostede: 'Kortene, der kostede stik',
  spilKolonner: ['Stik', 'Kort', 'Bedre', 'Art', 'Kostede'],
  spilArt: { reel: 'Reel fejl', aabne: 'Kun set med åbne kort', ok: 'Rigtigt', tvunget: 'Tvunget' },
  spilIngenKostede: 'Intet kort kostede stik.',
  spilAlle: 'Alle fire hænder',
  spilFejl: 'Dobbeltdummy kunne ikke startes her, så spillet kan ikke spilles.',
  spilSpiller: { N: 'Nord', E: 'Øst', S: 'Syd', W: 'Vest' } as Record<string, string>,

  // Status
  sessionGennemfoert: 'Sessionen er gennemført',
  sessionScore: (correct: number, half: number, total: number) =>
    `${correct} af ${total} rigtige${half === 0 ? '' : `, ${half} halvt ${half === 1 ? 'rigtigt' : 'rigtige'}`}.`,
  sessionXp: (xp: number) => `Sessionen gav ${xp} XP.`,

  // Indstillinger
  data: 'Dine data',
  dataHjaelp: 'Spilplans data ligger kun i denne browser. En eksport gemmer dem som en fil, og en import erstatter dem.',
  andreSpor: 'Andre spors data røres ikke. Spilplan har ingen profil eller metoder; facit tæller på samme måde i alle opgaver.',
  eksporter: 'Eksportér data',
  importer: 'Importér data',
  importFil: 'Vælg en fil med Spilplans data',
  eksporteret: 'Dataene er gemt som en fil.',
  importeret: 'Dataene er importeret.',
  importFejl: {
    json: 'Filen kunne ikke læses som data.',
    'not-spilplan': 'Filen er ikke Spilplans data.',
    newer: 'Filen er fra en nyere version af appen.',
    invalid: 'Filen har ugyldige data, så intet er ændret.',
  } as Record<SpImportError, string>,
  importResume: (xp: number, poster: number, sessioner: number, streak: number) =>
    `Filen har ${xp} XP, ${poster} ${poster === 1 ? 'hånd' : 'hænder'} i bunken, ${sessioner} ${sessioner === 1 ? 'session' : 'sessioner'} og en streak på ${streak}. Dine nuværende data i Spilplan erstattes.`,
  annuller: 'Annullér',
  erstat: 'Erstat mine data',
  senesteEksport: (dato: string) => `Seneste eksport: ${dato}.`,
  aldrigEksporteret: 'Der er ikke eksporteret endnu.',
  eksportPaamindelse: 'Det er over 30 dage siden, Spilplans data sidst blev gemt som en fil.',
  eksportNu: 'Eksportér nu',
  datoTekst: (day: string) => {
    const [y, m, d] = dagDele(day);
    return `${d}. ${DATO_DA[m - 1]} ${y}`;
  },

  hjaelp: {
    skaerm:
      'Spilplan træner regnskabet før første stik bygget på kapitel 2 i Planen der vinder: de sikre stik i sans, trumfhåndens tabere i farve og kilden til det manglende stik. Facit viser regnskabet farve for farve, kilderne med chancer fra Farvebehandlings løser og dobbeltdummy med alle fire hænder.',
    iDag: 'Dagens session har fire opgaver, én af hver type i tilfældig rækkefølge. En hånd, der gik galt, kommer igen til repetition efter 1, 2, 4, 8 og 16 dage. Sessionen tæller i din streak, når status vises.',
    vaelgSelv:
      'Fire opgaver af den type, du trykker på. Første gang Tæl stikkene, Tæl taberne og Find kilden trænes, er første opgave en fast øvehånd. Sessionerne i Vælg selv giver også XP og tæller i streaken.',
    bogensRegel: 'Reglerne, som facit i alle fire opgavetyper følger. Chancerne for farverne er regnet for hver farve for sig med Farvebehandlings løser.',
    data: 'En eksport gemmer Spilplans data som en fil; en import viser først et resumé, før dine data erstattes.',
    status: 'Resultatet af sessionen. Streak og XP hører til Spilplan, adskilt fra de andre spor.',
  },
};

type Tekster = typeof DA;

const EN: Tekster = {
  titel: 'Game plan',
  tilbage: 'Back to the front page',
  tilbageTilSporet: 'Back to Game plan',
  intro: 'The count before the first trick: the sure tricks in notrump, the trump hand’s losers in a suit contract, and where the missing trick can come from. After chapter 2 of',
  bog: 'Planen der vinder',
  dageITraek: (n: number) => (n === 1 ? 'day in a row' : 'days in a row'),
  xp: 'XP',
  tilRepetition: 'to review',
  iDag: 'Today',
  dagensSession: 'Today’s session',
  dagensPlan: (repetition: number) =>
    `4 tasks mixed from all four types${repetition === 0 ? '' : `, ${repetition === 1 ? 'one' : repetition} of them for review`}.`,
  gennemfoertIDag: 'Game plan is trained today; an extra session gives more XP.',
  start: "Start today's session",
  egetSpor: 'Game plan has its own streak and XP, separate from the other tracks.',
  vaelgSelv: 'Choose a type',
  vaelgSelvTekst: 'A session with four tasks of one type.',
  typer: ['One suit', 'Count the tricks', 'Count the losers', 'Find the source'] as Record<OpgaveNr, string>,
  typeTekst: ['sure tricks and losers in one suit', 'sure tricks in 3NT', 'the trump hand’s losers in 4♥ and 4♠', 'the missing trick in 3NT and 4♥/4♠'] as Record<OpgaveNr, string>,
  bogensRegel: 'How the tricks are counted',
  regler: [
    { navn: 'Notrump', tekst: 'the sure tricks are the tricks that can be cashed right now without losing the lead.' },
    { navn: 'Suit contract', tekst: 'the losers are counted from the trump hand, holding by holding in the first three cards, with dummy’s cards as cover.' },
    { navn: 'The deficit', tekst: 'if a trick is missing, a source is needed: establishing a long suit, a ruff in the short hand or a finesse.' },
  ],
  indstillinger: 'Settings',
  gemFejl: 'Your answers could not be saved in the browser, so they are lost when the page is closed.',

  afbryd: 'Stop the session',
  sessionMeta: (xp: number) => `${xp} XP`,
  henter: 'Loading the tasks …',
  hentFejl: 'The tasks could not be loaded, so the session cannot start right now.',
  hoved: (dagens: boolean, nummer: number, antal: number) => `${dagens ? 'Today’s session' : 'Choose a type'} · task ${nummer} of ${antal}`,
  kontraktLinje: (kontrakt: string) => `${kontrakt} by South`,
  trumfhaand: (nord: boolean, flest: boolean) => `${nord ? 'North' : 'South'} is the trump hand (${flest ? 'most trumps' : 'equal trumps'}).`,
  farven: 'The suit',
  farvenFarve: (kontrakt: string, nord: boolean) => `The suit · ${kontrakt}, ${nord ? 'North' : 'South'} is the trump hand`,
  kunFarven: (farve: string, sans: boolean) => `${sans ? 'Notrump. ' : ''}Only ${farve} is shown; entries count as unlimited.`,
  mangler: (kort: string) => (kort ? `${kort} missing` : 'no cards missing'),
  nordBordet: 'North · dummy',
  sydDig: 'South · you',
  vest: 'West',
  oest: 'East',
  kompas: ['N', 'W', 'E', 'S'],
  bordet: 'The table',
  honnoerer: ['A', 'K', 'Q', 'J'],
  svar: 'Answer',
  slet: 'Delete',
  dinTal: 'Your number',
  flereFarver: 'One or more suits.',
  farverne: 'The suits',

  ikon: { rigtigt: '✓', halvt: '½', forkert: '✕' },
  ditSvar: (n: number) => `Your answer: ${n}`,
  ditValg: (farver: string) => `Your choice: ${farver || 'no suit'}`,
  tilstand: { kilde: '✓ source', mangler: 'source · missing', 'ikke-kilde': 'not a source', 'valgt-ikke-kilde': 'not a source · chosen' },
  regnskabet: 'The count',
  nord: 'North',
  syd: 'South',
  sikre: 'Sure',
  tabere: 'Losers',
  iAlt: 'Total',
  trumf: '(trumps)',
  kilderne: 'Suits that can give more tricks',
  farve: 'Suit',
  type: 'How',
  plusEt: '+1 trick',
  plusTo: '+2 tricks',
  kildeType: { etablering: 'establishment', knibning: 'finesse', trumfning: 'ruff' } as Record<KildeType, string>,
  afgiver: '(the opponents may win a trick in the suit)',
  valgt: '✓ your choice',
  ikkeValgt: 'not chosen',
  sikker: 'sure',
  kolonner: 'The odds of one or two more tricks than counted above. Each suit is computed on its own.',
  tempoet: 'Tempo',
  pointen: 'The point',
  alleFireHaender: 'All four hands',
  omTallene: 'About the numbers',
  naeste: 'Next task',

  spilKnap: 'Play the deal yourself',
  spilNote: 'Gives 5 XP when the deal is played to the end. Nothing else is saved.',
  spilTitel: 'Play the deal yourself',
  spilIgen: 'Play it again',
  spilTilbage: 'Back to the solution',
  spilDinTur: (hvem: string) => `Your turn, ${hvem}. The legal cards can be tapped.`,
  spilModspil: 'The defence is playing.',
  spilStik: (n: number, ns: number, krav: number) => `Trick ${n} of 13. North–South have ${ns} of the ${krav} tricks the contract needs.`,
  spilFeltet: 'The trick',
  spilSidste: (tekst: string) => `Last trick: ${tekst}`,
  spilKortTal: (n: number) => `${n} cards`,
  spilDineKort: 'Your cards so far',
  spilIngenKort: 'You have not played a card yet.',
  spilRegner: 'working …',
  spilResultat: (ns: number, krav: number) => `The contract ${ns >= krav ? 'makes' : 'fails'} with ${ns} of ${krav} tricks.`,
  spilVenter: 'The last cards are still being judged.',
  spilXp: '+5 XP for a finished deal.',
  spilIngenXp: 'No new XP, because the deal already gave XP in this session.',
  spilKostede: 'The cards that cost tricks',
  spilKolonner: ['Trick', 'Card', 'Better', 'Kind', 'Cost'],
  spilArt: { reel: 'Real mistake', aabne: 'Only seen with open cards', ok: 'Right', tvunget: 'Forced' },
  spilIngenKostede: 'No card cost a trick.',
  spilAlle: 'All four hands',
  spilFejl: 'Double dummy could not be started here, so the deal cannot be played.',
  spilSpiller: { N: 'North', E: 'East', S: 'South', W: 'West' } as Record<string, string>,

  sessionGennemfoert: 'The session is complete',
  sessionScore: (correct: number, half: number, total: number) => `${correct} of ${total} right${half === 0 ? '' : `, ${half} half right`}.`,
  sessionXp: (xp: number) => `The session gave ${xp} XP.`,

  data: 'Your data',
  dataHjaelp: 'Game plan’s data are stored only in this browser. An export saves them as a file, and an import replaces them.',
  andreSpor: 'Other tracks’ data are not touched. Game plan has no profile or methods; the solutions count in the same way in all tasks.',
  eksporter: 'Export data',
  importer: 'Import data',
  importFil: 'Choose a file with Game plan data',
  eksporteret: 'The data are saved as a file.',
  importeret: 'The data are imported.',
  importFejl: {
    json: 'The file could not be read as data.',
    'not-spilplan': 'The file is not Game plan data.',
    newer: 'The file is from a newer version of the app.',
    invalid: 'The file has invalid data, so nothing is changed.',
  } as Record<SpImportError, string>,
  importResume: (xp: number, poster: number, sessioner: number, streak: number) =>
    `The file has ${xp} XP, ${poster} ${poster === 1 ? 'hand' : 'hands'} in the deck, ${sessioner} ${sessioner === 1 ? 'session' : 'sessions'} and a streak of ${streak}. Your current Game plan data are replaced.`,
  annuller: 'Cancel',
  erstat: 'Replace my data',
  senesteEksport: (dato: string) => `Last export: ${dato}.`,
  aldrigEksporteret: 'Nothing has been exported yet.',
  eksportPaamindelse: 'It is more than 30 days since Game plan’s data were last saved as a file.',
  eksportNu: 'Export now',
  datoTekst: (day: string) => {
    const [y, m, d] = dagDele(day);
    return `${MONTHS_EN[m - 1]} ${d}, ${y}`;
  },

  hjaelp: {
    skaerm:
      'Game plan trains the count before the first trick, based on chapter 2 of Planen der vinder: the sure tricks in notrump, the trump hand’s losers in a suit contract and the source of the missing trick. The solution shows the count suit by suit, the sources with odds from the Suit combinations solver and double dummy with all four hands.',
    iDag: 'Today’s session has four tasks, one of each type in random order. A hand that went wrong comes back for review after 1, 2, 4, 8 and 16 days. The session counts in your streak when the status is shown.',
    vaelgSelv:
      'Four tasks of the type you tap. The first time Count the tricks, Count the losers and Find the source are trained, the first task is a fixed practice deal. Sessions of one type also give XP and count in the streak.',
    bogensRegel: 'The rules which the solution in all four task types follows. The odds for the suits are computed for each suit on its own with the Suit combinations solver.',
    data: 'An export saves Game plan’s data as a file; an import first shows a summary before your data are replaced.',
    status: 'The result of the session. The streak and XP belong to Game plan, separate from the other tracks.',
  },
};

/** Teksterne på det valgte sprog; sproget læses ved hvert opslag, så skift af sprog slår igennem straks. */
export const T: Tekster = new Proxy(DA, {
  get: (_t, key: string) => (getLang() === 'en' ? EN : DA)[key as keyof Tekster],
});
