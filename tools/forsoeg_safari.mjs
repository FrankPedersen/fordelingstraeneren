// FORSØG: går appens tilstande (tools/maal-sider.json) igennem i Apples Safari på en iPhone i iOS-simulatoren med
// rigtige tryk gennem safaridriver. Hvert tryk skal ramme det element, fingeren står på. Ikke et krav for fletning.
// Kører kun på macOS (.github/workflows/safari-forsoeg.yml). DEVICE vælger enheden, ONLY filtrerer på navnet.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFileSync, spawn } from 'node:child_process';

const ROD = path.resolve(import.meta.dirname, '..');
const APP = path.join(ROD, 'dist');
const FORSIDE = path.resolve(process.env.FORSIDE ?? path.join(ROD, '_forside'));
const UD = path.resolve(process.env.UD ?? 'safari-ud');
const DEVICE = process.env.DEVICE ?? 'iPhone SE (3rd generation)';
const BASIS = '/fordelingstraeneren/';
const MAKS_TRYK = 20; // pr. tilstand i trykfeltprøven; kortene i hånden prøves alle
const vent = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(UD, { recursive: true });

// ---------------------------------------------------------------- server
const TYPER = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm' };
const DIAG = `<!doctype html><meta name="viewport" content="width=device-width"><body style="margin:0;font:14px sans-serif">${Array.from({ length: 60 }, (_, i) => `<button id="r${i}" style="display:block;width:100%;height:50px">række ${i}</button>`).join('')}
<script>window.log=[];for(const t of ['pointerdown','pointerup','touchstart','touchend','mousedown','click'])addEventListener(t,e=>{const p=e.touches?.[0]??e.changedTouches?.[0]??e;log.push(t+':'+e.target.id+'@'+Math.round(p.clientX)+','+Math.round(p.clientY)+(e.pointerType?'/'+e.pointerType:''))},true)</script>`;
const server = http.createServer((q, r) => {
  if (q.url === '/diag') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return r.end(DIAG); }
  const u = path.posix.normalize(decodeURIComponent(q.url.split('?')[0]));
  const egen = u.startsWith(BASIS);
  let fil = path.join(egen ? APP : FORSIDE, egen ? u.slice(BASIS.length) : u);
  try {
    if (fs.statSync(fil).isDirectory()) fil = path.join(fil, 'index.html');
    const data = fs.readFileSync(fil);
    r.writeHead(200, { 'content-type': TYPER[path.extname(fil)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    r.end(data);
  } catch { r.writeHead(404); r.end(); }
});
await new Promise((ok) => server.listen(4173, '127.0.0.1', ok));

// ---------------------------------------------------------------- simulator og safaridriver
const simctl = (...a) => execFileSync('xcrun', ['simctl', ...a], { encoding: 'utf8' });
function findEnhed() {
  const runtimes = JSON.parse(simctl('list', '-j', 'runtimes')).runtimes.filter((r) => r.isAvailable && r.platform === 'iOS');
  runtimes.sort((a, b) => a.version.localeCompare(b.version, undefined, { numeric: true }));
  const rt = runtimes.at(-1);
  const liste = JSON.parse(simctl('list', '-j', 'devices', 'available')).devices[rt.identifier] ?? [];
  const findes = liste.find((d) => d.name === DEVICE);
  if (findes) return { udid: findes.udid, ios: rt.version };
  const type = JSON.parse(simctl('list', '-j', 'devicetypes')).devicetypes.find((t) => t.name === DEVICE);
  if (!type) throw new Error(`Ukendt enhed ${DEVICE}`);
  return { udid: simctl('create', DEVICE, type.identifier, rt.identifier).trim(), ios: rt.version };
}

const t0 = Date.now();
const { udid, ios } = findEnhed();
try { simctl('boot', udid); } catch { /* allerede startet */ }
simctl('bootstatus', udid, '-b');
const bootSek = Math.round((Date.now() - t0) / 1000);

// Safari startes først inde i simulatoren: en kold simulator er ofte for langsom til safaridrivers egen tidsgrænse.
const safari = () => { try { simctl('launch', udid, 'com.apple.mobilesafari'); } catch (e) { console.log(`launch: ${e.message}`); } };
let driver = null, session = null;
const wd = async (metode, sti, krop) => {
  const r = await fetch(`http://localhost:4444${sti}`, { method: metode, headers: { 'content-type': 'application/json' }, body: krop ? JSON.stringify(krop) : undefined, signal: AbortSignal.timeout(180000) });
  const j = await r.json();
  if (!r.ok) throw new Error(`${metode} ${sti}: ${j.value?.error}: ${j.value?.message}`);
  return j.value;
};
const startDriver = async () => {
  driver = spawn('/usr/bin/safaridriver', ['--port', '4444'], { stdio: 'inherit' });
  driver.on('exit', (kode, signal) => console.log(`safaridriver stoppede: ${kode ?? signal}`));
  for (let i = 0; i < 120; i++) {
    try { await wd('GET', '/status'); console.log(`safaridriver svarer efter ${i} s`); return; } catch { await vent(1000); }
  }
  throw new Error('safaridriver svarer ikke efter 120 s');
};
const sessionsfejl = [];
safari();
await vent(20000);
for (let i = 0; i < 5 && !session; i++) {
  try {
    await startDriver();
    const v = await wd('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceUDID': udid } } });
    session = v.sessionId;
  } catch (e) {
    const grund = `${e.message}${e.cause ? ` (${e.cause.code ?? e.cause.message})` : ''}`;
    sessionsfejl.push(grund);
    console.log(`Forsøg ${i + 1} mislykkedes: ${grund}`);
    driver.kill();
    try { simctl('terminate', udid, 'com.apple.mobilesafari'); } catch { /* kører ikke */ }
    await vent(5000);
    safari();
    await vent(15000);
  }
}
const resultat = { enhed: DEVICE, ios, bootSek, sessionsfejl, tilstande: [] };
const slut = async (kode) => {
  resultat.sek = Math.round((Date.now() - t0) / 1000);
  fs.writeFileSync(path.join(UD, 'resultat.json'), JSON.stringify(resultat, null, 1));
  if (session) await wd('DELETE', `/session/${session}`).catch(() => {});
  driver.kill();
  server.close();
  process.exit(kode);
};
if (!session) {
  console.log(`::notice title=${DEVICE}::Ingen session: ${sessionsfejl.join(' / ').slice(0, 1500).replace(/%/g, '%25').replace(/\n/g, ' ')}`);
  await slut(2);
}

