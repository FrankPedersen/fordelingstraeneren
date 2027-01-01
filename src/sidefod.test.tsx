// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setLang } from './i18n';
import { Footer } from './ui/Footer';

// Accepttest for SPEC-sidefod.md: sidefoden er ens med forsidens. Målene ses i en rigtig browser i scripts/tjek-sidefod.mjs.
afterEach(() => {
  cleanup();
  setLang('da');
});

const links = (name: string) => within(screen.getByRole('navigation', { name })).getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')]);

describe('Sidefoden', () => {
  it('har logo, Om mig og kontakt, Trænere, Opslag og ©-linjen i forsidens rækkefølge', () => {
    render(<Footer />);
    expect(screen.getByRole('link', { name: 'Kontraktbridge' }).getAttribute('href')).toBe('https://www.kontraktbridge.dk/');
    expect(screen.getByRole('link', { name: 'Om mig og kontakt' }).getAttribute('href')).toBe('/om-mig/');
    // Trænerne står efter emne, og hver side står der kun én gang (SPEC-menu-efter-emne.md).
    expect(links('Meldinger')).toEqual([
      ['Konventionstræner', '/konventionstraener/'],
      ['Meldebordet', '/konventionstraener/meldebord/'],
      ['Systembygger', '/konventionstraener/systembygger/'],
      ['Håndevaluering', '/fordelingstraeneren/#haandevaluering'],
      ['Grundsystemer', '/konventionstraener/grundsystemer/'],
      ['Delkontrakten', '/konventionstraener/delkontrakten/'],
    ]);
    expect(links('Spilføring og modspil')).toEqual([
      ['Farvebehandling', '/fordelingstraeneren/#farvebehandling'],
      ['Spilplan', '/fordelingstraeneren/#spilplan'],
      ['Modspil', '/fordelingstraeneren/#modspil'],
    ]);
    expect(links('Optælling og regler')).toEqual([
      ['Fordeling', '/fordelingstraeneren/#fordeling'],
      ['Pointregnskab', '/fordelingstraeneren/#pointregnskab'],
      ['Bridgelove', '/bridgelove/'],
    ]);
    expect(links('Analyse og opslag')).toEqual([
      ['Post Mortem', '/postmortem/'],
      ['Farvebehandling – Analyse', '/fordelingstraeneren/#analyse'],
      ['Bridgeordbog', '/ordbog/'],
      ['Scoring i bridge', '/scoring/'],
    ]);
    expect(document.querySelector('.site-footer-legal')?.textContent).toBe(`© 2026–${new Date().getFullYear()} Frank Pedersen. Alle rettigheder forbeholdes`);
  });

  it('har ikke længere afsnittene Om mig og Kontakt; de står på om-mig-siden', () => {
    render(<Footer />);
    const footer = document.querySelector('footer.site-footer') as HTMLElement;
    expect(within(footer).queryByRole('heading', { name: 'Om mig' })).toBeNull();
    expect(within(footer).queryByRole('heading', { name: 'Kontakt' })).toBeNull();
    expect(within(footer).queryByRole('link', { name: 'Skriv til mig' })).toBeNull();
    expect(footer.textContent).not.toMatch(/bridgeentusiast/);
    expect(footer.querySelector('a[href^="mailto:"]')).toBeNull();
  });

  it.each([
    ['foldet sammen under 1000 px', false, 0],
    ['åbne fra 1000 px uden at kunne nås med Tab', true, -1],
  ])('har grupperne %s', (_navn, bred, tab) => {
    vi.stubGlobal('matchMedia', () => ({ matches: bred, addEventListener() {}, removeEventListener() {} }));
    try {
      render(<Footer />);
      const grupper = [...document.querySelectorAll<HTMLDetailsElement>('footer details')];
      expect(grupper).toHaveLength(4);
      expect(grupper.map((d) => d.open)).toEqual([bred, bred, bred, bred]);
      expect(grupper.map((d) => d.querySelector('summary')?.tabIndex)).toEqual([tab, tab, tab, tab]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('er på engelsk uden dansk', () => {
    setLang('en');
    render(<Footer />);
    expect(screen.getByRole('link', { name: 'About me and contact' }).getAttribute('href')).toBe('/om-mig/');
    expect(links('Bidding').map((l) => l[0])).toEqual(['Convention trainer', 'The bidding table', 'System builder', 'Hand evaluation', 'Basic systems', 'Part scores']);
    expect(links('Play and defence').map((l) => l[0])).toEqual(['Suit combinations', 'Game plan', 'Defence']);
    expect(links('Counting and laws').map((l) => l[0])).toEqual(['Distribution', 'Point count', 'Laws of bridge']);
    expect(links('Analysis and reference').map((l) => l[0])).toEqual(['Post Mortem', 'Suit analysis', 'Bridge dictionary', 'Scoring in bridge']);
    expect(document.querySelector('footer')?.textContent).toContain('All rights reserved');
    expect(document.querySelector('footer')?.textContent).not.toMatch(/[æøåÆØÅ]/);
  });
});
