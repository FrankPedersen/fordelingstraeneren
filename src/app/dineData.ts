import { dayOf } from '../engine/dates';
import { loadSaved, parseImport, saveSaved, STORAGE_KEY, type Saved } from '../engine/storage';
import { FB_STORAGE_KEY, loadFbSaved, parseFbImport, saveFbSaved } from '../farvebehandling/storage';
import { HE_STORAGE_KEY, loadHeSaved, parseHeImport, saveHeSaved } from '../haandevaluering/storage';
import { loadMsSaved, MS_STORAGE_KEY, parseMsImport, saveMsSaved } from '../modspil/storage';
import { loadPrSaved, parsePrImport, PR_STORAGE_KEY, savePrSaved } from '../pointregnskab/storage';
import { loadSpSaved, parseSpImport, saveSpSaved, SP_STORAGE_KEY } from '../spilplan/storage';

/*
 * Den fælles sikkerhedskopi (SPEC.md, "Dine data"): én fil med alle seks spors data. Hvert spors lagernøgle og skema er
 * uændrede, og en fil fra ét spor (den gamle eksport) kan stadig importeres; så erstattes kun det spor.
 */

export type SporId = 'fordeling' | 'pointregnskab' | 'farvebehandling' | 'spilplan' | 'modspil' | 'haandevaluering';

/** Det, alle spors data har, og som oversigten viser. */
interface Faelles {
  xp: number;
  sessions: unknown[];
  lastExport?: string;
}

type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void };

interface Spor {
  id: SporId;
  navn: { da: string; en: string };
  key: string;
  load(storage: Storage): Faelles;
  save(storage: Storage, data: Faelles): boolean;
  /** Validerer en eksporteret fil med sporets egen import; `nyere`, hvis den er fra en nyere version, ellers `null`, hvis den ikke kan bruges. */
  parse(text: string): Faelles | 'nyere' | null;
  /** Sporet har feltet `lastExport`, som påmindelsen om eksport tæller fra. */
  husker: boolean;
}

function spor<T extends Faelles>(
  id: SporId,
  da: string,
  en: string,
  key: string,
  load: (storage: Storage) => T,
  save: (storage: Storage, data: T) => boolean,
  parse: (text: string) => { ok: true; saved: T } | { ok: false; error: string },
  husker = true,
): Spor {
  return {
    id,
    navn: { da, en },
    key,
    load,
    save: (storage, data) => save(storage, data as T),
    parse: (text) => {
      const r = parse(text);
      if (r.ok) return r.saved;
      return r.error === 'newer' || r.error.includes('nyere version') ? 'nyere' : null;
    },
    husker,
  };
}

export const SPORENE: readonly Spor[] = [
  spor<Saved & Faelles>('fordeling', 'Fordeling', 'Distribution', STORAGE_KEY, loadSaved, saveSaved, parseImport, false),
  spor('pointregnskab', 'Pointregnskab', 'Point count', PR_STORAGE_KEY, loadPrSaved, savePrSaved, parsePrImport),
  spor('farvebehandling', 'Farvebehandling', 'Suit combinations', FB_STORAGE_KEY, loadFbSaved, saveFbSaved, parseFbImport),
  spor('spilplan', 'Spilplan', 'Game plan', SP_STORAGE_KEY, loadSpSaved, saveSpSaved, parseSpImport),
  spor('modspil', 'Modspil', 'Defence', MS_STORAGE_KEY, loadMsSaved, saveMsSaved, parseMsImport),
  spor('haandevaluering', 'Håndevaluering', 'Hand evaluation', HE_STORAGE_KEY, loadHeSaved, saveHeSaved, parseHeImport),
];

/** Dagen for den seneste samlede eksport. */
export const EKSPORT_KEY = 'dine-data:seneste-eksport';
const FIL_TYPE = 'kontraktbridge-data';
const FIL_VERSION = 1;

/** Sporenes data; spor, der intet har gemt, er ikke med. `aktuel` er data, skærmen har i hånden. */
export type SporData = Partial<Record<SporId, Faelles>>;

/** Browserens lagring; er den spærret (fx privat vindue), er den tom. */
export function lager(): Storage {
  try {
    const storage = window.localStorage;
    storage.getItem(STORAGE_KEY);
    return storage;
  } catch {
    const memory = new Map<string, string>();
    return { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => void memory.set(k, v) };
  }
}

