// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../app/App';
import { trackStatuses } from '../../app/status';
import { TRACK_CARDS, TRACK_ITEMS } from '../../app/tracks';
import { newItem } from '../../engine/leitner';
import { defaultSaved, STORAGE_KEY } from '../../engine/storage';
import { setLang } from '../../i18n';
import { defaultSpSaved, SP_STORAGE_KEY } from '../storage';
import SpilplanScreen from '../ui/SpilplanScreen';
import { emneTekst, knapEllerSporkort } from '../../app/info-og-knapper/klik';
import { klik, sporNavn } from './hjaelp';

/*
 * Accepttest 1 i SPEC-spilplan.md, trin 3: Spilplan står på appens forside i Spilføring med streak og ⓘ og tæller med i
 * I dag. Testen dækker også ruten, status fra `spilplan:v1`, afsnittet i vejledningen og de seks spor (Trin 3, Appen),
 * og forsidens del af accepttest 3: sporets forside og Indstillinger viser intet niveau.
 *
 * Grænsefladen står øverst i hjaelp.tsx. Her:
 * - `src/app/tracks.ts`: ét menupunkt i TRACK_ITEMS og ét kort i TRACK_CARDS med `track: 'spilplan'`,
 *   `screen: 'spilplan'` og `group: 'play'`; kortet står lige efter Analyse, har status (ikke `status: false`) og titlen
 *   "Spilplan". ⓘ-teksterne er Franks (specen, Tekster til gennemgang); her kræves kun, at de findes på begge sprog.
 * - `src/app/status.ts`: `trackStatuses(…).spilplan` læser `spilplan:v1` uden at skrive; streak og forfaldne poster som
 *   de andre spor, `level` null (ingen niveauer).
 * - Velkomsten og vejledningen siger seks spor (Forsiden får seks spor). Velkomsten står i `HomeScreen.tsx`, som
 *   Afgrænsningen ikke nævner (spørgsmål til Frank under Afklaret, session 3a).
 */

const gruppe = () => document.querySelector<HTMLElement>('section.home-group[aria-labelledby="group-play"]')!;
const kortIGruppen = () => [...gruppe().querySelectorAll('.track-card')].map((b) => b.getAttribute('aria-label'));
/** Kortets tekst under titlen (aria-describedby): beskrivelsen, streak, niveau og mærket. */
const beskrivelse = (navn: string) => {
  const knap = knapEllerSporkort(navn);
  return document.getElementById(knap.getAttribute('aria-describedby') ?? '')?.textContent ?? '';
};
const nøgler = () => JSON.stringify(Object.entries(localStorage).sort());

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  window.scrollTo = vi.fn();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  setLang('da');
});

