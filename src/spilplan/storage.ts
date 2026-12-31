import { daysBetween } from '../engine/dates';
import type { Item } from '../engine/leitner';
import { laesBm, type BmGemt } from './bridgementor/bridgementor';
import { emptyStreak, type Streak } from '../engine/streak';
import type { OpgaveNr, OpgaveRef } from './model/opgaver';
import type { Kontrakt, Kontrakttype } from './model/regnskab';

/**
 * Spilplans tilstand under sin egen nøgle (SPEC-spilplan.md, trin 3, Lagring).
 *
 * Skemaet `spilplan:v1` er godkendt af Frank 4. december 2026 (forslaget fra session 3a). Funktionerne følger Modspils
 * `storage.ts`: læsning med `problems`, hvor ugyldige dele erstattes af standardværdier og ukendte felter bevares, en
 * kopi af ulæselige data under `spilplan:v1:kopi`, gem, import med resumé før erstatning og påmindelsen om eksport.
 * Andre nøgler læses og skrives ikke, og sproget gemmes ikke her.
 *
 * Bunkens nøgler bygger på opgavernes indeks i datasættet (`src/spilplan/content/`), så et nyt datasæt kræver
 * `spilplan:v2` med en migrering.
 *
 * Bunken til repetition har én post pr. opgave (hånd og type), ikke pr. type som i Modspil: Dagens session har altid de
 * fire typer, og typerne i en session afhænger kun af seedet (accepttest 3), så en post pr. type ville aldrig ændre
 * noget. En post pr. opgave giver repetition af netop de hænder, der gik galt, uden at svarene ændrer typerne.
 */
export const SP_STORAGE_KEY = 'spilplan:v1';

/** Her lægges en kopi af gemte data, der ikke kunne læses, så intet går tabt. */
export const SP_BACKUP_KEY = `${SP_STORAGE_KEY}:kopi`;

export const SP_SCHEMA_VERSION = 1;

/** Sessionens art: Dagens session (de fire typer blandet) eller Vælg selv (fire opgaver af én type). */
export type SpArt = 'dagens' | 'vaelg';

/** Én gennemført session (registreres, når status vises). */
export interface SpSessionRecord {
  /** Den lokale dag; dagen skifter kl. 04. */
  day: string;
  ms: number;
  art: SpArt;
  /** Vælg selv: typen (0–3). Udeladt i Dagens session. */
  type?: OpgaveNr;
  /** Rigtige svar. */
  correct: number;
  /** Halvt rigtige svar (kun Find kilden). */
  half: number;
  total: number;
  xp: number;
}

/** Ét svar i svarloggen. */
export interface SpAnswerEntry {
  day: string;
  /** Opgavetypen: 0 Én farve, 1 Tæl stikkene, 2 Tæl taberne, 3 Find kilden. */
  type: OpgaveNr;
  kontrakt: Kontrakt;
  /** Bogens spil (1, 2 eller 5); udeladt ved datasættets opgaver. */
  bog?: number;
  /** Opgavens post i bunken (nøglen i `items`); udeladt ved bogens spil. */
  key?: string;
  /** 1 rigtigt, 0,5 halvt rigtigt, 0 forkert. */
  score: 0 | 0.5 | 1;
  /** Svartiden. */
  ms: number;
}

/** Svarloggen gemmer de seneste så mange svar. */
export const ANSWER_LOG_SIZE = 2000;

