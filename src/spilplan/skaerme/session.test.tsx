// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '../../i18n';
import { lavTypeOpgave, type OpgaveNr } from '../model/opgaver';
import { defaultSpSaved, parseSpImport, readSpSaved, SP_STORAGE_KEY, type SpSaved } from '../storage';
import { ANTAL_OPGAVER, sessionensTyper } from '../training/session';
import SpilplanScreen from '../ui/SpilplanScreen';
import { data, fraRefTekst, klik, koerSession, laasSeed, refTekst, sporNavn, type VistOpgave } from './hjaelp';

/*
 * Accepttest 2 i SPEC-spilplan.md, trin 3: Dagens session kører fra start til status i jsdom på dansk og engelsk og
 * trækker fra alle fire typer (1000 seeds); Vælg selv trækker kun den valgte type, og Find kilden både 3NT og 4♥/4♠.
 * Svarene gemmes i `spilplan:v1`, og eksport og import bevarer dem.
 *
 * Og accepttest 3 (sessionens del): svarene ændrer ikke, hvilke typer der trækkes. Typerne kommer fra
 * `sessionensTyper(valg, seed)` alene; samme seed giver samme typer, uanset om svarene er rigtige eller forkerte, og
 * uanset hvad der står i bunken. Bunken bestemmer kun, hvilken hånd en plads får (repetition).
 *
 * Grænsefladen står øverst i hjaelp.tsx (lagringen, `sessionensTyper`, `lavTypeOpgave`, rodens data-attributter,
 * talpanelet, farveknapperne og status). Skemaet er forslaget i `src/spilplan/storage.ts` (til Franks godkendelse).
 */

const NU = new Date(2026, 11, 4, 12);
const MORGEN = new Date(2026, 11, 5, 12);

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  window.scrollTo = vi.fn();
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NU);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  setLang('da');
});

const gemt = (): SpSaved => {
  const tekst = localStorage.getItem(SP_STORAGE_KEY);
  expect(tekst, 'spilplan:v1 er skrevet').not.toBeNull();
  const { saved, problems } = readSpSaved(JSON.parse(tekst!));
  expect(problems, 'spilplan:v1 kan læses uden problemer').toEqual([]);
  return saved;
};

/** Starter Dagens session (eller Vælg selv med knappen `vaelg`) på sporets forside og kører den til status. */
async function session(svar: 'rigtigt' | 'forkert', sprog: 'da' | 'en' = 'da', vaelg?: RegExp): Promise<VistOpgave[]> {
  setLang(sprog);
  render(<SpilplanScreen onBack={() => {}} />);
  await screen.findByRole('heading', { name: sporNavn(), level: 1 }, { timeout: 10_000 });
  if (vaelg) klik(vaelg);
  else klik(sprog === 'da' ? 'Start dagens session' : "Start today's session");
  const vist = await koerSession(svar, sprog);
  cleanup();
  return vist;
}

