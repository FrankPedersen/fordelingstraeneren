// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { execFileSync } from 'node:child_process';
import { transformWithOxc } from 'vite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../app/App';
import { trackStatuses } from '../../app/status';
import { GROUPS, TRACK_CARDS, TRACK_ITEMS } from '../../app/tracks';
import { newItem } from '../../engine/leitner';
import { defaultSaved, STORAGE_KEY } from '../../engine/storage';
import { setLang } from '../../i18n';
import { ROOT } from '../../sprog/danskTekst';
import { defaultMsSaved, MS_STORAGE_KEY } from '../storage';
import { knapEllerSporkort } from '../../app/info-og-knapper/klik';

/*
 * Accepttest 1 i SPEC-modspil.md, trin 2: forsiden viser gruppen Modspil med ét menupunkt og ⓘ på begge sprog, og de
 * andre grupper er uændrede. Testen dækker også ruten (Afgrænsning: skærmen indlæses dovent som Pointregnskab) og det
 * nye afsnit i vejledningen.
 *
 * Grænsefladen, byggeriet skal give:
 * - `src/app/tracks.ts`: gruppen `{ id: 'defense', title: { da: 'Modspil', en: 'Defence' }, help: { da, en } }` står i
 *   GROUPS lige efter `play` (Spilføring). Ét menupunkt i TRACK_ITEMS og ét kort i TRACK_CARDS med `group: 'defense'`,
 *   `track: 'modspil'` og `screen: 'modspil'`; kortets titel er "Modspil" / "Defence". Alt andet i filen er som i
 *   tagget `v43-foer-modspil-skaerme`.
 * - `src/app/App.tsx`: skærmen `modspil` (adressen `#modspil`) henter `src/modspil/ui/ModspilScreen.tsx` dovent.
 * - `ModspilScreen` (standardeksport, `{ onBack(): void; start?: boolean }`): overskriften "Modspil" (h1), knapperne
 *   "Start dagens session", "Indstillinger" og "Tilbage til forsiden". Et kig skriver intet i lagringen.
 * - Vejledningen har et afsnit (`<details>`) med titlen "Modspil" / "Defence". De eksisterende afsnit ændres ikke:
 *   `git diff` fra tagget til `691d715` (Modspils fletning og arkivering på `main`) har kun nye linjer i
 *   `src/app/screens/GuideScreen.tsx`, bortset fra linjen om I dag, der siger "de fem spor" / "the five tracks" i
 *   stedet for fire (Franks svar 2, 18. nov. 2026). Afsnittet om forsidens grupper får én ny linje om Modspil blandt
 *   grupperne (Franks svar 18. nov. 2026 til valg 16). Sammenligningen er fastfrosset ved trin 2 og ikke ved
 *   arbejdsmappen, så senere spor kan tilføje til vejledningen (Franks rettelse 21. nov. 2026, SPEC-splitprocenter.md).
 * - Modspils kort på forsiden viser streak og niveau som Pointregnskab og tæller med i I dag (Franks svar 18. nov. 2026
 *   og svar 2): kortet har status, og `src/app/status.ts` læser `modspil:v1` med `readMsSaved` uden at skrive.
 *   `src/modspil/storage.ts` har også `defaultMsSaved()` med `level`, `streak`, `sessions` og `items` (Leitner-bunken)
 *   som Pointregnskab. Velkomsten (`HomeScreen.tsx`) og vejledningen siger fem spor på dansk og engelsk.
 */

const TAG = 'v43-foer-modspil-skaerme';
/** Modspils fletning og arkivering på `main` (691d715): trin 2, som det blev udgivet. */
const EFTER = '691d715abc06837821688f4db3e4c4d669354f26';
const git = (...args: string[]): string => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
function harTag(): boolean {
  try {
    git('rev-parse', '--verify', '--quiet', `refs/tags/${TAG}^{commit}`);
    return true;
  } catch {
    return false;
  }
}
/** Findes Modspils fletning (691d715) her? Uden den springes vejledningens sammenligning over som uden tagget. */
function harEfter(): boolean {
  try {
    git('rev-parse', '--verify', '--quiet', `${EFTER}^{commit}`);
    return true;
  } catch {
    return false;
  }
}

