// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setLang } from '../../i18n';
import { ROOT } from '../../sprog/danskTekst';
import { TRACK_CARDS } from '../tracks';
import { APP, nulstil, roligHistorik, ryd, startApp } from '../adresser-tilbage/hjaelp';
import { opgaverne, roligSkaerm, skaermene, type Sted } from './steder';

/*
 * Accepttest 3, 4, 5 og 6 i ../SPEC-navigation-og-layout.md, del 4, og placeringerne fra session 4a (status under
 * "Del 4"), i jsdom. Målene på skærmen (bredden, side om side, hele kortets flade og de beregnede versaler) står i
 * scripts/tjek-info-og-knapper.mjs.
 */

const LANG = 600_000;

beforeEach(nulstil);
afterEach(async () => {
  ryd();
  await roligHistorik();
  setLang('da');
});

async function vis(s: Sted) {
  await s.vis();
}
const stedet = (navn: string) => skaermene().find((s) => s.navn === navn)!;

/** ⓘ på skærmen: navnet og overskrifterne i en samlet ⓘ (null: én tekst uden overskrift). */
function infoPaaSkaermen(): Record<string, string[] | null> {
  const ud: Record<string, string[] | null> = {};
  for (const b of document.querySelectorAll<HTMLElement>('main .info-btn')) {
    if (b.getAttribute('aria-expanded') !== 'true') fireEvent.click(b);
    const boks = document.getElementById(b.getAttribute('aria-controls') ?? '')!;
    const titler = [...boks.querySelectorAll('.info-item > strong')].map((s) => s.textContent ?? '');
    ud[b.getAttribute('aria-label') ?? '?'] = titler.length ? titler : null;
  }
  return ud;
}

