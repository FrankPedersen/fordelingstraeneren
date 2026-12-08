// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../app/App';
import { trackStatuses } from '../../app/status';
import { newItem } from '../../engine/leitner';
import { defaultSaved } from '../../engine/storage';
import { setLang } from '../../i18n';
import { defaultHeSaved, HE_STORAGE_KEY, type HeSaved } from '../storage';
import HaandevalueringScreen, { MODEL_HASH } from './HaandevalueringScreen';
import { knapEllerSporkort } from '../../app/info-og-knapper/klik';

/*
 * Session 2 af SPEC-modelvalg.md ud over accepttestene i ./modelvalg.test.tsx: forsiden med den normale model, adressen
 * #haandevaluering/hvilken-model gennem App (screenOf, Franks ja 27. nov. 2026), tilbage-knappen på skærmen, sessionen,
 * der fortsætter efter skærmen åbnet fra facit, og forsidens emner til repetition med sporets model (status.ts, Franks ja
 * 27. nov. 2026).
 */

const TUNG = { timeout: 30_000 };
const click = (name: string | RegExp) => fireEvent.click(knapEllerSporkort(name));
/** Sidehovedets tekstlink "← <navn>" (SPEC-navigation-og-layout.md, del 1). */
const tilbage = (navn: string) => fireEvent.click(screen.getByRole('link', { name: `Tilbage til ${navn}` }));
const button = (name: string | RegExp) => screen.queryByRole('button', { name });
const withModel = (saved: HeSaved, model: 'normal' | 'p'): HeSaved => ({ ...saved, settings: { ...saved.settings, model } });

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

describe('Forsiden med den normale model', () => {
  it('dagens plan har lynrunden med hp, og husketeknikkerne er den normale models; et kig skriver intet', () => {
    render(<HaandevalueringScreen onBack={() => {}} />);
    expect(screen.getByText('3 kort til opvarmning · lynrunde med hp · niveau 1')).toBeTruthy();
    expect(screen.getByText('Kun bordet')).toBeTruthy();
    expect(screen.getByText(/ved 25 – 31 – 35 point/)).toBeTruthy();
    expect(screen.queryByText('Stik ≈ P/3')).toBeNull();
    expect(screen.queryByText('Genvejen')).toBeNull();
    expect(localStorage.getItem(HE_STORAGE_KEY)).toBeNull();
  });

  it('med P-modellen er forsiden som før modelvalget', () => {
    localStorage.setItem(HE_STORAGE_KEY, JSON.stringify(withModel(defaultHeSaved(), 'p')));
    render(<HaandevalueringScreen onBack={() => {}} />);
    expect(screen.getByText('3 kort til opvarmning · lynrunde med honnørpoint · niveau 1')).toBeTruthy();
    expect(screen.getByText('Stik ≈ P/3')).toBeTruthy();
  });
});

describe('Skærmen "Hvilken model?"', () => {
  it('adressen #haandevaluering/hvilken-model åbner skærmen gennem App, og "← Indstillinger" fører til Indstillinger', async () => {
    // Forælderen i adressetabellen er Håndevaluerings Indstillinger (SPEC-navigation-og-layout.md, del 1).
    window.history.replaceState(null, '', `/${MODEL_HASH}`);
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Hvilken model?' }, { timeout: 10_000 })).toBeTruthy();
    tilbage('Indstillinger');
    expect(window.location.hash).toBe('#haandevaluering/indstillinger');
    expect(screen.getByRole('radio', { name: /P-modellen/ })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Hvilken model?' })).toBeNull();
  }, 30_000);

  it('åbnet fra Indstillinger fører "← Indstillinger" tilbage til Indstillinger, og adressen følger med', async () => {
    render(<HaandevalueringScreen onBack={() => {}} />);
    click('Indstillinger');
    expect(window.location.hash).toBe('#haandevaluering/indstillinger');
    click('Hvilken model?');
    expect(window.location.hash).toBe(MODEL_HASH);
    tilbage('Indstillinger');
    // Den forrige post er Indstillinger, så linket går et skridt tilbage, og browseren tager det lidt efter.
    await waitFor(() => expect(window.location.hash).toBe('#haandevaluering/indstillinger'));
    expect(screen.getByRole('radio', { name: /P-modellen/ })).toBeTruthy();
  });

  it('en ny adresse uden skærmen lukker den (fx browserens tilbage-knap)', () => {
    window.history.replaceState(null, '', `/${MODEL_HASH}`);
    render(<HaandevalueringScreen onBack={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Hvilken model?' })).toBeTruthy();
    act(() => {
      window.history.replaceState(null, '', '/#haandevaluering');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(screen.queryByRole('heading', { name: 'Hvilken model?' })).toBeNull();
    expect(button('Start dagens session')).toBeTruthy();
  });

  it('åbnet fra facit i opgave 4 fortsætter sessionen ved samme facit bagefter; et skift gælder fra næste session', TUNG, () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 27, 12));
    localStorage.setItem(HE_STORAGE_KEY, JSON.stringify({ ...defaultHeSaved(), level: 3 }));
    render(<HaandevalueringScreen onBack={() => {}} />);
    click('Start dagens session');
    let found = false;
    for (let i = 0; i < 400 && !found; i++) {
      const group = screen.queryByRole('group', { name: 'Svar' });
      const game = group && [...group.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Udgang');
      if (game) {
        fireEvent.click(game);
        found = true;
        break;
      }
      act(() => vi.advanceTimersByTime(4_000));
      if (button('Næste')) click('Næste');
      else if (button('OK')) {
        click('1');
        click('OK');
      } else if (group) fireEvent.click(group.querySelector('button')!);
    }
    expect(found).toBe(true);
    const facit = [...document.querySelectorAll('.he-facit-line')].map((p) => p.textContent);
    expect(facit[0]).toMatch(/^Dig \d+ hp; makker \d+ hp; .*: \d+ point\. Kontrakten er /);
    click('Hvilken model?');
    expect(screen.getByRole('heading', { name: 'Hvilken model?' })).toBeTruthy();
    expect(screen.getByText('Det nye valg gælder fra næste session.')).toBeTruthy();
    click('P-modellen');
    click('Tilbage til sessionen');
    expect([...document.querySelectorAll('.he-facit-line')].map((p) => p.textContent)).toEqual(facit);
    expect(button('Næste')).toBeTruthy();
    expect((JSON.parse(localStorage.getItem(HE_STORAGE_KEY)!) as HeSaved).settings.model).toBe('p');
  });
});

describe('Forsidens emner til repetition (status.ts) med sporets model', () => {
  const NOON = new Date(2026, 10, 27, 12).getTime();
  const due = newItem('2026-11-20');
  const items = { 'normal:anker:game': due, 'normal:regel': due, 'anker:game': due, 'korthed:0': due };
  const storageOf = (he: HeSaved) => ({ getItem: (key: string) => (key === HE_STORAGE_KEY ? JSON.stringify(he) : null), setItem: vi.fn() });

  it('uden settings.model tæller den normale models kort og de fælles; med P tæller P-modellens og de fælles', () => {
    const normal = trackStatuses(defaultSaved(), storageOf({ ...defaultHeSaved(), items }), NOON).haandevaluering;
    expect(normal.due).toBe(3);
    const p = trackStatuses(defaultSaved(), storageOf(withModel({ ...defaultHeSaved(), items }, 'p')), NOON).haandevaluering;
    expect(p.due).toBe(2);
  });
});