describe('Spilplan på appens forside (accepttest 1, trin 3)', () => {
  it('tracks.ts: ét menupunkt og ét kort i Spilføring lige efter Analyse, med status og ⓘ på begge sprog', () => {
    const punkter = TRACK_ITEMS.filter((i) => i.track === 'spilplan');
    expect(punkter.map((i) => [i.group, i.screen, i.title.da])).toEqual([['play', 'spilplan', 'Spilplan']]);
    const kort = TRACK_CARDS.filter((c) => c.track === 'spilplan');
    expect(kort.map((c) => [c.group, c.screen, c.title.da, c.status])).toEqual([['play', 'spilplan', 'Spilplan', undefined]]);
    const spor = TRACK_CARDS.map((c) => c.track);
    expect(spor.indexOf('spilplan')).toBe(spor.indexOf('analyse') + 1);
    for (const t of [punkter[0].help, kort[0].help, kort[0].description, kort[0].title]) {
      expect(t.da.trim().length).toBeGreaterThan(0);
      expect(t.en.trim().length).toBeGreaterThan(0);
      expect(t.en).not.toMatch(/[æøåÆØÅ]/);
    }
    expect(punkter[0].help.da.length).toBeGreaterThan(40);
  });

  it('forsiden: kortet står i Spilføring efter Farvebehandling og Analyse, med ⓘ på dansk og engelsk', () => {
    render(<App />);
    expect(kortIGruppen()).toEqual(['Farvebehandling', 'Analyse', 'Spilplan']);
    // Fra del 4 af ../SPEC-navigation-og-layout.md har gruppen én ⓘ, og Spilplans hjælp er dens sidste emne.
    const hjaelp = within(gruppe()).getAllByRole('button', { name: /^Hjælp: / });
    expect(hjaelp).toHaveLength(1);
    fireEvent.click(hjaelp[0]);
    expect(emneTekst(gruppe(), 'Spilplan')).toBe(TRACK_CARDS.find((c) => c.track === 'spilplan')!.help.da);
    klik('English');
    const engelsk = TRACK_CARDS.find((c) => c.track === 'spilplan')!.title.en;
    expect(kortIGruppen()).toEqual(['Suit combinations', 'Analysis', engelsk]);
  });

  it('kortet viser streak og mærket uden niveau, og Spilplan tæller med i I dag (seks spor); forsiden skriver intet', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 4, 12));
    // Uden data: "Ikke startet endnu" og ingen tal, som de andre spor.
    render(<App />);
    expect(beskrivelse('Spilplan')).toMatch(/Ikke startet endnu$/);
    cleanup();
    // Fordeling har en session, så forsiden viser I dag; Spilplan er trænet i dag med to dage i træk og én post i bunken.
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...defaultSaved(), streak: { current: 1, best: 1, lastDay: '2026-12-03' }, items: { '4-4-3-2:rank': newItem('2026-12-30') } }));
    const sp = {
      ...defaultSpSaved(),
      xp: 40,
      streak: { current: 2, best: 2, lastDay: '2026-12-04' },
      sessions: [{ day: '2026-12-04', ms: 60_000, art: 'dagens', correct: 3, half: 0, total: 4, xp: 30 }],
      items: { '1:3NT:41': { ...newItem('2026-12-05'), log: [{ t: Date.now(), ok: false, ms: 9_000 }] } },
    };
    localStorage.setItem(SP_STORAGE_KEY, JSON.stringify(sp));
    const foer = nøgler();
    const s = trackStatuses(defaultSaved(), localStorage, Date.now()).spilplan;
    expect(s).toMatchObject({ track: 'spilplan', started: true, streak: 2, level: null, doneToday: true, due: 0 });
    render(<App />);
    expect(beskrivelse('Spilplan')).toMatch(/2 dage i træk ?✓ Trænet i dag$/);
    expect(beskrivelse('Spilplan')).not.toMatch(/Niveau/);
    expect(screen.getByRole('heading', { name: '1 af 6 spor er trænet' })).toBeTruthy();
    expect(nøgler()).toBe(foer);
    cleanup();
    // Næste dag er posten forfalden: "1 emne til repetition" som de andre spors mærke.
    vi.setSystemTime(new Date(2026, 11, 5, 12));
    expect(trackStatuses(defaultSaved(), localStorage, Date.now()).spilplan).toMatchObject({ started: true, streak: 2, level: null, doneToday: false, due: 1 });
    render(<App />);
    expect(beskrivelse('Spilplan')).toMatch(/2 dage i træk ?1 emne til repetition$/);
    expect(nøgler()).toBe(foer);
  });

  it('kortet åbner Spilplan (#spilplan, indlæst dovent), og Tilbage går til forsiden; et kig skriver intet', async () => {
    render(<App />);
    const foer = nøgler();
    fireEvent.click(knapEllerSporkort('Spilplan'));
    expect(await screen.findByRole('heading', { name: 'Spilplan', level: 1 }, { timeout: 10_000 })).toBeTruthy();
    expect(window.location.hash).toBe('#spilplan');
    expect(screen.getByRole('button', { name: 'Start dagens session' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Indstillinger' })).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Tilbage til Trænere' }));
    expect(kortIGruppen()).toContain('Spilplan');
    await waitFor(() => expect(window.location.hash).toBe(''));
    expect(localStorage.getItem(SP_STORAGE_KEY)).toBeNull();
    expect(nøgler()).toBe(foer);
  }, 30_000);

  it('adressen #spilplan åbner sporet direkte', async () => {
    window.history.replaceState(null, '', '/#spilplan');
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Spilplan', level: 1 }, { timeout: 10_000 })).toBeTruthy();
  }, 30_000);

  it('vejledningen har et afsnit om Spilplan på dansk og engelsk', () => {
    const titler = () => [...document.querySelectorAll('details > summary')].map((s) => s.textContent?.trim());
    render(<App />);
    klik('Læs vejledningen');
    expect(titler()).toContain('Spilplan');
    const afsnit = [...document.querySelectorAll('details')].find((d) => d.querySelector('summary')?.textContent?.trim() === 'Spilplan')!;
    expect((afsnit.textContent ?? '').length).toBeGreaterThan(200);
    cleanup();
    // Vejledningen har sin egen adresse (SPEC-navigation-og-layout.md, del 1), så appen tegnes igen på forsiden.
    window.history.replaceState(null, '', '/');
    render(<App />);
    klik('English');
    klik('Read the guide');
    expect(titler()).toContain(TRACK_CARDS.find((c) => c.track === 'spilplan')!.title.en);
  });

  it('velkomsten og vejledningen siger seks spor på dansk og engelsk', () => {
    render(<App />);
    expect(screen.getByText(/Appen har seks spor, og hvert spor har sin egen daglige session/)).toBeTruthy();
    expect(screen.queryByText(/fem spor/)).toBeNull();
    klik('English');
    expect(screen.getByText(/The app has six tracks, and each track has its own daily session/)).toBeTruthy();
    cleanup();
    // Sproget står i lagringen, så vejledningen åbnes på dansk efter en tom lagring.
    localStorage.clear();
    render(<App />);
    klik('Læs vejledningen');
    expect(document.body.textContent).toMatch(/hvor mange af de seks spor du har trænet i dag/);
    expect(document.body.textContent).not.toMatch(/fem spor/);
  });
});

