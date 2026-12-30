// Accepttest for del 3 af ../SPEC-navigation-og-layout.md (grenen ramme-bredder): rammen og de to skabeloner fra
// 1000 px. Appen bygges med Vite fra arbejdsmappen, og appen før del 3 (tagget v58-foer-ramme-bredder) bygges i en
// midlertidig git worktree med node_modules lånt fra arbejdsmappen. Begge vises med Vites preview (den byggede app) og
// åbnes i Chrome eller Edge uden vindue som i scripts/tjek-bred-layout.mjs: tiden og tilfældighederne er låst, hver
// skærm får sin egen tomme lagring, og service workeren springes over, så hver side hentes fra serveren.
//
//   node scripts/tjek-ramme-bredder.mjs                    accepttest 1–5
//   node scripts/tjek-ramme-bredder.mjs 1 3                kun accepttest 1 og 3 (uden 4 og 5 bygges tagget ikke)
//   node scripts/tjek-ramme-bredder.mjs 5 msSession        kun de nævnte skærme (navnene står i FORSIDER, SMALLE og
//                                                          UÆNDREDE nedenfor)
//   node scripts/tjek-ramme-bredder.mjs --billeder=mappe   gemmer også sporforsiderne og de smalle skærme ved 1280 og
//                                                          390 px til Frank
//
// 1. Bred: ved 1000, 1280 og 1920 px står de fem sporforsider i to spalter i samme ramme som appens forside
//    (--sg-side-bred med 24 px sidemargen, 1152 px ved 1280 px; rådgiverens svar 6 på fordelingen i del 3, før
//    --wide-width). Spalterne er minmax(0, 1fr) og minmax(0, 1.4fr) med 24 px imellem, og hvert element står i den
//    spalte, fordelingen i specens Afklaret (Del 3) giver det: et kort fylder sin spalte, andet står i spaltens venstre
//    kant og inden for den. Sidehovedet står over begge spalter. Hver spalte har mindst ét element, og intet overlapper.
//    Spalternes yderkanter flugter med sidefodens (±1 px). Ved 1280 px også med påmindelsen om eksport, som står i
//    venstre spalte.
// 2. Smal: ved 1000, 1280 og 1920 px står appens og sporenes Indstillinger og "Hvilken model?" i én spalte: kortene er
//    70ch brede (højst 70ch; fra 1000 px er der altid plads til 70ch), centreret med samme margen til venstre og højre
//    (±1 px), under hinanden med 16 px mellemrum, og intet andet på siden stikker ud over dem.
// 3. Sidefoden står nederst: ved 1280 × 900 er dens underkant vinduets underkant på en kort side (Spilplans
//    Indstillinger og Modspils forside), og siden ruller ikke. Sidefoden har samme bredde på alle skærme med ramme
//    (topbjælke og sidefod; alle skærme i listerne undtagen sessionerne): ved 1280 px er den 1152 px bred og centreret
//    som på appens forside (rådgiverens svar 6 på fordelingen i del 3).
// 4. Under 1000 px (999 og 390 px) er sporforsiderne, Indstillinger og "Hvilken model?" pixel for pixel som tagget.
// 5. Uændret: appens forside, Farvebehandling, Analyse, vejledningen, sessionerne, huskepaladset, albummet,
//    klubaftenerne og kurverne er pixel for pixel som tagget ved 1280 og 390 px.
//
// Efter del 4 (grenen info-og-knapper: ⓘ, knapper og overskrifter) er 4 og 5 kun en sammenligning med appen før del 3:
// de skærme, del 4 ændrer med vilje (forsiderne, Indstillinger, Farvebehandlings skærme og Spilplans overskrifter),
// afviger, og del 4's egen accepttest (scripts/tjek-info-og-knapper.mjs) tjekker dem i stedet. Efter del 4 køres 1 2 3.
//
// Sidefoden i 4 og 5: rammen flytter med vilje sidefoden ned i vinduets bund ved alle bredder (test 3), og fra 1000 px
// står den i rammens bredde. Billedet af siden tages derfor med sidefoden skjult og uden sidens mindstehøjde (main og
// dens forældre), så det er indholdet, der sammenlignes. Under 1000 px sammenlignes sidefoden for sig: dens bredde,
// højde og venstre kant og alle elementer i den, målt fra dens øverste venstre hjørne, skal være som i tagget. Fra 1000 px
// sammenlignes den ikke. Kræver Node 22+, git og Chrome eller Edge.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, preview } from 'vite';

