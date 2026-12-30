// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { defaultSaved, STORAGE_KEY } from '../../engine/storage';
import { getLang } from '../../i18n';
import App from '../App';
import { APP, click, nulstil, roligHistorik, ryd, startApp, VENT } from '../adresser-tilbage/hjaelp';
import { krummeLink } from '../../krumme-hjaelp';

// Accepttest 6 i ../SPEC-navigation-og-layout.md (del 2): sproget følger med på sitet under lang i localStorage. Appen
// læser lang ved start, når den findes, og et skift skriver både lang og settings.language.

const gemt = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!);
const medSprog = (language: 'da' | 'en') =>
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...defaultSaved(), settings: { ...defaultSaved().settings, language } }));
const h1 = () => document.querySelector('main h1')?.textContent;
const sprogknap = (id = 'langBtn') => document.getElementById(id) as HTMLButtonElement;

beforeEach(nulstil);
afterEach(async () => {
  ryd();
  await roligHistorik();
});

describe('Sproget ved start', () => {
  it('lang=en fra forsiden giver engelsk, uden at appen har et gemt sprog, og der skrives intet', () => {
    localStorage.setItem('lang', 'en');
    const foer = localStorage.getItem(STORAGE_KEY);
    startApp();
    expect(h1()).toBe('Trainers');
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem(STORAGE_KEY)).toBe(foer);
  });

  it('lang går forud for settings.language', () => {
    medSprog('en');
    localStorage.setItem('lang', 'da');
    startApp();
    expect(h1()).toBe('Trænere');
  });

  it('uden lang gælder settings.language, og lang skrives først ved et skift', () => {
    medSprog('en');
    startApp();
    expect(h1()).toBe('Trainers');
    expect(localStorage.getItem('lang')).toBeNull();
  });

  it('?lang= går forud for begge, som på resten af sitet', () => {
    localStorage.setItem('lang', 'da');
    window.history.replaceState(null, '', `${APP}?lang=en`);
    render(<App />);
    expect(h1()).toBe('Trainers');
    expect(localStorage.getItem('lang')).toBe('da');
  });
});

describe('Et skift', () => {
  it('sprogknappen står i bjælken og ikke længere under titlen', () => {
    startApp();
    expect(sprogknap().closest('#topbjaelke')).toBeTruthy();
    expect(sprogknap().textContent).toBe('English');
    expect(sprogknap().getAttribute('lang')).toBe('en');
    expect(document.querySelector('main button[lang]')).toBeNull();
  });

  it('skriver både lang og settings.language og intet andet, begge veje', () => {
    startApp();
    const foer = gemt();
    fireEvent.click(sprogknap());
    expect(localStorage.getItem('lang')).toBe('en');
    expect(gemt()).toEqual({ ...foer, settings: { ...foer.settings, language: 'en' } });
    expect(h1()).toBe('Trainers');
    fireEvent.click(sprogknap());
    expect(localStorage.getItem('lang')).toBe('da');
    expect(gemt().settings.language).toBe('da');
    expect(h1()).toBe('Trænere');
    expect(getLang()).toBe('da');
  });

  it('i menu-dialogen gør det samme', () => {
    startApp();
    click('Åbn menuen');
    fireEvent.click(sprogknap('langBtnMenu'));
    expect([localStorage.getItem('lang'), gemt().settings.language]).toEqual(['en', 'en']);
  });

  it('på et spors skærm følger med tilbage til Trænere og overlever en senere gemning', async () => {
    startApp('modspil');
    await screen.findByRole('heading', { level: 1, name: 'Modspil' }, VENT);
    fireEvent.click(sprogknap());
    expect(await screen.findByRole('heading', { level: 1, name: 'Defence' })).toBeTruthy();
    expect([localStorage.getItem('lang'), gemt().settings.language]).toEqual(['en', 'en']);
    fireEvent.click(krummeLink('Trainers'));
    await waitFor(() => expect(h1()).toBe('Trainers'));
    expect(gemt().settings.language).toBe('en');
  }, 30_000);

  it('et skift fjerner ?lang= fra adressen og beholder skærmen', () => {
    window.history.replaceState(null, '', `${APP}?lang=en#fordeling/indstillinger`);
    render(<App />);
    fireEvent.click(sprogknap());
    expect(window.location.search).toBe('');
    expect(window.location.hash).toBe('#fordeling/indstillinger');
    expect(h1()).toBe('Indstillinger');
  });
});