describe('Typerne i sessionerne (accepttest 2 og 3, trin 3)', () => {
  it('Dagens session: fire opgaver med hver type én gang i en rækkefølge fra seedet; over 1000 seeds står alle typer på alle pladser', () => {
    expect(ANTAL_OPGAVER).toBe(4);
    const paaPladsen = [new Set<number>(), new Set<number>(), new Set<number>(), new Set<number>()];
    for (let seed = 1; seed <= 1000; seed++) {
      const t = sessionensTyper('dagens', seed);
      expect([...t].sort(), `seed ${seed}`).toEqual([0, 1, 2, 3]);
      expect(sessionensTyper('dagens', seed), `seed ${seed}: samme seed, samme typer`).toEqual(t);
      t.forEach((x, i) => paaPladsen[i].add(x));
    }
    for (const s of paaPladsen) expect([...s].sort()).toEqual([0, 1, 2, 3]);
  });

  it('Vælg selv: fire opgaver af den valgte type for alle 1000 seeds', () => {
    for (const nr of [0, 1, 2, 3] as OpgaveNr[]) {
      for (let seed = 1; seed <= 1000; seed++) expect(sessionensTyper(nr, seed), `type ${nr}, seed ${seed}`).toEqual([nr, nr, nr, nr]);
    }
  });

  it('opgaverne fra seedet: Find kilden både 3NT og 4♥/4♠ (underskud 1 og mindst én kilde), Én farve både sikre stik og tabere (1000 seeds)', () => {
    const d = data();
    const kilden = new Set<string>();
    const farve = new Set<string>();
    for (let seed = 1; seed <= 1000; seed++) {
      const o3 = lavTypeOpgave(3, seed, d);
      expect([o3.nr, o3.ref.liste], `seed ${seed}`).toEqual([3, 'opgaver']);
      expect(o3.facit.regnskab.underskud, `seed ${seed}`).toBe(1);
      expect(o3.facit.kilder.length, `seed ${seed}`).toBeGreaterThan(0);
      kilden.add(o3.kontrakt === '3NT' ? '3NT' : '4M');
      const o0 = lavTypeOpgave(0, seed, d);
      expect(o0.nr).toBe(0);
      farve.add(`${o0.spoergsmaal}`);
      expect(lavTypeOpgave(1, seed, d).kontrakt).toBe('3NT');
      expect(lavTypeOpgave(2, seed, d).kontrakt).not.toBe('3NT');
      expect(lavTypeOpgave(3, seed, d).ref, `seed ${seed}: samme seed, samme opgave`).toEqual(o3.ref);
    }
    expect([...kilden].sort()).toEqual(['3NT', '4M']);
    expect([...farve].sort()).toEqual(['sikre', 'tabere']);
  }, 60_000);
});

