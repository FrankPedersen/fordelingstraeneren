// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '../../i18n';
import { bogensOpgave } from '../model/opgaver';
import { readSpSaved, SP_STORAGE_KEY } from '../storage';
import SpilplanScreen from '../ui/SpilplanScreen';
import { BOG_TYPE, bogRef, data, klik, koerSession, laasSeed, refTekst, visOpgave, type VistOpgave } from './hjaelp';

/*
 * Accepttest 4 i SPEC-spilplan.md, trin 3: første gang Tæl stikkene, Tæl taberne og Find kilden trænes, er første
 * opgave bogens spil 5, 2 og 1 med "bogens spil N"; anden gang kommer spillet ikke af sig selv. "Trænes" gælder både
 * Dagens session og Vælg selv: er typen trænet i den ene, kommer spillet ikke i den anden.
 *
 * Grænsefladen står øverst i hjaelp.tsx: `bogensOpgave(nr, data)` i modellen, rodens `data-ref` ("3NT:faste:1" osv.),
 * "bogens spil N" ved kontrakten og feltet `bogensSpil` i `spilplan:v1` (skemaforslaget: spillet står der, når det er
 * besvaret).
 */

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  window.scrollTo = vi.fn();
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 4, 12));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  setLang('da');
});

async function session(knap?: RegExp): Promise<VistOpgave[]> {
  render(<SpilplanScreen onBack={() => {}} />);
  await screen.findByRole('heading', { name: 'Spilplan', level: 1 }, { timeout: 10_000 });
  klik(knap ?? 'Start dagens session');
  const vist = await koerSession('rigtigt');
  cleanup();
  return vist;
}
const bogensSpil = () => readSpSaved(JSON.parse(localStorage.getItem(SP_STORAGE_KEY)!)).saved.bogensSpil;
const erBog = (o: VistOpgave) => o.ref.includes(':faste:');

describe('Bogens spil første gang typen trænes (accepttest 4, trin 3)', () => {
  it('bogensOpgave: opgave 1, 2 og 3 er bogens spil 5, 2 og 1', () => {
    for (const [spil, nr] of Object.entries(BOG_TYPE)) {
      const o = bogensOpgave(nr, data());
      expect([o.nr, refTekst(o.ref)], `spil ${spil}`).toEqual([nr, refTekst(bogRef(Number(spil)))]);
    }
  });

  it('opgaven viser "bogens spil N" ved kontrakten', () => {
    for (const [spil, nr] of Object.entries(BOG_TYPE)) {
      visOpgave(bogensOpgave(nr, data()));
      expect(document.body.textContent, `spil ${spil}`).toContain(`bogens spil ${spil}`);
      cleanup();
    }
  });

  for (const [knap, spil] of [[/^Tæl stikkene/, 5], [/^Tæl taberne/, 2], [/^Find kilden/, 1]] as const) {
    it(`Vælg selv ${String(knap).slice(2, -1)}: første opgave er bogens spil ${spil}, anden gang ikke`, async () => {
      const foerste = await session(knap);
      expect(foerste[0].ref).toBe(refTekst(bogRef(spil)));
      expect(foerste[0].tekst).toContain(`bogens spil ${spil}`);
      expect(foerste.slice(1).filter(erBog)).toEqual([]);
      expect(bogensSpil()).toEqual([spil]);
      const anden = await session(knap);
      expect(anden.filter(erBog)).toEqual([]);
      expect(anden.some((o) => o.tekst.includes('bogens spil'))).toBe(false);
    }, 120_000);
  }

  it('Én farve har intet bogens spil', async () => {
    const vist = await session(/^Én farve/);
    expect(vist.filter(erBog)).toEqual([]);
    expect(bogensSpil()).toEqual([]);
  }, 120_000);

  it('Dagens session første gang: typerne 1–3 har bogens spil på deres plads; bagefter kommer de hverken i Dagens session eller Vælg selv', async () => {
    laasSeed(5);
    const foerste = await session();
    for (const o of foerste) {
      const spil = Number(Object.entries(BOG_TYPE).find(([, nr]) => nr === o.type)?.[0]);
      if (o.type === 0) expect(erBog(o)).toBe(false);
      else {
        expect(o.ref, `type ${o.type}`).toBe(refTekst(bogRef(spil)));
        expect(o.tekst).toContain(`bogens spil ${spil}`);
      }
    }
    expect([...bogensSpil()].sort((a, b) => a - b)).toEqual([1, 2, 5]);
    laasSeed(6);
    expect((await session()).filter(erBog)).toEqual([]);
    for (const knap of [/^Tæl stikkene/, /^Tæl taberne/, /^Find kilden/]) expect((await session(knap)).filter(erBog), String(knap)).toEqual([]);
  }, 300_000);
});
