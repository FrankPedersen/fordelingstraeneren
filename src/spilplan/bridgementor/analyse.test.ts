import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../../engine/rng';
import { haender, type Kort } from '../dds/dds';
import { sikreStik } from '../model/farve';
import { regnskabIAlt, sandt, tabereFoerDer } from './analyse';
import { SPIL } from './bridgementor';

const V: Record<string, number> = { A: 14, K: 13, Q: 12, J: 11, T: 10 };
const tal = (s: string) => [...s].map((r) => V[r] ?? Number(r));
const hp = (h: readonly Kort[]) => h.reduce((n, k) => n + Math.max(0, (V[k[1]] ?? 0) - 10), 0);
const FARVER = ['S', 'H', 'D', 'C'] as const;
const pak = FARVER.flatMap((f) => [...'AKQJT98765432'].map((r) => f + r));

describe('BridgeMentor: tabere, før der gøres noget', () => {
  it.each([
    ['73', 'D86542', 2],
    ['K104', 'EB72', 1],
    ['EKDB5', '862', 0],
    ['EKDB8', '954', 0],
    ['E643', '7', 3],
  ])('%s over for %s giver %i', (syd, bord, forventet) => {
    const dk = (s: string) => tal(s.replace('10', 'T').replace('E', 'A').replace('D', 'Q').replace('B', 'J'));
    expect(tabereFoerDer(dk(syd), dk(bord))).toBe(forventet);
  });
});

describe('BridgeMentor: analysens facit', () => {
  it.each(SPIL.map((p) => [p.id, p] as const))('%s: hp og regnskab passer med hænderne', (_, p) => {
    const h = haender(p.fordeling);
    const synlige = [p.nord, p.syd].join('.').split('.');
    expect(p.analyse.hp).toBe(40 - hp([...h.N, ...h.S]));
    const nord = synlige.slice(0, 4);
    const syd = synlige.slice(4);
    FARVER.forEach((f, i) => {
      const facit = p.analyse.regnskab.art === 'sikre' ? sikreStik(tal(nord[i]), tal(syd[i])) : tabereFoerDer(tal(syd[i]), tal(nord[i]));
      expect([f, p.analyse.regnskab.farver[f]]).toEqual([f, facit]);
    });
    expect(p.analyse.regnskab.art).toBe(p.kontrakt.endsWith('NT') ? 'sikre' : 'tabere');
    expect(regnskabIAlt(p.analyse.regnskab)).toBeGreaterThan(0);
    expect(p.analyse.udsagn).toHaveLength(3);
  });

  it.each(SPIL.map((p) => [p.id, p] as const))('%s: udsagnene holder i tilfældige fordelinger, der passer til det synlige', (_, p) => {
    const h = haender(p.fordeling);
    const kendt = new Set([...h.N, ...h.S, p.udspil]);
    const rest = pak.filter((k) => !kendt.has(k));
    // En indmelding lover mindst fem kort; andre modelantagelser (krav, vest) bruges ikke.
    const giver = 'NESW'.indexOf(p.meld.giver);
    const aaben = p.meld.bud.findIndex((b) => b !== 'Pas');
    const viAaber = 'NS'.includes('NESW'[(giver + aaben) % 4]);
    const indmeldt = p.meld.bud.flatMap((b, i) => {
      const hvem = 'NESW'[(giver + i) % 4];
      return viAaber && (hvem === 'E' || hvem === 'W') && /^\d[♠♥♦♣]$/.test(b) ? [{ hvem, farve: FARVER['♠♥♦♣'.indexOf(b[1])] }] : [];
    });
    const rng = mulberry32(Number(p.id.slice(1)));
    const set = p.analyse.udsagn.map(() => new Set<boolean>());
    let givet = 0;
    for (let i = 0; i < 100000 && givet < 3000; i++) {
      for (let j = rest.length - 1; j > 0; j--) {
        const k = rng.int(j + 1);
        [rest[j], rest[k]] = [rest[k], rest[j]];
      }
      const W = [p.udspil, ...rest.slice(0, 12)];
      const E = rest.slice(12);
      if (indmeldt.some((m) => (m.hvem === 'W' ? W : E).filter((k) => k[0] === m.farve).length < 5)) continue;
      givet++;
      p.analyse.udsagn.forEach((u, n) => set[n].add(sandt(u.betingelse, W, E)));
    }
    expect(givet).toBeGreaterThanOrEqual(2000);
    expect(set.map((s) => (s.size === 2 ? 'ukendt' : s.has(true) ? 'ja' : 'nej'))).toEqual(p.analyse.udsagn.map((u) => u.svar));
  });
});
