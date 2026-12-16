/**
 * DDS i en Web Worker. Wasm hentes først ved det første spørgsmål (ikke ved opstart), så resten af appen ikke vokser.
 * Emscripten-modulen kender kun en klassisk arbejder (importScripts); i en modularbejder (som Farvebehandlings løser)
 * ville den tro, at den kører i en skal og kaste, så `importScripts` får en tom erstatning, før modulen hentes.
 */
import { solveBoard, type Instans, type SolveBoardSpoergsmaal } from './dds';

const scope = self as unknown as {
  importScripts?: unknown;
  onmessage: ((event: MessageEvent<{ id: number; sp: SolveBoardSpoergsmaal }>) => void) | null;
  postMessage(message: unknown): void;
};

let klar: Promise<Instans> | null = null;

function hent(): Promise<Instans> {
  klar ??= (async () => {
    scope.importScripts ??= () => undefined;
    const [{ default: lav }, { default: wasmUrl }] = await Promise.all([
      import('@bridge-tools/dd/wasm/compiled.js') as unknown as Promise<{
        default: (m: { locateFile: (sti: string) => string }) => Promise<Instans & { _dds_init(): void }>;
      }>,
      import('@bridge-tools/dd/wasm/compiled.wasm?url'),
    ]);
    const i = await lav({ locateFile: (sti) => (sti.endsWith('.wasm') ? wasmUrl : sti) });
    i._dds_init();
    return i;
  })();
  return klar;
}

scope.onmessage = async (event) => {
  const { id, sp } = event.data;
  try {
    scope.postMessage({ id, svar: solveBoard(await hent(), sp) });
  } catch (fejl) {
    klar = null; // et mislykket første forsøg (fx uden net) kan prøves igen
    scope.postMessage({ id, fejl: fejl instanceof Error ? fejl.message : String(fejl) });
  }
};