/** tracks.ts, som den var i tagget: filen har ingen import, så den kan køres, når typerne er fjernet. */
async function tracksFoer() {
  const { code } = await transformWithOxc(git('show', `${TAG}:src/app/tracks.ts`), 'tracks.ts', { lang: 'ts' });
  return new Function(`${code.replace(/^export /gm, '')}\nreturn { GROUPS, TRACK_ITEMS, TRACK_CARDS };`)() as {
    GROUPS: typeof GROUPS;
    TRACK_ITEMS: typeof TRACK_ITEMS;
    TRACK_CARDS: typeof TRACK_CARDS;
  };
}

const click = (name: string | RegExp) => fireEvent.click(knapEllerSporkort(name));
/** Sidehovedets tekstlink "← <navn>" (SPEC-navigation-og-layout.md, del 1). */
const tilbage = (navn: string) => fireEvent.click(screen.getByRole('link', { name: `Tilbage til ${navn}` }));
/** Kortets tekst under titlen (aria-describedby): beskrivelsen, streak, niveau og mærket. */
const beskrivelse = (navn: string) => {
  const knap = knapEllerSporkort(navn);
  return document.getElementById(knap.getAttribute('aria-describedby') ?? '')?.textContent ?? '';
};
const gruppeTitler = () => [...document.querySelectorAll('section.home-group > .with-info > h2')].map((h) => h.textContent);
const modspilGruppe = () => document.querySelector<HTMLElement>('section.home-group[aria-labelledby="group-defense"]');

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  window.scrollTo = vi.fn();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  setLang('da');
});

