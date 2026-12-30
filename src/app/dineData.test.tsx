// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSaved, STORAGE_KEY } from '../engine/storage';
import { defaultFbSaved, FB_STORAGE_KEY } from '../farvebehandling/storage';
import { defaultHeSaved, HE_STORAGE_KEY } from '../haandevaluering/storage';
import { setLang } from '../i18n';
import { defaultMsSaved, MS_STORAGE_KEY } from '../modspil/storage';
import { defaultPrSaved, PR_STORAGE_KEY } from '../pointregnskab/storage';
import { defaultSpSaved, SP_STORAGE_KEY } from '../spilplan/storage';
import App from './App';
import { eksporterAlt, laesFil, SPORENE, type SporId } from './dineData';

/*
 * Den fælles sikkerhedskopi (SPEC.md, "Dine data"): én fil med alle seks spor, og de gamle filer fra ét spor kan stadig
 * importeres.
 */

const ALLE: Record<SporId, { key: string; data: () => object }> = {
  fordeling: { key: STORAGE_KEY, data: () => ({ ...defaultSaved(), xp: 11 }) },
  pointregnskab: { key: PR_STORAGE_KEY, data: () => ({ ...defaultPrSaved(), xp: 22 }) },
  farvebehandling: { key: FB_STORAGE_KEY, data: () => ({ ...defaultFbSaved(), xp: 33 }) },
  spilplan: { key: SP_STORAGE_KEY, data: () => ({ ...defaultSpSaved(), xp: 44 }) },
  modspil: { key: MS_STORAGE_KEY, data: () => ({ ...defaultMsSaved(), xp: 55 }) },
  haandevaluering: { key: HE_STORAGE_KEY, data: () => ({ ...defaultHeSaved(), xp: 66 }) },
};
const xp = (key: string) => JSON.parse(localStorage.getItem(key)!).xp as number;
const NU = Date.UTC(2026, 11, 30, 12);

let filer: Blob[];

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  window.scrollTo = vi.fn();
  filer = [];
  URL.createObjectURL = vi.fn((b: Blob) => {
    filer.push(b);
    return 'blob:alt';
  }) as typeof URL.createObjectURL;
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  setLang('da');
});

const gemAlle = () => {
  for (const s of Object.values(ALLE)) localStorage.setItem(s.key, JSON.stringify(s.data()));
};

describe('Dine data', () => {
  it('én fil har alle seks spor, og de læses tilbage', async () => {
    gemAlle();
    expect(eksporterAlt({}, NU)).toBe('2026-12-30');
    const tekst = await filer[0].text();
    const laest = laesFil(tekst);
    expect(laest.ok).toBe(true);
    if (!laest.ok) return;
    expect(Object.keys(laest.data)).toEqual(SPORENE.map((s) => s.id));
    expect(Object.values(laest.data).map((d) => d!.xp)).toEqual([11, 22, 33, 44, 55, 66]);
    // Dagen for eksporten noteres på de spor, der har påmindelsen.
    expect(JSON.parse(localStorage.getItem(FB_STORAGE_KEY)!).lastExport).toBe('2026-12-30');
  });

  it('et spor uden data kommer ikke med, og eksporten opretter det ikke', async () => {
    localStorage.setItem(MS_STORAGE_KEY, JSON.stringify(ALLE.modspil.data()));
    eksporterAlt({}, NU);
    expect(Object.keys(JSON.parse(await filer[0].text()).spor)).toEqual(['modspil']);
    for (const [id, s] of Object.entries(ALLE)) if (id !== 'modspil') expect(localStorage.getItem(s.key), id).toBeNull();
  });

  it('en fil fra ét spors gamle eksport genkendes', () => {
    for (const [id, s] of Object.entries(ALLE)) {
      const laest = laesFil(JSON.stringify(s.data()));
      expect(laest.ok && Object.keys(laest.data), id).toEqual([id]);
    }
  });

  it('eksporten overskriver ikke gemte data, der ikke kan læses', () => {
    localStorage.setItem(MS_STORAGE_KEY, '{i stykker');
    localStorage.setItem(PR_STORAGE_KEY, JSON.stringify(ALLE.pointregnskab.data()));
    eksporterAlt({}, NU);
    expect(localStorage.getItem(MS_STORAGE_KEY)).toBe('{i stykker');
  });

  it('en fil fra en nyere version af ét spor siges at være nyere', () => {
    expect(laesFil(JSON.stringify({ ...defaultPrSaved(), version: 99 }))).toMatchObject({ ok: false, fejl: 'nyere' });
  });

  it('afviser filer, der ikke kan bruges', () => {
    expect(laesFil('{ikke json')).toMatchObject({ ok: false, fejl: 'json' });
    expect(laesFil('[1,2]')).toMatchObject({ ok: false, fejl: 'fremmed' });
    expect(laesFil('{"type":"kontraktbridge-data","version":1,"spor":{}}')).toMatchObject({ ok: false, fejl: 'fremmed' });
    expect(laesFil('{"type":"kontraktbridge-data","version":2,"spor":{}}')).toMatchObject({ ok: false, fejl: 'nyere' });
    // Er ét spors data ugyldige, afvises hele filen.
    const halv = { type: 'kontraktbridge-data', version: 1, spor: { fordeling: ALLE.fordeling.data(), modspil: { version: 1 } } };
    expect(laesFil(JSON.stringify(halv))).toMatchObject({ ok: false, fejl: 'ugyldig', spor: 'modspil' });
  });

  it('importen erstatter først efter bekræftelsen, og kun de spor, filen har', async () => {
    gemAlle();
    window.history.replaceState(null, '', '/#dine-data');
    render(<App />);
    const fil = { type: 'kontraktbridge-data', version: 1, spor: { fordeling: { ...defaultSaved(), xp: 900 }, modspil: { ...defaultMsSaved(), xp: 800 } } };
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [new File([JSON.stringify(fil)], 'alt.json')] } });
    expect(await screen.findByText('Skal filen importeres?')).toBeTruthy();
    expect(xp(MS_STORAGE_KEY)).toBe(55);
    fireEvent.click(screen.getByRole('button', { name: 'Overskriv mine data' }));
    await waitFor(() => expect(screen.getByText('Dine data er importeret.')).toBeTruthy());
    expect(xp(STORAGE_KEY)).toBe(900);
    expect(xp(MS_STORAGE_KEY)).toBe(800);
    expect(xp(FB_STORAGE_KEY)).toBe(33);
    expect(xp(SP_STORAGE_KEY)).toBe(44);
  });

  it('siden er på engelsk, også i ⓘ', () => {
    gemAlle();
    localStorage.setItem('lang', 'en');
    setLang('en');
    window.history.replaceState(null, '', '/#dine-data');
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Help: Your data' }));
    const tekst = document.querySelector('main')!.textContent ?? '';
    expect(tekst).toContain('Save to file');
    expect(tekst).not.toMatch(/[æøå]|Dine|Eksport|Importér|Gem som|Hent fra/);
  });

  it.each(['indstillinger', 'pointregnskab/indstillinger', 'spilplan/indstillinger', 'farvebehandling/data'])('den gamle adresse #%s fører til Dine data', async (adresse) => {
    window.history.replaceState(null, '', `/#${adresse}`);
    render(<App />);
    await waitFor(() => expect(window.location.hash).toBe('#dine-data'));
    expect(screen.getByRole('heading', { name: 'Dine data', level: 1 })).toBeTruthy();
  });
});