const ROD = fileURLToPath(new URL('..', import.meta.url));
const TAG = 'v58-foer-ramme-bredder';
const TESTE = process.argv.slice(2).filter((a) => /^[1-5]$/.test(a)).map(Number);
const KØR = (n) => !TESTE.length || TESTE.includes(n);
const KUN = process.argv.slice(2).filter((a) => !a.startsWith('--') && !/^[1-5]$/.test(a));
const MED = (navn) => !KUN.length || KUN.includes(navn);
const BILLEDER = process.argv.find((a) => a.startsWith('--billeder='))?.slice('--billeder='.length);
const FORSKELLE = join(tmpdir(), 'tjek-ramme-bredder');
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
const vent = (ms) => new Promise((r) => setTimeout(r, ms));
const r1 = (x) => Math.round(x * 10) / 10;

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
  const port = 9700 + Math.floor(Math.random() * 200);
  const profil = mkdtempSync(join(tmpdir(), 'ramme-'));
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
    async fane(bredde, højde) {
      const { result: { browserContextId } } = await browser.send('Target.createBrowserContext');
      // Eksportknappen henter en fil; den gemmes ikke.
      await browser.send('Browser.setDownloadBehavior', { behavior: 'deny', browserContextId });
      const { result: { targetId } } = await browser.send('Target.createTarget', { url: 'about:blank', browserContextId });
      // Efter et par hundrede faner kan den nye fane en sjælden gang være et øjeblik om at tage imod forbindelsen.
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
      await send('Page.addScriptToEvaluateOnNewDocument', { source: FAST });
      const fane = {
        kør,
        /** Henter siden forfra (fra en tom side, så en adresse med # også indlæses igen). */
        async gå(url) {
          await send('Page.navigate', { url: 'about:blank' });
          await vent(50);
          await send('Page.navigate', { url });
          for (let i = 0; i < 100; i++) { await vent(100); if ((await kør('document.readyState')) === 'complete') break; }
          await kør('document.fonts.ready');
          await vent(400);
        },
        /** Venter, til udtrykket i siden er sandt (sporene hentes dovent). */
        async venteTil(udtryk, hvad) {
          for (let i = 0; i < 80; i++) {
            if (await kør(`(() => { try { return !!(${udtryk}); } catch { return false; } })()`)) return;
            await vent(150);
          }
          throw new Error(`${hvad} kom ikke frem`);
        },
        /** Klikker på den første synlige knap eller det første link, hvis tekst (eller aria-label) er teksten. */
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
            if (ok) {
              await vent(350);
              return;
            }
            await vent(150);
          }
          throw new Error(`Fandt ikke "${tekst}"`);
        },
        /** Hele siden, når den står stille (to billeder i træk er ens). */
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
      return fane;
    },
  };
}

async function sammenlign(nu, før, side) {
  return side.kør(`(async () => {
    const læs = (d) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + d; });
    const [x, y] = await Promise.all([læs(${JSON.stringify(før)}), læs(${JSON.stringify(nu)})]);
    if (x.width !== y.width || x.height !== y.height) return 'størrelsen er ' + y.width + '×' + y.height + ', før ' + x.width + '×' + x.height;
    const px = (i) => { const c = new OffscreenCanvas(i.width, i.height); const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height).data; };
    const p = px(x), q = px(y);
    let n = 0, top = -1;
    for (let k = 0; k < p.length; k += 4) if (p[k] !== q[k] || p[k + 1] !== q[k + 1] || p[k + 2] !== q[k + 2]) { n++; if (top < 0) top = Math.floor(k / 4 / x.width); }
    return n ? n + ' pixels er forskellige, den første i række ' + top : '';
  })()`);
}

/**
 * Sidefoden for sig: bredde, højde, venstre kant og alle elementer i den målt fra dens øverste venstre hjørne. Kaldes,
 * før indholdet fotograferes (dér skjules sidefoden).
 */
const SIDEFOD = `(() => {
  const f = document.querySelector('.site-footer');
  if (!f || !f.getClientRects().length) return null;
  const o = f.getBoundingClientRect();
  const r1 = (x) => Math.round(x * 10) / 10;
  const dele = [...f.querySelectorAll('*')].filter((e) => e.getClientRects().length).map((e) => {
    const r = e.getBoundingClientRect();
    return [e.tagName, r1(r.left - o.left), r1(r.top - o.top), r1(r.width), r1(r.height)].join(' ');
  });
  return { venstre: r1(o.left), bredde: r1(o.width), højde: r1(o.height), dele };
})()`;

/**
 * Skjuler sidefoden og fjerner mindstehøjden på main og dens forældre, så billedet kun er bjælken og indholdet.
 * Rullelisterne stilles op på ny: teksten i en <select> kan ellers stå 1 px forskudt fra fane til fane (Modspils
 * Indstillinger ved 999 px, i 2 af 4 par faner med tagget i begge i session 3b; efter en ny opstilling var alle par ens).
 * Det sker i begge apps, så sammenligningen er den samme.
 */