const S = `/session/${session}`;
const koer = (script, ...args) => wd('POST', `${S}/execute/sync`, { script, args });
const gaa = (url) => wd('POST', `${S}/url`, { url });

// Kører i siden. Finder elementet og et punkt, hvor det faktisk er øverst, midt i den synlige del.
const FIND = `const [vaelger, tekst] = arguments;
  return [...document.querySelectorAll(vaelger)].find((e) => e.getClientRects().length && e.checkVisibility({ visibilityProperty: true }) && (!tekst || e.textContent.trim().includes(tekst))) ?? null;`;
const PUNKT = `const e = arguments[0];
  e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  const q = e.getBoundingClientRect(), ramt = [];
  for (const fy of [0.5, 0.25, 0.75]) {
    for (let i = 1; i < 20; i++) { const x = q.left + q.width * i / 20, y = q.top + q.height * fy, t = document.elementFromPoint(x, y); if (t && (t === e || e.contains(t))) ramt.push([x, y]); }
    if (ramt.length) break;
  }
  const navn = (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().replace(/\\s+/g, ' ').slice(0, 40);
  if (!ramt.length) return { navn, daekket: true };
  const [x, y] = ramt[Math.floor(ramt.length / 2)];
  return { navn, x: Math.round(x), y: Math.round(y) };`;
const LYT = `const [e, spaer] = arguments;
  (window.__af ?? []).forEach((f) => f());
  const r = window.__ramt = { start: null, klik: null };
  const hvem = (t) => { const k = t.closest?.('button,a[href],summary,label,input,select,[role=button]') ?? t; return k === e || e.contains(t) ? 'rigtigt' : (k.getAttribute?.('aria-label') || k.textContent || k.tagName).trim().slice(0, 40); };
  const paa = (type, f) => { window.addEventListener(type, f, true); return () => window.removeEventListener(type, f, true); };
  window.__af = ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click'].map((type) => paa(type, (ev) => {
    if (type === 'touchstart') r.start = hvem(ev.target);
    if (type === 'click') r.klik = hvem(ev.target);
    if (spaer) { ev.stopImmediatePropagation(); if (type === 'click') ev.preventDefault(); }
  }));`;

