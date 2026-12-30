// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '../../i18n';
import ModspilScreen from './ModspilScreen';

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  window.scrollTo = vi.fn();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  setLang('da');
});

describe('Vælg niveau på Modspils forside', () => {
  it('fem knapper, dit niveau markeret og kun én ⓘ på siden; et tryk starter en session uden at skrive', () => {
    render(<ModspilScreen />);
    const card = screen.getByRole('group', { name: /valgt niveau/ });
    expect(card.querySelectorAll('button[data-level]').length).toBe(5);
    expect(document.querySelectorAll('[aria-label^="Hjælp"]').length).toBe(1);
    expect(card.querySelector('[aria-current]')?.getAttribute('aria-label')).toBe('Niveau 1 · Dit niveau');
    fireEvent.click(card.querySelector('button[data-level="1"]')!);
    expect(screen.getByText('Niveau 1 valgt')).toBeTruthy();
    expect(localStorage.getItem('modspil:v1')).toBeNull();
  });

  it('Find udspillet kan vælges alene: opgaven er øvelse 8, og intet skrives', async () => {
    render(<ModspilScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Find udspillet, niveau 2' }));
    expect(screen.getByText('Niveau 2 valgt')).toBeTruthy();
    await waitFor(() => expect(document.querySelector('[data-ovelse="find-udspil"]')).toBeTruthy(), { timeout: 20_000 });
    expect(localStorage.getItem('modspil:v1')).toBeNull();
  }, 30_000);

  it('findes på engelsk', () => {
    setLang('en');
    render(<ModspilScreen />);
    expect(screen.getByRole('group', { name: /chosen level/ })).toBeTruthy();
  });
});
