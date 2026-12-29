// Tallene til De 10 hyppigste (SPEC-de-10-hyppigste.md): skriver src/farvebehandling/univers/tal.json.
//   node scripts/univers.ts                chancerne for nye eksempler, "Gælder også" og svarmuligheder (--forfra: alle)
//   node scripts/univers.ts --hyppighed    også hyppigheden; fire processer, ca. 3 minutter
// Kør den efter en ændring i situationer.ts, og med --hyppighed efter en ændring i løseren eller i FAMILIER.
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { runnerImport } from 'vite';

const rod = fileURLToPath(new URL('..', import.meta.url));
const FIL = `${rod}src/farvebehandling/univers/tal.json`;
const hent = async (sti: string) => (await runnerImport<any>(`${rod}${sti}`, { configFile: false, logLevel: 'error' })).module;
const { chancer, klasser, familierFor, FAMILIER } = await hent('src/farvebehandling/univers/regn.ts');

const del = process.argv.find((a) => a.startsWith('--del='))?.slice(6);
if (del) {
  // Én af flere processer: hyppigheden af hver familie i denne del som brøkens tæller.
  const [k, m] = del.split('/').map(Number);
  const sum: Record<string, string> = {};
  klasser().forEach((x: any, i: number) => {
    if (i % m !== k - 1) return;
    for (const f of familierFor(x)) sum[f] = (BigInt(sum[f] ?? 0) + x.hyppighed.num).toString();
  });
  process.stdout.write(JSON.stringify(sum));
  process.exit(0);
}

const gammel = (() => {
  try {
    return JSON.parse(readFileSync(FIL, 'utf8'));
  } catch {
    return {};
  }
})();

const { SITUATIONER } = await hent('src/farvebehandling/univers/situationer.ts');
const rund = (x: number) => Math.round(x * 10000) / 10000;
const farver: Record<string, { bedst: number; planer: Record<string, number> }> = {};
for (const s of SITUATIONER) {
  for (const f of [s.eksempel, ...s.ogsaa, ...s.spoergsmaal]) {
    const noegle = `${f.nord}/${f.syd}:${f.maal}`;
    const alle = [...new Set<string>([f.plan, ...(f.forkerte ?? [])])];
    // Kendte tal genbruges; --forfra regner alt igen.
    const kendt = process.argv.includes('--forfra') ? undefined : gammel.farver?.[noegle];
    if (kendt && !farver[noegle]) farver[noegle] = { bedst: kendt.bedst, planer: {} };
    for (const p of alle) if (kendt?.planer[p] !== undefined) farver[noegle].planer[p] = kendt.planer[p];
    const planer = alle.filter((p) => farver[noegle]?.planer[p] === undefined);
    if (!planer.length) continue;
    const r = chancer(f, planer);
    farver[noegle] ??= { bedst: rund(r.bedst), planer: {} };
    planer.forEach((p, i) => (farver[noegle].planer[p] = rund(r.planer[i])));
  }
}

let hyppighed = gammel.hyppighed;
if (process.argv.includes('--hyppighed') || !hyppighed) {
  const antal = 4;
  const svar = await Promise.all(
    Array.from({ length: antal }, (_, i) => promisify(execFile)(process.execPath, [fileURLToPath(import.meta.url), `--del=${i + 1}/${antal}`], { maxBuffer: 1e7 })),
  );
  const den = klasser()[0].hyppighed.den as bigint;
  hyppighed = Object.fromEntries(
    Object.keys(FAMILIER)
      .map((navn) => [navn, Number((svar.reduce((a, x) => a + BigInt(JSON.parse(x.stdout)[navn] ?? 0), 0n) * 1_000_000n) / den) / 1_000_000] as const)
      .sort((a, b) => b[1] - a[1]),
  );
}
writeFileSync(FIL, `${JSON.stringify({ hyppighed, farver }, null, 1)}\n`);
console.log(hyppighed);
for (const [k, v] of Object.entries(farver)) console.log(k.padEnd(16), v.bedst, JSON.stringify(v.planer));