describe('Forsiden viser gruppen Modspil (accepttest 1, trin 2)', () => {
  it('tracks.ts: gruppen defense efter Spilføring med ⓘ-tekst på begge sprog, ét menupunkt og ét kort', () => {
    expect(GROUPS.map((g) => g.id)).toEqual(['counting', 'play', 'defense', 'evaluation']);
    const gruppe = GROUPS.find((g) => g.id === ('defense' as never))!;
    expect(gruppe.title).toEqual({ da: 'Modspil', en: 'Defence' });
    expect(gruppe.help.da.length).toBeGreaterThan(40);
    expect(gruppe.help.en.length).toBeGreaterThan(40);
    expect(gruppe.help.en).not.toMatch(/[æøåÆØÅ]/);
    const punkter = TRACK_ITEMS.filter((i) => i.group === ('defense' as never));
    expect(punkter.map((i) => [i.track, i.screen])).toEqual([['modspil', 'modspil']]);
    const kort = TRACK_CARDS.filter((c) => c.group === ('defense' as never));
    expect(kort.map((c) => [c.track, c.screen, c.title.da, c.title.en])).toEqual([['modspil', 'modspil', 'Modspil', 'Defence']]);
    for (const tekst of [punkter[0].help, kort[0].help, kort[0].description]) {
      expect(tekst.da.length).toBeGreaterThan(10);
      expect(tekst.en.length).toBeGreaterThan(10);
      expect(tekst.en).not.toMatch(/[æøåÆØÅ]/);
    }
  });

  it('de andre grupper, menupunkter og kort er som i tagget', async (ctx) => {
    if (!harTag()) ctx.skip(`Tagget ${TAG} findes ikke her (fx i GitHub Actions), så sammenligningen kører kun lokalt.`);
    const foer = await tracksFoer();
    // Vurderings ⓘ, sporets ⓘ og kortteksten for Håndevaluering er ændret med SPEC-modelvalg.md (Franks ja 27. nov.)
    // og holdes uden for sammenligningen; resten sammenlignes som før. Spilplans menupunkt og kort og Spilførings ⓘ, der
    // nævner Spilplan, er nye med SPEC-spilplan.md, trin 3 (Franks svar 5 på session 3a), og holdes også udenfor.
    // Hjælpen til Huskepalads, Album og Klubaften har højst to sætninger fra del 4 af ../SPEC-navigation-og-layout.md
    // (Franks valg 8. dec. 2026); den sammenlignes i src/app/info-og-knapper/info.test.tsx (rettelser.ts).
    const g = (x: { id: string }) => (x.id === 'evaluation' || x.id === 'play' ? { ...x, help: undefined } : x);
    const i = (x: { id: string }) => (['haandevaluering', 'palace', 'album', 'club'].includes(x.id) ? { ...x, help: undefined } : x);
    const c = (x: { track: string }) => (x.track === 'haandevaluering' ? { ...x, description: undefined, help: undefined } : x);
    const udenSpilplan = (x: { track: string }) => x.track !== 'spilplan';
    expect(GROUPS.filter((x) => x.id !== ('defense' as never)).map(g)).toEqual(foer.GROUPS.map(g));
    expect(TRACK_ITEMS.filter((x) => x.group !== ('defense' as never)).filter(udenSpilplan).map(i)).toEqual(foer.TRACK_ITEMS.map(i));
    expect(TRACK_CARDS.filter((x) => x.group !== ('defense' as never)).filter(udenSpilplan).map(c)).toEqual(foer.TRACK_CARDS.map(c));
  });

  // Fra del 4 af ../SPEC-navigation-og-layout.md er kortet et link uden ⓘ, og gruppens ene ⓘ har kun kortets tekst, fordi
  // gruppen og sporet begge hedder Modspil og siger næsten det samme (rådgiverens svar 3, Franks valg 8. dec. 2026).
  it('forsiden: Modspil står mellem Spilføring og Vurdering med ét menupunkt og gruppens ⓘ med kortets tekst på dansk og engelsk', () => {
    render(<App />);
    expect(gruppeTitler()).toEqual(['Optælling', 'Spilføring', 'Modspil', 'Vurdering']);
    const gruppe = modspilGruppe()!;
    expect(gruppe).toBeTruthy();
    const kort = gruppe.querySelectorAll('a.track-card');
    expect(kort).toHaveLength(1);
    expect(kort[0].getAttribute('aria-label')).toBe('Modspil');
    const hjaelp = within(gruppe).getAllByRole('button', { name: /^Hjælp: / });
    expect(hjaelp).toHaveLength(1);
    fireEvent.click(hjaelp[0]);
    const tekst = (knap: HTMLElement) => {
      const boks = document.getElementById(knap.getAttribute('aria-controls')!)!;
      return (boks.querySelector('.info-box-body') ?? boks).textContent?.trim();
    };
    expect(gruppe.querySelectorAll('.info-item')).toHaveLength(0);
    expect(tekst(hjaelp[0])).toBe(TRACK_CARDS.find((c) => c.track === 'modspil')!.help.da);

    click('English');
    expect(gruppeTitler()).toEqual(['Counting', 'Declarer play', 'Defence', 'Hand evaluation']);
    const engelsk = modspilGruppe()!;
    expect(engelsk.querySelector('a.track-card')?.getAttribute('aria-label')).toBe('Defence');
    const help = within(engelsk).getAllByRole('button', { name: /^Help: / });
    expect(help).toHaveLength(1);
    if (help[0].getAttribute('aria-expanded') !== 'true') fireEvent.click(help[0]);
    expect(tekst(help[0])).toBe(TRACK_CARDS.find((c) => c.track === 'modspil')!.help.en);
  });

  it('menupunktet åbner Modspil (#modspil, indlæst dovent) og går tilbage til forsiden; et kig skriver intet', async () => {
    render(<App />);
    const foer = JSON.stringify(Object.keys(localStorage).sort());
    fireEvent.click(modspilGruppe()!.querySelector('a.track-card')!);
    expect(await screen.findByRole('heading', { name: 'Modspil', level: 1 }, { timeout: 10_000 })).toBeTruthy();
    expect(window.location.hash).toBe('#modspil');
    expect(screen.getByRole('button', { name: 'Start dagens session' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Indstillinger' })).toBeTruthy();
    tilbage('Trænere');
    expect(gruppeTitler()).toContain('Modspil');
    await waitFor(() => expect(window.location.hash).toBe(''));
    expect(localStorage.getItem('modspil:v1')).toBeNull();
    expect(JSON.stringify(Object.keys(localStorage).sort())).toBe(foer);
  }, 30_000);

  it('adressen #modspil åbner sporet direkte', async () => {
    window.history.replaceState(null, '', '/#modspil');
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Modspil', level: 1 }, { timeout: 10_000 })).toBeTruthy();
  }, 30_000);

  it('vejledningen har et afsnit om Modspil på dansk og engelsk', () => {
    render(<App />);
    click('Læs vejledningen');
    const titler = () => [...document.querySelectorAll('details > summary')].map((s) => s.textContent?.trim());
    expect(titler()).toContain('Modspil');
    const afsnit = [...document.querySelectorAll('details')].find((d) => d.querySelector('summary')?.textContent?.trim() === 'Modspil')!;
    expect((afsnit.textContent ?? '').length).toBeGreaterThan(200);
    cleanup();
    // Vejledningen har sin egen adresse (SPEC-navigation-og-layout.md, del 1), så appen tegnes igen på forsiden.
    window.history.replaceState(null, '', '/');
    // App sætter sproget fra lagringen, når den tegnes, så det engelske skiftes med knappen på forsiden.
    render(<App />);
    click('English');
    click('Read the guide');
    expect(titler()).toContain('Defence');
  });

  it('vejledningens afsnit om forsidens grupper har én ny linje om Modspil blandt grupperne (Franks svar 18. nov. 2026)', () => {
    render(<App />);
    click('Læs vejledningen');
    const afsnit = (titel: string) => [...document.querySelectorAll('details')].find((d) => d.querySelector('summary')?.textContent?.trim() === titel)!;
    const grupper = afsnit('Forsidens grupper');
    const linjer = [...grupper.querySelectorAll('li')];
    // Tre linjer i tagget og én ny.
    expect(linjer).toHaveLength(4);
    expect(linjer.filter((li) => /Modspil/.test(li.textContent ?? ''))).toHaveLength(1);
    cleanup();
    // Vejledningen har sin egen adresse (SPEC-navigation-og-layout.md, del 1), så appen tegnes igen på forsiden.
    window.history.replaceState(null, '', '/');
    // App sætter sproget fra lagringen, når den tegnes, så det engelske skiftes med knappen på forsiden.
    render(<App />);
    click('English');
    click('Read the guide');
    const groups = afsnit('The groups on the front page');
    expect([...groups.querySelectorAll('li')].filter((li) => /Defence/.test(li.textContent ?? ''))).toHaveLength(1);
  });

  // Franks svar 2 (18. nov. 2026): kortet har status og tæller med i I dag; de tre testfiler med fire spor er rettet.
  it('Modspils kort viser streak, niveau og ét mærke som Pointregnskab og tæller med i I dag (Franks svar 18. nov. 2026 og svar 2); forsiden skriver intet', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 18, 12));
    try {
      // Uden data: "Ikke startet endnu" og ingen tal, som de andre spor.
      render(<App />);
      expect(beskrivelse('Modspil')).toMatch(/Ikke startet endnu$/);
      expect(beskrivelse('Modspil')).not.toMatch(/i træk|Niveau/);
      cleanup();
      // Fordeling har en session, så forsiden viser I dag; Modspil er på niveau 2 og trænet i dag med én øvelse forfalden.
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...defaultSaved(), streak: { current: 1, best: 1, lastDay: '2026-11-17' }, items: { '4-4-3-2:rank': newItem('2026-11-30') } }));
      const ms = { ...defaultMsSaved(), level: 2, streak: { current: 3, best: 3, lastDay: '2026-11-18' }, items: { 'ovelse:regel11': newItem('2026-11-18') } };
      localStorage.setItem(MS_STORAGE_KEY, JSON.stringify(ms));
      const foer = JSON.stringify(Object.entries(localStorage).sort());
      const s = trackStatuses(defaultSaved(), localStorage, Date.now()).modspil;
      expect(s).toMatchObject({ track: 'modspil', started: true, streak: 3, level: 2, doneToday: true, due: 1 });
      render(<App />);
      expect(beskrivelse('Modspil')).toMatch(/3 dage i træk ?Niveau 2 ?✓ Trænet i dag$/);
      // I dag tæller seks spor (med Spilplan, SPEC-spilplan.md), og Modspil er det ene, der er trænet.
      expect(screen.getByRole('heading', { name: '1 af 6 spor er trænet' })).toBeTruthy();
      expect(JSON.stringify(Object.entries(localStorage).sort())).toBe(foer);
      cleanup();
      // Næste dag: emner til repetition som Pointregnskabs mærke.
      vi.setSystemTime(new Date(2026, 10, 19, 12));
      render(<App />);
      expect(beskrivelse('Modspil')).toMatch(/3 dage i træk ?Niveau 2 ?1 emne til repetition$/);
    } finally {
      vi.useRealTimers();
    }
  });

  it('velkomsten siger seks spor på dansk og engelsk (Franks svar 2, 18. nov. 2026; seks med Spilplan, SPEC-spilplan.md)', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Velkommen' })).toBeTruthy();
    expect(screen.getByText(/Appen har seks spor, og hvert spor har sin egen daglige session/)).toBeTruthy();
    expect(screen.queryByText(/fem spor/)).toBeNull();
    click('English');
    expect(screen.getByText(/The app has six tracks, and each track has its own daily session/)).toBeTruthy();
    expect(screen.queryByText(/five tracks/)).toBeNull();
  });

  it('vejledningen siger seks spor i I dag på dansk og engelsk (Franks svar 2, 18. nov. 2026; seks med Spilplan, SPEC-spilplan.md)', () => {
    const forsiden = () => [...document.querySelectorAll('details')].find((d) => /^(Forsiden, sporenes kort og sidefoden|The front page, the track cards and the footer)$/.test(d.querySelector('summary')?.textContent?.trim() ?? ''))!;
    render(<App />);
    click('Læs vejledningen');
    expect(forsiden().textContent).toMatch(/I dag øverst viser, hvor mange af de seks spor du har trænet i dag/);
    expect(document.body.textContent).not.toMatch(/fem spor/);
    cleanup();
    window.history.replaceState(null, '', '/');
    render(<App />);
    click('English');
    click('Read the guide');
    expect(forsiden().textContent).toMatch(/Today at the top shows how many of the six tracks you have trained today/);
    expect(document.body.textContent).not.toMatch(/five tracks/);
  });

  it('vejledningens eksisterende afsnit er uændrede: GuideScreen.tsx har kun nye linjer siden tagget, bortset fra fem spor i I dag', (ctx) => {
    if (!harTag() || !harEfter()) ctx.skip(`Tagget ${TAG} findes ikke her (fx i GitHub Actions), så sammenligningen kører kun lokalt.`);
    const diff = git('diff', '--unified=0', TAG, EFTER, '--', 'src/app/screens/GuideScreen.tsx');
    expect(diff, 'GuideScreen.tsx er ikke ændret endnu').not.toBe('');
    const linjer = diff.split(/\r?\n/);
    const fjernet = linjer.filter((l) => l.startsWith('-') && !l.startsWith('---'));
    const tilfoejet = linjer.filter((l) => l.startsWith('+') && !l.startsWith('+++'));
    // Kun linjen om I dag på dansk og engelsk er ændret (Franks svar 2), og kun fire → fem og four → five.
    expect(fjernet.map((l) => l.slice(1).trim())).toEqual([
      "'I dag øverst viser, hvor mange af de fire spor du har trænet i dag, og hvilket spor der er det næste: det første spor på forsiden, der ikke er trænet. Knappen starter dets session. Første gang står Velkommen i stedet.',",
      "'Today at the top shows how many of the four tracks you have trained today and which track is next: the first track on the front page that is not yet trained. The button starts its session. On your first visit, Welcome is shown instead.',",
    ]);
    for (const l of fjernet) expect(tilfoejet, l).toContain('+' + l.slice(1).replace('de fire spor', 'de fem spor').replace('the four tracks', 'the five tracks'));
  });
});
