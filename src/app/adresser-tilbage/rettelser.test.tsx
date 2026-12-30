// @vitest-environment jsdom
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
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
  skaermAf,
  startApp,
  tekstlink,
  tilbagePaa,
  udeAfAppen,
  VENT,
  vises,
} from './hjaelp';
import { krumme } from '../../krumme-hjaelp';

/*
 * Rettelserne efter rådgiverens svar på fundene i del 1 (../SPEC-navigation-og-layout.md, Afklaret, og adressetabellen
 * under "Sidehovedet og Tilbage"):
 * - "Hvilken model?" har forælderen Håndevaluerings Indstillinger og linket "← Indstillinger" (svar 1);
 * - en underskærm åbnet inde fra en session står uden topbjælke med den runde ← tilbage til sessionen, og sessionen
 *   fortsætter (svar 5);
 * - sessionen ender på sporets forside, også Fordelings session startet fra Trænere (svar 6);
 * - tekstlinket klikket to gange hurtigt, eller fulgt straks af browserens Tilbage, ender på forælderen uden en ekstra post;
 * - Farvebehandlings fire adresser i tabellen åbner deres skærm, og forælderen Farvebehandling i brødkrummen fører til fanen Træning (svar 3).
 */

beforeEach(nulstil);
afterEach(async () => {
  ryd();
  await roligHistorik();
});

const spioner = () => ({
  back: vi.spyOn(window.history, 'back'),
  push: vi.spyOn(window.history, 'pushState'),
  replace: vi.spyOn(window.history, 'replaceState'),
});

const MODEL = skaermAf('haandevaluering/hvilken-model');
const HE_INDSTILLINGER = skaermAf('haandevaluering/indstillinger');
const pModellen = () => screen.queryByRole('radio', { name: /P-modellen/ });
const afbrydSessionen = () => screen.queryByRole('button', { name: 'Afbryd sessionen' });
const topbjaelke = () => document.getElementById('topbjaelke');
const sidefod = () => document.querySelector('footer.site-footer');
/** Opgaven, der står i sessionen: teksten (fase, XP, nummer, hånd og spørgsmål) og opgavens øvelse og seed. */
function opgaveAf() {
  const main = document.querySelector('main')!;
  const opgave = main.querySelector('article');
  return { tekst: main.textContent, ovelse: opgave?.getAttribute('data-ovelse') ?? null, seed: opgave?.getAttribute('data-seed') ?? null };
}

describe('"Hvilken model?" har forælderen Indstillinger (svar 1)', () => {
  it('åbnet fra Indstillinger: "← Indstillinger" viser Indstillinger med radioknappen P-modellen, og Tilbage bagefter viser Håndevaluering', async () => {
    startApp();
    await aabnFraForsiden(MODEL);
    const laengde = window.history.length;
    const spion = spioner();
    expect(tekstlink('Indstillinger').textContent).toBe('Indstillinger');
    klikTekstlink('Indstillinger');
    await tilbagePaa(HE_INDSTILLINGER, MODEL);
    expect(pModellen()).toBeTruthy();
    // Den forrige post var Indstillinger, så linket gik et skridt tilbage uden en ny post.
    expect(spion.back).toHaveBeenCalledTimes(1);
    expect(spion.push).not.toHaveBeenCalled();
    expect(window.history.length).toBe(laengde);
    window.history.back();
    await tilbagePaa(skaermAf('haandevaluering'), HE_INDSTILLINGER);
    expect(screen.getByRole('button', { name: 'Start dagens session' })).toBeTruthy();
    expect(pModellen()).toBeNull();
    expect(screen.queryByRole('heading', { name: MODEL.overskrift })).toBeNull();
  }, LANG);

  it('appen åbnet direkte på #haandevaluering/hvilken-model: "← Indstillinger" viser Indstillinger uden en ny post', async () => {
    startApp(MODEL.adresse);
    await vises(MODEL);
    const laengde = window.history.length;
    const spion = spioner();
    klikTekstlink('Indstillinger');
    await tilbagePaa(HE_INDSTILLINGER, MODEL);
    expect(pModellen()).toBeTruthy();
    expect(spion.back).not.toHaveBeenCalled();
    expect(spion.push).not.toHaveBeenCalled();
    expect(spion.replace).toHaveBeenCalled();
    expect(window.history.length).toBe(laengde);
    // Posten er erstattet: Tilbage forlader appen.
    window.history.back();
    await udeAfAppen();
  }, LANG);
});

