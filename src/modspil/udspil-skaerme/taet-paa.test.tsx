// @vitest-environment jsdom
/*
 * "Tæt på" (docs/specs/SPEC-analysetrin-og-taet-paa.md): grænserne 0,2 stik og 5 procentpoint, slem holdt udenfor, og
 * skærmens ordlyd. Dommen (rigtigt/forkert) er uændret.
 */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { setLang } from '../../i18n';
import { bedoemUdspil, hentDatasaet, lavFindUdspil, pulje, type Datasaet, type FindUdspilOpgave } from '../model/findUdspil';
import { profil } from '../model/metoder';
import { erTaetPaa } from '../model/udspilPris';
import { FindUdspil } from '../ui/FindUdspil';

let data: Datasaet;
beforeAll(async () => {
  data = await hentDatasaet();
});
afterEach(() => {
  cleanup();
  setLang('da');
});

/** En opgave på niveau 2 med to farver, hvor den bedste og den valgte har de givne tal (af 100 fordelinger). */
function opgave(middel: number, saet: number): FindUdspilOpgave {
  const o = lavFindUdspil(2, 1, profil('standard'), data);
  const [a, b] = o.facit.tabel;
  const tabel = [
    { ...a, middel: 3, saet: 30 },
    { ...b, middel, saet },
  ];
  return { ...o, facit: { ...o.facit, tabel, farver: [a.farve], kort: a.kort } };
}
const forkert = (o: FindUdspilOpgave) => ({ farve: o.facit.tabel[1].farve });

describe('erTaetPaa', () => {
  it.each([
    [2.81, 30, true],
    [2.8, 30, false],
    [2.85, 25, true],
    [2.85, 24, false],
    [2.85, 40, true],
  ])('%f stik og %i sætninger: %s', (middel, saet, svar) => {
    const o = opgave(middel, saet);
    expect(erTaetPaa(o, forkert(o))).toBe(svar);
  });

  it('er falsk ved et rigtigt svar og i slem', () => {
    const o = opgave(2.9, 30);
    expect(erTaetPaa(o, { farve: o.facit.tabel[0].farve })).toBe(false);
    expect(erTaetPaa({ ...o, facit: { ...o.facit, slem: true } }, forkert(o))).toBe(false);
  });

  it('findes ikke i datasættets klare opgaver (niveau 1–3)', () => {
    for (const niveau of [1, 2] as const) {
      for (let seed = 1; seed < 300; seed++) {
        const o = lavFindUdspil(niveau, seed, profil('standard'), data);
        for (const r of o.facit.tabel) expect(erTaetPaa(o, { farve: r.farve })).toBe(false);
      }
    }
    expect(pulje(2, profil('standard'), data).length).toBeGreaterThan(0);
  });
});

describe('skærmen', () => {
  const vis = (o: FindUdspilOpgave) =>
    render(<FindUdspil opgave={o} nummer={1} antal={4} svar={forkert(o)} onSvar={() => {}} onNaeste={() => {}} onIndstillinger={() => {}} />);

  it('siger "Tæt på", og at svaret ikke tæller', () => {
    const o = opgave(2.9, 30);
    expect(bedoemUdspil(o, forkert(o)).rigtig).toBe(false);
    const { container } = vis(o);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toMatch(/^Tæt på: /);
    expect(container.textContent).toContain('Tæller ikke som rigtigt.');
    expect(container.textContent).toContain('dit svar · tæt på');
    expect(container.textContent).toContain('Dit udspil taber kun lidt');
  });

  it('siger stadig "Forkert" uden for grænsen', () => {
    const { container } = vis(opgave(2.5, 30));
    expect(screen.getByRole('heading', { level: 2 }).textContent).toMatch(/^Forkert: /);
    expect(container.textContent).not.toContain('Tæller ikke');
    expect(container.querySelector('[data-taet]')).toBeNull();
  });

  it('på engelsk', () => {
    setLang('en');
    vis(opgave(2.9, 30));
    expect(screen.getByRole('heading', { level: 2 }).textContent).toMatch(/^Close: /);
  });
});
