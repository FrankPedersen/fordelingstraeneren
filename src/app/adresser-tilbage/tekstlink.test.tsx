// @vitest-environment jsdom
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  aabnFraForsiden,
  APP,
  click,
  FORSIDE,
  hashAf,
  klikNaar,
  klikTekstlink,
  LANG,
  nulstil,
  roligHistorik,
  rundePile,
  ryd,
  SKAERME,
  skaermAf,
  startApp,
  tekstlink,
  tilbagePaa,
  udeAfAppen,
  VENT,
  vises,
  type Skaerm,
} from './hjaelp';

/*
 * Accepttest 3 og 6 for del 1 i ../SPEC-navigation-og-layout.md (Sidehovedet og Tilbage):
 * 3. tekstlinket "← <forælder>" ender altid på forælderen fra adressetabellen, og antallet af poster i historikken vokser
 *    aldrig: fra forælderen, åbnet direkte og fra en anden skærm i appen;
 * 6. de runde ← er væk fra alle skærme med topbjælke, og der er ingen ny post i historikken ved fanebyt.
 */

beforeEach(nulstil);
afterEach(async () => {
  ryd();
  await roligHistorik();
});

/** En anden skærm i appen end forælderen, som skærmen kan åbnes fra med en ny post. */
const andenSkaerm = (s: Skaerm): Skaerm => skaermAf(s.foraelder === 'fordeling' || s.adresse === 'fordeling' ? 'vejledning' : 'fordeling');

const spioner = () => ({
  back: vi.spyOn(window.history, 'back'),
  push: vi.spyOn(window.history, 'pushState'),
  replace: vi.spyOn(window.history, 'replaceState'),
});

describe('Accepttest 3: tekstlinket "← <forælder>"', () => {
  it.each(SKAERME.filter((s) => s.knap))('#$adresse fra forælderen: linket går et skridt tilbage, og Tilbage springer skærmen over', async (s) => {
    const foraelder = skaermAf(s.foraelder);
    startApp();
    await aabnFraForsiden(s);
    const laengde = window.history.length;
    const spion = spioner();
    expect(tekstlink(s.navn).textContent).toBe(`← ${s.navn}`);
    klikTekstlink(s.navn);
    await tilbagePaa(foraelder, s);
    expect(spion.back).toHaveBeenCalledTimes(1);
    expect(spion.push).not.toHaveBeenCalled();
    expect(window.history.length).toBe(laengde);
    // Browserens Tilbage viser derefter forælderens forælder (eller siden før appen), ikke skærmen.
    window.history.back();
    if (s.foraelder === '') await udeAfAppen();
    else await tilbagePaa(skaermAf(foraelder.foraelder), foraelder);
    expect(screen.queryByRole('link', { name: `Tilbage til ${s.navn}` })).toBeNull();
  }, LANG);

  it.each(SKAERME)('#$adresse åbnet direkte: linket viser forælderen med replaceState, og Tilbage forlader appen', async (s) => {
    startApp(s.adresse);
    await vises(s);
    const laengde = window.history.length;
    const spion = spioner();
    klikTekstlink(s.navn);
    await tilbagePaa(skaermAf(s.foraelder), s);
    expect(spion.back).not.toHaveBeenCalled();
    expect(spion.push).not.toHaveBeenCalled();
    expect(spion.replace).toHaveBeenCalled();
    expect(window.history.length).toBe(laengde);
    window.history.back();
    await udeAfAppen();
  }, LANG);

  it.each(SKAERME)('#$adresse fra en anden skærm i appen: linket viser forælderen med replaceState, ikke den forrige skærm', async (s) => {
    const anden = andenSkaerm(s);
    startApp();
    await aabnFraForsiden(anden);
    // Et link med skærmens adresse (fx et bogmærke eller sidefoden) lægger en post efter den anden skærm.
    window.location.hash = hashAf(s.adresse);
    await vises(s);
    const laengde = window.history.length;
    const spion = spioner();
    klikTekstlink(s.navn);
    await tilbagePaa(skaermAf(s.foraelder), s);
    if (anden.adresse !== s.foraelder) expect(screen.queryByRole('heading', { name: anden.overskrift, level: 1 })).toBeNull();
    expect(spion.back).not.toHaveBeenCalled();
    expect(spion.push).not.toHaveBeenCalled();
    expect(spion.replace).toHaveBeenCalled();
    expect(window.history.length).toBe(laengde);
  }, LANG);

  it('Modspils Indstillinger åbnet i en session: "← Modspil" viser Modspil, ikke sessionen, og Tilbage fører ikke til Indstillinger', async () => {
    startApp();
    await aabnFraForsiden(skaermAf('modspil'));
    await klikNaar('Start dagens session');
    await waitFor(() => expect(window.location.hash).toBe('#modspil/session'));
    // Opgavens mærke med profilen åbner Indstillinger midt i sessionen.
    await waitFor(() => expect(document.querySelector('button.ms-maerke')).toBeTruthy(), VENT);
    fireEvent.click(document.querySelector('button.ms-maerke')!);
    await vises(skaermAf('modspil/indstillinger'));
    const laengde = window.history.length;
    const spion = spioner();
    klikTekstlink('Modspil');
    await tilbagePaa(skaermAf('modspil'), skaermAf('modspil/indstillinger'));
    expect(screen.queryByRole('button', { name: 'Afbryd sessionen' })).toBeNull();
    expect(spion.back).not.toHaveBeenCalled();
    expect(spion.push).not.toHaveBeenCalled();
    expect(window.history.length).toBe(laengde);
    window.history.back();
    await waitFor(() => expect(window.location.hash).not.toBe('#modspil/indstillinger'));
    expect(screen.queryByRole('heading', { name: 'Indstillinger' })).toBeNull();
    expect(window.location.pathname).toBe(APP);
  }, LANG);

  it('"Hvilken model?" åbnet fra Indstillinger: "← Håndevaluering" viser sporets forside med replaceState', async () => {
    const model = skaermAf('haandevaluering/hvilken-model');
    startApp();
    await aabnFraForsiden(model);
    const laengde = window.history.length;
    const spion = spioner();
    klikTekstlink('Håndevaluering');
    await tilbagePaa(skaermAf('haandevaluering'), model);
    expect(screen.queryByRole('heading', { name: 'Indstillinger' })).toBeNull();
    expect(spion.back).not.toHaveBeenCalled();
    expect(window.history.length).toBe(laengde);
  }, LANG);
});

