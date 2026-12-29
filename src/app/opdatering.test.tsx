// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aabn } from '../ui/adresse';
import App from './App';

beforeEach(() => {
  localStorage.clear();
  history.replaceState(null, '', '/');
  window.scrollTo = () => {};
});
afterEach(cleanup);

/** Forsiden og alle adresser i src/ui/adresse.ts, der ikke er sessioner. */
const ADRESSER = [
  '',
  'indstillinger',
  'vejledning',
  'klubaften',
  'analyse',
  'fordeling',
  'fordeling/huskepalads',
  'fordeling/album',
  'fordeling/klubaften',
  'fordeling/kurver',
  'pointregnskab',
  'pointregnskab/indstillinger',
  'farvebehandling',
  'farvebehandling/palads',
  'farvebehandling/klubaften',
  'farvebehandling/statistik',
  'farvebehandling/data',
  'spilplan',
  'spilplan/indstillinger',
  'spilplan/teknikker',
  'spilplan/helespil',
  'spilplan/skvis',
  'spilplan/trumf',
  'spilplan/bridgementor',
  'spilplan/blokade',
  'modspil',
  'modspil/indstillinger',
  'haandevaluering',
  'haandevaluering/indstillinger',
  'haandevaluering/hvilken-model',
];

const knap = () => screen.queryByRole('button', { name: 'Opdatér' });
const hentet = () => vi.waitFor(() => expect(document.querySelector('main[aria-busy]')).toBeNull(), { timeout: 20_000 });

describe('knappen Opdatér', () => {
  it('står på alle sider, når en ny version venter', { timeout: 60_000 }, async () => {
    const onUpdate = vi.fn();
    render(<App updateReady onUpdate={onUpdate} />);
    for (const adresse of ADRESSER) {
      act(() => aabn(adresse));
      await hentet();
      expect(knap(), adresse || 'forsiden').not.toBeNull();
      expect(screen.getAllByRole('button', { name: 'Opdatér' })).toHaveLength(1);
    }
    fireEvent.click(knap()!);
    expect(onUpdate).toHaveBeenCalledOnce();
  });

  it('vises ikke uden en ny version', () => {
    render(<App />);
    expect(knap()).toBeNull();
  });

  it('vises ikke i en session, så den ikke afbrydes', async () => {
    render(<App updateReady />);
    act(() => aabn('fordeling'));
    fireEvent.click(screen.getByRole('button', { name: 'Start dagens træning' }));
    expect(knap()).toBeNull();
  });
});
