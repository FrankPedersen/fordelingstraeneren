// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import fil from '../../../public/dagens.json';
import { muligeUdspil } from '../../modspil/model/udspil';
import { profil } from '../../modspil/model/metoder';
import { solveBoard } from '../dds/dds';
import { ddsNode } from '../dds/node';
import { kortVaerdier } from '../spil/spil';
import { defaultSpSaved, readSpSaved } from '../storage';
import { dagensSpil, dansDato, type DagensData } from './dagens';
import { facitPaaMaal, laeringsmaal } from './laering';
import { Dagens } from './ui/Dagens';

/** Dagens spil: spillene i public/dagens.json kontrolleres uafhængigt af generatoren (Python). */
afterEach(cleanup);

const data = fil as unknown as DagensData;
const RANG = '23456789TJQKA';
const r = (k: string) => RANG.indexOf(k[1]) + 2;
const hp = (kort: string[]) => kort.reduce((a, k) => a + Math.max(0, r(k) - 10), 0);

describe('spillene', () => {
  it('rækker mindst et år, er forskellige og har hele hænder og point til 1NT–3NT', () => {
    expect(data.spil.length).toBeGreaterThanOrEqual(366);
    expect(new Set(data.spil.map((s) => s.pbn)).size).toBe(data.spil.length);
    for (let i = 0; i < data.spil.length; i++) {
      const d = dagensSpil({ ...data, spil: [data.spil[i]] }, data.start);
      expect(new Set(Object.values(d.alle).flat()).size).toBe(52);
      expect(hp(d.alle.S)).toBeGreaterThanOrEqual(15);
      expect(hp(d.alle.S)).toBeLessThanOrEqual(17);
      expect(hp(d.alle.S) + hp(d.alle.N)).toBeGreaterThanOrEqual(25);
      expect(hp(d.alle.S) + hp(d.alle.N)).toBeLessThanOrEqual(27);
    }
  });

  it('udspillet er sitets eget (profilen Standard) og entydigt', () => {
    for (const s of data.spil) {
      const d = dagensSpil({ ...data, spil: [s] }, data.start);
      const holding = d.alle.W.filter((k) => k[0] === s.udspil[0]).map(r);
      expect(muligeUdspil(holding, 'sans', profil('standard')), s.pbn).toEqual([r(s.udspil)]);
    }
  });

  it('9 stik kan vindes dobbeltdummy efter udspillet', async () => {
    const dds = await ddsNode();
    for (const s of data.spil) {
      const st = dagensSpil({ ...data, spil: [s] }, data.start).start;
      const bedste = Math.max(...(await kortVaerdier(st, async (sp) => solveBoard(dds, sp))).map((v) => v.stik));
      expect(bedste, s.pbn).toBeGreaterThanOrEqual(9);
    }
  }, 120_000);

  it('datoen er dansk, spillet er det samme hele dagen, og listen begynder forfra', () => {
    expect(dansDato(Date.UTC(2026, 11, 23, 22, 59))).toBe('2026-12-23');
    expect(dansDato(Date.UTC(2026, 11, 23, 23, 1))).toBe('2026-12-24');
    expect(dagensSpil(data, data.start).alle).toEqual(dagensSpil({ ...data, spil: [data.spil[0]] }, data.start).alle);
    const n = data.spil.length;
    const to = { start: '2026-01-01', spil: data.spil.slice(0, 2) };
    expect(dagensSpil(to, '2026-01-03').alle).toEqual(dagensSpil(to, '2026-01-01').alle);
    expect(n).toBeGreaterThan(2);
  });
});

describe('skærmen', () => {
  it('viser datoen og udspillet og gemmer intet, før spillet er slut', () => {
    const gemt: unknown[] = [];
    render(<Dagens saved={defaultSpSaved()} update={(x) => gemt.push(x)} onTilbage={() => {}} data={data} dato={data.start} loeser={() => new Promise(() => {})} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Dagens spil' })).toBeTruthy();
    expect(document.body.textContent).toContain('23. december: 3NT af Syd');
    fireEvent.click(screen.getByRole('button', { name: 'Til Spilplan' }));
    expect(gemt).toEqual([]);
  });

  it('feltet dagens overlever indlæsning', () => {
    const s = { ...defaultSpSaved(), dagens: { dato: '2026-12-23', stik: 9 } };
    expect(readSpSaved(JSON.parse(JSON.stringify(s))).saved.dagens).toEqual(s.dagens);
  });
});

describe('læringsmålene', () => {
  it('findes til alle spil, røber ingen skjulte kort og tæller de sikre stik rigtigt', () => {
    for (const x of data.spil) {
      const d = dagensSpil({ ...data, spil: [x] }, data.start);
      const maal = laeringsmaal(d.alle, d.udspil);
      expect(maal.length).toBeGreaterThanOrEqual(2);
      const byttet = { ...d.alle, E: d.alle.W, W: d.alle.E };
      expect(laeringsmaal(byttet, d.udspil)).toEqual(maal);
      expect(facitPaaMaal(d.alle)[0].da).toMatch(/^Sikre stik: [1-8] /);
    }
  });

  it('står på skærmen, og facit vises først, når spillet er spillet', () => {
    const vis = (saved = defaultSpSaved()) => render(<Dagens saved={saved} update={() => {}} onTilbage={() => {}} data={data} dato={data.start} loeser={() => new Promise(() => {})} />);
    vis();
    expect(screen.getByRole('heading', { name: 'Dagens læringsmål' })).toBeTruthy();
    expect(document.body.textContent).not.toContain('Efter spillet');
    cleanup();
    vis({ ...defaultSpSaved(), dagens: { dato: data.start, stik: 8 } });
    expect(document.body.textContent).toContain('Efter spillet');
  });
});