const KUN_INDHOLD = `(() => {
  document.head.insertAdjacentHTML('beforeend', '<style>.site-footer { display: none !important; }</style>');
  for (let e = document.querySelector('main'); e && e !== document.documentElement; e = e.parentElement) e.style.setProperty('min-height', '0', 'important');
  for (const s of document.querySelectorAll('select')) { s.style.display = 'none'; void s.offsetHeight; s.style.display = ''; }
  return true;
})()`;

// ---------------------------------------------------------------------------------------------------------------------
// Skærmene. Hver funktion går fra en tom fane til skærmen og venter, til den står.

const h1 = (t) => `[...document.querySelectorAll('main h1')].some((h) => h.textContent.trim() === ${JSON.stringify(t)})`;
const sporForside = (spor, titel) => async (s, u) => {
  await s.gå(`${u}#${spor}`);
  await s.venteTil(`${h1(titel)} && document.querySelector('main h2')`, `${titel}s forside`);
};
const indstillinger = (adresse, hvad) => async (s, u) => {
  await s.gå(`${u}#${adresse}`);
  await s.venteTil(`${h1('Indstillinger')} && document.querySelector('main .card')`, hvad);
};
const session = (spor, titel, klar) => async (s, u) => {
  await sporForside(spor, titel)(s, u);
  await s.klik('Start dagens session');
  await s.venteTil(klar, `${titel}s session`);
};

const FORSIDER = {
  fordeling: sporForside('fordeling', 'Fordeling'),
  pointregnskab: sporForside('pointregnskab', 'Pointregnskab'),
  spilplan: sporForside('spilplan', 'Spilplan'),
  modspil: sporForside('modspil', 'Modspil'),
  haandevaluering: sporForside('haandevaluering', 'Håndevaluering'),
};
const SMALLE = {
  indstillinger: indstillinger('indstillinger', 'Appens Indstillinger'),
  prIndstillinger: indstillinger('pointregnskab/indstillinger', 'Pointregnskabs Indstillinger'),
  spIndstillinger: indstillinger('spilplan/indstillinger', 'Spilplans Indstillinger'),
  msIndstillinger: indstillinger('modspil/indstillinger', 'Modspils Indstillinger'),
  heIndstillinger: indstillinger('haandevaluering/indstillinger', 'Håndevaluerings Indstillinger'),
  hvilkenModel: async (s, u) => {
    await s.gå(`${u}#haandevaluering/hvilken-model`);
    await s.venteTil(`${h1('Hvilken model?')} && document.querySelector('main .card')`, '"Hvilken model?"');
  },
};
// Kun accepttest 2: Modspils Indstillinger åbnet fra profilmærket i en session (uden topbjælke, del 1).
const SMALLE_FRA_SESSION = {
  msIndstillingerFraSession: async (s, u) => {
    await session('modspil', 'Modspil', `document.querySelector('.ms-maerke')`)(s, u);
    await s.kør(`document.querySelector('.ms-maerke').click(), true`);
    await s.venteTil(`${h1('Indstillinger')} && document.querySelector('main .card')`, 'Modspils Indstillinger fra sessionen');
  },
};
const UÆNDREDE = {
  forside: async (s, u) => { await s.gå(u); await s.venteTil(h1('Trænere'), 'Trænere'); },
  vejledning: async (s, u) => { await s.gå(`${u}#vejledning`); await s.venteTil(`document.querySelector('main details')`, 'Vejledningen'); },
  fordelingSession: session('fordeling', 'Fordeling', `document.querySelector('main.session')`),
  huskepalads: async (s, u) => { await s.gå(`${u}#fordeling/huskepalads`); await s.venteTil(`document.querySelector('main h1')`, 'Huskepaladset'); },
  album: async (s, u) => { await s.gå(`${u}#fordeling/album`); await s.venteTil(`document.querySelector('main h1')`, 'Albummet'); },
  klubaften: async (s, u) => { await s.gå(`${u}#fordeling/klubaften`); await s.venteTil(`document.querySelector('main h1')`, 'Klubaftenen'); },
  klubaftenForside: async (s, u) => { await s.gå(`${u}#klubaften`); await s.venteTil(`document.querySelector('main h1')`, 'Klubaftenen fra Trænere'); },
  kurver: async (s, u) => { await s.gå(`${u}#fordeling/kurver`); await s.venteTil(`document.querySelector('main h1')`, 'Kurverne'); },
  farvebehandling: async (s, u) => { await s.gå(`${u}#farvebehandling`); await s.venteTil(`document.querySelector('.fb-tabs')`, 'Farvebehandling'); },
  fbSession: async (s, u) => { await UÆNDREDE.farvebehandling(s, u); await s.klik('Start dagens session'); await s.venteTil(`[...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Prøv den')`, 'Farvebehandlings introduktion'); },
  fbOpgave: async (s, u) => { await UÆNDREDE.fbSession(s, u); await s.klik('Prøv den'); await s.venteTil(`document.querySelector('.wide-left')`, 'Farvebehandlings opgave'); },
  selvvalgt: async (s, u) => { await UÆNDREDE.farvebehandling(s, u); await s.klik('Selvvalgt'); },
  fbAnalyse: async (s, u) => { await UÆNDREDE.farvebehandling(s, u); await s.klik('Analyse'); await s.venteTil(`document.querySelector('.fb-analysis')`, 'Farvebehandlings Analyse'); },
  palads: async (s, u) => { await s.gå(`${u}#farvebehandling/palads`); await s.venteTil(`document.querySelector('main h1, main h2')`, 'Paladset'); },
  fbKlubaften: async (s, u) => { await s.gå(`${u}#farvebehandling/klubaften`); await s.venteTil(`document.querySelector('main h1, main h2')`, 'Farvebehandlings Klubaften'); },
  statistik: async (s, u) => { await s.gå(`${u}#farvebehandling/statistik`); await s.venteTil(`document.querySelector('main h1, main h2')`, 'Statistik'); },
  data: async (s, u) => { await s.gå(`${u}#farvebehandling/data`); await s.venteTil(`document.querySelector('main .card')`, 'Dine data'); },
  analyse: async (s, u) => { await s.gå(`${u}#analyse`); await s.venteTil(`document.querySelector('.fb-analysis')`, 'Analyse'); },
  prSession: session('pointregnskab', 'Pointregnskab', `document.querySelector('.session-bar')`),
  heSession: session('haandevaluering', 'Håndevaluering', `document.querySelector('.session-bar')`),
  msSession: session('modspil', 'Modspil', `document.querySelector('[data-ovelse]')`),
  spSession: session('spilplan', 'Spilplan', `document.querySelector('.session-bar, .sp-opgave')`),
};
/** Skærmene i en session: ingen topbjælke og ingen sidefod, og derfor ingen ramme. */
const UDEN_RAMME = ['fordelingSession', 'fbSession', 'fbOpgave', 'prSession', 'heSession', 'msSession', 'spSession'];