// Rettet efter rådgiverens svar på del 4 (Franks valg 8. dec. 2026): Indstillingers hjælp står ved titlen på appens
// Indstillinger (ikke på Trænere, Pointregnskab og Håndevaluering), Modspil-gruppens ⓘ har kun sporets tekst,
// Farvebehandlings titel har emnerne Træning, Selvvalgt og Analyse, og Håndevaluerings titel har Håndevaluering og Niveau.
describe('Placeringerne fra session 4a', () => {
  const PLACERINGER: Record<string, Record<string, string[] | null>> = {
    'Trænere (I dag)': {
      'Hjælp: I dag': null,
      'Hjælp: Optælling': ['Optælling', 'Fordeling', 'Pointregnskab'],
      'Hjælp: Spilføring': ['Spilføring', 'Farvebehandling', 'Analyse', 'Spilplan'],
      'Hjælp: Modspil': null,
      'Hjælp: Vurdering': ['Vurdering', 'Håndevaluering'],
    },
    fordeling: {
      'Hjælp: Fordeling': ['Fordeling', 'Huskepalads', 'Album', 'Klubaften', 'Kurver'],
      'Hjælp: Streak og XP': null,
      'Hjælp: Niveau': null,
      'Hjælp: Dagens træning': ['Dagens træning', 'Sessionen'],
      'Hjælp: Vælg et bestemt niveau': null,
    },
    pointregnskab: {
      'Hjælp: Pointregnskab': ['Pointregnskab', 'I dag', 'Start dagens session', 'Vælg niveau', 'Niveauerne', 'Husketeknikker', 'Blokke', 'Intervalkort'],
    },
    farvebehandling: {
      'Hjælp: Farvebehandling': ['Træning', 'Selvvalgt', 'Analyse', 'Paladset', 'Klubaften', 'Statistik', 'Dine data'],
      'Hjælp: I dag': ['I dag', 'Start dagens session'],
    },
    'farvebehandling (Selvvalgt)': {
      'Hjælp: Farvebehandling': ['Træning', 'Selvvalgt', 'Analyse'],
      'Hjælp: Vælg selv': null,
      'Hjælp: Opgavetyper': ['Splitprocenter', 'Ledige pladser'],
    },
    'farvebehandling/palads': { 'Hjælp: Farvebehandling': ['Træning', 'Selvvalgt', 'Analyse'], 'Hjælp: Paladset': null },
    modspil: {
      'Hjælp: Modspil': ['Modspil', 'Svarene', 'I dag', 'Start dagens session', 'Vælg niveau', 'Find udspillet', 'Niveauerne', 'Kortføring', 'Metoderne', 'Indstillinger'],
    },
    'modspil/indstillinger': {
      'Hjælp: Indstillinger': null,
      'Hjælp: Metoderne': null,
      'Hjælp: Dine data': ['Dine data', 'Niveau'],
    },
    haandevaluering: {
      'Hjælp: Håndevaluering': ['Håndevaluering', 'Niveau', 'I dag', 'Start dagens session', 'Vælg niveau', 'Niveauerne', 'Husketeknikker'],
    },
    indstillinger: {
      'Hjælp: Indstillinger': null,
      'Hjælp: Sikkerhedskopi': null,
      'Hjælp: Hurtige svar': null,
      'Hjælp: Lynaflæsning': null,
    },
    spilplan: { 'Hjælp: Spilplan': null, 'Hjælp: I dag': null, 'Hjælp: Vælg selv': null, 'Hjælp: Hvem har travlt?': ['Spillene', 'Tallene'], 'Hjælp: Avancerede teknikker': ['Hvad er det?', 'Hvordan tæller det?', 'Åbne kort', 'Hele spil'], 'Hjælp: Sådan tælles stikkene': null, 'Hjælp: Træk trumf eller vent?': ['Hvad øves?', 'Huskereglen', 'Hvornår trumfes der ikke?', 'Hvad er taber på taber?', 'Hvor kommer tallene fra?'], 'Hjælp: Indgange og blokader': ['Hvad øves?', 'Huskereglen', 'Hvad er et dyk?', 'Hvad er et sikkerhedsspil?', 'Hvad er en trumfkup?', "Hvad er Morton's Fork?", 'Hvor kommer tallene fra?'], 'Hjælp: Skvisskolen': ['Lektionerne', 'Fremgangen'], 'Hjælp: Hele spil': ['Spillet', 'Gæt', 'XP'], 'Hjælp: Tæl modspillerne ud': ['Spillet', 'Optællingen', 'Procenten'] },
  };
  for (const [navn, forventet] of Object.entries(PLACERINGER)) {
    it(navn, async () => {
      await vis(stedet(navn));
      expect(infoPaaSkaermen()).toEqual(forventet);
    }, 60_000);
  }

  it('Trænere ved første besøg: som med I dag, men uden I dag', async () => {
    await vis(stedet('Trænere (første besøg)'));
    expect(Object.keys(infoPaaSkaermen())).toEqual(['Hjælp: Optælling', 'Hjælp: Spilføring', 'Hjælp: Modspil', 'Hjælp: Vurdering']);
  }, 60_000);

  it('Modspils Indstillinger: niveaulinjen i Dine data er almindelig tekst uden egen ⓘ', async () => {
    await vis(stedet('modspil/indstillinger'));
    const linje = [...document.querySelectorAll('main p')].find((p) => /^Niveau \d: /.test(p.textContent ?? ''))!;
    expect(linje).toBeTruthy();
    expect(linje.parentElement!.classList.contains('card')).toBe(true);
    expect(linje.parentElement!.querySelectorAll(':scope > .with-info')).toHaveLength(1);
  }, 60_000);

  // Efter rådgiverens svar 1 og 3 har titlen de samme emner på forsiden og i sessionen: Pointregnskab sporets tekst og
  // Håndevaluering emnerne Håndevaluering og Niveau, men aldrig Indstillinger.
  it('i en session har Pointregnskabs og Håndevaluerings titel samme hjælp som på forsiden, uden Indstillinger', async () => {
    const emner: Record<string, string[]> = { pointregnskab: [], haandevaluering: ['Håndevaluering', 'Niveau'] };
    for (const spor of ['pointregnskab', 'haandevaluering']) {
      await vis(stedet(spor));
      fireEvent.click(screen.getByRole('button', { name: 'Start dagens session' }));
      await roligSkaerm();
      const titel = screen.getByRole('button', { name: /^Hjælp: (Pointregnskab|Håndevaluering)$/ });
      fireEvent.click(titel);
      const boks = document.getElementById(titel.getAttribute('aria-controls')!)!;
      expect([...boks.querySelectorAll('.info-item > strong')].map((s) => s.textContent)).toEqual(emner[spor]);
      cleanup();
      ryd();
      await roligHistorik();
      nulstil();
    }
  }, 120_000);
});

