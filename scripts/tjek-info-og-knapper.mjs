// Accepttest for del 4 af ../SPEC-navigation-og-layout.md (grenen info-og-knapper): ⓘ, knapperne, sporkortene og
// kortoverskrifterne målt i Chrome. Appen bygges med Vite fra arbejdsmappen og vises med Vites preview; til test 8 bygges
// også appen før del 4 (tagget v59-foer-info-og-knapper) i en midlertidig git worktree med node_modules lånt fra
// arbejdsmappen, som i scripts/tjek-ramme-bredder.mjs. Tiden og tilfældighederne er låst, hver skærm får sin egen tomme
// lagring, og service workeren springes over. Reglen for ⓘ er den samme som i jsdom-testene (src/app/info-og-knapper/
// regel.ts, sendt til siden med toString). Kræver Node 22+, git og Chrome eller Edge.
//
//   node scripts/tjek-info-og-knapper.mjs                    accepttest 1, 3, 4, 5, 6 og 8 (7 kun med tallet 7)
//   node scripts/tjek-info-og-knapper.mjs 1 4                kun accepttest 1 og 4 (uden 8 bygges tagget ikke)
//   node scripts/tjek-info-og-knapper.mjs 7                  accepttest 7: Konventionstrænerens og Post Mortems
//                                                            skærme; fundene skrives ud og tæller ikke som fejl
//   node scripts/tjek-info-og-knapper.mjs --billeder=mappe   gemmer skærmbillederne til Frank ved 1280 og 390 px
//
// 1. ⓘ på skærmene: ved 1280 og 390 px følger hver skærm reglen (infoFejl), og på skærmen står hver ⓘ i et kort øverst
//    i kortet (intet i kortet står helt over den), og ingen knap, intet link og intet felt står på samme linje inden
//    for 48 px (tekstlinket "← <forælder>" over titlen tæller ikke). Titlens ⓘ står på titlens linje højst 16 px efter
//    dens sidste tegn (rådgiverens svar 2 på del 4); et mærke som niveauet står til højre for den.
// 3. Primærknappen "Start dagens session" på de fem sporforsider og i Farvebehandlings Træning fylder kortets bredde
//    (±1 px), og intet andet i kortet står på samme linje.
// 4. Eksportér og Importér står side om side ved 390 og 1280 px (samme top, 12 px imellem, lige brede, og sammen
//    rækken) og under hinanden ved 320 px, hvor der ikke er plads til 140 px hver.
// 5. Sporkortene på Trænere er links i hele fladen: et punkt i hvert hjørne og i midten rammer linket, og → er
//    aria-hidden.
// 6. Versaler kun i gruppetitlerne på Trænere: ingen anden h1–h6 har text-transform: uppercase, heller ikke i en
//    Spilplan-opgave fra Vælg selv; gruppetitlerne har det.
// 7. De andre repoer: Konventionstrænerens sider (dens tools/topbjaelke-sider.json, hver træner med konventionskort
//    og ⓘ foldet ud) og Post Mortems aften med testsvar ved 1280 og 390 px. ⓘ er her en knap eller et <summary> med
//    "ⓘ" eller "i", og reglen er den samme: højst én pr. kort i overskriftens linje, aldrig ved en knap eller i et link.
// 8. Mellemrummet: .info-list har 12 px mellem emnerne i Analyse (row-gap), og Analyse er pixel for pixel som i tagget
//    med ⓘ lukket ved 1280 og 390 px. Med Problemets ⓘ åben ved 1280 px ligger alle forskelle inden for ⓘ-boksen.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, preview } from 'vite';
import { infoFejl } from '../src/app/info-og-knapper/regel.ts';

const ROD = fileURLToPath(new URL('..', import.meta.url));
const TAG = 'v59-foer-info-og-knapper';
const ARG = process.argv.slice(2);
const TESTE = ARG.filter((a) => /^[1-8]$/.test(a)).map(Number);
const KØR = (n) => (TESTE.length ? TESTE.includes(n) : n !== 7 && n !== 2);
const BILLEDER = ARG.find((a) => a.startsWith('--billeder='))?.slice('--billeder='.length);
const FORSKELLE = join(tmpdir(), 'tjek-info-og-knapper');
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

let fejl = 0;
let antal = 0;
const tjek = (ok, navn, detalje = '') => {
  antal++;
  if (!ok) fejl++;
  console.log(`${ok ? 'ok  ' : 'FEJL'} ${navn}${!ok && detalje ? ` – ${detalje}` : ''}`);
};
const fundene = [];
const vent = (ms) => new Promise((r) => setTimeout(r, ms));

// Faste seeds og et fast tidspunkt (31. oktober 2026 kl. 10) som i tjek-bred-layout.mjs.
const FAST = `(() => {
  let s = 12345;
  const next = () => { s = (s * 1103515245 + 12345) >>> 0; return s; };
  crypto.getRandomValues = (a) => { for (let i = 0; i < a.length; i++) a[i] = next() % (2 ** (8 * a.BYTES_PER_ELEMENT)); return a; };
  Math.random = () => next() / 4294967296;
  const T = Date.UTC(2026, 9, 31, 9, 0, 0);
  const Real = Date;
  class FastDate extends Real { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } }
  globalThis.Date = FastDate;
})();`;