export interface SpSaved {
  version: 1;
  settings: { dayStartsAtHour: 4 };
  /**
   * Bunken til repetition (motorens Leitner, `src/engine/leitner.ts`): én post pr. opgave fra datasættet, nøglen fra
   * `postNoegle`: "<type>:<kontrakttype>:<indeks>" og i opgave 0 også ":<farve>", fx "1:3NT:41", "3:4M:7" og
   * "0:4M:0:1". Indekset er opgavens plads i `opgaver` i `src/spilplan/content/<kontrakttype>.json` (0 er 3NT-opgave 1),
   * og farven er 0–3 (♠ ♥ ♦ ♣).
   *
   * - En post oprettes, når en opgave fra datasættet besvares forkert eller halvt rigtigt (i kasse 1, forfalden i
   *   morgen). Bogens spil får aldrig en post: de kommer ikke igen af sig selv.
   * - Et svar på en opgave med post flytter den med motorens `review`: forkert og halvt rigtigt til kasse 1, rigtigt
   *   inden for 60 s én kasse op (når den er forfalden), ellers ny forfaldsdato i samme kasse.
   * - En post i kasse 5, der besvares rigtigt, mens den er forfalden, fjernes (lært), så bunken ikke vokser uden ende.
   * - I en session tager en plads af typen T den ældste forfaldne post af typen T (repetition), ellers en ny opgave fra
   *   seedet. Forsiden viser antallet af forfaldne poster ("3 til repetition").
   */
  items: Record<string, Item>;
  /** XP i alt: 10 pr. rigtigt svar og 5 pr. halvt rigtigt. */
  xp: number;
  streak: Streak;
  sessions: SpSessionRecord[];
  /** Svarloggen: de seneste 2000 svar (begge slags sessioner). */
  answers: SpAnswerEntry[];
  /**
   * Bogens spil, der er besvaret: 5 (Tæl stikkene), 2 (Tæl taberne) og 1 (Find kilden). Første gang typen trænes, er
   * typens første opgave bogens spil; når det er besvaret, står det her og kommer ikke igen af sig selv.
   */
  bogensSpil: number[];
  /** Dagen for den seneste eksport; til påmindelsen om at gemme en kopi. Valgfrit felt. */
  lastExport?: string;
  /** Avancerede teknikker: id'erne på de stillinger, der er løst. Valgfrit felt (ingen ny skemaversion). */
  teknikker?: string[];
  /** Åbne kort: stillinger, hvor mindst ét kort er spillet (XP gives kun for første forsøg). Valgfrit felt. */
  forsoegt?: string[];
  /** Hele spil (SPEC-hele-spil.md): id'erne på de vundne spil. Valgfrit felt. */
  helespil?: string[];
  /** Løste spil i Tæl modspillerne ud (SPEC-taelmodspillerne.md). */
  optaelling?: string[];
  /** BridgeMentor: løste spil, værktøjskasse og gentagelser. Valgfrit felt (ingen ny skemaversion). */
  bridgementor?: BmGemt;
  /** Hvem har travlt?: id'erne på de spil, der er besvaret rigtigt. Valgfrit felt. */
  travlt?: string[];
  /** Dagens spil: datoen og Nord–Syds stik i dagens første forsøg. Valgfrit felt. */
  dagens?: { dato: string; stik: number };
  /** Skvisskolen: numrene på de gennemførte lektioner 1–4. Valgfrit felt. */
  skvis?: number[];
  /** Træk trumf eller vent?: id'erne på de spil, der er løst. Valgfrit felt (ingen ny skemaversion). */
  trumf?: string[];
  /** Indgange og blokader: id'erne på de spil, der er løst. Valgfrit felt (ingen ny skemaversion). */
  blokade?: string[];
  /** Med hovedet ved bordet: spillene, hvor faren er fundet ("trumf:v01"). Valgfrit felt. */
  hovedet?: string[];
}

export function defaultSpSaved(): SpSaved {
  return { version: 1, settings: { dayStartsAtHour: 4 }, items: {}, xp: 0, streak: emptyStreak(), sessions: [], answers: [], bogensSpil: [] };
}

/** Postens nøgle i `items`: "1:3NT:41"; i opgave 0 med farven, "0:4M:0:1". */
export function postNoegle(nr: OpgaveNr, ref: OpgaveRef, farve: number | null): string {
  if (ref.liste !== 'opgaver') throw new Error('Bogens spil har ingen post i bunken.');
  return nr === 0 ? `0:${ref.type}:${ref.indeks}:${farve}` : `${nr}:${ref.type}:${ref.indeks}`;
}

