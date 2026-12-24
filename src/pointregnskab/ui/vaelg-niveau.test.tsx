// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '../../i18n';
import PointregnskabScreen from './PointregnskabScreen';

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  window.scrollTo = vi.fn();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  setLang('da');
});

describe('Vælg niveau på Pointregnskabs forside', () => {
  it('fem knapper, dit niveau markeret og kun én ⓘ på siden; et tryk starter fire opgaver af niveauet uden at skrive', () => {
    render(<PointregnskabScreen />);
    const card = screen.getByRole('group', { name: /valgt niveau/ });
    expect(card.querySelectorAll('button[data-level]').length).toBe(5);
    expect(document.querySelectorAll('.info-btn').length).toBe(1);
    expect(card.querySelector('[aria-current]')?.getAttribute('aria-label')).toContain('Dit niveau');
    fireEvent.click(card.querySelector('button[data-level="4"]')!);
    expect(screen.getByText('Niveau 4 · opgave 1 af 4')).toBeTruthy();
    expect(localStorage.getItem('pointregnskab:v1')).toBeNull();
  });

  it('findes på engelsk', () => {
    setLang('en');
    render(<PointregnskabScreen />);
    expect(screen.getByRole('group', { name: /chosen level/ })).toBeTruthy();
  });
});
