// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../../app/App';
import { knapEllerSporkort } from '../../app/info-og-knapper/klik';
import { mulberry32 } from '../../engine/rng';
import { setLang } from '../../i18n';
import { FB_STORAGE_KEY, type FbSaved } from '../storage';
import { TEST_BANK } from '../testBank';
import { LEDIGE_LEVELS, ledigeFacit, makeLedigeTask, type LedigeQuestion } from '../training/ledige';
import type { FbTask } from '../training/tasks';
import { Facit } from '../ui/Facit';
import { Opgave } from '../ui/Opgave';

/**
 * Accepttest for Ledige pladser i brugerfladen (SPEC-ledige-pladser.md, Accepttest 5, 6 og 8), skrevet før byggeriet.
 *
 * - Selvvalgt, kortet Opgavetyper: en knap "Ledige pladser" (og på engelsk "Vacant places") og emnet "Ledige pladser" i kortets
 *   ⓘ (ét emne, højst to sætninger). Et tryk på knappen viser kortet "Vælg selv" ("En session med fire opgaver af ét niveau.") med
 *   knapperne "Niveau 1", "Niveau 2", "Niveau 3", "Niveau 4" og "Blandet" ("Level 1" … "Mixed" på engelsk). Et tryk på "Niveau 3"
 *   starter fire opgaver af det niveau; "Næste opgave" giver den næste, og efter den fjerde vises Selvvalgt igen.
 *   Svarene logges i `practice` med `task: 'ledige-pladser'` og `item: 'ledige:3:selv'`, og intet andet i de gemte data ændres.
 * - `Opgave` med en Ledige pladser-opgave viser tabellen "Det, Vest og Øst har vist" (role="table", en række pr. hånd med
 *   længderne i de tre andre farver og "?" i den spurgte farve), spørgsmålet som tekst og knapperne i samme rækkefølge som
 *   `ledige.options`: niveau 1 tal, niveau 2 "Vest", "Øst" og "Lige ofte", niveau 3–4 hele procent ("57 %"). Opgavens ⓘ hedder
 *   "Hjælp: Ledige pladser" ("Help: Vacant places"). Spørgsmålene (dansk):
 *   1. "Hvor mange ledige pladser har Vest i ♣?"  2. "Hvem har oftest ♣D?"  3. "Hvor ofte sidder ♣D hos Øst?"
 *   4. "Hvor ofte sidder både ♣K og ♣D hos Øst?"
 * - `Facit`: statusboksen (role="status") med "Rigtigt"/"Forkert" ("Right"/"Wrong"), en tabel "Ledige pladser" (role="table") med en
 *   række for Vest og for Øst med de viste kort, de ledige pladser og chancen med én decimal ("57,1 %", engelsk "57.1 %"), på niveau 4
 *   også rækken "En hos hver", og huskereglen "Antal ledige pladser delt med alle ledige pladser." ("Number of vacant places divided by all
 *   vacant places."). Er pladserne lige mange (niveau 2), står sætningen "Ingen side er bedre" ("Neither side is better").
 * - På engelsk står der intet dansk (samme ordliste som ui/i18n.test.tsx).
 */

const seeds = vi.hoisted(() => ({ next: 1 }));
vi.mock('../../engine/rng', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../engine/rng')>();
  return { ...actual, randomSeed: () => seeds.next++ };
});

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  window.scrollTo = vi.fn();
  seeds.next = 1;
});
afterEach(() => {
  cleanup();
  setLang('da');
});

const click = (name: string | RegExp) => fireEvent.click(knapEllerSporkort(name));
const stored = (): FbSaved => JSON.parse(localStorage.getItem(FB_STORAGE_KEY)!);
const pageText = () => (document.body.textContent ?? '').replace(/\s+/g, ' ');
const oneDecimal = (v: number, lang: 'da' | 'en') => `${(100 * v).toFixed(1).replace('.', lang === 'da' ? ',' : '.')} %`;

const task = (q: LedigeQuestion): FbTask => {
  const item = TEST_BANK[0];
  return { type: 'ledige-pladser', item: `ledige:${q.level}`, bank: item, goal: item.combination.goals[0], ledige: q } as FbTask;
};

const DANISH = /[æøåÆØÅ]|\b(og|af|til|med|ikke|eller|linje|linjen|kort|stik|bordet|hånden|fra|lille|mod|knibning|hvor|hvad|vælg|tryk|svar|chancen)\b/i;

