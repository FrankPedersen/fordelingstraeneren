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
  it('kortet har fem knapper, én ⓘ og mærket Dit niveau; et tryk starter fire opgaver af niveauet uden at skrive', () => {
    render(<PointregnskabScreen onBack={() => {}} />);
    const card = screen.getByRole('region', { name: 'Vælg niveau' });
    expect(card.querySelectorAll('button[data-level]').length).toBe(5);
    expect(card.querySelectorAll('.info-btn, [aria-label^="Hjælp"]').length).toBe(1);
    expect(card.textContent).toContain('Dit niveau');
    expect(card.querySelector('button[data-level="1"]')!.textContent).toContain('Niveau 1');
    fireEvent.click(card.querySelector('button[data-level="4"]')!);
    expect(screen.getByText('Niveau 4 · opgave 1 af 4')).toBeTruthy();
    expect(localStorage.getItem('pointregnskab:v1')).toBeNull();
  });

  it('findes på engelsk', () => {
    setLang('en');
    render(<PointregnskabScreen onBack={() => {}} />);
    expect(screen.getByRole('region', { name: 'Choose level' })).toBeTruthy();
    expect(screen.getByText(/Your level/)).toBeTruthy();
  });
});
