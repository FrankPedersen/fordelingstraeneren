// @vitest-environment jsdom
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROOT } from '../../sprog/danskTekst';
import DATA from '../../ui/topbjaelke.json';
import { APP, click, LANG, nulstil, roligHistorik, ryd, startApp, VENT } from '../adresser-tilbage/hjaelp';

// Del 2c i ../SPEC-navigation-og-layout.md i jsdom: sektionen efter skærmen, den aktive markering, sektionslinket og
// "Oversigt med dagens status" uden en ny post i historikken, panelerne, burgeren og sidefodens fælles liste. Målene,
// trykfladerne og 320 px tjekkes i Chrome af ../Forside/tools/tjek_topbjaelke.mjs med tools/topbjaelke-sider.json.

const LISTE = JSON.parse(readFileSync(`${ROOT}tools/topbjaelke-sider.json`, 'utf8')) as {
  sider: { sti: string; sektion: keyof typeof DATA.sektioner; gruppe: string; punkt: string; under?: boolean; side?: { da: string }; foraelder?: { da: string; href: string } }[];
};
const bar = () => document.getElementById('topbjaelke')!;
/** Brødkrummen: den aktuelle side (tekst med aria-current) og forælderen (et link), når siden har en. */
const sektion = () => bar().querySelector('.tb-sektion[aria-current="page"]')!;
const foraelder = () => bar().querySelector<HTMLAnchorElement>('a.tb-sektion');
const adresser = [...DATA.traenere, DATA.oversigt, ...DATA.opslag, DATA.omMig];
const hrefAf = (id: string) => adresser.find((p) => p.id === id)!.href;
/** Venter på bjælken med sektionen; sporene hentes dovent. */
const sektionen = async (navn: string) => waitFor(() => expect(sektion()?.textContent).toBe(navn), VENT);

beforeEach(nulstil);
afterEach(async () => {
  ryd();
  await roligHistorik();
});

describe('Sektionen og den aktive markering', () => {
  for (const side of LISTE.sider) {
    const sti = side.sti.replace('#', '') || 'forsiden';
    it(`${sti}`, async () => {
      startApp(side.sti.replace('#', ''));
      const sek = DATA.sektioner[side.sektion];
      // Den aktuelle side: sidens eget navn på en underskærm, ellers sektionen; forælderen: sektionen på en underskærm
      // (eller siden, Hvilken model? har Indstillinger), ellers sektionens foraelder (Trænere over et spor).
      const navn = side.under ? side.side!.da : sek.navn!.da;
      await sektionen(navn);
      expect(bar().getAttribute('data-sektion')).toBe(side.sektion);
      const forventetForaelder = side.under
        ? (side.foraelder ?? { da: sek.navn!.da, href: sek.href })
        : 'foraelder' in sek && sek.foraelder
          ? { da: DATA.sektioner[sek.foraelder as keyof typeof DATA.sektioner].navn!.da, href: DATA.sektioner[sek.foraelder as keyof typeof DATA.sektioner].href }
          : null;
      expect(sektion().tagName).toBe('SPAN');
      expect(bar().querySelector('nav[aria-label="Brødkrumme"] > ol')).toBeTruthy();
      if (forventetForaelder) {
        expect(foraelder()!.textContent).toBe(forventetForaelder.da);
        expect(foraelder()!.getAttribute('href')).toBe(forventetForaelder.href);
      } else expect(foraelder()).toBeNull();
      for (const knap of bar().querySelectorAll('.tb-knap')) {
        expect(knap.getAttribute('aria-current')).toBe(knap.getAttribute('aria-controls') === `tb-panel-${side.gruppe}` ? 'true' : null);
      }
      for (const rod of [bar(), document.getElementById('tb-menu')!]) {
        const aktive = [...rod.querySelectorAll('a[aria-current="page"]:not(.tb-sektion)')].map((a) => a.getAttribute('href'));
        expect([...new Set(aktive)]).toEqual([hrefAf(side.punkt)]);
      }
      expect(document.querySelector('footer.site-footer')).toBeTruthy();
      expect(document.querySelectorAll('#topbjaelke')).toHaveLength(1);
      expect(document.querySelectorAll('footer')).toHaveLength(1);
    }, 30_000);
  }
});

