import { dayOf } from '../engine/dates';
import { isDue, type Item } from '../engine/leitner';

/**
 * Dagens blanding (docs/specs/SPEC-dagens-blanding.md). Forsiden på www.kontraktbridge.dk lægger passet i
 * localStorage under `blanding:v1`; hvert sted viser sit stop og skriver resultatet tilbage. Formatet deles med
 * Forsidens `assets/blanding.js` og Konventionstrænerens `traener.html`.
 */
export const BL_STORAGE_KEY = 'blanding:v1';

export const STOP_IDS = ['konv', 'modspil', 'spilplan', 'haand', 'point'] as const;
export type StopId = (typeof STOP_IDS)[number];

export interface BlStop {
  id: StopId;
  /** Antal opgaver i stoppet. */
  n: number;
  /** Hvor mange af dem der er fejlede. */
  fejl: number;
  /** Sat, når stoppet er klaret. */
  ok?: number;
  total?: number;
}

export interface BlPlan {
  v: 1;
  dag: string;
  stop: BlStop[];
}

const erStop = (s: unknown): s is BlStop => {
  const x = s as BlStop;
  return typeof x === 'object' && x !== null && STOP_IDS.includes(x.id) && Number.isInteger(x.n) && x.n > 0;
};

/** Dagens plan; null, når der ingen er, den er fra en anden dag, eller den ikke kan læses. */
export function laesPlan(storage: Pick<Storage, 'getItem'>, now: number): BlPlan | null {
  try {
    const p = JSON.parse(storage.getItem(BL_STORAGE_KEY) ?? 'null') as BlPlan | null;
    if (!p || p.v !== 1 || p.dag !== dayOf(now, 4) || !Array.isArray(p.stop) || !p.stop.every(erStop)) return null;
    return p;
  } catch {
    return null;
  }
}

/** Det første stop, der ikke er klaret. */
export const naesteStop = (plan: BlPlan): number => plan.stop.findIndex((s) => s.total === undefined);

export function klaret(plan: BlPlan, index: number, ok: number, total: number): BlPlan {
  return { ...plan, stop: plan.stop.map((s, i) => (i === index ? { ...s, ok, total } : s)) };
}

export function gemPlan(storage: Pick<Storage, 'setItem'>, plan: BlPlan): void {
  try {
    storage.setItem(BL_STORAGE_KEY, JSON.stringify(plan));
  } catch {
    // Uden lagring vises stoppet stadig; passet kan bare ikke genoptages.
  }
}

/** Seneste svar på emnet var forkert. */
export const fejlet = (item: Item): boolean => item.log.length > 0 && !item.log[item.log.length - 1].ok;

/**
 * Stoppets kø af kort: forfaldne fejlede først, så andre forfaldne (ældste forfald først), så nye kort i bunkens
 * rækkefølge og til sidst ikke forfaldne (de flytter sig ikke ved et rigtigt svar), så stoppet altid har `n` kort.
 */
export function blandingKoe(items: Record<string, Item>, order: readonly string[], n: number, today: string): string[] {
  const kendte = order
    .filter((key) => key in items)
    .sort((a, b) => items[a].due.localeCompare(items[b].due) || order.indexOf(a) - order.indexOf(b));
  const forfaldne = kendte.filter((key) => isDue(items[key], today));
  return [
    ...forfaldne.filter((key) => fejlet(items[key])),
    ...forfaldne.filter((key) => !fejlet(items[key])),
    ...order.filter((key) => !(key in items)),
    ...kendte.filter((key) => !isDue(items[key], today)),
  ].slice(0, n);
}