describe('En underskærm åbnet inde fra en session fører tilbage til sessionen (svar 5)', () => {
  it('Modspils Indstillinger fra profilmærket: ingen topbjælke, og den runde ← viser sessionen på samme opgave', async () => {
    startApp();
    await aabnFraForsiden(skaermAf('modspil'));
    await klikNaar('Start dagens session');
    await waitFor(() => expect(window.location.hash).toBe('#modspil/session'));
    await waitFor(() => expect(document.querySelector('button.ms-maerke')).toBeTruthy(), VENT);
    const opgaven = opgaveAf();

    // Opgavens mærke med profilen åbner Indstillinger midt i sessionen.
    fireEvent.click(document.querySelector('button.ms-maerke')!);
    await vises(skaermAf('modspil/indstillinger'));
    expect(topbjaelke()).toBeNull();
    expect(sidefod()).toBeNull();
    expect(screen.queryByRole('navigation', { name: /Brødkrumme|Breadcrumb/ })).toBeNull();
    expect(rundePile()).toHaveLength(1);
    const laengde = window.history.length;
    const spion = spioner();
    fireEvent.click(screen.getByRole('button', { name: 'Tilbage til sessionen' }));
    await waitFor(() => expect(window.location.hash).toBe('#modspil/session'));
    expect(afbrydSessionen()).toBeTruthy();
    expect(opgaveAf()).toEqual(opgaven);
    expect(spion.back).toHaveBeenCalledTimes(1);
    expect(spion.push).not.toHaveBeenCalled();
    expect(window.history.length).toBe(laengde);

    // Browserens Tilbage fra Indstillinger viser også sessionen på samme opgave.
    fireEvent.click(document.querySelector('button.ms-maerke')!);
    await vises(skaermAf('modspil/indstillinger'));
    window.history.back();
    await waitFor(() => expect(window.location.hash).toBe('#modspil/session'));
    expect(opgaveAf()).toEqual(opgaven);
  }, LANG);
});

describe('Sessionen ender på sporets forside (svar 6)', () => {
  it('Fordelings session startet fra Trænere: ✕ viser Fordeling, og Tilbage derfra viser Trænere', async () => {
    startApp();
    await vises(FORSIDE);
    click('Start med Fordeling');
    await waitFor(() => expect(window.location.hash).toBe('#fordeling/session'));
    click('Afbryd sessionen');
    click('Afbryd');
    await vises(skaermAf('fordeling'));
    expect(afbrydSessionen()).toBeNull();
    window.history.back();
    await vises(FORSIDE);
  }, LANG);

  it('Fordelings session startet fra Trænere: browserens Tilbage og Afbryd viser Fordeling', async () => {
    startApp();
    await vises(FORSIDE);
    click('Start med Fordeling');
    await waitFor(() => expect(window.location.hash).toBe('#fordeling/session'));
    window.history.back();
    fireEvent.click(await screen.findByRole('button', { name: 'Afbryd' }));
    await vises(skaermAf('fordeling'));
    expect(afbrydSessionen()).toBeNull();
    window.history.back();
    await vises(FORSIDE);
  }, LANG);
});

/** Skærme åbnet fra forælderen, så tekstlinket går et skridt tilbage: en i appen og en i et spor, der hentes dovent. */
const FRA_FORAELDEREN = ['fordeling/album', 'modspil/indstillinger', 'haandevaluering/hvilken-model'];