async function chrome() {
  const port = 9500 + Math.floor(Math.random() * 200);
  const profil = mkdtempSync(join(tmpdir(), 'info-'));
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, '--no-first-run',
    '--hide-scrollbars', '--force-color-profile=srgb', '--font-render-hinting=none', '--lang=da-DK', 'about:blank'], { stdio: 'ignore' });
  let version;
  for (let i = 0; i < 100 && !version; i++) {
    try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await vent(200); }
  }
  if (!version) throw new Error('Browseren svarer ikke');
  const forbind = async (url) => {
    const ws = new WebSocket(url);
    await new Promise((ok, nej) => { ws.onopen = ok; ws.onerror = () => nej(new Error(`Ingen forbindelse til ${url}`)); });
    let id = 0;
    const venter = new Map();
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && venter.has(d.id)) { venter.get(d.id)(d); venter.delete(d.id); } };
    const send = (method, params = {}) => new Promise((ok) => { const n = ++id; venter.set(n, ok); ws.send(JSON.stringify({ id: n, method, params })); });
    return { ws, send };
  };
  const browser = await forbind(version.webSocketDebuggerUrl);
  return {
    luk() {
      proc.kill();
      try { rmSync(profil, { recursive: true, force: true }); } catch {}
    },
    /** En fane i sin egen kontekst (tom lagring) med bredde × højde. */
    async fane(bredde, højde, { fast = true } = {}) {
      const { result: { browserContextId } } = await browser.send('Target.createBrowserContext');
      await browser.send('Browser.setDownloadBehavior', { behavior: 'deny', browserContextId });
      const { result: { targetId } } = await browser.send('Target.createTarget', { url: 'about:blank', browserContextId });
      let forbindelse;
      for (let forsøg = 1; !forbindelse; forsøg++) {
        try {
          forbindelse = await forbind(`ws://127.0.0.1:${port}/devtools/page/${targetId}`);
        } catch (e) {
          if (forsøg === 3) throw e;
          await vent(500);
        }
      }
      const { ws, send } = forbindelse;
      const kør = async (expression) => {
        const d = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
        if (d.result?.exceptionDetails) throw new Error(`${expression.slice(0, 80)}: ${d.result.exceptionDetails.exception?.description}`);
        return d.result?.result?.value;
      };
      await send('Page.enable');
      await send('Network.enable');
      await send('Network.setBypassServiceWorker', { bypass: true });
      await send('Emulation.setDeviceMetricsOverride', { width: bredde, height: højde, deviceScaleFactor: 1, mobile: bredde < 600 });
      await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
      await send('Emulation.setFocusEmulationEnabled', { enabled: true });
      if (fast) await send('Page.addScriptToEvaluateOnNewDocument', { source: FAST });
      return {
        bredde,
        kør,
        async gå(url) {
          await send('Page.navigate', { url: 'about:blank' });
          await vent(50);
          await send('Page.navigate', { url });
          for (let i = 0; i < 100; i++) { await vent(100); if ((await kør('document.readyState')) === 'complete') break; }
          await kør('document.fonts.ready');
          await vent(400);
        },
        async venteTil(udtryk, hvad) {
          for (let i = 0; i < 100; i++) {
            if (await kør(`(() => { try { return !!(${udtryk}); } catch { return false; } })()`)) return;
            await vent(150);
          }
          throw new Error(`${hvad} kom ikke frem`);
        },
        /** Klikker på den første synlige knap, det første link eller den første fane med teksten (eller aria-label). */
        async klik(tekst) {
          for (let forsøg = 0; forsøg < 80; forsøg++) {
            const ok = await kør(`(() => {
              const el = [...document.querySelectorAll('button, a, [role=tab]')].find((b) => {
                const s = (b.getAttribute('aria-label') || b.textContent || '').replace(/\\s+/g, ' ').trim();
                return b.getClientRects().length > 0 && !b.disabled && s === ${JSON.stringify(tekst)};
              });
              if (el) el.click();
              return !!el;
            })()`);
            if (ok) { await vent(350); return; }
            await vent(150);
          }
          throw new Error(`Fandt ikke "${tekst}"`);
        },
        /** Venter, til siden står stille: antallet af elementer er det samme fire gange i træk. */
        async rolig() {
          let forrige = -1;
          let ens = 0;
          for (let i = 0; i < 100 && ens < 4; i++) {
            await vent(150);
            const n = await kør(`document.querySelectorAll('body *').length`);
            ens = n === forrige ? ens + 1 : 0;
            forrige = n;
          }
        },
        async billede() {
          await kør('window.scrollTo(0, 0)');
          let forrige;
          for (let i = 0; i < 8; i++) {
            await vent(350);
            const h = await kør('Math.max(document.documentElement.scrollHeight, innerHeight)');
            const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: bredde, height: h, scale: 1 } });
            if (r.result.data === forrige) break;
            forrige = r.result.data;
          }
          return forrige;
        },
        async luk() {
          ws.close();
          await browser.send('Target.disposeBrowserContext', { browserContextId });
        },
      };
    },
  };
}