// ---------------------------------------------------------------------------------------------------------------------
// Fordelingen fra 1000 px (specens Afklaret, Del 3). Hvert element findes ud fra indholdet, ikke ud fra klasser, som
// byggeriet kan ændre. Et `.card` skal fylde sin spalte; andet skal stå i spaltens venstre kant og inden for den.

const FIND = `
  const main = document.querySelector('main');
  const synlig = (e) => (e && e.getClientRects().length > 0 ? e : null);
  const kort = (t) => synlig([...main.querySelectorAll('h2')].find((h) => h.textContent.trim().startsWith(t))?.closest('.card'));
  const knap = (t) => synlig([...main.querySelectorAll('button')].find((b) => b.textContent.trim() === t));
  const tekst = (t, sel) => synlig([...main.querySelectorAll(sel)].find((e) => e.textContent.includes(t)));
  const titel = (t) => synlig([...main.querySelectorAll('h1')].find((h) => h.textContent.trim() === t));
  const påmindelse = () => synlig(knap('Eksportér nu')?.closest('.card'));
`;
const SPOR = {
  fordeling: {
    titel: 'Fordeling',
    over: { sidehovedet: `main.querySelector('header.screen-head')`, 'titlen og undertitlen': `titel('Fordeling')?.closest('.with-info')?.parentElement` },
    venstre: {
      talfelterne: `synlig(main.querySelector('.stats'))`,
      'linjen om jokeren': `tekst('Ugens joker', 'p')?.closest('.with-info')`,
      // Fra del 4 står "Start dagens session" inde i kortet I dag og følger det.
      'I dag': `kort('I dag')`,
    },
    højre: { Niveau: `kort('Niveau')`, 'Huskepalads, Album, Klubaften og Kurver': `synlig(main.querySelector('.two'))` },
  },
  pointregnskab: {
    titel: 'Pointregnskab',
    lager: 'pointregnskab:v1',
    session: { boss: false, level: 1 },
    over: { sidehovedet: `main.querySelector('header.screen-head')` },
    venstre: { talfelterne: `synlig(main.querySelector('.stats'))`, 'I dag': `kort('I dag')`, Indstillinger: `knap('Indstillinger')` },
    højre: { Husketeknikker: `kort('Husketeknikker')` },
  },
  spilplan: {
    titel: 'Spilplan',
    lager: 'spilplan:v1',
    session: { art: 'dagens', half: 0 },
    over: { 'sidehovedet med indledningen': `titel('Spilplan')?.closest('header')` },
    venstre: { talfelterne: `synlig(main.querySelector('.stats'))`, 'I dag': `kort('I dag')`, Indstillinger: `knap('Indstillinger')` },
    højre: { 'Vælg selv': `kort('Vælg selv')`, 'Bogens regel': `kort('Bogens regel')` },
  },
  modspil: {
    titel: 'Modspil',
    lager: 'modspil:v1',
    session: { level: 1 },
    over: { sidehovedet: `main.querySelector('header.screen-head')` },
    venstre: { talfelterne: `synlig(main.querySelector('.stats'))`, 'I dag': `kort('I dag')` },
    højre: { 'Metoderne med Indstillinger': `kort('Metoderne')` },
  },
  haandevaluering: {
    titel: 'Håndevaluering',
    lager: 'haandevaluering:v1',
    session: { level: 1 },
    over: { sidehovedet: `main.querySelector('header.screen-head')` },
    venstre: { talfelterne: `synlig(main.querySelector('.stats'))`, 'I dag': `kort('I dag')`, Indstillinger: `knap('Indstillinger')` },
    højre: { Husketeknikker: `kort('Husketeknikker')` },
  },
};

