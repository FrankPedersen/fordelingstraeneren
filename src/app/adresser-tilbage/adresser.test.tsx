// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from '../App';
import {
  aabnFraForsiden,
  APP,
  klikNaar,
  FORSIDE,
  hashAf,
  historik,
  LANG,
  nulstil,
  roligHistorik,
  ryd,
  SESSIONER,
  SKAERME,
  skaermAf,
  startApp,
  tilbagePaa,
  UDE,
  VENT,
  vises,
} from './hjaelp';

/*
 * Accepttest 1, 2 og 5 for del 1 i ../SPEC-navigation-og-layout.md (Sidehovedet og Tilbage):
 * 1. hver underskærm i adressetabellen får sin adresse, når den åbnes fra appen, og history.back() viser derefter
 *    skærmen før (forælderen), aldrig en side uden for appen;
 * 2. at rendere appen med hver adresse åbner samme skærm; med en sessionsadresse åbner sporets forside, og adressen
 *    erstattes;
 * 5. de gamle adresser virker uændret: #<spor>, #analyse, #haandevaluering/hvilken-model og forsidens links.
 */

beforeEach(nulstil);
afterEach(async () => {
  ryd();
  await roligHistorik();
});

describe('Accepttest 1: adressen, når skærmen åbnes fra appen', () => {
  it.each(SKAERME.filter((s) => s.knap))('#$adresse: adressen følger skærmen, og Tilbage viser forælderen', async (s) => {
    startApp();
    await vises(FORSIDE);
    await aabnFraForsiden(s);
    expect(window.location.hash).toBe(hashAf(s.adresse));
    window.history.back();
    await tilbagePaa(skaermAf(s.foraelder), s);
    expect(window.location.pathname).toBe(APP);
  }, LANG);

  it('#haandevaluering/hvilken-model åbnet fra Indstillinger: adressen følger skærmen, og Tilbage viser Indstillinger', async () => {
    const model = skaermAf('haandevaluering/hvilken-model');
    startApp();
    await aabnFraForsiden(model);
    window.history.back();
    await tilbagePaa(skaermAf('haandevaluering/indstillinger'), model);
  }, LANG);

  it.each(SESSIONER)('#%s/session: sessionen har sin adresse, og Tilbage fører til sporets forside i appen', async (spor) => {
    startApp();
    await aabnFraForsiden(skaermAf(spor));
    await klikNaar('Start dagens session');
    await waitFor(() => expect(window.location.hash).toBe(`#${spor}/session`), VENT);
    expect(await screen.findByRole('button', { name: 'Afbryd sessionen' }, VENT)).toBeTruthy();
    window.history.back();
    // Fordelings session beder om en bekræftelse (accepttest 4).
    if (spor === 'fordeling') fireEvent.click(await screen.findByRole('button', { name: 'Afbryd' }));
    await vises(skaermAf(spor));
    expect(screen.queryByRole('button', { name: 'Afbryd sessionen' })).toBeNull();
  }, LANG);
});

describe('Accepttest 2: genindlæsning', () => {
  it.each(SKAERME)('#$adresse åbner samme skærm', async (s) => {
    startApp(s.adresse);
    await vises(s);
  }, LANG);

  it.each(SESSIONER)('#%s/session åbner sporets forside, og adressen erstattes uden en ny post', async (spor) => {
    historik(`${spor}/session`);
    const laengde = window.history.length;
    render(<App />);
    await vises(skaermAf(spor));
    expect(screen.queryByRole('button', { name: 'Afbryd sessionen' })).toBeNull();
    expect(window.history.length).toBe(laengde);
    // Adressen er erstattet: Tilbage forlader appen og fører ikke ind i en session.
    window.history.back();
    await waitFor(() => expect(window.location.pathname).toBe(UDE));
  }, LANG);
});

describe('Accepttest 5: de gamle adresser', () => {
  it.each([
    ['#fordeling', 'Fordeling'],
    ['#pointregnskab', 'Pointregnskab'],
    ['#farvebehandling', 'Farvebehandling'],
    ['#spilplan', 'Spilplan'],
    ['#modspil', 'Modspil'],
    ['#haandevaluering', 'Håndevaluering'],
    ['#analyse', 'Farvebehandling – Analyse'],
    ['#haandevaluering/hvilken-model', 'Hvilken model?'],
  ])('%s åbner skærmen som før (også fra forsidens links til /fordelingstraeneren/%s)', async (hash, overskrift) => {
    startApp(hash.slice(1));
    expect(await screen.findByRole('heading', { name: overskrift }, VENT)).toBeTruthy();
    expect(window.location.hash).toBe(hash);
  }, LANG);

  it('en ukendt adresse viser appens forside som før', async () => {
    startApp('ukendt');
    await waitFor(() => expect(screen.getByRole('heading', { name: FORSIDE.overskrift })).toBeTruthy());
  });

  it('sidefodens links åbner sporet i appen, og tekstlinket fører derfra til Trænere uden en ny post', async () => {
    startApp();
    await vises(FORSIDE);
    const footer = document.querySelector('footer.site-footer') as HTMLElement;
    fireEvent.click(within(footer).getByRole('link', { name: 'Modspil' }));
    // jsdom følger ikke et klik på et link med kun en ny hash, så adressen sættes, som browseren ville gøre.
    if (window.location.hash !== '#modspil') window.location.hash = '#modspil';
    await vises(skaermAf('modspil'));
    const laengde = window.history.length;
    fireEvent.click(screen.getByRole('link', { name: 'Tilbage til Trænere' }));
    await vises(FORSIDE);
    expect(window.history.length).toBe(laengde);
  }, LANG);
});