type Raw = Record<string, unknown>;

const isObject = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isCount = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0;
const isString = (v: unknown): v is string => typeof v === 'string';
const isDay = (v: unknown): v is string => isString(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isNr = (v: unknown): v is OpgaveNr => [0, 1, 2, 3].includes(v as number);
const isKontrakt = (v: unknown): v is Kontrakt => ['3NT', '4H', '4S'].includes(v as string);
const isScore = (v: unknown) => v === 0 || v === 0.5 || v === 1;
const BOGENS_SPIL = [1, 2, 5];

const isLogEntry = (v: unknown) =>
  isObject(v) && isNumber(v.t) && typeof v.ok === 'boolean' && isNumber(v.ms) && (v.sure === undefined || typeof v.sure === 'boolean');

const isItem = (v: unknown): v is Item =>
  isObject(v) &&
  [1, 2, 3, 4, 5].includes(v.box as number) &&
  isDay(v.due) &&
  [0, 1, 2, 3].includes(v.support as number) &&
  Array.isArray(v.log) &&
  v.log.every(isLogEntry);

const isStreak = (v: unknown): v is Streak =>
  isObject(v) &&
  isCount(v.current) &&
  isCount(v.best) &&
  (v.lastDay === '' || isDay(v.lastDay)) &&
  (v.jokerWeek === undefined || (isString(v.jokerWeek) && /^\d{4}-W\d{2}$/.test(v.jokerWeek)));

/** Postens nøgle: "1:3NT:41"; i opgave 0 med farven, "0:4M:0:1". */
const NOEGLE = /^([0-3]):(3NT|4M):(\d+)(?::([0-3]))?$/;

/** Opgaven bag en post: typen, hånden og i opgave 0 farven. Null, hvis nøglen ikke er en post. */
export function fraPostNoegle(key: string): { nr: OpgaveNr; ref: OpgaveRef; farve: number | null } | null {
  const m = key.match(NOEGLE);
  if (!m) return null;
  const nr = Number(m[1]) as OpgaveNr;
  if ((nr === 0) !== (m[4] !== undefined)) return null;
  return { nr, ref: { type: m[2] as Kontrakttype, liste: 'opgaver', indeks: Number(m[3]) }, farve: m[4] === undefined ? null : Number(m[4]) };
}

const isAnswer = (v: unknown): v is SpAnswerEntry =>
  isObject(v) &&
  isDay(v.day) &&
  isNr(v.type) &&
  isKontrakt(v.kontrakt) &&
  (v.bog === undefined || BOGENS_SPIL.includes(v.bog as number)) &&
  (v.key === undefined || (isString(v.key) && fraPostNoegle(v.key) !== null)) &&
  isScore(v.score) &&
  isCount(v.ms);

const isSession = (v: unknown): v is SpSessionRecord =>
  isObject(v) &&
  isDay(v.day) &&
  isCount(v.ms) &&
  (v.art === 'dagens' || v.art === 'vaelg') &&
  (v.type === undefined || isNr(v.type)) &&
  isCount(v.correct) &&
  isCount(v.half) &&
  isCount(v.total) &&
  isNumber(v.xp);

// Ved en ny skemaversion: tilføj et trin, der løfter data fra version n til n + 1 og bevarer ukendte felter.
const MIGRATIONS: Record<number, (data: Raw) => Raw> = {};

function migrate(data: Raw): Raw {
  let current = data;
  while (isNumber(current.version) && current.version < SP_SCHEMA_VERSION) {
    const step = MIGRATIONS[current.version];
    if (!step) break;
    current = step(current);
  }
  return current;
}

/** Læser gemte data. Ugyldige dele erstattes af standardværdier og noteres i `problems`; ukendte felter bevares. */
export function readSpSaved(input: unknown): { saved: SpSaved; problems: string[] } {
  const problems: string[] = [];
  const fallback = defaultSpSaved();
  if (!isObject(input)) return { saved: fallback, problems: ['data mangler'] };
  const raw = migrate(input);

  function check<T>(name: string, value: unknown, valid: (v: unknown) => boolean, def: T): T {
    if (valid(value)) return value as T;
    problems.push(value === undefined ? `${name} mangler` : `${name} er ugyldig`);
    return def;
  }
  function list<T>(name: string, value: unknown, valid: (v: unknown) => boolean): T[] {
    const entries = check<unknown[]>(name, value, Array.isArray, []);
    entries.forEach((entry, i) => valid(entry) || problems.push(`${name}[${i}] er ugyldig`));
    return entries.filter(valid) as T[];
  }

  if (raw.version !== SP_SCHEMA_VERSION) problems.push('version er ugyldig');
  const settingsIn = check<Raw>('settings', raw.settings, isObject, {});

  const itemsIn = check<Raw>('items', raw.items, isObject, {});
  const items: Record<string, Item> = {};
  for (const [key, entry] of Object.entries(itemsIn)) {
    if (fraPostNoegle(key) && isItem(entry)) items[key] = entry;
    else problems.push(`items["${key}"] er ugyldig`);
  }

  const bogensSpil = list<number>('bogensSpil', raw.bogensSpil, (v) => BOGENS_SPIL.includes(v as number));

  // Valgfrit felt: det kontrolleres kun, når det findes.
  const { lastExport: lastExportIn, teknikker: teknikkerIn, forsoegt: forsoegtIn, helespil: helespilIn, optaelling: optaellingIn, skvis: skvisIn, trumf: trumfIn, blokade: blokadeIn, travlt: travltIn, hovedet: hovedetIn, dagens: dagensIn, bridgementor: bmIn, ...rest } = raw;
  const bridgementor = bmIn === undefined ? undefined : laesBm(bmIn);
  const helespil = helespilIn === undefined ? [] : [...new Set(list<string>('helespil', helespilIn, (v) => typeof v === 'string' && /^h\d$/.test(v)))];
  const optaelling = optaellingIn === undefined ? [] : [...new Set(list<string>('optaelling', optaellingIn, (v) => typeof v === 'string' && /^o\d\d$/.test(v)))];
  const teknikker = teknikkerIn === undefined ? [] : [...new Set(list<string>('teknikker', teknikkerIn, (v) => typeof v === 'string' && /^t\d{2}$/.test(v)))];
  const forsoegt = forsoegtIn === undefined ? [] : [...new Set(list<string>('forsoegt', forsoegtIn, (v) => typeof v === 'string' && /^t\d{2}$/.test(v)))];
  const travlt = travltIn === undefined ? [] : [...new Set(list<string>('travlt', travltIn, (v) => typeof v === 'string' && /^[fhtr]\d{1,2}$/.test(v)))];
  const skvis = skvisIn === undefined ? [] : [...new Set(list<number>('skvis', skvisIn, (v) => [1, 2, 3, 4].includes(v as number)))];
  const trumf = trumfIn === undefined ? [] : [...new Set(list<string>('trumf', trumfIn, (v) => typeof v === 'string' && /^[vnarkot]\d{2}$/.test(v)))];
  const blokade = blokadeIn === undefined ? [] : [...new Set(list<string>('blokade', blokadeIn, (v) => typeof v === 'string' && /^[koavdstm]\d{2}$/.test(v)))];
  const hovedet = hovedetIn === undefined ? [] : [...new Set(list<string>('hovedet', hovedetIn, (v) => typeof v === 'string' && /^(trumf|blokade|travlt|ny):[a-z]\d{1,4}$/.test(v)))];
  const isDagens = (v: unknown) => isObject(v) && isDay((v as Raw).dato) && isNumber((v as Raw).stik);
  const dagens = dagensIn === undefined ? undefined : check<SpSaved['dagens']>('dagens', dagensIn, isDagens, undefined);
  const lastExport = lastExportIn === undefined ? undefined : check<string | undefined>('lastExport', lastExportIn, isDay, undefined);
  const saved: SpSaved = {
    ...rest,
    version: 1,
    settings: { ...settingsIn, dayStartsAtHour: 4 },
    items,
    xp: check('xp', raw.xp, (v) => isNumber(v) && v >= 0, 0),
    streak: check('streak', raw.streak, isStreak, fallback.streak),
    sessions: list('sessions', raw.sessions, isSession),
    answers: list<SpAnswerEntry>('answers', raw.answers, isAnswer).slice(-ANSWER_LOG_SIZE),
    bogensSpil: [...new Set(bogensSpil)],
    ...(lastExport ? { lastExport } : {}),
    ...(teknikker.length ? { teknikker } : {}),
    ...(forsoegt.length ? { forsoegt } : {}),
    ...(helespil.length ? { helespil } : {}),
    ...(optaelling.length ? { optaelling } : {}),
    ...(skvis.length ? { skvis } : {}),
    ...(trumf.length ? { trumf } : {}),
    ...(blokade.length ? { blokade } : {}),
    ...(travlt.length ? { travlt } : {}),
    ...(hovedet.length ? { hovedet } : {}),
    ...(dagens ? { dagens } : {}),
    ...(bridgementor ? { bridgementor } : {}),
  };
  return { saved, problems };
}

type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void };