/** Antal forskellige pixels og den mindste boks om dem (null, hvis billederne er ens). */
async function forskel(nu, før, side) {
  return side.kør(`(async () => {
    const læs = (d) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + d; });
    const [x, y] = await Promise.all([læs(${JSON.stringify(før)}), læs(${JSON.stringify(nu)})]);
    if (x.width !== y.width || x.height !== y.height) return { størrelse: y.width + '×' + y.height + ', før ' + x.width + '×' + x.height };
    const px = (i) => { const c = new OffscreenCanvas(i.width, i.height); const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
    const p = px(x), q = px(y);
    let n = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let k = 0; k < p.length; k += 4) if (p[k] !== q[k] || p[k + 1] !== q[k + 1] || p[k + 2] !== q[k + 2]) {
      n++; const i = k / 4, xx = i % x.width, yy = Math.floor(i / x.width);
      x0 = Math.min(x0, xx); y0 = Math.min(y0, yy); x1 = Math.max(x1, xx); y1 = Math.max(y1, yy);
    }
    return n ? { n, boks: [x0, y0, x1, y1] } : null;
  })()`);
}

// ---------------------------------------------------------------------------------------------------------------------
// Skærmene. Hver funktion går fra en tom fane til skærmen og venter, til den står.

const h1 = (t) => `[...document.querySelectorAll('main h1')].some((h) => h.textContent.trim() === ${JSON.stringify(t)})`;
/**
 * Én session i Modspil for en måned siden, så Trænere viser I dag (som jsdom-testens medData): Modspils Indstillinger
 * gemmer et gyldigt skema, når profilen skiftes frem og tilbage, og sessionen lægges til bagefter.
 */
async function medData(s, u) {
  await s.gå(`${u}#modspil/indstillinger`);
  await s.venteTil(`document.querySelector('input[name=ms-profil][value=omvendt]')`, 'Modspils profiler');
  await s.kør(`document.querySelector('input[name=ms-profil][value=omvendt]').click(), true`);
  await vent(200);
  await s.kør(`document.querySelector('input[name=ms-profil][value=standard]').click(), true`);
  await vent(200);
  await s.kør(`(() => { const d = JSON.parse(localStorage.getItem('modspil:v1')); d.sessions = [{ day: '2026-10-01', ms: 60000, correct: 3, total: 4, xp: 40, level: 1 }];
    localStorage.setItem('modspil:v1', JSON.stringify(d)); return true; })()`);
}
const spor = (adresse, titel) => async (s, u) => {
  await s.gå(`${u}#${adresse}`);
  await s.venteTil(`${h1(titel)} && document.querySelector('main .card')`, titel);
  await s.rolig();
};
const SKÆRME = {
  traenere: async (s, u) => { await s.gå(u); await s.venteTil(h1('Trænere'), 'Trænere'); await s.rolig(); },
  traenereIDag: async (s, u) => {
    await medData(s, u);
    await s.gå(u);
    await s.venteTil(`${h1('Trænere')} && document.querySelector('#today')`, 'Trænere med I dag');
    await s.rolig();
  },
  fordeling: spor('fordeling', 'Fordeling'),
  pointregnskab: spor('pointregnskab', 'Pointregnskab'),
  spilplan: spor('spilplan', 'Spilplan'),
  modspil: spor('modspil', 'Modspil'),
  haandevaluering: spor('haandevaluering', 'Håndevaluering'),
  farvebehandling: async (s, u) => {
    await s.gå(`${u}#farvebehandling`);
    await s.venteTil(`document.querySelector('.fb-tabs') && document.querySelector('main .card')`, 'Farvebehandling');
    await s.rolig();
  },
  selvvalgt: async (s, u) => { await SKÆRME.farvebehandling(s, u); await s.klik('Selvvalgt'); await s.rolig(); },
  indstillinger: spor('indstillinger', 'Indstillinger'),
  prIndstillinger: spor('pointregnskab/indstillinger', 'Indstillinger'),
  spIndstillinger: spor('spilplan/indstillinger', 'Indstillinger'),
  msIndstillinger: spor('modspil/indstillinger', 'Indstillinger'),
  heIndstillinger: spor('haandevaluering/indstillinger', 'Indstillinger'),
  hvilkenModel: spor('haandevaluering/hvilken-model', 'Hvilken model?'),
  fbData: async (s, u) => { await s.gå(`${u}#farvebehandling/data`); await s.venteTil(`document.querySelector('main .card')`, 'Dine data'); await s.rolig(); },
  analyse: async (s, u) => { await s.gå(`${u}#analyse`); await s.venteTil(`document.querySelector('.fb-analysis')`, 'Analyse'); await s.rolig(); },
};
const FORSIDER = ['fordeling', 'pointregnskab', 'farvebehandling', 'spilplan', 'modspil', 'haandevaluering'];
const DATA = { indstillinger: 'Eksportér data', prIndstillinger: 'Eksportér data', heIndstillinger: 'Eksportér data', msIndstillinger: 'Eksportér data', spIndstillinger: 'Eksportér data', fbData: 'Eksportér' };
const IMPORT = { fbData: 'Importér' };

