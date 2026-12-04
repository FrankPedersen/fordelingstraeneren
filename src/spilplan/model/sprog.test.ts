import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { bydeform } from '../../sprog/bydeform';
import { ROOT } from '../../sprog/danskTekst';
import { fund } from '../../sprog/fagord';
import { bedoem } from './dom';
import { kildeTekst, type Tekst } from './forklaring';
import { datasaet } from './hjaelp';
import { lavOpgave, NIVEAUER } from './opgaver';

/*
 * Accepttest 8 i SPEC-spilplan.md, trin 2: fagordstesten, bydeformstesten og sprogtjekket er grønne, og "Tekster og tal
 * til gennemgang" står under Afklaret. Fagords- og bydeformstestene for hele appen (src/sprog/) læser også modellens
 * kildekode; her prøves de tekster, modellen sætter sammen: spørgsmålene, facits forklaring, kilderne og dommene, på
 * alle niveauer. Engelsk må ikke have danske ord (som Modspils sprogtest), og ingen tekst må være tom. Sprogtjekket
 * (hunspell) køres med hånden: `node scripts/sprogtjek.ts`.
 */

const DANSK =
  /[æøåÆØÅ]|\b(og|af|til|med|ikke|eller|kort|bordet|hånden|ingen|hvor|hvad|stik|sikre|tabere|kilde|kilden|kilder|farve|farven|farver|sans|underskud|underskuddet|etablering|kipning|trumfning|trumfhånden|spar|hjerter|ruder|klør|rigtigt|halvt|forkert|fordelinger|chance|chancen|mangler|kræver|råd)\b|[♠♥♦♣]\s*[EDB](?![a-z])/i;

/** Fejlene i en tekst: tom, husets ord og bydeform på dansk, dansk på engelsk. */
export function tjek(hvor: string, t: Tekst): string[] {
  const fejl: string[] = [];
  if (!t.da?.trim() || !t.en?.trim()) fejl.push(`${hvor}: tom tekst`);
  fejl.push(...fund(t.da).map((f) => `${hvor}: "${f.word}" (husets ord: ${f.house}) i "${t.da}"`));
  fejl.push(...bydeform(t.da).map((b) => `${hvor}: bydeform "${b}" i "${t.da}"`));
  const m = t.en.match(DANSK);
  if (m) fejl.push(`${hvor}: dansk "${m[0]}" i "${t.en}"`);
  return fejl;
}

describe('Sproget (accepttest 8)', () => {
  it('spørgsmålene, facit, kilderne og dommene på alle niveauer', { timeout: 120_000 }, () => {
    const data = datasaet();
    const fejl: string[] = [];
    for (const n of NIVEAUER) {
      for (let seed = 1; seed <= 60; seed++) {
        const o = lavOpgave(n, seed, data);
        const hvor = `niveau ${n}, seed ${seed}`;
        fejl.push(...tjek(`${hvor}, spørgsmålet`, o.tekst));
        o.facit.forklaring.forEach((t, i) => fejl.push(...tjek(`${hvor}, facit ${i + 1}`, t)));
        for (const k of o.facit.kilder) fejl.push(...tjek(`${hvor}, kilden i ${'♠♥♦♣'[k.farve]}`, kildeTekst(k, o.facit.regnskab)));
        const svar = o.nr === 3 ? [{ farver: o.svar as number[] }, { farver: [] }, { farver: (o.svar as number[]).slice(1) }] : [{ tal: o.svar as number }, { tal: (o.svar as number) + 1 }];
        for (const s of svar) fejl.push(...tjek(`${hvor}, dommen ${JSON.stringify(s)}`, bedoem(o, s).tekst));
      }
    }
    expect(fejl.slice(0, 20)).toEqual([]);
  });

  it('"Tekster og tal til gennemgang" står under Afklaret i specen', () => {
    const spec = readFileSync(`${ROOT}docs/specs/SPEC-spilplan.md`, 'utf8');
    const afklaret = spec.slice(spec.indexOf('## Afklaret'));
    expect(spec.includes('## Afklaret')).toBe(true);
    expect(afklaret).toMatch(/^#+ .*Tekster og tal til gennemgang/m);
  });

  it('testen kan se forskel: dansk på engelsk, husets "Ikke"-ord og bydeform', () => {
    expect(tjek('ok', { da: 'Du har 8 sikre stik og skal bruge 9.', en: 'You have 8 sure tricks and need 9.' })).toEqual([]);
    expect(tjek('engelsk', { da: 'Kilden er ♣.', en: 'The source is ♣D.' })).toHaveLength(1);
    expect(tjek('engelsk', { da: 'Kilden er ♣.', en: '♣ gives 2 stik.' })).toHaveLength(1);
    expect(tjek('husets ord', { da: 'Spilføreren tager et snit mod kongen.', en: 'Declarer takes a finesse.' }).length).toBeGreaterThan(0);
    expect(tjek('bydeform', { da: 'Tæl de sikre stik.', en: 'The sure tricks are counted.' }).length).toBeGreaterThan(0);
    expect(tjek('tom', { da: '', en: 'x' })).toHaveLength(1);
  });
});