/** Kasserne for sporets elementer (null, hvis et mangler) og vinduets bredde. */
function kasser(def, medPåmindelse) {
  const grupper = { over: def.over, venstre: { ...def.venstre }, højre: def.højre };
  if (medPåmindelse) grupper.venstre['påmindelsen om eksport'] = 'påmindelse()';
  const del = (g) => `{${Object.entries(g).map(([navn, udtryk]) => `${JSON.stringify(navn)}: k(${udtryk})`).join(', ')}}`;
  return `(() => {
    ${FIND}
    const k = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top + scrollY, bottom: r.bottom + scrollY, kort: e.classList.contains('card') }; };
    const f = document.querySelector('.site-footer');
    return { vw: document.documentElement.clientWidth, fod: f && f.getClientRects().length ? k(f) : null, over: ${del(grupper.over)}, venstre: ${del(grupper.venstre)}, højre: ${del(grupper.højre)} };
  })()`;
}

async function tjekBred(s, spor, bredde, medPåmindelse = false) {
  const def = SPOR[spor];
  const navn = `1 · ${def.titel}${medPåmindelse ? ' med påmindelsen' : ''} ved ${bredde} px`;
  const d = await s.kør(kasser(def, medPåmindelse));
  // Rammen er appens forsides: højst --sg-side-bred (1200 px) med 24 px sidemargen, dvs. 1152 px indhold ved 1280 px.
  const W = Math.min(1152, d.vw - 48);
  const L0 = (d.vw - W) / 2;
  const v = (W - 24) / 2.4;
  const spalter = { venstre: [L0, L0 + v], højre: [L0 + v + 24, L0 + W] };
  const forkert = [];
  const mangler = [];
  for (const [navnE, e] of Object.entries(d.over)) {
    if (!e) { mangler.push(navnE); continue; }
    if (Math.abs(e.left - L0) > 1 || Math.abs(e.right - (L0 + W)) > 1) forkert.push(`${navnE} står ${r1(e.left)}–${r1(e.right)}, ikke over begge spalter ${r1(L0)}–${r1(L0 + W)}`);
  }
  const iSpalter = [...Object.values(d.venstre), ...Object.values(d.højre)].filter(Boolean);
  const øverst = Math.min(...iSpalter.map((e) => e.top));
  for (const [navnE, e] of Object.entries(d.over)) if (e && e.bottom > øverst + 1) forkert.push(`${navnE} står ikke over spalterne`);
  for (const side of ['venstre', 'højre']) {
    const [a, b] = spalter[side];
    const i = Object.entries(d[side]);
    for (const [navnE, e] of i) {
      if (!e) { mangler.push(navnE); continue; }
      const ok = Math.abs(e.left - a) <= 1 && (e.kort ? Math.abs(e.right - b) <= 1 : e.right <= b + 1);
      if (!ok) forkert.push(`${navnE} står ${r1(e.left)}–${r1(e.right)}, ikke i ${side} spalte ${r1(a)}–${r1(b)}${e.kort ? ' (et kort fylder spalten)' : ''}`);
    }
    const synlige = i.filter(([, e]) => e).sort((x, y) => x[1].top - y[1].top);
    for (let n = 1; n < synlige.length; n++) {
      if (synlige[n][1].top < synlige[n - 1][1].bottom - 1) forkert.push(`${synlige[n][0]} overlapper ${synlige[n - 1][0]}`);
    }
  }
  tjek(!mangler.length, `${navn}: alle elementer fra fordelingen findes`, mangler.join(', '));
  tjek(Object.values(d.venstre).some(Boolean) && Object.values(d.højre).some(Boolean), `${navn}: hver spalte har mindst ét element`);
  tjek(!forkert.length, `${navn}: to spalter inden for ${W} px (${r1(v)} og ${r1(W - v - 24)} px) med fordelingen fra Afklaret`, forkert.join('; '));
  // Yderkanterne: venstre spaltes venstre kant og højre spaltes højre kant (kortene fylder spalten) mod sidefodens.
  const venstreKant = Math.min(...Object.values(d.venstre).filter(Boolean).map((e) => e.left));
  const højreKort = Object.values(d.højre).filter((e) => e?.kort);
  const højreKant = højreKort.length ? Math.max(...højreKort.map((e) => e.right)) : null;
  tjek(d.fod && højreKant !== null && Math.abs(venstreKant - d.fod.left) <= 1 && Math.abs(højreKant - d.fod.right) <= 1,
    `${navn}: spalternes yderkanter flugter med sidefodens (±1 px)`,
    !d.fod ? 'ingen sidefod' : højreKant === null ? 'intet kort i højre spalte' : `spalterne står ${r1(venstreKant)}–${r1(højreKant)}, sidefoden ${r1(d.fod.left)}–${r1(d.fod.right)}`);
}