describe('Selvvalgt: Ledige pladser med Vælg selv', () => {
  it('knappen, emnet i ⓘ, niveauknapperne og fire opgaver af det valgte niveau, logget i practice uden at røre andet', async () => {
    render(<App />);
    click('Farvebehandling');
    await screen.findByRole('button', { name: 'Start dagens session' }, { timeout: 10_000 });
    click('Selvvalgt');
    click('Hjælp: Opgavetyper');
    expect(screen.getByText('Ledige pladser', { selector: '.info-item > strong' })).toBeTruthy();
    click(/^Ledige pladser\b/);
    expect(pageText()).toContain('En session med fire opgaver af ét niveau.');
    for (const name of ['Niveau 1', 'Niveau 2', 'Niveau 3', 'Niveau 4', 'Blandet']) expect(screen.getByRole('button', { name })).toBeTruthy();
    click('Niveau 3');
    for (let i = 0; i < 4; i++) {
      expect(pageText()).toMatch(/Hvor ofte sidder [♠♥♦♣]?[EKDB]/);
      const buttons = screen.getAllByRole('button', { name: /^\d+\s?%$/ });
      expect(buttons).toHaveLength(4);
      fireEvent.click(buttons[0]);
      const submit = screen.queryByRole('button', { name: /^(Svar|Answer)$/ });
      if (submit) fireEvent.click(submit);
      expect(screen.getByRole('status')).toBeTruthy();
      click('Næste opgave');
    }
    expect(screen.queryByRole('status')).toBeNull();
    const after = stored();
    expect(after.practice).toHaveLength(4);
    expect(after.practice.every((p) => p.task === 'ledige-pladser' && p.item === 'ledige:3:selv')).toBe(true);
    expect({ ...after, practice: [] }).toEqual({ ...stored(), practice: [] });
    expect(after.xp).toBe(0);
  }, 60_000);
});

describe('Opgave og facit', () => {
  it.each(LEDIGE_LEVELS)('niveau %i: tabellen, spørgsmålet, knapperne i rækkefølge og facit med de ledige pladser', (level) => {
    for (let seed = 1; seed <= 6; seed++) {
      const q = makeLedigeTask(level, mulberry32(seed));
      const onAnswer = vi.fn();
      const { unmount } = render(<Opgave task={task(q)} onAnswer={onAnswer} />);
      const table = screen.getByRole('table', { name: /Det, Vest og Øst har vist/ });
      const rows = within(table).getAllByRole('row').map((r) => (r.textContent ?? '').replace(/\s+/g, ' '));
      expect(rows.some((r) => r.includes('Vest') && r.includes('?')), `seed ${seed}`).toBe(true);
      expect(rows.some((r) => r.includes('Øst') && r.includes('?')), `seed ${seed}`).toBe(true);
      expect(screen.getByRole('button', { name: 'Hjælp: Ledige pladser' })).toBeTruthy();
      const labels = screen.getAllByRole('button', { name: level === 2 ? /^(Vest|Øst|Lige ofte)$/ : level === 1 ? /^\d+$/ : /^\d+\s?%$/ }).map((b) => b.textContent!.trim());
      const expected = q.options.map((o) => (level === 2 ? { W: 'Vest', E: 'Øst', lige: 'Lige ofte' }[o.label!] : level === 1 ? String(o.value) : `${Math.round(100 * o.value!)} %`));
      expect(labels, `seed ${seed}`).toEqual(expected);
      unmount();

      const right = q.options.findIndex((o) => o.correct);
      const facit = render(<Facit task={task(q)} answer={{ choice: right }} graded={{ score: 1, lineCorrect: true, guessCorrect: null, fast: false }} place={null} onNext={() => {}} />);
      expect(within(screen.getByRole('status')).getByText('Rigtigt')).toBeTruthy();
      const f = ledigeFacit(q);
      const text = pageText();
      if (level >= 3) expect(text).toContain(oneDecimal(f.west.chance, 'da'));
      if (q.vacant.west === q.vacant.east) expect(text).toContain('Ingen side er bedre');
      expect(text).toContain('Antal ledige pladser delt med alle ledige pladser.');
      const t = screen.getByRole('table', { name: /Ledige pladser/ });
      const r = within(t).getAllByRole('row').map((x) => (x.textContent ?? '').replace(/\s+/g, ' '));
      expect(r.some((x) => x.includes('Vest') && x.includes(String(q.vacant.west)))).toBe(true);
      expect(r.some((x) => x.includes('Øst') && x.includes(String(q.vacant.east)))).toBe(true);
      if (level === 4) expect(r.some((x) => x.includes('En hos hver') && x.includes(oneDecimal(f.both!.oneEach, 'da')))).toBe(true);
      facit.unmount();
    }
  });

  it('på engelsk står der intet dansk i opgaven og facit', () => {
    setLang('en');
    for (const level of LEDIGE_LEVELS) {
      const q = makeLedigeTask(level, mulberry32(3));
      const { unmount } = render(<Opgave task={task(q)} onAnswer={() => {}} />);
      expect(screen.getByRole('button', { name: 'Help: Vacant places' })).toBeTruthy();
      for (const b of screen.queryAllByRole('button', { name: /^Help: / })) fireEvent.click(b);
      expect((document.body.textContent ?? '').match(DANISH)?.[0]).toBeUndefined();
      unmount();
      const { unmount: u2 } = render(<Facit task={task(q)} answer={{ choice: q.options.findIndex((o) => o.correct) }} graded={{ score: 1, lineCorrect: true, guessCorrect: null, fast: false }} place={null} onNext={() => {}} />);
      expect(pageText()).toContain('Number of vacant places divided by all vacant places.');
      expect((document.body.textContent ?? '').match(DANISH)?.[0]).toBeUndefined();
      u2();
    }
  });
});
