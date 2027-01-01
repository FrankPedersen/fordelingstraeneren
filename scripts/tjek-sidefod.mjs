// Accepttest (SPEC-sidefod.md): sidefoden er ens med forsidens efter målene under Afklaret i
// ../Forside/docs/specs/SPEC-ny-forside.md. Appen startes med Vite og åbnes i Chrome eller Edge uden vindue.
//
//   node scripts/tjek-sidefod.mjs                    tjekker
//   node scripts/tjek-sidefod.mjs --billeder=mappe   gemmer også sidefoden ved 1280 og 390 px
//
// Kræver Node 22+ og Chrome eller Edge.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const ROD = fileURLToPath(new URL('..', import.meta.url));
const BILLEDER = process.argv.find((a) => a.startsWith('--billeder='))?.slice('--billeder='.length);
// #modspil og Modspil i Trænere: SPEC-modspil-v2.md, trin 3 (Franks valg 25. nov. 2026, session 3a).
const SKÆRME = ['', '#fordeling', '#pointregnskab', '#farvebehandling', '#haandevaluering', '#modspil', '#analyse'];
const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean).find((p) => existsSync(p));
if (!CHROME) {
  console.error('Fandt hverken Chrome eller Edge; sæt CHROME til stien.');
  process.exit(2);
}

const vent = (ms) => new Promise((r) => setTimeout(r, ms));
let fejl = 0;
const tjek = (ok, navn, detalje = '') => {
  if (!ok) fejl++;
  console.log(`${ok ? 'ok  ' : 'FEJL'} ${navn}${!ok && detalje ? ` – ${detalje}` : ''}`);
};