/**
 * Påmindelsen om eksport vises, når der er gået 30 dage siden første session uden en eksport. Appen skriver selv sine
 * data ved en eksport; bagefter fjernes eksporten, og der lægges en session fra 1. september 2026 ind.
 */
async function medPåmindelse(s, u, spor) {
  const def = SPOR[spor];
  await s.gå(`${u}#${spor}/indstillinger`);
  await s.klik('Eksportér data');
  const ok = await s.kør(`(() => {
    const d = JSON.parse(localStorage.getItem(${JSON.stringify(def.lager)}) || 'null');
    if (!d) return false;
    delete d.lastExport;
    d.sessions = [{ day: '2026-09-01', ms: 60000, correct: 1, total: 1, xp: 10, ...${JSON.stringify(def.session)} }];
    localStorage.setItem(${JSON.stringify(def.lager)}, JSON.stringify(d));
    return true;
  })()`);
  if (!ok) throw new Error(`${def.titel}: eksporten skrev ingen data`);
  await FORSIDER[spor](s, u);
  await s.venteTil(`[...document.querySelectorAll('main button')].some((b) => b.textContent.trim() === 'Eksportér nu')`, `${def.titel}s påmindelse om eksport`);
}

/** Accepttest 2: én spalte på 70ch, centreret, kortene under hinanden med 16 px, intet stikker ud. */
async function tjekSmal(s, navn, bredde) {
  const d = await s.kør(`(() => {
    const main = document.querySelector('main');
    const p = document.createElement('div');
    p.style.cssText = 'width: 70ch; height: 0; position: absolute';
    main.appendChild(p);
    const ch70 = p.getBoundingClientRect().width;
    p.remove();
    const synlig = (e) => e.getClientRects().length > 0;
    const kort = [...main.querySelectorAll('.card')].filter((e) => synlig(e) && !e.parentElement.closest('.card'));
    const k = (e) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };
    const naboer = kort.map((e, i) => i > 0 && e.previousElementSibling === kort[i - 1]);
    const andre = [...main.children].filter((e) => synlig(e) && !e.matches('.site-footer') && !e.classList.contains('card'))
      .map((e) => ({ hvad: (e.tagName + '.' + [...e.classList].join('.')).slice(0, 40), ...k(e) }));
    return { vw: document.documentElement.clientWidth, ch70, kort: kort.map(k), naboer, andre };
  })()`);
  const E = Math.min(d.ch70, d.vw - 64);
  const L = (d.vw - E) / 2;
  const R = L + E;
  const forkert = [];
  if (!d.kort.length) forkert.push('ingen kort');
  d.kort.forEach((k, i) => {
    if (Math.abs(k.left - L) > 1 || Math.abs(k.right - R) > 1) forkert.push(`kort ${i + 1} står ${r1(k.left)}–${r1(k.right)}, ikke ${r1(L)}–${r1(R)}`);
    if (i > 0) {
      const mellem = k.top - d.kort[i - 1].bottom;
      if (d.naboer[i] ? Math.abs(mellem - 16) > 1 : mellem < 15) forkert.push(`${r1(mellem)} px mellem kort ${i} og ${i + 1}`);
    }
  });
  for (const e of d.andre) if (e.left < L - 1 || e.right > R + 1) forkert.push(`${e.hvad} står ${r1(e.left)}–${r1(e.right)}, uden for ${r1(L)}–${r1(R)}`);
  tjek(!forkert.length, `2 · ${navn} ved ${bredde} px: én spalte på 70ch (${r1(E)} px), centreret, kortene med 16 px imellem`, forkert.slice(0, 4).join('; ') + (forkert.length > 4 ? ` … (${forkert.length} i alt)` : ''));
}