describe('Sessionerne i appen (accepttest 2 og 3, trin 3)', () => {
  it('Dagens session fra start til status på dansk: typerne fra seedet, svarene i spilplan:v1, og kun den nøgle skrives', async () => {
    localStorage.setItem('fordelingstraener:v1', '{"urørt":true}');
    laasSeed(7);
    const vist = await session('rigtigt');
    expect(vist.map((o) => o.type)).toEqual(sessionensTyper('dagens', 7));
    for (const o of vist) expect(o.dom, o.ref).toBe('rigtigt');
    expect(Object.keys(localStorage).sort()).toEqual(['fordelingstraener:v1', SP_STORAGE_KEY].sort());
    expect(localStorage.getItem('fordelingstraener:v1')).toBe('{"urørt":true}');
    const s = gemt();
    expect(s.sessions).toHaveLength(1);
    expect(s.sessions[0]).toMatchObject({ day: '2026-12-04', art: 'dagens', correct: 4, half: 0, total: 4 });
    expect(s.streak.current).toBe(1);
    expect(s.xp).toBeGreaterThan(0);
    expect(s.answers.map((a) => a.type)).toEqual(vist.map((o) => o.type));
    expect(s.answers.every((a) => a.score === 1 && a.day === '2026-12-04')).toBe(true);
  }, 120_000);

  it('Dagens session fra start til status på engelsk', async () => {
    laasSeed(8);
    const vist = await session('forkert', 'en');
    expect(vist.map((o) => o.type)).toEqual(sessionensTyper('dagens', 8));
    for (const o of vist) expect(o.dom, o.ref).toBe('forkert');
    const s = gemt();
    expect(s.sessions).toHaveLength(1);
    expect(s.answers.map((a) => a.score)).toEqual([0, 0, 0, 0]);
  }, 120_000);

  it('Vælg selv trækker kun den valgte type, og Find kilden både 3NT og 4♥/4♠', async () => {
    const typer: Record<string, number> = {};
    for (const [knap, nr] of [[/^Én farve/, 0], [/^Tæl stikkene/, 1], [/^Tæl taberne/, 2], [/^Find kilden/, 3]] as const) {
      const vist = await session('rigtigt', 'da', knap);
      expect(vist.map((o) => o.type), String(knap)).toEqual([nr, nr, nr, nr]);
      for (const o of vist) expect(o.tekst, o.ref).toMatch(/Vælg selv · opgave \d af 4/);
      typer[nr] = vist.length;
    }
    expect(typer).toEqual({ 0: 4, 1: 4, 2: 4, 3: 4 });
    // Find kilden blander kontrakttyperne: efter bogens spil er opgaverne lavTypeOpgave(3, seed), og over flere
    // sessioner står både 3NT og 4♥/4♠.
    const kontrakter = new Set<string>();
    for (let seed = 1; seed <= 40 && kontrakter.size < 2; seed++) {
      localStorage.clear();
      localStorage.setItem(SP_STORAGE_KEY, JSON.stringify({ ...defaultSpSaved(), bogensSpil: [1, 2, 5] }));
      laasSeed(seed);
      for (const o of await session('forkert', 'da', /^Find kilden/)) {
        expect(o.ref, `seed ${o.seed}`).toBe(refTekst(lavTypeOpgave(3, o.seed, data()).ref));
        kontrakter.add(fraRefTekst(o.ref).type);
      }
    }
    expect([...kontrakter].sort()).toEqual(['3NT', '4M']);
  }, 300_000);

  it('svarene ændrer ikke typerne: samme seed med rigtige og forkerte svar, og næste dag med bunken, giver samme typer', async () => {
    laasSeed(11);
    const forkert = await session('forkert');
    const efterForkert = gemt();
    localStorage.clear();
    laasSeed(11);
    const rigtigt = await session('rigtigt');
    expect(rigtigt.map((o) => o.type)).toEqual(forkert.map((o) => o.type));
    expect(rigtigt.map((o) => o.type)).toEqual(sessionensTyper('dagens', 11));
    // Næste dag med bunken fra de forkerte svar og et andet seed: typerne er seedets, og Én farve er repetition af den
    // hånd og farve, der gik galt (bogens spil får ingen post).
    localStorage.setItem(SP_STORAGE_KEY, JSON.stringify(efterForkert));
    const poster = Object.keys(efterForkert.items);
    expect(poster, 'én post: Én farve (bogens spil får ingen)').toHaveLength(1);
    expect(poster[0]).toMatch(/^0:(3NT|4M):\d+:[0-3]$/);
    const enFarve = forkert.find((o) => o.type === 0)!;
    expect(poster[0]).toBe(`0:${fraRefTekst(enFarve.ref).type}:${fraRefTekst(enFarve.ref).indeks}:${enFarve.farve}`);
    vi.setSystemTime(MORGEN);
    laasSeed(12);
    setLang('da');
    render(<SpilplanScreen onBack={() => {}} />);
    await screen.findByRole('heading', { name: 'Spilplan', level: 1 }, { timeout: 10_000 });
    expect(document.body.textContent).toMatch(/1 til repetition/);
    cleanup();
    const igen = await session('rigtigt');
    expect(igen.map((o) => o.type)).toEqual(sessionensTyper('dagens', 12));
    const rep = igen.find((o) => o.type === 0)!;
    expect([rep.ref, rep.farve]).toEqual([enFarve.ref, enFarve.farve]);
  }, 300_000);
});

describe('Svarene i spilplan:v1 overlever eksport og import (accepttest 2, trin 3)', () => {
  it('en eksport efter en session kan importeres med sessionen, svarene, bunken, streak, XP og bogens spil', async () => {
    laasSeed(21);
    await session('forkert');
    const s = gemt();
    expect(s.answers).toHaveLength(4);
    const ind = parseSpImport(JSON.stringify(s));
    expect(ind.ok).toBe(true);
    if (ind.ok) expect(ind.saved).toEqual(s);
    expect(parseSpImport('{"version":1}').ok).toBe(false);
    expect(parseSpImport('ikke json').ok).toBe(false);
    expect(parseSpImport(JSON.stringify({ ...s, version: 2 }))).toMatchObject({ ok: false, error: 'newer' });
  }, 120_000);

  it('data uden ukendte felter læses uændret, og ukendte felter bevares', () => {
    const s = { ...JSON.parse(JSON.stringify(readSpSaved({}).saved)), nytFelt: 1 };
    const { saved } = readSpSaved({ ...s, version: 1 });
    expect((saved as unknown as { nytFelt: number }).nytFelt).toBe(1);
  });
});
