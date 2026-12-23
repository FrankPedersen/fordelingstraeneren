import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../engine/rng';
import { solveBoard } from '../dds/dds';
import { ddsNode } from '../dds/node';
import type { DataFil } from '../model/datasaet';
import { bland, kravStik, lovlige, nyttSpil, spilHele, spilKort, stikVinder, tur, trumfFra, type Loeser, type Stilling } from './spil';
import { bydeform } from '../../sprog/bydeform';
import { fund } from '../../sprog/fagord';
import type { Tekst } from '../model/forklaring';
import { FORBEHOLD, kortLinje, kortTekst, slutTekst } from './tekster';

/**
 * Accepttest 2 (modellen) i SPEC-spilplan-v2.md, trin 2: spillets regler, DDS-modspillet og "hvad kostede kortet?".
 * Kernen er en uafhængig invariant: spiller Øst–Vest DDS-bedste, er summen af, hvad Nords og Syds kort koster, præcis
 * forskellen mellem opgavens dd.faktisk og stikkene, Nord–Syd tog (hvert modspilskort bevarer værdien).
 */

const fil = (n: string) => JSON.parse(readFileSync(new URL(`../content/${n}.json`, import.meta.url), 'utf8')) as DataFil;

async function loeser(): Promise<Loeser> {
  const dds = await ddsNode();
  return async (sp) => solveBoard(dds, sp);
}

describe('reglerne', () => {
  it('stikkets vinder: trumf slår, ellers højeste i den udspillede farve', () => {
    expect(stikVinder(['S2', 'SA', 'S5', 'SK'], 'W', 'NT')).toBe('N');
    expect(stikVinder(['S2', 'H3', 'S5', 'H4'], 'N', 'H')).toBe('W');
    expect(stikVinder(['S2', 'D9', 'S5', 'C4'], 'E', 'NT')).toBe('W');
    expect(kravStik('3NT')).toBe(9);
    expect(kravStik('4S')).toBe(10);
    expect(trumfFra('4H')).toBe('H');
    expect(trumfFra('3NT')).toBe('NT');
  });

  it('bekendt farve kræves', () => {
    let s = nyttSpil('N:Q6.432.Q986.AK92 AT74.K7.KJT74.76 KJ8.AJ86.A52.QJT 9532.QT95.3.8543', 'NT');
    expect(tur(s)).toBe('W');
    s = spilKort(s, 'S9');
    expect(tur(s)).toBe('N');
    expect(lovlige(s).sort()).toEqual(['S6', 'SQ']);
    s = spilKort(s, 'S6');
    s = spilKort(s, 'SA'); // Øst
    expect(tur(s)).toBe('S');
    s = spilKort(s, 'SJ');
    expect(s.ew).toBe(1);
    expect(s.udspiller).toBe('E');
    expect(() => spilKort(s, 'SQ')).toThrow('lovligt');
  });

  it('en blanding bevarer kortene og antallene og overholder en kendt renonce', () => {
    let s: Stilling = nyttSpil('N:Q6.432.Q986.AK92 AT74.K7.KJT74.76 KJ8.AJ86.A52.QJT 9532.QT95.3.8543', 'H');
    // Stik 1: Øst tager ♠E. Stik 2: Øst tager ♦K. Stik 3: Øst spiller ♦B, og Vest, der ikke har flere ruder, trumfer.
    for (const k of ['S9', 'S6', 'SA', 'SJ', 'DK', 'D2', 'D3', 'DQ', 'DJ', 'D5', 'H5', 'D6']) s = spilKort(s, k);
    expect(s.renonce.W).toEqual(['D']);
    expect(s.udspiller).toBe('W');
    for (let seed = 1; seed <= 20; seed++) {
      const b = bland(s, mulberry32(seed));
      expect(b.haender.E).toHaveLength(s.haender.E.length);
      expect([...b.haender.E, ...b.haender.W].sort()).toEqual([...s.haender.E, ...s.haender.W].sort());
      expect(b.haender.W.some((k) => k[0] === 'D')).toBe(false);
      expect(b.haender.N).toEqual(s.haender.N);
    }
  });
});