describe('Intet niveau på sporets forside og i Indstillinger (accepttest 3, trin 3)', () => {
  const ingenNiveau = (hvor: string) => {
    const tekst = document.body.textContent ?? '';
    expect(tekst, hvor).not.toMatch(/niveau|level/i);
    for (const e of document.querySelectorAll('[aria-label]')) expect(e.getAttribute('aria-label'), hvor).not.toMatch(/niveau|level/i);
    expect(document.querySelectorAll('select, input[type="radio"], input[type="range"]'), hvor).toHaveLength(0);
  };

  for (const lang of ['da', 'en'] as const) {
    it(`${lang === 'da' ? 'dansk' : 'engelsk'}: forsiden med alle ⓘ åbne, og Indstillinger med kun Dine data, eksport og import`, async () => {
      setLang(lang);
      render(<SpilplanScreen onBack={() => {}} />);
      expect(await screen.findByRole('heading', { name: sporNavn(), level: 1 }, { timeout: 10_000 })).toBeTruthy();
      expect(screen.getByRole('button', { name: lang === 'da' ? 'Start dagens session' : "Start today's session" })).toBeTruthy();
      if (lang === 'da') for (const navn of [/^Én farve/, /^Tæl stikkene/, /^Tæl taberne/, /^Find kilden/]) expect(screen.getByRole('button', { name: navn })).toBeTruthy();
      for (const b of screen.queryAllByRole('button', { name: /^(Hjælp|Help): / })) if (b.getAttribute('aria-expanded') !== 'true') fireEvent.click(b);
      ingenNiveau('sporets forside');
      klik(lang === 'da' ? 'Indstillinger' : 'Settings');
      expect(screen.getByRole('button', { name: lang === 'da' ? 'Eksportér data' : 'Export data' })).toBeTruthy();
      expect(screen.getByRole('button', { name: lang === 'da' ? 'Importér data' : 'Import data' })).toBeTruthy();
      for (const b of screen.queryAllByRole('button', { name: /^(Hjælp|Help): / })) if (b.getAttribute('aria-expanded') !== 'true') fireEvent.click(b);
      ingenNiveau('Indstillinger');
    }, 30_000);
  }
});