describe('Accepttest 3: primærknappen fylder kortet, og intet står ved siden af den', () => {
  for (const navn of ['fordeling', 'pointregnskab', 'farvebehandling', 'spilplan', 'modspil', 'haandevaluering']) {
    it(navn, async () => {
      await vis(stedet(navn));
      const knap = screen.getByRole('button', { name: navn === 'fordeling' ? 'Start dagens træning' : 'Start dagens session' });
      expect(knap.parentElement!.classList.contains('card'), 'knappen står direkte i kortet').toBe(true);
      expect(knap.classList.contains('wide'), 'knappen fylder kortets bredde').toBe(true);
      expect(knap.classList.contains('primary')).toBe(true);
    }, 60_000);
  }
});

describe('Accepttest 4: Eksportér og Importér står i samme række', () => {
  const STEDER: [string, string, string][] = [
    ['indstillinger', 'Eksportér data', 'Importér data'],
    ['pointregnskab/indstillinger', 'Eksportér data', 'Importér data'],
    ['haandevaluering/indstillinger', 'Eksportér data', 'Importér data'],
    ['modspil/indstillinger', 'Eksportér data', 'Importér data'],
    ['spilplan/indstillinger', 'Eksportér data', 'Importér data'],
    ['farvebehandling/data', 'Eksportér', 'Importér'],
  ];
  for (const [navn, eksport, importer] of STEDER) {
    it(navn, async () => {
      await vis(stedet(navn));
      const a = screen.getByRole('button', { name: eksport });
      const b = screen.getByRole('button', { name: importer });
      expect(a.parentElement).toBe(b.parentElement);
      expect(a.parentElement!.classList.contains('eksport-import')).toBe(true);
      expect([...a.parentElement!.children].filter((c) => c.tagName === 'BUTTON')).toEqual([a, b]);
    }, 60_000);
  }
});