const cache = mkdtempSync(join(tmpdir(), 'sidefod-vite-'));
const server = await createServer({ root: ROD, cacheDir: cache, logLevel: 'silent', server: { port: 5196 } });
await server.listen();
const UD = server.resolvedUrls.local[0];
const profil = mkdtempSync(join(tmpdir(), 'sidefod-'));
const port = 9300 + Math.floor(Math.random() * 500);
const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--no-first-run', '--hide-scrollbars', '--force-color-profile=srgb', '--lang=da-DK', 'about:blank'], { stdio: 'ignore' });
let targets;
for (let i = 0; i < 100 && !targets; i++) {
  try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await vent(200); }
}
const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((ok, nej) => { ws.onopen = ok; ws.onerror = nej; });
let id = 0;
const venter = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && venter.has(d.id)) { venter.get(d.id)(d); venter.delete(d.id); } };
const send = (method, params = {}) => new Promise((ok) => { const n = ++id; venter.set(n, ok); ws.send(JSON.stringify({ id: n, method, params })); });
const kør = async (expression) => {
  const d = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (d.result?.exceptionDetails) throw new Error(`${expression.slice(0, 80)}: ${d.result.exceptionDetails.exception?.description}`);
  return d.result?.result?.value;
};
await send('Page.enable');
const åbn = async (skærm, bredde, højde = 900) => {
  await send('Emulation.setDeviceMetricsOverride', { width: bredde, height: højde, deviceScaleFactor: 1, mobile: bredde < 600 });
  await send('Page.navigate', { url: 'about:blank' });
  await send('Page.navigate', { url: UD + skærm });
  for (let i = 0; i < 80; i++) {
    await vent(200);
    if (await kør(`!!document.querySelector('footer.site-footer')`)) break;
  }
  await kør('document.fonts.ready.then(() => true)');
  await vent(200);
};
const MÅL = `(() => {
  const f = document.querySelector('footer.site-footer');
  const foldet = [...f.querySelectorAll('details')].map((d) => !d.open);
  const faner = [...f.querySelectorAll('summary')].map((s) => s.tabIndex);
  const lukket = Math.round(f.getBoundingClientRect().height);
  const greb = [...f.querySelectorAll('summary')].map((s) => Math.round(s.getBoundingClientRect().height));
  [...f.querySelectorAll('details')].forEach((d) => { d.open = true; });
  const t = (e) => e.textContent.replace(/\\s+/g, ' ').trim();
  const k = (e) => e.getBoundingClientRect();
  const cs = getComputedStyle(f);
  const logo = f.querySelector('.kb-logo');
  const links = [...f.querySelectorAll('nav a')];
  const li = [...f.querySelectorAll('nav li')];
  const knap = f.querySelector('.site-footer-cta');
  const navn = f.querySelector('.site-footer-name');
  const titel = f.querySelector('nav h2');
  const logoCs = getComputedStyle(logo);
  return {
    foldet, faner, greb, højde: lukket,
    kolonner: [...f.querySelectorAll('nav')].map((n) => ({ titel: t(n.querySelector('h2')), links: [...n.querySelectorAll('a')].map((a) => [t(a), a.getAttribute('href')]) })),
    polstring: [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].join(' '),
    skrift: cs.fontSize + '/' + cs.lineHeight,
    hjørne: cs.borderTopLeftRadius,
    logo: [Math.round(k(logo).width), Math.round(k(logo).height), logoCs.fontSize],
    rækker: li.map((a) => Math.round(k(a).height)),
    titel: getComputedStyle(titel).fontSize + '/' + getComputedStyle(titel).lineHeight,
    samme: Math.abs((k(knap).top + k(knap).height / 2) - (k(navn).top + k(navn).height / 2)) < 2,
    knapHøjde: Math.round(k(knap).height),
    knap: knap.innerText.replace(/\\s+/g, ' ').trim(),
    legal: f.querySelector('.site-footer-legal').innerText.replace(/\\s+/g, ' ').trim(),
    ud: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    tekst: t(f),
  };
})()`;
// Den fælles liste (src/ui/topbjaelke.json), som topbjælken også bruger.
const FAELLES = JSON.parse(readFileSync(new URL('../src/ui/topbjaelke.json', import.meta.url), 'utf8'));
const KOLONNER = JSON.stringify([
  ...FAELLES.omraader.map((o) => ({ titel: o.navn.da, links: FAELLES.traenere.filter((p) => p.omraade === o.id).map((p) => [p.navn.da, p.href]) })),
  { titel: FAELLES.grupper.opslag.fod.da, links: FAELLES.opslag.map((p) => [p.navn.da, p.href]) },
]);