async function tryk(element, spaer) {
  const p = await koer(PUNKT, element);
  if (p.daekket) return { navn: p.navn, fejl: 'elementet er dækket; der er intet punkt at trykke på' };
  await koer(LYT, element, spaer);
  await wd('POST', `${S}/actions`, { actions: [{ type: 'pointer', id: 'finger', parameters: { pointerType: 'touch' }, actions: [
    { type: 'pointerMove', duration: 0, origin: 'viewport', x: p.x, y: p.y }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 60 }, { type: 'pointerUp', button: 0 }] }] });
  let r = null;
  for (let i = 0; i < 20; i++) { r = await koer('return window.__ramt ?? null;'); if (!r || r.klik) break; await vent(100); }
  await koer('(window.__af ?? []).forEach((f) => f()); window.__af = [];');
  if (!r) return { navn: p.navn }; // siden blev hentet på ny af trykket
  if (!r.klik) return { navn: p.navn, fejl: `intet klik ved (${p.x}, ${p.y}); touchstart: ${r.start ?? 'intet'}` };
  if (r.klik !== 'rigtigt' || (r.start && r.start !== 'rigtigt')) return { navn: p.navn, fejl: `trykket ramte "${r.klik !== 'rigtigt' ? r.klik : r.start}"` };
  return { navn: p.navn };
}

const ro = async () => { await vent(150); let sidst = ''; for (let i = 0; i < 20; i++) { const nu = await koer('return document.body.innerHTML.length + ":" + document.body.innerText.length;'); if (nu === sidst) return; sidst = nu; await vent(250); } };
const findes = async (vaelger, tekst, sekunder) => {
  for (const slutTid = Date.now() + sekunder * 1000; ;) {
    const e = await koer(FIND, vaelger, tekst ?? null);
    if (e) return e;
    if (Date.now() > slutTid) throw new Error(`findes ikke: ${vaelger}${tekst ? ` "${tekst}"` : ''}`);
    await vent(150);
  }
};

if (process.env.DIAG) {
  const finger = (actions, id = 'finger') => wd('POST', `${S}/actions`, { actions: [{ type: 'pointer', id, parameters: { pointerType: 'touch' }, actions }] });
  const move = (x, y, d = 0) => ({ type: 'pointerMove', duration: d, origin: 'viewport', x, y });
  const ned = { type: 'pointerDown', button: 0 }, op = { type: 'pointerUp', button: 0 }, p = (d) => ({ type: 'pause', duration: d });
  const ID = async (v) => Object.values(await koer('return document.querySelector(arguments[0]);', v))[0];
  const proever = [
    ['element click', async () => wd('POST', `${S}/element/${await ID('#r5')}/click`, {})],
    ['element click igen', async () => wd('POST', `${S}/element/${await ID('#r7')}/click`, {})],
    ['op + pause', () => finger([move(100, 275), ned, p(100), op, p(200)])],
    ['ryk 1 px', () => finger([move(100, 275), ned, p(50), move(101, 275, 50), op])],
    ['delete actions', async () => { await finger([move(100, 275), ned, p(100), op]); await wd('DELETE', `${S}/actions`); }],
    ['ned og op hver for sig', async () => { await finger([move(100, 275), ned]); await vent(300); await finger([op]); }],
    ['element click til sidst', async () => wd('POST', `${S}/element/${await ID('#r5')}/click`, {})],
  ];
  await gaa('http://127.0.0.1:4173/diag');
  for (const [navn, f] of proever) {
    await koer('window.log = [];');
    let fejl = '';
    const t = Date.now();
    try { await f(); } catch (e) { fejl = e.message; }
    const tid = Date.now() - t;
    await vent(3000);
    console.log(`DIAG ${navn} (${tid} ms) ${fejl}: ${await koer('return log.join(" ");')}`);
    await wd('DELETE', `${S}/actions`).catch(() => {});
    await vent(1000);
    console.log(`DIAG   efter slip: ${await koer('return log.join(" ");')}`);
  }
  await slut(0);
}

