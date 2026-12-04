import type { Item } from '../engine/leitner';
import { emptyStreak, type Streak } from '../engine/streak';
import { ikkeBygget } from './ikkeBygget';
import type { OpgaveNr, OpgaveRef } from './model/opgaver';
import type { Kontrakt } from './model/regnskab';

/**
 * Spilplans tilstand under sin egen nøgle (SPEC-spilplan.md, trin 3, Lagring).
 *
 * FORSLAG TIL SKEMAET `spilplan:v1` (session 3a, til Franks godkendelse). Typerne og `defaultSpSaved` er skemaet;
 * funktionerne bygges i 3b efter Modspils `storage.ts`: læsning med `problems`, hvor ugyldige dele erstattes af
 * standardværdier og ukendte felter bevares, en kopi af ulæselige data under `spilplan:v1:kopi`, gem, import med
 * resumé før erstatning og påmindelsen om eksport. Andre nøgler læses og skrives ikke, og sproget gemmes ikke her.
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
}

export function defaultSpSaved(): SpSaved {
  return { version: 1, settings: { dayStartsAtHour: 4 }, items: {}, xp: 0, streak: emptyStreak(), sessions: [], answers: [], bogensSpil: [] };
}

/** Postens nøgle i `items`: "1:3NT:41"; i opgave 0 med farven, "0:4M:0:1". */
export function postNoegle(nr: OpgaveNr, ref: OpgaveRef, farve: number | null): string {
  if (ref.liste !== 'opgaver') throw new Error('Bogens spil har ingen post i bunken.');
  return nr === 0 ? `0:${ref.type}:${ref.indeks}:${farve}` : `${nr}:${ref.type}:${ref.indeks}`;
}

/** Læser gemte data. Ugyldige dele erstattes af standardværdier og noteres i `problems`; ukendte felter bevares. */
export function readSpSaved(_input: unknown): { saved: SpSaved; problems: string[] } {
  return ikkeBygget('readSpSaved');
}

type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void };

/** Indlæser tilstanden. Data, der ikke kan læses helt, kopieres til SP_BACKUP_KEY, før noget overskrives. */
export function loadSpSaved(_storage: Storage): SpSaved {
  return ikkeBygget('loadSpSaved');
}

export function saveSpSaved(_storage: Storage, _saved: SpSaved): boolean {
  return ikkeBygget('saveSpSaved');
}

/** Fejl ved import; teksterne ligger i brugerfladens tekstfil. */
export type SpImportError = 'json' | 'not-spilplan' | 'newer' | 'invalid';

export type SpImportResult = { ok: true; saved: SpSaved } | { ok: false; error: SpImportError; problems?: string[] };

/** Validerer en eksporteret fil. Intet overskrives her; brugeren ser først et resumé. */
export function parseSpImport(_text: string): SpImportResult {
  return ikkeBygget('parseSpImport');
}

/** Filnavnet ved eksport: "spilplan-2026-12-04.json". */
export function spExportFileName(today: string): string {
  return `spilplan-${today}.json`;
}