describe('Forælderen i brødkrummen og Oversigt lægger aldrig en ny post', () => {
  it('Modspil → Indstillinger → forælderen i brødkrummen går et skridt tilbage', async () => {
    startApp('modspil');
    await sektionen('Modspil');
    fireEvent.click(await screen.findByRole('button', { name: 'Indstillinger' }, VENT));
    await sektionen('Indstillinger');
    await waitFor(() => expect(foraelder()?.textContent).toBe('Modspil'));
    const laengde = window.history.length;
    const push = vi.spyOn(window.history, 'pushState');
    const back = vi.spyOn(window.history, 'back');
    fireEvent.click(foraelder()!);
    await waitFor(() => expect(window.location.hash).toBe('#modspil'));
    expect(back).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
    expect(window.history.length).toBe(laengde);
  }, LANG);

  it('åbnet direkte på en underskærm erstatter forælderen i brødkrummen posten', async () => {
    startApp('haandevaluering/hvilken-model');
    await sektionen('Hvilken model?');
    const push = vi.spyOn(window.history, 'pushState');
    fireEvent.click(foraelder()!);
    await waitFor(() => expect(window.location.hash).toBe('#haandevaluering/indstillinger'));
    expect(push).not.toHaveBeenCalled();
  }, LANG);

  it('Oversigt med dagens status åbner appens forside uden en ny post, i panelet og i menuen', async () => {
    for (const aabn of [() => fireEvent.click(bar().querySelector('.tb-knap')!), () => click('Åbn menuen')]) {
      startApp('fordeling');
      await sektionen('Fordeling');
      const push = vi.spyOn(window.history, 'pushState');
      aabn();
      const rod = document.getElementById('tb-menu')!.hidden ? bar() : document.getElementById('tb-menu')!;
      fireEvent.click(rod.querySelector('a.tb-oversigt')!);
      await sektionen('Trænere');
      expect(window.location.pathname + window.location.hash).toBe(APP);
      expect(push).not.toHaveBeenCalled();
      expect(document.getElementById('tb-menu')!.hidden).toBe(true);
      ryd();
      nulstil();
    }
  });
});

describe('Panelerne, menuen og sidefoden', () => {
  it('panelet åbner ved klik, lukker med Esc, og fokus går tilbage til knappen', () => {
    startApp();
    const knap = bar().querySelector<HTMLButtonElement>('.tb-knap')!;
    fireEvent.click(knap);
    expect(knap.getAttribute('aria-expanded')).toBe('true');
    expect(document.getElementById('tb-panel-traenere')!.hidden).toBe(false);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(knap.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(knap);
  });

  it('menu-dialogen har sprogknappen lige før ✕ og lukker med Esc', () => {
    startApp();
    click('Åbn menuen');
    const dialog = screen.getByRole('dialog', { name: 'Menu' });
    expect([...dialog.querySelectorAll('.tb-menu-knapper button')].map((b) => b.id)).toEqual(['langBtnMenu', 'tb-luk']);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(dialog.hidden).toBe(true);
  });

  it('sidefoden har de fælles lister fra kilden, også på engelsk', () => {
    for (const sprog of ['da', 'en'] as const) {
      localStorage.setItem('lang', sprog);
      startApp();
      const lister = [
        ...DATA.omraader.map((o) => [o.navn, DATA.traenere.filter((p) => p.omraade === o.id)] as const),
        [DATA.grupper.opslag.fod, DATA.opslag] as const,
      ];
      for (const [titel, punkter] of lister) {
        const nav = within(document.querySelector('footer')!).getByRole('navigation', { name: titel[sprog] });
        expect(within(nav).getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual(punkter.map((p) => [p.navn[sprog], p.href]));
      }
      ryd();
      nulstil();
    }
  });
});

describe('Menuen på tværs af skærmene', () => {
  it('Analyse valgt fra Farvebehandling viser modulet uden fanerne Træning og Selvvalgt', async () => {
    startApp('farvebehandling');
    await sektionen('Farvebehandling');
    expect(await screen.findByRole('button', { name: 'Træning' }, VENT)).toBeTruthy();
    fireEvent.click(document.querySelector('#tb-panel-opslag a[href="/fordelingstraeneren/#analyse"]')!);
    await sektionen('Farvebehandling – Analyse');
    expect(await screen.findByRole('heading', { level: 1, name: 'Farvebehandling – Analyse' }, VENT)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Træning' })).toBeNull();
  }, LANG);
});