describe('Accepttest 6: de runde ← er væk, og fanerne lægger ingen post', () => {
  it.each([FORSIDE, ...SKAERME])('#$adresse har ingen rund ←, og underskærmen har tekstlinket over overskriften', async (s) => {
    startApp(s.adresse);
    await vises(s);
    expect(rundePile()).toEqual([]);
    if (s.adresse === '') return;
    const link = tekstlink(s.navn);
    const overskrift = screen.getAllByRole('heading', { name: s.overskrift })[0];
    expect(link.compareDocumentPosition(overskrift) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Kun ét tekstlink i sidehovedet.
    expect(screen.getAllByRole('link', { name: /^Tilbage til / })).toHaveLength(1);
  }, LANG);

  it('Farvebehandlings faner lægger ingen post i historikken og ændrer ikke adressen', async () => {
    startApp('farvebehandling');
    await vises(skaermAf('farvebehandling'));
    const laengde = window.history.length;
    const push = vi.spyOn(window.history, 'pushState');
    for (const fane of ['Selvvalgt', 'Analyse', 'Træning']) {
      click(fane);
      expect(window.location.hash).toBe('#farvebehandling');
    }
    expect(push).not.toHaveBeenCalled();
    expect(window.history.length).toBe(laengde);
  }, LANG);

  it('en fane valgt på en af Trænings underskærme viser fanen på sporets adresse uden en ny post', async () => {
    startApp('farvebehandling/palads');
    await vises(skaermAf('farvebehandling/palads'));
    const laengde = window.history.length;
    const push = vi.spyOn(window.history, 'pushState');
    click('Selvvalgt');
    await waitFor(() => expect(window.location.hash).toBe('#farvebehandling'), VENT);
    expect(screen.queryByRole('heading', { name: 'Paladset' })).toBeNull();
    expect(push).not.toHaveBeenCalled();
    expect(window.history.length).toBe(laengde);
  }, LANG);
});