describe('Accepttest 5: sporkortene er links i hele fladen', () => {
  it('hvert kort er et link til sporets adresse med → som pynt og uden ⓘ', async () => {
    await vis(stedet('Trænere (I dag)'));
    for (const kort of TRACK_CARDS) {
      // Sidefoden har links med samme navne; sporkortet står i main.
      const link = within(document.querySelector('main')!).getByRole('link', { name: kort.title.da });
      expect(link.classList.contains('track-card')).toBe(true);
      expect(link.getAttribute('href')).toBe(`#${kort.screen}`);
      expect(link.querySelector('.track-card-arrow')?.getAttribute('aria-hidden')).toBe('true');
      expect(link.querySelector('.info-btn')).toBeNull();
      // Kortet står ikke i en ⓘ-række og har ingen ⓘ ved siden af sig (gruppens overskriftsrække står over kortene).
      expect(link.parentElement!.classList.contains('with-info')).toBe(false);
      expect(link.parentElement!.querySelector(':scope > .info')).toBeNull();
    }
    expect(screen.queryAllByRole('button', { name: /^(Fordeling|Pointregnskab|Farvebehandling|Analyse|Spilplan|Modspil|Håndevaluering)$/ })).toEqual([]);
  }, 60_000);

  it('et klik på kortet åbner sporet med en post i historikken', async () => {
    await vis(stedet('Trænere (I dag)'));
    // Sidefoden har også et link "Modspil"; det er sporkortet, der klikkes på.
    const kort = document.querySelector<HTMLAnchorElement>('main a.track-card[href="#modspil"]');
    expect(kort).toBeTruthy();
    fireEvent.click(kort!);
    await screen.findByRole('heading', { name: 'Modspil', level: 1 }, { timeout: 20_000 });
    expect(window.location.pathname + window.location.hash).toBe(`${APP}#modspil`);
    window.history.back();
    await waitFor(() => expect(window.location.hash).toBe(''));
  }, 60_000);

  it('på engelsk har kortene og gruppernes ⓘ engelske navne', async () => {
    localStorage.setItem('lang', 'en');
    setLang('en');
    startApp();
    await screen.findByRole('heading', { name: 'Trainers', level: 1 }, { timeout: 20_000 });
    const kortene = [...document.querySelectorAll('main a.track-card')].map((a) => a.getAttribute('aria-label') ?? a.textContent);
    expect(kortene).toEqual(TRACK_CARDS.map((k) => k.title.en));
    fireEvent.click(screen.getByRole('button', { name: 'Help: Counting' }));
    expect([...document.querySelectorAll('.info-item > strong')].map((t) => t.textContent)).toEqual(['Counting', 'Distribution', 'Point count']);
  }, 60_000);
});

/** Selektorerne med `text-transform: uppercase` i appens css, læst fra filerne (topbjælken og sidefoden tæller ikke). */
function versalSelektorer(): string[] {
  const filer = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? filer(join(dir, d.name)) : d.name.endsWith('.css') ? [join(dir, d.name)] : []));
  const ud: string[] = [];
  for (const fil of filer(`${ROOT}src`)) {
    const css = readFileSync(fil, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of css.matchAll(/([^{};]+)\{([^{}]*)\}/g)) {
      if (/text-transform:\s*uppercase/.test(m[2])) ud.push(...m[1].split(',').map((s) => s.trim()).filter((s) => !/tb-|site-footer/.test(s)));
    }
  }
  return ud;
}

/** Overskrifter (h1–h6) med versaler; gruppetitlerne på Trænere må have dem. */
function versaler(selektorer: string[]): string[] {
  return [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')]
    .filter((h) => !h.closest('.site-footer, .tb-bar, #tb-menu, .home-group > .with-info'))
    .filter((h) => selektorer.some((s) => h.closest(s)))
    .map((h) => `${h.tagName} "${h.textContent?.trim()}" (${h.className})`);
}

describe('Accepttest 6: versaler kun i gruppetitlerne på Trænere', () => {
  const selektorer = versalSelektorer();

  it('css har versaler (testen kan se forskel)', () => {
    expect(selektorer).toContain('.eyebrow');
  });

  it('gruppetitlerne på Trænere står med versaler', async () => {
    await vis(stedet('Trænere (I dag)'));
    const titler = [...document.querySelectorAll('.home-group h2')];
    expect(titler.length).toBe(4);
    for (const h of titler) expect(selektorer.some((s) => h.closest(s)), h.textContent ?? '').toBe(true);
  }, 60_000);

  it('ingen anden overskrift på skærmene', async () => {
    const fejl: string[] = [];
    for (const s of skaermene()) {
      await vis(s);
      fejl.push(...versaler(selektorer).map((f) => `${s.navn}: ${f}`));
      cleanup();
      ryd();
      await roligHistorik();
      nulstil();
    }
    expect(fejl).toEqual([]);
  }, LANG);

  it('ingen overskrift i opgavetyperne før og efter svaret', async () => {
    const fejl: string[] = [];
    for (const s of opgaverne()) {
      await vis(s);
      fejl.push(...versaler(selektorer).map((f) => `${s.navn}: ${f}`));
      cleanup();
    }
    expect(fejl).toEqual([]);
  }, LANG);
});
