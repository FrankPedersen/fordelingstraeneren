// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from './App';

const TRAENERE = ['fordeling', 'farvebehandling', 'modspil', 'haandevaluering'];

/** jsdom tager browserens skridt tilbage asynkront. */
const vent = () => act(() => new Promise((r) => setTimeout(r, 30)));
const knap = () => screen.findByRole('button', { name: '← Tilbage' }, { timeout: 10_000 });

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
});
afterEach(cleanup);

describe('"← Tilbage" på indstillingssiderne og Dine data', () => {
  it.each(TRAENERE)('%s: tandhjulet og derefter Tilbage ender på trænerens forside', async (spor) => {
    window.history.replaceState(null, '', `#${spor}`);
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Indstillinger' }, { timeout: 10_000 }));
    fireEvent.click(await knap());
    await vent();
    expect(window.location.hash).toBe(`#${spor}`);
  }, 30_000);

  it('fra Dine data går Tilbage til den indstillingsside, man kom fra, og derfra til træneren', async () => {
    window.history.replaceState(null, '', '#farvebehandling');
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Indstillinger' }, { timeout: 10_000 }));
    fireEvent.click(await screen.findByRole('link', { name: /Dine data/ }, { timeout: 10_000 }));
    fireEvent.click(await knap());
    await vent();
    expect(window.location.hash).toBe('#farvebehandling/indstillinger');
    fireEvent.click(await knap());
    await vent();
    expect(window.location.hash).toBe('#farvebehandling');
  }, 30_000);

  it('åbnet direkte går Tilbage til forælderen', async () => {
    window.history.replaceState(null, '', '#modspil/indstillinger');
    render(<App />);
    fireEvent.click(await knap());
    await vent();
    expect(window.location.hash).toBe('#modspil');
  }, 30_000);
});
