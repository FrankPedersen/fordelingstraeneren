import { describe, expect, it } from 'vitest';
import { laes, raaSti, type Raa } from '../data/hjaelp';
import { alleOpgaver } from './hjaelp';
import { regnskab } from './regnskab';

/*
 * Accepttest 6 i SPEC-spilplan.md, trin 2: realitetstjekket er en rapport, ikke et krav. For hver 3NT-opgave tælles, i
 * hvor mange af de 50 fordelinger dobbeltdummy giver Syd mindst de sikre stik. Testen skriver fordelingen og opgaverne
 * under 50 af 50; session 2b sætter afvigelserne ind i "Tekster og tal til gennemgang" under Afklaret med årsagen (fx
 * blokering eller kast). Den fejler kun, hvis rapporten ikke kan laves.
 */

describe('Realitetstjek (accepttest 6, rapport)', () => {
  it('dobbeltdummy mod de sikre stik i 3NT', { timeout: 60_000 }, () => {
    const raa = laes<Raa>(raaSti('3NT'));
    const opgaver = alleOpgaver().filter((o) => o.ref.type === '3NT');
    const dd = (liste: 'opgaver' | 'faste', i: number) => (liste === 'opgaver' ? raa.opgaver[i] : raa.faste[i]).dd;
    const andele = new Map<number, number>();
    const under: string[] = [];
    for (const o of opgaver) {
      const r = regnskab('3NT', o.nord, o.syd);
      const { fordelinger } = dd(o.ref.liste, o.ref.indeks);
      const mindst = fordelinger.filter((x) => x >= r.iAlt).length;
      andele.set(mindst, (andele.get(mindst) ?? 0) + 1);
      if (mindst < fordelinger.length) under.push(`${o.ref.liste} ${o.ref.indeks}${o.bog ? ` (spil ${o.bog})` : ''}: ${mindst} af ${fordelinger.length} (${r.iAlt} sikre stik, ${o.pbn})`);
    }
    const linjer = [...andele].sort((a, b) => b[0] - a[0]).map(([n, antal]) => `${n} af 50: ${antal} opgaver`);
    console.log(['Realitetstjek: fordelinger med dobbeltdummy ≥ sikre stik', ...linjer, `Under 50 af 50 (${under.length}):`, ...under].join('\n'));
    expect([...andele.values()].reduce((a, b) => a + b, 0)).toBe(opgaver.length);
  });
});