// ---------------------------------------------------------------------------------------------------------------------
// Målingerne i siden.

/** Test 1: reglen og placeringen på skærmen. */
const MÅL_INFO = `(() => {
  const infoFejl = ${infoFejl.toString()};
  const main = document.querySelector('main');
  const ud = infoFejl(main);
  const synlig = (e) => { const r = e.getBoundingClientRect(); return e.getClientRects().length > 0 && r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  const navn = (b) => b.getAttribute('aria-label');
  for (const b of [...main.querySelectorAll('.info-btn')].filter(synlig)) {
    const r = b.getBoundingClientRect();
    const kort = b.closest('.card');
    if (kort) {
      // Elementerne i ⓘ's egen række tæller ikke: en lang overskrift kan brække, så ⓘ står lige efter den på næste linje.
      const raekke = b.closest('.info').parentElement;
      const over = [...kort.querySelectorAll('*')].filter((e) => synlig(e) && !e.contains(b) && !e.closest('.info-text') && !raekke.contains(e) && e.getBoundingClientRect().bottom <= r.top - 1);
      if (over.length) ud.push(navn(b) + ': ' + over.length + ' elementer står over den i kortet, fx ' + over[0].tagName + ' "' + (over[0].textContent || '').trim().slice(0, 30) + '"');
    }
    const naboer = [...main.querySelectorAll('button, a[href], input, select, textarea, [role=tab]')].filter((e) => {
      // Kun knapper i samme kort (eller begge uden kort): i Analyse står bankens liste i en anden spalte ved siden af.
      if (e === b || !synlig(e) || e.closest('.tilbage') || e.closest('.info-text') || e.closest('.card') !== kort) return false;
      const q = e.getBoundingClientRect();
      const lodret = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top);
      const vandret = Math.max(q.left - r.right, r.left - q.right);
      return lodret >= r.height / 2 && vandret < 48;
    });
    if (naboer.length) ud.push(navn(b) + ': står på linje med ' + naboer.map((e) => (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30)).join(', '));
  }
  // Titlens ⓘ står lige efter titlen (rådgiverens svar 2 på del 4): på samme linje som titlens sidste tegn og højst
  // 16 px efter det. Et mærke som niveauet står til højre for den.
  const titel = [...main.querySelectorAll('h1, .screen-head > h2')].find(synlig);
  const tinfo = titel?.nextElementSibling?.classList.contains('info') ? titel.nextElementSibling.querySelector('.info-btn') : null;
  if (tinfo && synlig(tinfo)) {
    const omr = document.createRange();
    omr.selectNodeContents(titel);
    const linjer = [...omr.getClientRects()].filter((q) => q.width > 0);
    const sidst = linjer[linjer.length - 1];
    const r = tinfo.getBoundingClientRect();
    const afstand = Math.round(r.left - sidst.right);
    const lodret = Math.min(r.bottom, sidst.bottom) - Math.max(r.top, sidst.top);
    if (!(lodret > 0 && afstand >= 0 && afstand <= 16)) ud.push(navn(tinfo) + ': titlens ⓘ står ' + afstand + ' px efter titlen' + (lodret > 0 ? '' : ' og ikke på samme linje'));
  }
  return ud;
})()`;

/** Test 3: primærknappen i kortet. */
const MÅL_PRIMÆR = `(() => {
  const knap = [...document.querySelectorAll('main button')].find((b) => b.textContent.trim() === 'Start dagens session' && b.getClientRects().length);
  if (!knap) return { fejl: 'knappen findes ikke' };
  const kort = knap.closest('.card');
  if (!kort) return { fejl: 'knappen står ikke i et kort' };
  const cs = getComputedStyle(kort);
  const indre = kort.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const r = knap.getBoundingClientRect();
  const ved = [...kort.querySelectorAll('*')].filter((e) => {
    if (e === knap || knap.contains(e) || e.contains(knap) || !e.getClientRects().length) return false;
    const q = e.getBoundingClientRect();
    return q.width > 0 && q.height > 0 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2;
  });
  return { bredde: Math.round(r.width * 10) / 10, indre: Math.round(indre * 10) / 10, ved: ved.map((e) => e.tagName + ' "' + (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30) + '"') };
})()`;