export function laesAlle(storage: Storage, aktuel: SporData = {}): SporData {
  const data: SporData = {};
  for (const s of SPORENE) {
    const egne = aktuel[s.id] ?? (storage.getItem(s.key) === null ? undefined : s.load(storage));
    if (egne) data[s.id] = egne;
  }
  return data;
}

export function senesteEksport(storage: Storage): string | undefined {
  const dage = Object.values(laesAlle(storage)).flatMap((d) => d.lastExport ?? []);
  const samlet = storage.getItem(EKSPORT_KEY);
  if (samlet && /^\d{4}-\d{2}-\d{2}$/.test(samlet)) dage.push(samlet);
  return dage.sort().at(-1);
}

/** Gemmer alle spors data i én fil, noterer dagen på hvert spor og giver dagen tilbage. */
export function eksporterAlt(aktuel: SporData = {}, now = Date.now()): string {
  const storage = lager();
  const today = dayOf(now, 4);
  const data = laesAlle(storage, aktuel);
  for (const s of SPORENE) {
    const egne = data[s.id];
    if (!egne || !s.husker) continue;
    data[s.id] = { ...egne, lastExport: today };
    // Kan det gemte ikke læses helt, røres det ikke: filen får det, der kunne læses, og lagringen står, som den var.
    const raa = storage.getItem(s.key);
    const laest = raa === null ? null : s.parse(raa);
    if (raa !== null && (laest === null || laest === 'nyere')) {
      if (!aktuel[s.id] && egne.xp === 0 && egne.sessions.length === 0) delete data[s.id];
      continue;
    }
    s.save(storage, data[s.id]!);
  }
  try {
    storage.setItem(EKSPORT_KEY, today);
  } catch {
    // Fuld lagring: filen gemmes stadig.
  }
  const blob = new Blob([JSON.stringify({ type: FIL_TYPE, version: FIL_VERSION, dag: today, spor: data }, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kontraktbridge-${today}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return today;
}

export type FilFejl = { fejl: 'json' | 'fremmed' | 'nyere' } | { fejl: 'ugyldig'; spor: SporId };
export type FilResultat = { ok: true; data: SporData } | ({ ok: false } & FilFejl);

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Hvilket spor en fil fra den gamle eksport hører til, ud fra felter, kun det spor har. */
function sporAf(data: Record<string, unknown>): SporId {
  if (isObject(data.metoder)) return 'modspil';
  if (Array.isArray(data.ownLines)) return 'farvebehandling';
  if (Array.isArray(data.bogensSpil)) return 'spilplan';
  if ('runningMs' in data) return 'pointregnskab';
  if ('level' in data && isObject(data.items)) return 'haandevaluering';
  return 'fordeling';
}

/** Læser en fil. Intet overskrives her; er ét spors data ugyldige, afvises hele filen. */
export function laesFil(text: string): FilResultat {
  let fil: unknown;
  try {
    fil = JSON.parse(text);
  } catch {
    return { ok: false, fejl: 'json' };
  }
  if (!isObject(fil) || typeof fil.version !== 'number') return { ok: false, fejl: 'fremmed' };
  let dele: [SporId, unknown][];
  if (fil.type === FIL_TYPE) {
    if (fil.version > FIL_VERSION) return { ok: false, fejl: 'nyere' };
    const indhold = fil.spor;
    if (!isObject(indhold)) return { ok: false, fejl: 'fremmed' };
    dele = SPORENE.flatMap((s) => (s.id in indhold ? [[s.id, indhold[s.id]] as [SporId, unknown]] : []));
  } else {
    dele = [[sporAf(fil), fil]];
  }
  if (dele.length === 0) return { ok: false, fejl: 'fremmed' };
  const data: SporData = {};
  for (const [id, raa] of dele) {
    const egne = SPORENE.find((s) => s.id === id)!.parse(JSON.stringify(raa));
    if (egne === 'nyere') return { ok: false, fejl: 'nyere' };
    if (!egne) return { ok: false, fejl: 'ugyldig', spor: id };
    data[id] = egne;
  }
  return { ok: true, data };
}
