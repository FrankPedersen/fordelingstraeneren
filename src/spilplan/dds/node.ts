/** Henter wasm i Node (kun testene og scripts): samme modul som i arbejderen, men fra filen i pakken. */
import { createRequire } from 'node:module';
import type { Instans } from './dds';

let instans: Promise<Instans> | null = null;

export function ddsNode(): Promise<Instans> {
  instans ??= (async () => {
    const lav = createRequire(import.meta.url)('@bridge-tools/dd/wasm/compiled.js') as () => Promise<Instans & { _dds_init(): void }>;
    const i = await lav();
    i._dds_init();
    return i;
  })();
  return instans;
}
