// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '../../i18n';
import HaandevalueringScreen from './HaandevalueringScreen';

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  window.scrollTo = vi.fn();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  setLang('da');
});

describe('Vælg niveau på Håndevaluerings forside', () => {
  it('fem knapper, dit niveau markeret og kun én ⓘ på siden; et tryk starter en session uden at skrive', () => {
    render(<HaandevalueringScreen />);
    const card = screen.getByRole('group', { name: /valgt niveau/ });
    expect(card.querySelectorAll('button[data-level]').length).toBe(5);
    expect(document.querySelectorAll('[aria-label^="Hjælp"]').length).toBe(1);
    expect(card.querySelector('[aria-current]')?.getAttribute('aria-label')).toContain('Dit niveau');
    fireEvent.click(card.querySelector('button[data-level="1"]')!);
    expect(screen.getByText('Niveau 1 · opgave 1 af 4')).toBeTruthy();
    expect(localStorage.getItem('haandevaluering:v1')).toBeNull();
  });

  it('findes på engelsk', () => {
    setLang('en');
    render(<HaandevalueringScreen />);
    expect(screen.getByRole('group', { name: /chosen level/ })).toBeTruthy();
  });
});