const opsaetning = JSON.parse(fs.readFileSync(path.join(ROD, 'tools', 'maal-sider.json'), 'utf8'));
const liste = [{ navn: 'Trænere', sti: '' }, ...opsaetning.tilstande].filter((t) => !process.env.ONLY || t.navn.includes(process.env.ONLY));
const URLBASE = `http://127.0.0.1:4173${BASIS}`;
for (const [nr, job] of liste.entries()) {
  const t = { navn: job.navn, fejl: [], tryk: 0 };
  resultat.tilstande.push(t);
  const start = Date.now();
  try {
    await gaa(URLBASE);
    await koer('localStorage.clear(); sessionStorage.clear();');
    await gaa('about:blank');
    await gaa(URLBASE + (job.sti ?? ''));
    await findes('main', null, 20);
    await ro();
    for (const trin of job.klik ?? []) {
      const s = typeof trin === 'string' ? { klik: trin } : trin;
      if (s.valgfri && !(await koer(FIND, s.klik, s.tekst ?? null))) continue;
      if (s.vent) { await findes(s.vent, s.tekst, 40); continue; }
      const svar = await tryk(await findes(s.klik, s.tekst, 10), false);
      t.tryk++;
      if (svar.fejl) t.fejl.push(`trin ${s.klik} "${svar.navn}": ${svar.fejl}`);
      await ro();
    }
    if (job.vent) { await findes(job.vent, null, 40); await ro(); }
    const bredde = await koer('return [document.documentElement.scrollWidth, document.documentElement.clientWidth, innerHeight];');
    t.visning = `${bredde[1]}×${bredde[2]}`;
    if (bredde[0] > bredde[1]) t.fejl.push(`vandret rulning: ${bredde[0] - bredde[1]} px for bred`);
    await koer('scrollTo(0, 0);');
    fs.writeFileSync(path.join(UD, `${String(nr).padStart(2, '0')}-${job.navn.replace(/[^\p{L}\p{N}]+/gu, '_')}.png`), Buffer.from(await wd('GET', `${S}/screenshot`), 'base64'));
    // Trykfeltprøven: appens klik spærres, så tilstanden ikke ændrer sig. Deaktiverede knapper slås til, så også de kan rammes.
    const maal = await koer(`const alle = [...document.querySelectorAll('a[href],button,summary')].filter((e) => e.getClientRects().length && e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width > 1);
      alle.forEach((e) => { e.disabled = false; });
      const kort = alle.filter((e) => e.matches('.sp-spilkort, .bm-vifte button')), resten = alle.filter((e) => !kort.includes(e));
      const trin = Math.max(1, Math.ceil(resten.length / ${MAKS_TRYK}));
      return [...kort, ...resten.filter((_, i) => i % trin === 0)];`);
    for (const e of maal) {
      const svar = await tryk(e, true);
      t.tryk++;
      if (svar.fejl) t.fejl.push(`"${svar.navn}": ${svar.fejl}`);
    }
  } catch (e) {
    t.fejl.push(`afbrudt: ${e.message.slice(0, 200)}`);
  }
  t.sek = Math.round((Date.now() - start) / 1000);
  console.log(`${t.fejl.length ? 'FEJL' : 'ok  '} ${t.navn} (${t.tryk} tryk, ${t.sek} s)${t.fejl.map((f) => `\n       ${f}`).join('')}`);
}

const med = resultat.tilstande.filter((t) => t.fejl.length);
const kort = `${DEVICE}, iOS ${ios}, ${resultat.tilstande.find((t) => t.visning)?.visning}: ${resultat.tilstande.length - med.length}/${resultat.tilstande.length} tilstande uden fejl, ${resultat.tilstande.reduce((a, t) => a + t.tryk, 0)} tryk, start ${bootSek} s, i alt ${Math.round((Date.now() - t0) / 1000)} s, sessionsfejl ${sessionsfejl.length}`;
const fejltekst = med.flatMap((t) => t.fejl.map((f) => `${t.navn}: ${f}`)).join('\n');
console.log(`::notice title=${DEVICE}::${`${kort}\n${fejltekst.slice(0, 3000)}`.replace(/%/g, '%25').replace(/\n/g, '%0A')}`);
await slut(med.length ? 1 : 0);