/** Accepttest 3: ved 1280 px er sidefoden 1152 px bred og centreret på en skærm med ramme. */
async function tjekSidefodsbredde(s, navn) {
  const d = await s.kør(`(() => {
    const f = document.querySelector('.site-footer');
    const r = f && f.getClientRects().length ? f.getBoundingClientRect() : null;
    return { vw: document.documentElement.clientWidth, bjælke: !!document.getElementById('topbjaelke'), fod: r && { left: r.left, right: r.right, width: r.width } };
  })()`);
  const B = Math.min(1152, d.vw - 48);
  const L = (d.vw - B) / 2;
  tjek(d.bjælke && d.fod && Math.abs(d.fod.width - B) <= 1 && Math.abs(d.fod.left - L) <= 1,
    `3 · ${navn} ved 1280 px: sidefoden er ${B} px bred og centreret (${r1(L)}–${r1(L + B)})`,
    !d.bjælke ? 'ingen topbjælke' : !d.fod ? 'ingen sidefod' : `sidefoden står ${r1(d.fod.left)}–${r1(d.fod.right)} og er ${r1(d.fod.width)} px bred`);
}

/** Accepttest 3: sidefodens underkant er vinduets underkant, og siden ruller ikke. */
async function tjekSidefod(s, navn) {
  const d = await s.kør(`(() => {
    window.scrollTo(0, 0);
    const f = document.querySelector('.site-footer');
    return { bund: f ? f.getBoundingClientRect().bottom : null, højde: innerHeight, side: document.documentElement.scrollHeight };
  })()`);
  tjek(d.bund !== null && Math.abs(d.bund - d.højde) <= 1 && d.side <= d.højde + 1,
    `3 · ${navn} ved 1280 × 900: sidefodens underkant er vinduets underkant, og siden ruller ikke`,
    d.bund === null ? 'ingen sidefod' : `underkanten er ${r1(d.bund)} px, vinduet ${d.højde} px, siden ${d.side} px`);
}

// ---------------------------------------------------------------------------------------------------------------------
// Appen og tagget bygges og vises med Vites preview.

