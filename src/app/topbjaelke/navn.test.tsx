// @vitest-environment jsdom
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { cleanup, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseImport } from '../../engine/storage';
import { setLang } from '../../i18n';
import { danishTexts, ROOT } from '../../sprog/danskTekst';
import { LANG, nulstil, roligHistorik, ryd, SKAERME, startApp, vises } from '../adresser-tilbage/hjaelp';

// Accepttest 8 i ../SPEC-navigation-og-layout.md (del 2) og Rådgiverens valg 7: navnet Fordelingstræneren står ikke i
// den synlige tekst på dansk eller engelsk, og appen hedder Trænere. Der søges som i fagordstesten, også på engelsk.

const GAMMELT = /Fordelingstr(æ|ae)ner/;
const laes = (fil: string) => readFileSync(ROOT + fil, 'utf8');
const udenKommentarer = (kode: string) => kode.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

beforeEach(nulstil);
afterEach(async () => {
  ryd();
  await roligHistorik();
});

describe('Navnet i kilden', () => {
  it('ingen dansk synlig tekst i appen har det gamle navn', () => {
    const fund = danishTexts().filter(({ file }) => file.startsWith('src/')).flatMap(({ file, strings }) => strings.filter((s) => GAMMELT.test(s)).map((s) => `${file}: ${s.slice(0, 90)}`));
    expect(fund).toEqual([]);
  }, 30_000);

  it('heller ikke de engelske tekster, sidehovedet eller manifestet (kommentarer tæller ikke)', () => {
    const filer = execFileSync('git', ['ls-files', '-z', 'src', 'index.html', 'vite.config.ts'], { cwd: ROOT, encoding: 'utf8' })
      .split('\0')
      .filter((f) => /\.(tsx?|html)$/.test(f) && !/\.test\.tsx?$/.test(f) && !/hjaelp\.tsx?$|testhjaelp|danskTekst/.test(f));
    expect(filer.filter((f) => GAMMELT.test(udenKommentarer(laes(f))))).toEqual([]);
  }, 30_000);

  it('title, og:title, ikonnavnet og manifestet følger Rådgiverens valg 7', () => {
    const html = laes('index.html');
    const titel = 'Trænere – fordeling, point, spilføring og modspil i bridge';
    expect(html).toContain(`<title>${titel}</title>`);
    expect(html).toContain(`<meta property="og:title" content="${titel}" />`);
    expect(html).toContain('<meta name="apple-mobile-web-app-title" content="Kontraktbridge" />');
    const vite = laes('vite.config.ts');
    expect(vite).toContain("name: 'Kontraktbridge – Trænere'");
    expect(vite).toContain("short_name: 'Kontraktbridge'");
  });

  it('importens fejlbesked nævner trænerne', () => {
    expect(parseImport('{}')).toEqual({ ok: false, error: 'Filen indeholder ikke data fra trænerne.' });
  });
});

describe('Navnet på skærmene', () => {
  for (const [sprog, h1, titel] of [
    ['da', 'Trænere', 'Trænere – fordeling, point, spilføring og modspil i bridge'],
    ['en', 'Trainers', 'Trainers – distribution, points, declarer play and defence in bridge'],
  ] as const) {
    it(`appens forside hedder ${h1}, og dokumentets titel følger sproget (${sprog})`, async () => {
      localStorage.setItem('lang', sprog);
      startApp();
      expect(await screen.findByRole('heading', { level: 1, name: h1 })).toBeTruthy();
      expect(document.title).toBe(titel);
    });

    it(`intet gammelt navn på nogen skærm (${sprog})`, async () => {
      for (const adresse of ['', ...SKAERME.map((s) => s.adresse)]) {
        localStorage.setItem('lang', sprog);
        startApp(adresse);
        // Sporene hentes dovent; på dansk ventes der på overskriften, på engelsk til indlæsningen er væk.
        const skaerm = SKAERME.find((s) => s.adresse === adresse);
        if (skaerm && sprog === 'da') await vises(skaerm);
        else await screen.findAllByRole('heading', { level: 1 }, { timeout: 20_000 });
        for (const detaljer of document.querySelectorAll('details')) detaljer.open = true;
        const labels = [...document.querySelectorAll('[aria-label]')].map((e) => e.getAttribute('aria-label'));
        expect(`${document.body.textContent} ${labels.join(' ')} ${document.title}`, adresse || 'forsiden').not.toMatch(GAMMELT);
        cleanup();
        setLang('da');
        await roligHistorik();
      }
    }, LANG);
  }
});