describe('hvad kostede kortet?', () => {
  it('summen af det, Nords og Syds kort koster, er dd.faktisk minus stikkene (spiller, der vælger tilfældigt)', async () => {
    const l = await loeser();
    const f = fil('3NT');
    for (const [i, o] of [f.opgaver[0], f.opgaver[40], f.opgaver[80]].entries()) {
      const rng = mulberry32(100 + i);
      const r = await spilHele(o.pbn, o.kontrakt, l, (s) => {
        const lov = lovlige(s);
        return lov[rng.int(lov.length)];
      }, 7 + i, { fordelinger: 2 });
      expect(r.tabteStik, `${o.kontrakt} seed ${o.seed}`).toBe(o.dd.faktisk - r.ns);
      expect(r.bedoemmelser.length).toBeGreaterThanOrEqual(24);
    }
  }, 600_000);

  it('en spiller, der altid vælger DDS-bedste, taber intet og tager dd.faktisk stik (3NT og 4M)', async () => {
    const l = await loeser();
    for (const type of ['3NT', '4M']) {
      const o = fil(type).opgaver[3];
      const r = await spilHele(o.pbn, o.kontrakt, l, async (s) => {
        const v = await l({ pbn: pbnAf(s), trumf: s.trumf, udspiller: s.udspiller, stik: s.stik });
        const top = Math.max(...v.map((x) => x.stik));
        return v.find((x) => x.stik === top)!.kort;
      }, 3, { fordelinger: 2 });
      expect(r.tabteStik).toBe(0);
      expect(r.ns).toBe(o.dd.faktisk);
      expect(r.reelle).toBe(0);
    }
  }, 600_000);

  it('samme seed giver samme spil', async () => {
    const l = await loeser();
    const o = fil('3NT').opgaver[5];
    const spil = () => spilHele(o.pbn, o.kontrakt, l, (s) => lovlige(s)[0], 42, { fordelinger: 2 });
    expect(await spil()).toEqual(await spil());
  }, 300_000);

  it('et kort, der kun er dårligt med åbne kort, er "aabne"; en klar fejl er "reel"', async () => {
    const l = await loeser();
    // Kendt knibning: ♠ E B 3 / D 10 5 med resten uvæsentligt. Nord–Syd spiller 3NT; hvert spillet kort bedømmes.
    const rng = mulberry32(9);
    const o = fil('3NT').opgaver[11];
    const r = await spilHele(o.pbn, o.kontrakt, l, (s) => {
      const lov = lovlige(s);
      return lov[rng.int(lov.length)];
    }, 5, { fordelinger: 6 });
    const arter = new Set(r.bedoemmelser.map((b) => b.art));
    expect([...arter].every((a) => ['tvunget', 'ok', 'aabne', 'reel'].includes(a))).toBe(true);
    for (const b of r.bedoemmelser) {
      if (b.art === 'ok' || b.art === 'tvunget') expect(b.kostede).toBe(0);
      else expect(b.kostede).toBeGreaterThan(0);
    }
  }, 600_000);
});

/** Samme kontrol som Spilplans sprogtest (model/sprog.test.ts): tom tekst, husets ord, bydeform og dansk på engelsk. */
function tjek(hvor: string, t: Tekst): string[] {
  const fejl: string[] = [];
  if (!t.da.trim() || !t.en.trim()) fejl.push(`${hvor}: tom tekst`);
  fejl.push(...fund(t.da).map((f) => `${hvor}: "${f.word}" (husets ord: ${f.house}) i "${t.da}"`));
  fejl.push(...bydeform(t.da).map((b) => `${hvor}: bydeform "${b}" i "${t.da}"`));
  const m = t.en.match(/[æøåÆØÅ]|\b(og|af|til|med|ikke|eller|kort|stik|kontrakten)\b/i);
  if (m) fejl.push(`${hvor}: dansk "${m[0]}" i "${t.en}"`);
  return fejl;
}

describe('teksterne', () => {
  it('kortene skrives med farvetegn, og linjerne er fyldt ud på begge sprog', () => {
    expect(kortTekst('ST')).toBe('♠10');
    const b = { kort: 'HK', spiller: 'S' as const, art: 'aabne' as const, kostede: 1, bedste: 'H2' };
    const t = kortLinje(b);
    expect(t.da).toContain('åbne kort');
    expect(t.en).toContain('all cards open');
    expect(slutTekst(8, 9, 1, 0).da).toContain('går ned');
    expect(FORBEHOLD.da.length).toBeGreaterThan(20);
  });

  it('sprogtesten: husets ord, beskrivende form og ingen dansk på engelsk i linjerne, slutregnskabet og forbeholdet', () => {
    const fejl: string[] = [];
    for (const art of ['tvunget', 'ok', 'reel', 'aabne'] as const) {
      for (const kostede of [0, 1, 2]) {
        fejl.push(...tjek(art, kortLinje({ kort: 'HT', spiller: 'S', art, kostede, bedste: 'S3' })));
      }
    }
    for (const [ns, krav, tabte, reelle] of [[9, 9, 0, 0], [8, 9, 1, 1], [7, 10, 3, 2]]) fejl.push(...tjek(`slut ${ns}`, slutTekst(ns, krav, tabte, reelle)));
    fejl.push(...tjek('forbehold', FORBEHOLD));
    expect(fejl).toEqual([]);
  });
});

import { pbnFra } from './spil';
const pbnAf = (s: Stilling) => pbnFra(s.haender);