function lavFør() {
  const mappe = mkdtempSync(join(tmpdir(), 'ramme-foer-'));
  rmSync(mappe, { recursive: true, force: true });
  const r = spawnSync('git', ['worktree', 'add', '--detach', mappe, TAG], { cwd: ROD, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git worktree add: ${r.stderr}`);
  symlinkSync(join(ROD, 'node_modules'), join(mappe, 'node_modules'), 'junction');
  return mappe;
}
function fjernFør(mappe) {
  const link = join(mappe, 'node_modules');
  // Kun linket fjernes; arbejdsmappens node_modules røres ikke.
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

const ud = mkdtempSync(join(tmpdir(), 'ramme-byg-'));
const medTag = KØR(4) || KØR(5);
let førMappe;
let nu;
let før;
let b;
const gem = (fil, data) => {
  mkdirSync(BILLEDER, { recursive: true });
  writeFileSync(join(BILLEDER, fil), Buffer.from(data, 'base64'));
};

try {
  console.log('Bygger appen …');
  nu = await byg(ROD, join(ud, 'nu'), 5291);
  if (medTag) {
    console.log(`Bygger ${TAG} …`);
    førMappe = lavFør();
    før = await byg(førMappe, join(ud, 'foer'), 5292);
  }
  b = await chrome();
  const åbn = async (skærm, bredde, højde, url) => {
    const s = await b.fane(bredde, højde);
    await skærm(s, url);
    return s;
  };

  // 1. Bred: de fem sporforsider i to spalter med fordelingen fra Afklaret.
  if (KØR(1)) {
    for (const bredde of [1000, 1280, 1920]) {
      for (const spor of Object.keys(SPOR).filter(MED)) {
        const s = await åbn(FORSIDER[spor], bredde, 900, nu.url);
        await tjekBred(s, spor, bredde);
        if (BILLEDER && bredde === 1280) gem(`${spor}-1280.png`, await s.billede());
        await s.luk();
      }
    }
    for (const spor of Object.keys(SPOR).filter((k) => SPOR[k].lager && MED(k))) {
      const s = await b.fane(1280, 900);
      await medPåmindelse(s, nu.url, spor);
      await tjekBred(s, spor, 1280, true);
      await s.luk();
    }
  }

  // 2. Smal: Indstillinger og "Hvilken model?" i én spalte på højst 70ch, centreret.
  if (KØR(2)) {
    for (const bredde of [1000, 1280, 1920]) {
      for (const [navn, skærm] of Object.entries({ ...SMALLE, ...SMALLE_FRA_SESSION }).filter(([n]) => MED(n))) {
        const s = await åbn(skærm, bredde, 900, nu.url);
        await tjekSmal(s, navn, bredde);
        if (BILLEDER && bredde === 1280 && navn in SMALLE) gem(`${navn}-1280.png`, await s.billede());
        await s.luk();
      }
    }
  }

  // 3. Sidefoden nederst på en kort side ved 1280 × 900 og 1152 px bred ved 1280 px på alle skærme med ramme.
  if (KØR(3)) {
    for (const [, navn, skærm] of [['spIndstillinger', 'Spilplans Indstillinger', SMALLE.spIndstillinger], ['modspil', 'Modspils forside', FORSIDER.modspil]].filter(([n]) => MED(n))) {
      const s = await åbn(skærm, 1280, 900, nu.url);
      await tjekSidefod(s, navn);
      await s.luk();
    }
    // Sidefodens bredde på alle skærme med ramme: alle i listerne undtagen sessionerne, som hverken har topbjælke eller
    // sidefod (Modspils Indstillinger fra profilmærket står i sessionen og er derfor heller ikke med).
    const medRamme = Object.entries({ ...FORSIDER, ...SMALLE, ...UÆNDREDE }).filter(([n]) => !UDEN_RAMME.includes(n) && MED(n));
    for (const [navn, skærm] of medRamme) {
      const s = await åbn(skærm, 1280, 900, nu.url);
      await tjekSidefodsbredde(s, navn);
      await s.luk();
    }
  }

  if (BILLEDER) {
    for (const [navn, skærm] of Object.entries({ ...FORSIDER, ...SMALLE }).filter(([n]) => MED(n))) {
      const s = await åbn(skærm, 390, 844, nu.url);
      gem(`${navn}-390.png`, await s.billede());
      await s.luk();
    }
  }

  // 4 og 5. Pixel for pixel som tagget: indholdet uden sidefoden, og under 1000 px også sidefoden for sig. Chrome kan en
  // sjælden gang kantutjævne en pixel anderledes, når maskinen har travlt, så en forskel prøves én gang til med nye faner.
  const sammenlignes = [
    { nr: 4, bredder: [999, 390], skærme: { ...FORSIDER, ...SMALLE } },
    { nr: 5, bredder: [1280, 390], skærme: UÆNDREDE },
  ].filter(({ nr }) => KØR(nr));
  for (const { nr, bredder, skærme } of sammenlignes) {
    for (const bredde of bredder) {
      const højde = bredde < 600 ? 844 : 900;
      for (const [navn, skærm] of Object.entries(skærme).filter(([n]) => MED(n))) {
        let forskel;
        let billeder;
        let fødder;
        for (let forsøg = 0; forsøg < 2 && forskel !== ''; forsøg++) {
          const sNu = await åbn(skærm, bredde, højde, nu.url);
          const sFør = await åbn(skærm, bredde, højde, før.url);
          fødder = [await sNu.kør(SIDEFOD), await sFør.kør(SIDEFOD)];
          await sNu.kør(KUN_INDHOLD);
          await sFør.kør(KUN_INDHOLD);
          billeder = [await sNu.billede(), await sFør.billede()];
          forskel = await sammenlign(...billeder, sNu);
          await sNu.luk();
          await sFør.luk();
        }
        if (forskel) {
          mkdirSync(FORSKELLE, { recursive: true });
          writeFileSync(join(FORSKELLE, `${navn}-${bredde}-nu.png`), Buffer.from(billeder[0], 'base64'));
          writeFileSync(join(FORSKELLE, `${navn}-${bredde}-foer.png`), Buffer.from(billeder[1], 'base64'));
          forskel += ` (billederne står i ${FORSKELLE})`;
        }
        tjek(!forskel, `${nr} · ${navn} ved ${bredde} px: indholdet er som i tagget`, forskel);
        if (bredde < 1000) {
          const [fNu, fFør] = fødder;
          let fForskel = '';
          if (!fNu !== !fFør) fForskel = fNu ? 'sidefoden er ny' : 'sidefoden mangler';
          else if (fNu) {
            if (fNu.venstre !== fFør.venstre || fNu.bredde !== fFør.bredde || fNu.højde !== fFør.højde) fForskel = `venstre kant ${fNu.venstre}, bredde ${fNu.bredde} og højde ${fNu.højde} px, før ${fFør.venstre}, ${fFør.bredde} og ${fFør.højde} px`;
            else {
              const n = fNu.dele.findIndex((x, k) => x !== fFør.dele[k]);
              if (n >= 0 || fNu.dele.length !== fFør.dele.length) fForskel = `element ${n + 1}: ${fNu.dele[n]}, før ${fFør.dele[n]}`;
            }
          }
          tjek(!fForskel, `${nr} · ${navn} ved ${bredde} px: sidefoden er som i tagget`, fForskel);
        }
      }
    }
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

console.log(fejl ? `\n${fejl} af ${antal} tjek fejlede` : `\nAlt er grønt (${antal} tjek)`);
process.exit(fejl ? 1 : 0);