try {
  for (const skærm of SKÆRME) {
    for (const bredde of [1280, 390]) {
      await åbn(skærm, bredde);
      const f = await kør(MÅL);
      const hvor = `${skærm || 'forsiden'} ved ${bredde} px`;
      tjek(JSON.stringify(f.kolonner) === KOLONNER, `${hvor}: Trænere og Opslag i rigtig rækkefølge`, JSON.stringify(f.kolonner));
      tjek(f.skrift === '14px/20px' && f.titel === (bredde === 1280 ? '14px/20px' : '16px/24px') && f.hjørne === '24px', `${hvor}: tekst 14/20 px, titler ${bredde === 1280 ? '14/20' : '16/24'} px og hjørner 24 px`, JSON.stringify([f.skrift, f.titel, f.hjørne]));
      tjek(!/bridgeentusiast|Skriv til mig/.test(f.tekst), `${hvor}: Om mig og Kontakt er væk`, f.tekst.slice(0, 120));
      if (bredde === 1280) {
        tjek(f.polstring === '24px 24px 24px 24px' && f.logo[0] === 32 && f.knapHøjde === 44, `${hvor}: polstring 24 px, logo 32 px og knappen 44 px`, JSON.stringify([f.polstring, f.logo, f.knapHøjde]));
        tjek(f.foldet.every((x) => !x) && f.faner.every((x) => x === -1), `${hvor}: grupperne står åbne og kan ikke foldes`, JSON.stringify([f.foldet, f.faner]));
        tjek(f.rækker.every((h) => h >= 44), `${hvor}: alle links har mindst 44 px rækkehøjde`, f.rækker.join());
      } else {
        tjek(f.polstring === '16px 16px 16px 16px' && f.logo[0] === 32, `${hvor}: polstring 16 px og logo 32 px`, JSON.stringify([f.polstring, f.logo]));
        tjek(f.samme && f.knapHøjde >= 44, `${hvor}: logo og knappen på én række, med en trykflade på 44 px`, JSON.stringify([f.samme, f.knapHøjde]));
        tjek(f.foldet.every((x) => x) && f.faner.every((x) => x === 0) && f.højde <= 356, `${hvor}: grupperne er foldet sammen, og sidefoden er højst 356 px`, JSON.stringify([f.foldet, f.faner, f.højde]));
        tjek(f.greb.every((h) => h >= 44) && f.rækker.every((h) => h >= 44), `${hvor}: grupper og links har mindst 44 px trykflade`, JSON.stringify([f.greb, f.rækker]));
      }
      tjek(f.legal === `© 2026–${new Date().getFullYear()} Frank Pedersen. Alle rettigheder forbeholdes` && f.knap === 'Om mig og kontakt', `${hvor}: ©-linjen og knappen`, JSON.stringify([f.legal, f.knap]));
      tjek(f.ud <= 0, `${hvor}: intet stikker ud`, `${f.ud} px`);
    }
    await åbn(skærm, 320, 700);
    const ud = await kør('document.documentElement.scrollWidth - document.documentElement.clientWidth');
    tjek(ud <= 0, `${skærm || 'forsiden'} ved 320 px: intet stikker ud`, `${ud} px`);
  }
  // Knappen står inden for sidefodens polstring ved de smalle bredder og på begge sprog; teksten må brække.
  // "Stikker ud" måles mod clientWidth: i mobilvisning vokser innerWidth med det, der stikker ud, så tjekket aldrig ville fejle.
  for (const sprog of ['dansk', 'engelsk']) {
    for (const bredde of [390, 360, 320]) {
      await åbn('', bredde);
      const ud = await kør(`(() => { const f = document.querySelector('footer.site-footer'); const r = f.getBoundingClientRect().right - parseFloat(getComputedStyle(f).paddingRight); return Math.round(f.querySelector('.site-footer-cta').getBoundingClientRect().right - r); })()`);
      tjek(ud <= 0, `Knappen ved ${bredde} px på ${sprog}: inden for polstringen`, `${ud} px`);
    }
    await kør(`document.getElementById('langBtn').click()`);
    await vent(400);
  }
  // Ens i mørk tilstand.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
  await åbn('', 1280);
  const mørk = await kør(`getComputedStyle(document.querySelector('footer.site-footer')).backgroundColor`);
  tjek(mørk === 'rgb(26, 26, 26)', 'Mørk tilstand: samme mørke flade', mørk);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });

  if (BILLEDER) {
    mkdirSync(BILLEDER, { recursive: true });
    for (const navn of ['', '-en']) {
      for (const bredde of [1280, 390]) {
        await åbn('', bredde);
        const r = await kør(`(() => { const k = document.querySelector('footer.site-footer').getBoundingClientRect(); return { x: 0, y: k.top + scrollY - 16, width: innerWidth, height: k.height + 32, scale: 1 }; })()`);
        const b = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: r });
        writeFileSync(join(BILLEDER, `${bredde}-fordelingstraeneren-sidefod${navn}.png`), Buffer.from(b.result.data, 'base64'));
      }
      if (!navn) {
        await kør(`document.getElementById('langBtn').click()`);
        await vent(400);
      }
    }
  }
} catch (e) {
  tjek(false, 'testen kørte færdig', e.message);
} finally {
  proc.kill();
  await server.close();
  try { rmSync(profil, { recursive: true, force: true }); rmSync(cache, { recursive: true, force: true }); } catch {}
}
console.log(fejl ? `\n${fejl} FEJL` : '\nAlt i orden');
process.exit(fejl ? 1 : 0);
