// Accepttest 5–6 i SPEC-spilplan-v2.md (trin 1): DDS som wasm i en Web Worker i den byggede side, med appens CSP,
// uden andre adresser end sidens egen. Bygger scripts/dds.html med Vite i en midlertidig mappe, lægger CSP på som i
// pages.yml, serverer den med application/wasm og åbner den i Chrome uden vindue. Kræver Node 22+ og Chrome.
//   node scripts/tjek-dds.mjs
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';

const rod = resolve(import.meta.dirname, '..');
const mappe = mkdtempSync(join(tmpdir(), 'dds-tjek-'));
const ud = join(mappe, 'dist');
// Konfigurationen ligger i node_modules, så den kan finde Vite.
const konfig = join(rod, 'node_modules', '.dds-tjek');
mkdirSync(konfig, { recursive: true });
writeFileSync(join(konfig, 'vite.config.mjs'), `
import { defineConfig } from 'vite';
export default defineConfig({ root: ${JSON.stringify(rod)}, base: '/fordelingstraeneren/', logLevel: 'warn',
  build: { outDir: ${JSON.stringify(ud)}, emptyOutDir: true, rollupOptions: { input: ${JSON.stringify(join(rod, 'scripts/dds.html'))} } } });
`);
const kor = (cmd, args) => {
  const r = spawnSync(cmd, args, { cwd: rod, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')}\n${r.stdout}\n${r.stderr}`);
  return r.stdout;
};
kor('npx', ['vite', 'build', '--config', join(konfig, 'vite.config.mjs')]);
kor('node', ['scripts/csp.mjs', ud, '--skriv']);

const side = readFileSync(join(ud, 'scripts/dds.html'), 'utf8');
if (!/wasm-unsafe-eval/.test(side)) throw new Error('Siden har ikke appens CSP');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css' };
const anmodninger = [];
let ventende = null;
const server = createServer((req, res) => {
  if (req.url === '/vent') { ventende = res; return; }
  if (req.url === '/faerdig') { res.writeHead(200).end('ok'); ventende?.writeHead(200, { 'content-type': 'image/gif' }).end(); return; }
  const sti = decodeURIComponent((req.url ?? '/').split('?')[0]).replace('/fordelingstraeneren/', '/');
  anmodninger.push(sti);
  const fil = join(ud, sti);
  if (!existsSync(fil) || !extname(fil)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': MIME[extname(fil)] ?? 'application/octet-stream' }).end(readFileSync(fil));
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;
const chrome = ['google-chrome', 'chromium', 'chromium-browser', 'msedge'].find((c) => spawnSync(c, ['--version']).status === 0);
if (!chrome) throw new Error('Chrome eller Edge findes ikke');
// Asynkront, ellers kan serveren ikke svare, mens Chrome venter.
const r = await new Promise((ok) => {
  const p = spawn(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--dump-dom',
    `http://127.0.0.1:${port}/fordelingstraeneren/scripts/dds.html`]);
  let stdout = '', stderr = '';
  p.stdout.on('data', (d) => (stdout += d));
  p.stderr.on('data', (d) => (stderr += d));
  const ur = setTimeout(() => p.kill(), 120000);
  p.on('close', () => { clearTimeout(ur); ok({ stdout, stderr }); });
});
server.close();
const m = /<pre id="ut">([\s\S]*?)<\/pre>/.exec(r.stdout ?? '');
if (!m) throw new Error('Intet svar fra siden:\n' + (r.stdout ?? '') + (r.stderr ?? ''));
const svar = JSON.parse(m[1]);
console.log(JSON.stringify(svar), '\nanmodninger:', anmodninger.join(' '));
const fejl = [];
if (!svar.ok) fejl.push('DDS fejlede: ' + svar.fejl);
else if (svar.sydsStikNT !== 8) fejl.push(`Syds stik i 3NT skulle være 8, ikke ${svar.sydsStikNT}`);
if (!anmodninger.some((a) => a.endsWith('.wasm'))) fejl.push('wasm blev ikke hentet');
if (anmodninger.some((a) => /^https?:/.test(a))) fejl.push('en ekstern adresse blev hentet');
if (fejl.length) { console.error(fejl.join('\n')); process.exit(1); }
console.log('Accepttest 5–6 ok: DDS kører i arbejderen med appens CSP.');