/** Indlæser tilstanden. Data, der ikke kan læses helt, kopieres til SP_BACKUP_KEY, før noget overskrives. */
export function loadSpSaved(storage: Storage): SpSaved {
  const text = storage.getItem(SP_STORAGE_KEY);
  if (text === null) return defaultSpSaved();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    storage.setItem(SP_BACKUP_KEY, text);
    return defaultSpSaved();
  }
  const { saved, problems } = readSpSaved(parsed);
  if (problems.length > 0) {
    console.warn('Spilplans gemte data var delvist ugyldige:', problems);
    storage.setItem(SP_BACKUP_KEY, text);
  }
  return saved;
}

export function saveSpSaved(storage: Storage, saved: SpSaved): boolean {
  try {
    storage.setItem(SP_STORAGE_KEY, JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}

/** Fejl ved import; teksterne ligger i brugerfladens tekstfil. */
export type SpImportError = 'json' | 'not-spilplan' | 'newer' | 'invalid';

export type SpImportResult = { ok: true; saved: SpSaved } | { ok: false; error: SpImportError; problems?: string[] };

/** Validerer en eksporteret fil. Intet overskrives her; brugeren ser først et resumé. */
export function parseSpImport(text: string): SpImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'json' };
  }
  if (!isObject(parsed) || !isNumber(parsed.version) || !isObject(parsed.items) || !Array.isArray(parsed.bogensSpil)) {
    return { ok: false, error: 'not-spilplan' };
  }
  if (parsed.version > SP_SCHEMA_VERSION) return { ok: false, error: 'newer' };
  const { saved, problems } = readSpSaved(parsed);
  if (problems.length > 0) return { ok: false, error: 'invalid', problems };
  return { ok: true, saved };
}

/** Filnavnet ved eksport: "spilplan-2026-12-04.json". */
export function spExportFileName(today: string): string {
  return `spilplan-${today}.json`;
}

/** Påmindelsen om eksport kommer, når den seneste eksport (eller den første session) er så mange dage gammel. */
export const EXPORT_REMINDER_DAYS = 30;

/** Skal brugeren mindes om at gemme en kopi? Kun når der er en session at miste. */
export function spExportDue(saved: SpSaved, today: string): boolean {
  const first = saved.sessions.map((s) => s.day).sort()[0];
  if (!first) return false;
  return daysBetween(saved.lastExport ?? first, today) >= EXPORT_REMINDER_DAYS;
}
