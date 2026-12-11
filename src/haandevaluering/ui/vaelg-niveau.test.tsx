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
  it('kortet har fem knapper, én ⓘ og mærket Dit niveau; et tryk starter en session uden at skrive', () => {
    render(<HaandevalueringScreen onBack={() => {}} />);
    const card = screen.getByRole('region', { name: 'Vælg niveau' });
    expect(card.querySelectorAll('button[data-level]').length).toBe(5);
    expect(card.querySelectorAll('[aria-label^="Hjælp"]').length).toBe(1);
    expect(card.textContent).toContain('Dit niveau');
    fireEvent.click(card.querySelector('button[data-level="1"]')!);
    expect(screen.getByText('Niveau 1 · opgave 1 af 4')).toBeTruthy();
    expect(localStorage.getItem('haandevaluering:v1')).toBeNull();
  });

  it('findes på engelsk', () => {
    setLang('en');
    render(<HaandevalueringScreen onBack={() => {}} />);
    expect(screen.getByRole('region', { name: 'Choose level' })).toBeTruthy();
  });
});
