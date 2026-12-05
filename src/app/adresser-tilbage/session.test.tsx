// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newItem } from '../../engine/leitner';
import { defaultSaved, STORAGE_KEY } from '../../engine/storage';
import { defaultPrSaved, PR_STORAGE_KEY } from '../../pointregnskab/storage';
import { DECK_ORDER as PR_DECK } from '../../pointregnskab/training/deck';
import { aabnFraForsiden, click, klikNaar, FORSIDE, LANG, nulstil, roligHistorik, ryd, SESSIONER, skaermAf, startApp, VENT, vises } from './hjaelp';

/*
 * Accepttest 4 for del 1 i ../SPEC-navigation-og-layout.md: browserens Tilbage i en session gør det samme som
 * sessionens egen Afslut (✕ "Afbryd sessionen"), også med bekræftelsen, hvor sporet beder om den (Fordeling). Fortryder
 * brugeren, lægges posten tilbage.
 */

beforeEach(nulstil);
afterEach(async () => {
  ryd();
  await roligHistorik();
});

const afbrydSessionen = () => screen.queryByRole('button', { name: 'Afbryd sessionen' });
const bekraeftelse = () => screen.queryByRole('dialog', { name: 'Skal sessionen afbrydes?' });

/** Starter Fordelings session fra Fordeling-skærmen og venter på sessionens adresse. */
async function fordelingsSession() {
  startApp();
  await aabnFraForsiden(skaermAf('fordeling'));
  await klikNaar('Start dagens session');
  await waitFor(() => expect(window.location.hash).toBe('#fordeling/session'));
  expect(afbrydSessionen()).toBeTruthy();
}

describe('Fordeling: Tilbage beder om samme bekræftelse som Afbryd sessionen', () => {
  it('Tilbage viser bekræftelsen; "Fortsæt sessionen" lægger posten tilbage, og "Afbryd" viser Fordeling', async () => {
    await fordelingsSession();
    const laengde = window.history.length;
    window.history.back();
    await waitFor(() => expect(bekraeftelse()).toBeTruthy());
    expect(afbrydSessionen()).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fortsæt sessionen' }));
    expect(bekraeftelse()).toBeNull();
    expect(afbrydSessionen()).toBeTruthy();
    // Posten er lagt tilbage: adressen er sessionens igen, og historikken er ikke vokset.
    expect(window.location.hash).toBe('#fordeling/session');
    expect(window.history.length).toBe(laengde);
    window.history.back();
    await waitFor(() => expect(bekraeftelse()).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Afbryd' }));
    await vises(skaermAf('fordeling'));
    expect(afbrydSessionen()).toBeNull();
  }, LANG);

  it('Afbryd sessionen og Afbryd ender samme sted som Tilbage: Fordeling på #fordeling', async () => {
    await fordelingsSession();
    click('Afbryd sessionen');
    expect(bekraeftelse()).toBeTruthy();
    click('Afbryd');
    await vises(skaermAf('fordeling'));
    expect(afbrydSessionen()).toBeNull();
    // Afbryd gik et skridt tilbage: browserens Tilbage fører nu til forsiden, ikke ind i sessionen.
    window.history.back();
    await vises(FORSIDE);
  }, LANG);

  it('sessionen startet fra forsiden: Tilbage og Afbryd ender begge på forsiden', async () => {
    startApp();
    await vises(FORSIDE);
    click('Start med Fordeling');
    await waitFor(() => expect(window.location.hash).toBe('#fordeling/session'));
    window.history.back();
    await waitFor(() => expect(bekraeftelse()).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Afbryd' }));
    await vises(FORSIDE);

    // Efter et svar i sessionen er det ikke længere første besøg, og I dag starter Fordeling i stedet for Velkomst.
    click(/^Start (med Fordeling|dagens session i Fordeling)$/);
    await waitFor(() => expect(window.location.hash).toBe('#fordeling/session'));
    click('Afbryd sessionen');
    click('Afbryd');
    await vises(FORSIDE);
  }, LANG);
});

describe('Sporene uden bekræftelse: Tilbage afslutter sessionen som Afbryd sessionen', () => {
  it.each(SESSIONER.filter((s) => s !== 'fordeling'))('%s: Tilbage og ✕ viser begge sporets forside', async (spor) => {
    const forside = skaermAf(spor);
    startApp();
    await aabnFraForsiden(forside);
    await klikNaar('Start dagens session');
    await waitFor(() => expect(window.location.hash).toBe(`#${spor}/session`), VENT);
    expect(await screen.findByRole('button', { name: 'Afbryd sessionen' }, VENT)).toBeTruthy();
    window.history.back();
    await vises(forside);
    await waitFor(() => expect(afbrydSessionen()).toBeNull());
    expect(bekraeftelse()).toBeNull();

    await klikNaar('Start dagens session');
    await waitFor(() => expect(window.location.hash).toBe(`#${spor}/session`), VENT);
    fireEvent.click(await screen.findByRole('button', { name: 'Afbryd sessionen' }, VENT));
    await vises(forside);
    expect(afbrydSessionen()).toBeNull();
    // ✕ gik et skridt tilbage: Tilbage fører nu til forsiden, ikke ind i sessionen.
    window.history.back();
    await vises(FORSIDE);
  }, LANG);

  it('en session startet med forsidens I dag: Tilbage viser sporets forside som ✕, og Tilbage igen viser forsiden', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 9, 17, 12));
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...defaultSaved(), streak: { current: 4, best: 4, lastDay: '2026-10-17' }, items: { '4-4-3-2:rank': newItem('2026-10-20') } }));
    localStorage.setItem(PR_STORAGE_KEY, JSON.stringify({ ...defaultPrSaved(), items: { [PR_DECK[0]]: newItem('2026-10-17') } }));
    try {
      startApp();
      click('Start dagens session i Pointregnskab');
      expect(await screen.findByRole('button', { name: 'Afbryd sessionen' }, VENT)).toBeTruthy();
      expect(window.location.hash).toBe('#pointregnskab/session');
      window.history.back();
      await vises(skaermAf('pointregnskab'));
      expect(afbrydSessionen()).toBeNull();
      window.history.back();
      await vises(FORSIDE);

      click('Start dagens session i Pointregnskab');
      fireEvent.click(await screen.findByRole('button', { name: 'Afbryd sessionen' }, VENT));
      await vises(skaermAf('pointregnskab'));
    } finally {
      vi.useRealTimers();
    }
  }, LANG);
});
