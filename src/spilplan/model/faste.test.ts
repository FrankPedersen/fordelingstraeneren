import { describe, expect, it } from 'vitest';
import type { Card } from '../../domain/cards';
import { valoerer } from '../data/hjaelp';
import { regnFarve } from './chancer';
import { sikreStik, tabere, type Haand } from './farve';
import type { FarveFacit } from './farver';
import { kildeTekst } from './forklaring';
import { bogHaand, bogValoerer, loeser, noegle, typeEfterReglen } from './hjaelp';
import { farveKilde, kilder } from './kilder';
import { regnskab, type RegnskabFarve } from './regnskab';

/*
 * Accepttest 2 i SPEC-spilplan.md, trin 2: specens faste farver (version 3; K D x / x x er rettet til 2 tabere).
 *
 * Sikre stik (Nord / Syd): E K D x x / x x x = 3; E D 5 / K 4 3 = 3; E K x x x x x / x x x x = 7 (de to manglende kort
 * er små). Tabere (trumfhånden / den anden hånd, som ♥ og ♣ i bogens spil 2, hvor trumfhånden er Syd): 7 3 / K 8 5 4 = 2;
 * E 8 2 / 6 4 = 2; E K B 9 5 / D 8 3 = 0; E K x x x / x x x = 1; K D x / x x = 2 (esset kan tage en honnør, og det
 * tredje kort taber til knægten); E D x / x x = 2. x er de laveste kort.
 *
 * Kilderne: E K D x x / x x i 3NT har +1 og +2 med løserens chancer (regnet direkte; 0,1 s i session 2a). En 4M-hånd med
 * Nord som trumfhånd har trumfningen i Syd. To sidefarver med plads til i alt tre trumfninger og to trumf i den korte
 * trumfhånd giver højst to.
 */

describe('Sikre stik (accepttest 2)', () => {
  it.each([
    ['E K D 3 2', '6 5 4', 3],
    ['E D 5', 'K 4 3', 3],
    ['E K 9 7 6 5 4', 'D B 10 8', 7],
  ] as const)('%s / %s = %i', (n, s, svar) => {
    expect(sikreStik(bogValoerer(n), bogValoerer(s))).toBe(svar);
  });
});

describe('Tabere set fra trumfhånden (accepttest 2)', () => {
  it.each([
    ['7 3', 'K 8 5 4', 2],
    ['E 8 2', '6 4', 2],
    ['E K B 9 5', 'D 8 3', 0],
    ['E K 6 5 4', '7 3 2', 1],
    ['K D 2', '4 3', 2],
    ['E D 2', '4 3', 2],
    // Bordets lange farve dækker ikke trumfhåndens to første kort.
    ['7 3', 'D 8 6 5 4 2', 2],
  ] as const)('%s / %s = %i', (trumfhaand, anden, svar) => {
    // Trumfhånden er Syd og den anden hånd Nord, som i bogens spil 2; tallet er det samme med Nord som trumfhånd.
    expect(tabere(bogValoerer(anden), bogValoerer(trumfhaand), 'S')).toBe(svar);
    expect(tabere(bogValoerer(trumfhaand), bogValoerer(anden), 'N')).toBe(svar);
  });
});

describe('Kilderne (accepttest 2)', () => {
  it('E K D x x / x x i 3NT har +1 og +2 med løserens chancer', { timeout: 30_000 }, () => {
    const nord = [14, 13, 12, 5, 4];
    const syd = [3, 2];
    const sikre = sikreStik(nord, syd);
    const f = regnFarve({ nord, syd, baser: [sikre] });
    const k = farveKilde(f, sikre, 0);
    expect(k?.chancer.map((c) => c.ekstra)).toEqual([1, 2]);
    for (const c of k!.chancer) {
      const tal = loeser(nord, syd, sikre + c.ekstra);
      expect([c.stik, c.taeller, c.naevner, c.chance]).toEqual([sikre + c.ekstra, tal.taeller, tal.naevner, tal.chance]);
      expect(typeEfterReglen(f.dele, tal.vinder)).toBe(k!.type);
    }
    expect(k!.type).toBe('etablering');
  });

  // Trumfhånden: ♠ E K D B 3 2, ♥ E 6 5, ♦ E 6, ♣ E K. Den korte trumfhånd: ♠ 5 4, ♥ –, ♦ 2, ♣ D B 10 9 8 7 6 5 4 3.
  // ♥: tre runder, den korte hånd har ingen: tabere 2, plads til 2 trumfninger. ♦: to runder, den korte hånd har ét
  // kort: tabere 1, plads til 1. I alt plads til tre, men den korte trumfhånd har kun to trumf.
  const LANG = ['E K D B 3 2', 'E 6 5', 'E 6', 'E K'];
  const KORT = ['5 4', '-', '2', 'D B 10 9 8 7 6 5 4 3'];

  /** Kilderne med farverne regnet af scriptets regning (alle sidefarver her er små). */
  function kilderFor(nord: Card[], syd: Card[]) {
    const r = regnskab('4S', nord, syd);
    const facit = new Map<string, FarveFacit>();
    for (let f = 0; f < 4; f++) {
      const n = valoerer(nord, f);
      const s = valoerer(syd, f);
      facit.set(noegle(n, s), regnFarve({ nord: n, syd: s, baser: [r.basis[f]] }));
    }
    return { r: r as RegnskabFarve, k: kilder(r, nord, syd, (n, s) => facit.get(noegle(n, s))!) };
  }

  it.each([
    ['N', 'S'],
    ['S', 'N'],
  ] as const)('trumfhånden %s: trumfningerne står i den korte trumfhånd, højst to i alt', { timeout: 30_000 }, (lang: Haand, kort: Haand) => {
    const nord = bogHaand(lang === 'N' ? LANG : KORT);
    const syd = bogHaand(lang === 'N' ? KORT : LANG);
    const { r, k } = kilderFor(nord, syd);
    expect([r.trumf, r.trumfhaand, r.kortTrumfhaand]).toEqual([0, lang, kort]);
    expect(r.tabere).toEqual([0, 2, 1, 0]);
    expect(r.trumfninger).toEqual([0, 2, 1, 0]);
    expect(r.trumfningerIAlt).toBe(2);
    const trumfning = k.filter((x) => x.type === 'trumfning');
    expect(trumfning.map((x) => [x.farve, x.trumfninger])).toEqual([
      [1, 2],
      [2, 1],
    ]);
    // Teksten siger kun "på bordet", når den korte trumfhånd er Nord.
    for (const x of trumfning) {
      const t = kildeTekst(x, r).da;
      if (kort === 'N') expect(t).toContain('på bordet');
      else expect(t).not.toContain('på bordet');
    }
  });
});