/** Test 4: Eksportér og Importér. */
const MÅL_DATA = (eksport, importer) => `(() => {
  const find = (t) => [...document.querySelectorAll('main button')].find((b) => b.textContent.trim() === t && b.getClientRects().length);
  const a = find(${JSON.stringify(eksport)}), b = find(${JSON.stringify(importer)});
  if (!a || !b) return null;
  const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(), p = a.parentElement.getBoundingClientRect();
  const k = (x) => Math.round(x * 10) / 10;
  return { a: [k(r.left), k(r.top), k(r.right), k(r.bottom), k(r.width)], b: [k(q.left), k(q.top), k(q.right), k(q.bottom), k(q.width)], række: [k(p.left), k(p.right)] };
})()`;

/** Test 5: sporkortene. */
const MÅL_SPORKORT = `(() => {
  const ud = [];
  const kort = [...document.querySelectorAll('main .track-card')];
  for (const k of kort) {
    const navn = k.getAttribute('aria-label') || k.textContent.trim().slice(0, 20);
    if (k.tagName !== 'A' || !k.getAttribute('href')) { ud.push(navn + ': kortet er ikke et link'); continue; }
    const r = k.getBoundingClientRect();
    k.scrollIntoView({ block: 'center' });
    const s = k.getBoundingClientRect();
    // Hjørnepunkterne står inden for de runde hjørner: radius × (1 − 1/√2) fra kanten plus 4 px.
    const ind = parseFloat(getComputedStyle(k).borderTopLeftRadius) * (1 - Math.SQRT1_2) + 4;
    for (const [x, y] of [[s.left + ind, s.top + ind], [s.right - ind, s.top + ind], [s.left + ind, s.bottom - ind], [s.right - ind, s.bottom - ind], [(s.left + s.right) / 2, (s.top + s.bottom) / 2]]) {
      const e = document.elementFromPoint(x, y);
      if (!e || !(e === k || k.contains(e))) ud.push(navn + ': punktet ' + Math.round(x) + ',' + Math.round(y) + ' rammer ' + (e ? e.tagName + '.' + e.className : 'intet'));
    }
    if (k.querySelector('.track-card-arrow')?.getAttribute('aria-hidden') !== 'true') ud.push(navn + ': → er ikke aria-hidden');
    if (k.querySelector('.info-btn') || k.parentElement.querySelector(':scope > .info')) ud.push(navn + ': kortet har en ⓘ');
    if (r.width < 100) ud.push(navn + ': kortet er kun ' + r.width + ' px bredt');
  }
  return { antal: kort.length, ud };
})()`;

/** Test 6: versalerne beregnet af Chrome. */
const MÅL_VERSALER = `(() => {
  const ud = [];
  let grupper = 0;
  for (const h of document.querySelectorAll('h1, h2, h3, h4, h5, h6')) {
    if (h.closest('.site-footer, .tb-bar, #tb-menu') || !h.getClientRects().length) continue;
    const versal = getComputedStyle(h).textTransform === 'uppercase';
    if (h.closest('.home-group > .with-info')) { grupper++; if (!versal) ud.push('gruppetitlen "' + h.textContent.trim() + '" står uden versaler'); }
    else if (versal) ud.push(h.tagName + ' "' + h.textContent.trim() + '" står med versaler');
  }
  return { grupper, ud };
})()`;

// ---------------------------------------------------------------------------------------------------------------------
// Test 7: de andre repoer.

const TYPER = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json' };
/** Statisk server: /konventionstraener/ fra ../Konventionstræner og resten fra ../Forside (topbjælkens logo og skrift). */
function statiskServer(port) {
  const kilder = [['/konventionstraener/', join(ROD, '..', 'Konventionstræner')], ['/', join(ROD, '..', 'Forside')]];
  const server = createServer((req, res) => {
    const sti = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const [præfiks, mappe] = kilder.find(([p]) => sti.startsWith(p));
    let fil = normalize(join(mappe, sti.slice(præfiks.length)));
    if (existsSync(fil) && statSync(fil).isDirectory()) fil = join(fil, 'index.html');
    if (!fil.startsWith(mappe) || !existsSync(fil)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPER[extname(fil)] ?? 'application/octet-stream' });
    res.end(readFileSync(fil));
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok(server)));
}

/** Reglen på en side uden React-ⓘ: ⓘ er en knap eller et <summary> med "ⓘ" eller "i". */
const MÅL_ANDRE = `(() => {
  const ud = [];
  const synlig = (e) => e.getClientRects().length > 0;
  const infoer = [...document.querySelectorAll('button, summary, [role=button]')].filter((e) => synlig(e) && !e.closest('.tb-bar, #tb-menu, .site-footer, footer')).filter((e) => {
    const t = (e.textContent || '').trim();
    return t === 'ⓘ' || t === 'i' || t.startsWith('ⓘ') || /^(Hjælp|Help)[: ]/.test(e.getAttribute('aria-label') || '') || /info/.test(e.className);
  });
  const navn = (e) => (e.getAttribute('aria-label') || e.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 50);
  const KORT = '.card, .kort, [class*="card"], section, article, details';
  for (const b of infoer) {
    if (b.parentElement.closest('a, button')) ud.push(navn(b) + ': står inde i et link eller en knap');
    const r = b.getBoundingClientRect();
    const naboer = [...document.querySelectorAll('button, a[href], input, select')].filter((e) => {
      if (e === b || b.contains(e) || e.contains(b) || !synlig(e) || e.closest('.tb-bar, #tb-menu, footer')) return false;
      const q = e.getBoundingClientRect();
      return Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) >= r.height / 2 && Math.max(q.left - r.right, r.left - q.right) < 48;
    });
    if (naboer.length) ud.push(navn(b) + ': står på linje med ' + naboer.map(navn).join(', '));
  }
  const pr = new Map();
  for (const b of infoer) { const k = b.parentElement.closest(KORT); if (k) pr.set(k, [...(pr.get(k) || []), b]); }
  for (const [k, bs] of pr) if (bs.length > 1) ud.push('et kort (' + k.tagName.toLowerCase() + '.' + (k.className || '').toString().split(' ')[0] + ') har ' + bs.length + ' ⓘ: ' + bs.map(navn).join(', '));
  return { antal: infoer.length, ud };
})()`;