describe('Tekstlinket ender på forælderen uden en ekstra post', () => {
  it.each(FRA_FORAELDEREN)('#%s: to hurtige klik på tekstlinket går kun ét skridt tilbage', async (adresse) => {
    const s = skaermAf(adresse);
    const foraelder = skaermAf(s.foraelder);
    startApp();
    await aabnFraForsiden(s);
    const laengde = window.history.length;
    const spion = spioner();
    const link = tekstlink(s.navn);
    // Begge klik når linket, før skærmen tegnes igen.
    act(() => {
      link.click();
      link.click();
    });
    await tilbagePaa(foraelder, s);
    await roligHistorik();
    expect(window.location.hash).toBe(hashAf(foraelder.adresse));
    expect(spion.back).toHaveBeenCalledTimes(1);
    expect(spion.push).not.toHaveBeenCalled();
    expect(window.history.length).toBe(laengde);
    // Tilbage viser forælderens forælder: skærmen er ikke lagt igen.
    window.history.back();
    await tilbagePaa(skaermAf(foraelder.foraelder), foraelder);
    expect(window.location.pathname).toBe(APP);
  }, LANG);

  it.each(FRA_FORAELDEREN)('#%s åbnet direkte: to hurtige klik på tekstlinket erstatter posten én gang', async (adresse) => {
    const s = skaermAf(adresse);
    startApp(adresse);
    await vises(s);
    const laengde = window.history.length;
    const spion = spioner();
    const link = tekstlink(s.navn);
    act(() => {
      link.click();
      link.click();
    });
    await tilbagePaa(skaermAf(s.foraelder), s);
    expect(spion.back).not.toHaveBeenCalled();
    expect(spion.push).not.toHaveBeenCalled();
    expect(window.history.length).toBe(laengde);
    window.history.back();
    await udeAfAppen();
  }, LANG);

  it.each(FRA_FORAELDEREN)('#%s: tekstlinket fulgt straks af browserens Tilbage ender på forælderen', async (adresse) => {
    const s = skaermAf(adresse);
    const foraelder = skaermAf(s.foraelder);
    startApp();
    await aabnFraForsiden(s);
    const laengde = window.history.length;
    const push = vi.spyOn(window.history, 'pushState');
    act(() => {
      tekstlink(s.navn).click();
      window.history.back();
    });
    await tilbagePaa(foraelder, s);
    await roligHistorik();
    expect(window.location.hash).toBe(hashAf(foraelder.adresse));
    expect(screen.queryByRole('heading', { name: s.overskrift })).toBeNull();
    expect(push).not.toHaveBeenCalled();
    expect(window.history.length).toBe(laengde);
  }, LANG);
});

/** Farvebehandlings fire skærme i Træning (svar 3: adresserne står nu i tabellen). */
const TRAENING = ['farvebehandling/palads', 'farvebehandling/klubaften', 'farvebehandling/statistik', 'farvebehandling/indstillinger'];
const fanen = (navn: string) => screen.getByRole('button', { name: navn });
/** Fanen Træning er valgt, og dens forside med knapperne til de fire skærme står. */
async function paaTraening() {
  await vises(skaermAf('farvebehandling'));
  expect(fanen('Træning').getAttribute('aria-current')).toBe('page');
  expect(await screen.findByRole('button', { name: 'Paladset' }, VENT)).toBeTruthy();
}

describe('Farvebehandlings fire skærme i Træning (svar 3)', () => {
  it.each(TRAENING)('#%s åbner skærmen med fanen Træning, og forælderen Farvebehandling i brødkrummen fører til fanen Træning', async (adresse) => {
    const s = skaermAf(adresse);
    startApp(adresse);
    await vises(s);
    expect(fanen('Træning').getAttribute('aria-current')).toBe('page');
    expect(tekstlink('Farvebehandling').textContent).toBe('Farvebehandling');
    klikTekstlink('Farvebehandling');
    await paaTraening();
    expect(krumme().queryByRole('link', { name: 'Farvebehandling' })).toBeNull();
  }, LANG);

  it.each(TRAENING)('#%s åbnet, mens fanen Selvvalgt var valgt: forælderen Farvebehandling i brødkrummen fører til fanen Træning', async (adresse) => {
    const s = skaermAf(adresse);
    startApp('farvebehandling');
    await vises(skaermAf('farvebehandling'));
    click('Selvvalgt');
    expect(fanen('Selvvalgt').getAttribute('aria-current')).toBe('page');
    // Fx et bogmærke, sidefoden eller browserens Frem efter et valg i statistikken.
    window.location.hash = hashAf(adresse);
    await vises(s);
    expect(fanen('Træning').getAttribute('aria-current')).toBe('page');
    klikTekstlink('Farvebehandling');
    await paaTraening();
    expect(fanen('Selvvalgt').getAttribute('aria-current')).toBeNull();
  }, LANG);
});
