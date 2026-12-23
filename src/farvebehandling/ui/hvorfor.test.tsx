// SPEC-farvebehandling-hvorfor.md, accepttest: de godkendte eksempler og alle kombinationer i banken.
import { writeFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../../i18n';
import { bandFields, linesForGoal } from '../analysis';
import { bankItem, TEST_BANK } from '../testBank';
import { whyText } from './hvorfor';
import { Sandsynlighedsbånd } from './Sandsynlighedsbånd';

const why = (id: string, goal: number) => {
  const item = bankItem(id);
  const lines = linesForGoal(item, goal);
  return whyText(lines, bandFields(item, lines).filter((f) => f.probability > 0));
};

afterEach(() => setLang('da'));

describe('forklaringen af den bedste linje', () => {
  it('siger, hvornår linjerne vinder, når den ene dækker den anden', () => {
    expect(why('432-AQ65', 2)).toBe(
      'Linje A er 41,5 procentpoint bedre end linje D. Den vinder, når Øst har kongen, eller når Vest har kongen højst tredje. Linje D vinder kun ved 3-3.',
    );
  });

  it('nævner begge linjers egne sidninger, når begge har nogen', () => {
    expect(why('Q932-AKT4', 4)).toContain('Linje A vinder, men ikke linje C, når Vest har knægten mindst fjerde (13,3 %).');
    expect(why('Q932-AKT4', 4)).toContain('Linje C vinder, men ikke linje A, når Øst har knægten fjerde (11,3 %).');
  });

  it('viser de største sidninger, når ingen kort sætning passer', () => {
    expect(why('J32-A987', 2)).toContain('mest når Vest har K D tredje (5,3 %), K D fjerde (4,8 %) eller to små (4,8 %).');
    expect(why('J32-A987', 2)).toContain('når Vest har K, D og 10 (11,0 %).');
  });

  it('forklarer ikke med sidninger, når en linje kræver blandet spil', () => {
    expect(why('J2-AK9543', 6)).toBe(
      'Linje A er 1,7 procentpoint bedre end linje B. Chancen for linje A kræver blandet spil, så sidningerne kan ikke forklare forskellen.',
    );
  });

  it('noterer ved søjlerne, at en blandet linje kun vises med én spillemåde', () => {
    const item = bankItem('J2-AK9543');
    const lines = linesForGoal(item, 6);
    const fields = bandFields(item, lines).filter((f) => f.probability > 0);
    const html = renderToStaticMarkup(<Sandsynlighedsbånd lines={lines} fields={fields} selected={null} onSelect={() => {}} />);
    expect(html).toContain('Linje A kræver blandet spil. Søjlerne og sidningstabellen viser kun én af spillemåderne');
  });

  it('siger "næsten lige gode", når tallene ikke er ens, og sætter komma før "når"', () => {
    expect(why('A2-QT9', 2)).toContain('er næsten lige gode (52,5 %, 52,5 %, 52,3 % og 52,3 %).');
    expect(why('J32-K54', 2)).toContain('Kun linje A vinder, når Øst har E D anden');
  });

  it('er på engelsk, når sproget er engelsk', () => {
    setLang('en');
    expect(why('432-AQ65', 2)).toBe(
      'Line A is 41.5 percentage points better than line D. It wins when East has the king, or when West has the king at most third. Line D wins only on a 3-3 split.',
    );
  });

  it('har en tekst for alle mål i banken, på begge sprog', () => {
    const rows = new Map<string, Record<string, unknown>>();
    for (const lang of ['da', 'en'] as const) {
      setLang(lang);
      for (const item of TEST_BANK) {
        for (const goal of item.combination.goals) {
          const lines = linesForGoal(item, goal);
          if (lines.length < 2) continue;
          const text = whyText(lines, bandFields(item, lines).filter((f) => f.probability > 0));
          expect(text, `${item.combination.id} ${goal}`).toBeTruthy();
          expect(text, `${item.combination.id} ${goal}`).not.toMatch(/undefined|NaN|\(\)/);
          const key = `${item.combination.id} ${goal}`;
          rows.set(key, { ...rows.get(key), id: item.combination.id, goal, rank: item.rank, [lang]: text });
        }
      }
    }
    // Til scripts/tjek-hvorfor.py, der tolker hver sætning og holder den op mod sidningerne.
    if (process.env.HVORFOR_DUMP) writeFileSync(process.env.HVORFOR_DUMP, JSON.stringify([...rows.values()]));
  }, 120_000);
});