async function andreRepoer(b) {
  const kt = await statiskServer(5296);
  const kUrl = 'http://127.0.0.1:5296/konventionstraener/';
  const sider = JSON.parse(readFileSync(join(ROD, '..', 'Konventionstræner', 'tools', 'topbjaelke-sider.json'), 'utf8')).sider.map((s) => s.sti);
  // Trænerne med konventionskort har ⓘ ved titlen (SPEC-konventionskort): tre eksempler.
  sider.push('traener.html?k=multi-2ru', 'traener.html?k=stayman', 'markering.html?k=lavinthal');
  const pm = spawn(process.execPath, ['tools/tjek_bredde.mjs', '--server=5297'], { cwd: join(ROD, '..', 'Postmortem'), stdio: 'ignore' });
  const pUrl = 'http://127.0.0.1:5297/';
  try {
    for (let i = 0; i < 100; i++) { try { await fetch(pUrl); break; } catch { await vent(200); } }
    const steder = [
      ...sider.map((s) => ({ navn: `Konventionstræner ${s || '(forsiden)'}`, url: kUrl + s })),
      ...['?testsvar=par-452#/aften', '?testsvar=hold-450#/aften'].map((s) => ({ navn: `Post Mortem ${s}`, url: pUrl + s })),
    ];
    for (const { navn, url } of steder) {
      for (const bredde of [1280, 390]) {
        const s = await b.fane(bredde, bredde < 600 ? 844 : 900, { fast: false });
        try {
          await s.gå(url);
          await s.rolig();
          // Åbne ⓘ viser deres indhold; et konventionskort kan selv have kort med knapper.
          const r = await s.kør(MÅL_ANDRE);
          console.log(`ok   7 · ${navn} ved ${bredde} px: ${r.antal} ⓘ${r.ud.length ? `, ${r.ud.length} fund` : ''}`);
          for (const f of r.ud) fundene.push(`${navn} ved ${bredde} px: ${f}`);
        } catch (e) {
          fundene.push(`${navn} ved ${bredde} px: kunne ikke måles (${e.message})`);
        }
        await s.luk();
      }
    }
  } finally {
    kt.close();
    pm.kill();
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Appen og tagget.

function lavFør() {
  const mappe = mkdtempSync(join(tmpdir(), 'info-foer-'));
  rmSync(mappe, { recursive: true, force: true });
  const r = spawnSync('git', ['worktree', 'add', '--detach', mappe, TAG], { cwd: ROD, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git worktree add: ${r.stderr}`);
  symlinkSync(join(ROD, 'node_modules'), join(mappe, 'node_modules'), 'junction');
  return mappe;
}
function fjernFør(mappe) {
  const link = join(mappe, 'node_modules');
  if (existsSync(link) && lstatSync(link).isSymbolicLink()) unlinkSync(link);
  if (existsSync(link)) return console.log(`Bemærk: ${mappe} blev ikke fjernet (node_modules er ikke et link).`);
  spawnSync('git', ['worktree', 'remove', '--force', mappe], { cwd: ROD });
}
async function byg(rod, ud, port) {
  const configFile = join(rod, 'vite.config.ts');
  await build({ root: rod, configFile, logLevel: 'warn', build: { outDir: ud, emptyOutDir: true } });
  const server = await preview({ root: rod, configFile, logLevel: 'silent', build: { outDir: ud }, preview: { port, strictPort: true } });
  return { server, url: server.resolvedUrls.local[0] };
}

const ud = mkdtempSync(join(tmpdir(), 'info-byg-'));
let førMappe;
let nu;
let før;
let b;
const gem = (fil, data) => {
  mkdirSync(BILLEDER, { recursive: true });
  writeFileSync(join(BILLEDER, fil), Buffer.from(data, 'base64'));
};

try {
  const appen = [1, 3, 4, 5, 6, 8].some(KØR) || BILLEDER;
  if (appen) {
    console.log('Bygger appen …');
    nu = await byg(ROD, join(ud, 'nu'), 5293);
  }
  if (KØR(8)) {
    console.log(`Bygger ${TAG} …`);
    førMappe = lavFør();
    før = await byg(førMappe, join(ud, 'foer'), 5294);
  }
  b = await chrome();
  const åbn = async (skærm, bredde, url = nu.url) => {
    const s = await b.fane(bredde, bredde < 600 ? 844 : 900);
    await SKÆRME[skærm](s, url);
    return s;
  };

  if (KØR(1)) {
    for (const bredde of [1280, 390]) {
      for (const skærm of Object.keys(SKÆRME)) {
        const s = await åbn(skærm, bredde);
        const ud1 = await s.kør(MÅL_INFO);
        tjek(!ud1.length, `1 · ${skærm} ved ${bredde} px: ⓘ følger reglen`, ud1.join('; '));
        await s.luk();
      }
    }
  }

  if (KØR(3)) {
    for (const bredde of [1280, 390]) {
      for (const skærm of FORSIDER) {
        const s = await åbn(skærm, bredde);
        const m = await s.kør(MÅL_PRIMÆR);
        tjek(!m.fejl && Math.abs(m.bredde - m.indre) <= 1 && !m.ved.length, `3 · ${skærm} ved ${bredde} px: Start dagens session fylder kortets bredde, og intet står ved siden af den`,
          m.fejl ?? `knappen er ${m.bredde} px, kortets indre ${m.indre} px${m.ved.length ? `; ved siden af: ${m.ved.join(', ')}` : ''}`);
        await s.luk();
      }
    }
  }

  if (KØR(4)) {
    for (const bredde of [1280, 390, 320]) {
      for (const [skærm, eksport] of Object.entries(DATA)) {
        const s = await åbn(skærm, bredde);
        const m = await s.kør(MÅL_DATA(eksport, IMPORT[skærm] ?? 'Importér data'));
        if (!m) { tjek(false, `4 · ${skærm} ved ${bredde} px`, 'knapperne findes ikke'); await s.luk(); continue; }
        const [al, at, ar, ab, aw] = m.a;
        const [bl, bt, br, , bw] = m.b;
        const [rl, rr] = m.række;
        if (bredde === 320) {
          tjek(bt >= ab && Math.abs(al - bl) <= 1 && Math.abs(aw - (rr - rl)) <= 1 && Math.abs(bw - (rr - rl)) <= 1,
            `4 · ${skærm} ved 320 px: Eksportér og Importér står under hinanden i rækkens bredde`, JSON.stringify(m));
        } else {
          tjek(Math.abs(at - bt) <= 1 && Math.abs(bl - ar - 12) <= 1 && Math.abs(aw - bw) <= 1 && Math.abs(al - rl) <= 1 && Math.abs(br - rr) <= 1 && aw >= 140,
            `4 · ${skærm} ved ${bredde} px: Eksportér og Importér står side om side med 12 px imellem`, JSON.stringify(m));
        }
        await s.luk();
      }
    }
  }

  if (KØR(5)) {
    for (const bredde of [1280, 390]) {
      const s = await åbn('traenereIDag', bredde);
      const m = await s.kør(MÅL_SPORKORT);
      tjek(m.antal === 7 && !m.ud.length, `5 · Trænere ved ${bredde} px: de 7 sporkort er links i hele fladen, og → er aria-hidden`, `${m.antal} kort; ${m.ud.join('; ')}`);
      await s.luk();
    }
  }

  if (KØR(6)) {
    for (const bredde of [1280, 390]) {
      for (const skærm of Object.keys(SKÆRME)) {
        const s = await åbn(skærm, bredde);
        const m = await s.kør(MÅL_VERSALER);
        const ok = !m.ud.length && (skærm.startsWith('traenere') ? m.grupper === 4 : true);
        tjek(ok, `6 · ${skærm} ved ${bredde} px: versaler kun i gruppetitlerne`, m.ud.join('; '));
        await s.luk();
      }
      // En opgave fra Spilplans Vælg selv (opgave 1: de sikre stik).
      const s = await åbn('spilplan', bredde);
      await s.kør(`document.querySelector('[data-vaelg="1"]').click(), true`);
      await s.venteTil(`document.querySelector('[data-opgavetype]')`, 'Spilplans opgave');
      await s.rolig();
      const m = await s.kør(MÅL_VERSALER);
      tjek(!m.ud.length, `6 · Spilplans opgave 1 ved ${bredde} px: versaler kun i gruppetitlerne`, m.ud.join('; '));
      await s.luk();
    }
  }

  if (KØR(8)) {
    for (const bredde of [1280, 390]) {
      // Med ⓘ lukket: pixel for pixel som tagget.
      let d;
      let billeder;
      for (let forsøg = 0; forsøg < 2 && d !== null; forsøg++) {
        const sNu = await åbn('analyse', bredde);
        const sFør = await åbn('analyse', bredde, før.url);
        billeder = [await sNu.billede(), await sFør.billede()];
        d = await forskel(...billeder, sNu);
        await sNu.luk();
        await sFør.luk();
      }
      if (d) {
        mkdirSync(FORSKELLE, { recursive: true });
        writeFileSync(join(FORSKELLE, `analyse-${bredde}-nu.png`), Buffer.from(billeder[0], 'base64'));
        writeFileSync(join(FORSKELLE, `analyse-${bredde}-foer.png`), Buffer.from(billeder[1], 'base64'));
      }
      tjek(!d, `8 · Analyse ved ${bredde} px med ⓘ lukket: pixel for pixel som tagget`, d ? `${JSON.stringify(d)} (billederne står i ${FORSKELLE})` : '');
      // Med Problemets ⓘ åben: 12 px mellem emnerne, og ved 1280 px ligger forskellene i boksen.
      const sNu = await åbn('analyse', bredde);
      const sFør = await åbn('analyse', bredde, før.url);
      for (const s of [sNu, sFør]) {
        await s.kør(`document.querySelector('[aria-label="Hjælp: Problemet"]').click(), true`);
        await s.venteTil(`document.querySelector('.info-list')`, 'Problemets ⓘ');
        await vent(300);
      }
      const gap = await sNu.kør(`getComputedStyle(document.querySelector('.info-list')).rowGap`);
      tjek(gap === '12px', `8 · Analyse ved ${bredde} px: .info-list har 12 px mellem emnerne`, `row-gap er ${gap}`);
      if (bredde === 1280) {
        // Boksen står ikke samme sted i de to apps, når den bliver højere, så forskellen må ligge i dem begge med skyggen
        // (box-shadow: forskydning og sløring til hver side) og 8 px til kantudjævningen.
        const MÅL_BOKS = `(() => {
          const e = document.querySelector('.info-box');
          const r = e.getBoundingClientRect();
          const [x, y, blur] = (getComputedStyle(e).boxShadow.match(/-?[0-9.]+px/g) || []).map(parseFloat);
          const m = (blur || 0) + 8;
          return [r.left - m + Math.min(0, x || 0), r.top + scrollY - m + Math.min(0, y || 0), r.right + m + Math.max(0, x || 0), r.bottom + scrollY + m + Math.max(0, y || 0)];
        })()`;
        const [bNu, bFør] = [await sNu.kør(MÅL_BOKS), await sFør.kør(MÅL_BOKS)];
        const boks = [Math.min(bNu[0], bFør[0]), Math.min(bNu[1], bFør[1]), Math.max(bNu[2], bFør[2]), Math.max(bNu[3], bFør[3])];
        const dÅ = await forskel(await sNu.billede(), await sFør.billede(), sNu);
        const inde = !dÅ || (!dÅ.størrelse && dÅ.boks[0] >= boks[0] - 1 && dÅ.boks[1] >= boks[1] - 1 && dÅ.boks[2] <= boks[2] + 1 && dÅ.boks[3] <= boks[3] + 1);
        tjek(inde, '8 · Analyse ved 1280 px med Problemets ⓘ åben: kun ⓘ-boksen er ændret', `forskellen ${JSON.stringify(dÅ)}, boksen ${JSON.stringify(boks.map(Math.round))}`);
      }
      await sNu.luk();
      await sFør.luk();
    }
  }

  if (KØR(7)) await andreRepoer(b);

  if (BILLEDER) {
    const til = { traenereIDag: 'traenere', fordeling: 'fordeling', modspil: 'modspil', spilplan: 'spilplan', msIndstillinger: 'modspil-indstillinger', analyse: 'analyse' };
    for (const bredde of [1280, 390]) {
      for (const [skærm, fil] of Object.entries(til)) {
        const s = await åbn(skærm, bredde);
        gem(`${fil}-${bredde}.png`, await s.billede());
        await s.luk();
      }
      // En opgave med facit: Modspils første opgave i dagens session, besvaret med det første svar.
      const s = await åbn('modspil', bredde);
      await s.klik('Start dagens session');
      await s.venteTil(`document.querySelector('[aria-label="Svar"] button')`, 'Modspils opgave');
      await s.kør(`document.querySelector('[aria-label="Svar"] button').click(), true`);
      await s.venteTil(`[...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Næste opgave')`, 'facit');
      await s.rolig();
      gem(`opgave-med-facit-${bredde}.png`, await s.billede());
      await s.luk();
    }
    console.log(`Skærmbillederne står i ${BILLEDER}`);
  }
} catch (e) {
  tjek(false, 'testen kørte færdig', e?.stack || e?.message || String(e));
} finally {
  b?.luk();
  await nu?.server.close();
  await før?.server.close();
  if (førMappe) fjernFør(førMappe);
  try { rmSync(ud, { recursive: true, force: true }); } catch {}
}

if (fundene.length) console.log(`\nFund i de andre repoer (accepttest 7, rettes ikke i del 4):\n${fundene.map((f) => `  - ${f}`).join('\n')}`);
console.log(fejl ? `\n${fejl} af ${antal} tjek fejlede` : `\nAlt er grønt (${antal} tjek)`);
process.exit(fejl ? 1 : 0);
