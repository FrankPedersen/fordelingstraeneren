/** Spørger DDS-arbejderen: ét løfte pr. spørgsmål, og arbejderen startes først ved det første. */
import type { KortVaerdi, SolveBoardSpoergsmaal } from './dds';

type Svar = { id: number; svar?: KortVaerdi[]; fejl?: string };

let arbejder: Worker | null = null;
let naeste = 1;
const ventende = new Map<number, { ok: (v: KortVaerdi[]) => void; fejl: (e: Error) => void }>();

function start(): Worker {
  if (arbejder) return arbejder;
  const w = new Worker(new URL('./dds.worker.ts', import.meta.url), { type: 'module' });
  w.onmessage = (e: MessageEvent<Svar>) => {
    const p = ventende.get(e.data.id);
    if (!p) return;
    ventende.delete(e.data.id);
    if (e.data.fejl !== undefined) p.fejl(new Error(e.data.fejl));
    else p.ok(e.data.svar ?? []);
  };
  w.onerror = () => {
    for (const p of ventende.values()) p.fejl(new Error('DDS-arbejderen fejlede'));
    ventende.clear();
    arbejder = null;
  };
  arbejder = w;
  return w;
}

export function ddsSolveBoard(sp: SolveBoardSpoergsmaal): Promise<KortVaerdi[]> {
  if (typeof Worker === 'undefined') return Promise.reject(new Error('Webarbejdere findes ikke her'));
  return new Promise((ok, fejl) => {
    const id = naeste++;
    ventende.set(id, { ok, fejl });
    start().postMessage({ id, sp });
  });
}
