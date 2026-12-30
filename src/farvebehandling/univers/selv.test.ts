import { describe, expect, it } from 'vitest';
import { binomial } from '../../domain/combinatorics';
import { mulberry32 } from '../../engine/rng';
import { cardsData, missingCards, parseCards, type Rank } from '../model/cards';
import { finished, type PlayState } from '../play/play';
import { buildGame, layoutOf } from '../solver/game';
import { solveLine } from '../solver/solve';
import { linjen, planen } from './plan';
import { begyndelsen, dommen, fulgtePlanen, laeg, nytSpil, renonce, stikket } from './selv';
import { SITUATIONER, type Farve } from './situationer';
import { haenderne, laesStik, spilPlanen, vores, vundne, type Haender } from './spil';

/** Alle måder, modpartens kort kan sidde på, med chancen. */
function alleSits(f: Farve) {
  const m = missingCards(parseCards(f.nord), parseCards(f.syd)), n = m.length;
  return Array.from({ length: 1 << n }, (_, kode) => {
    const vest = m.filter((_, i) => (kode >> i) & 1), oest = m.filter((_, i) => !((kode >> i) & 1));
    return { vest: cardsData(vest), oest: cardsData(oest), chance: Number(binomial(26 - n, 13 - vest.length)) / Number(binomial(26, 13)) };
  });
}

/** Flest stik med åbne kort, når modparten aldrig spiller farven. */
function aabneKort(start: Haender): number {
  const kendt = new Map<string, number>();
  const nyt = (h: Rank[][]): number => {
    if (!h[0].length && !h[2].length) return 0;
    const noegle = h.join('/');
    const gemt = kendt.get(noegle);
    if (gemt !== undefined) return gemt;
    const r = Math.max(...[0, 2].filter((p) => h[p].length).map((p) => stik(h, p, [])));
    kendt.set(noegle, r);
    return r;
  };
  const stik = (h: Rank[][], leder: number, lagt: Rank[]): number => {
    if (lagt.length === 4) return ((leder + lagt.indexOf(Math.max(...lagt))) % 2 === 0 ? 1 : 0) + nyt(h);
    const p = (leder + lagt.length) % 4;
    if (!h[p].length) return stik(h, leder, [...lagt, 0]);
    const r = h[p].map((k) => stik(h.map((x, i) => (i === p ? x.filter((y) => y !== k) : x)), leder, [...lagt, k]));
    return p % 2 === 0 ? Math.max(...r) : Math.min(...r);
  };
  return nyt([start.N, start.E, start.S, start.W]);
}

describe.each(SITUATIONER.map((s) => [s.id, s] as const))('sitsene i %s', (_, s) => {
  const f = s.eksempel;
  const alle = alleSits(f);

  it('viser hvert antal stik, der kommer mindst hver tiende gang', () => {
    // Planens trin spilles, og resten spilles bedst muligt.
    const chance = new Map<number, number>();
    for (const x of alle) {
      const h = haenderne(f, x.vest, x.oest);
      const spillet = spilPlanen(f, x.vest, x.oest).slice(0, planen(f.plan).length);
      const vaek = new Set(spillet.flatMap((y) => y.kort.map((l) => l.kort)));
      const rest = Object.fromEntries(Object.entries(h).map(([p, k]) => [p, k.filter((c) => !vaek.has(c))])) as Haender;
      const n = vundne(spillet) + aabneKort(rest);
      chance.set(n, (chance.get(n) ?? 0) + x.chance);
    }
    const vist = new Set(s.sits.map((x) => vundne(x.stik.map(laesStik))));
    expect([...chance].reduce((a, [, p]) => a + p, 0)).toBeCloseTo(1, 9);
    for (const [n, p] of chance) if (p >= 0.1) expect([...vist], `${n} stik, ${(100 * p).toFixed(1)} %`).toContain(n);
  });

  // Nr. 16: med fem kort hos Øst når løserens linje målet, når Vests enlige kort er en honnør, og planen, når det er
  // småt. Begge har tre sådanne sits, så chancen er præcis den samme.
  const byttet = s.id === 'smaat-mod-ti' ? { planen: ['7/AKQ98', '8/AKQ97', '9/AKQ87'], linjen: ['A/KQ987', 'K/AQ987', 'Q/AK987'] } : { planen: [], linjen: [] };

  it('har en plan til Spil selv, der når målet i de samme sits som løserens linje', () => {
    const game = buildGame(parseCards(f.nord), parseCards(f.syd), { objective: { kind: 'goal', goal: f.maal } });
    const linje = solveLine(game, { id: s.id, text: '', steps: linjen(f.plan) });
    const kun = { planen: [] as string[], linjen: [] as string[] };
    let forskel = 0;
    for (const x of alle) {
      const h = haenderne(f, x.vest, x.oest);
      const [planen, linjen] = [vundne(spilPlanen(f, x.vest, x.oest)) >= f.maal, linje.layoutValues[layoutOf(game, h.W)] === 1];
      if (planen === linjen) continue;
      kun[planen ? 'planen' : 'linjen'].push(`${x.vest}/${x.oest}`);
      forskel += planen ? x.chance : -x.chance;
    }
    expect({ planen: kun.planen.sort(), linjen: kun.linjen.sort() }).toEqual(byttet);
    expect(forskel).toBeCloseTo(0, 9);
  }, 60_000);

  it('godkender planen, når den spilles, og siger det også, når målet ikke kunne nås', () => {
    const rng = mulberry32(7);
    for (let i = 0; i < 60; i++) {
      let spil = nytSpil(f, rng);
      const vej = spilPlanen(f, cardsData(spil.west), cardsData(spil.east));
      // Spilføreren følger planens kort; modspillets valg mellem ligeværdige kort er tilfældigt.
      for (const x of vej) {
        const [foerste, tredje] = x.kort.filter((l) => l.plads === 'N' || l.plads === 'S');
        spil = laeg(spil, foerste.plads as 'N' | 'S', foerste.kort, rng);
        if (spil.current) spil = laeg(spil, tredje.plads as 'N' | 'S', tredje.kort, rng);
      }
      expect(finished(spil)).toBe(true);
      const d = dommen(f, spil);
      expect(d.fulgt, JSON.stringify(spil.deal)).toBe(true);
      expect(d.stik).toBe(d.planen);
      expect(spil.tricks.map((x) => vores(stikket(x).vinder))).toEqual(vej.map((x) => vores(x.vinder)));
    }
  });
});

describe('kortgivningen', () => {
  it('giver hvert sit så tit som ved bordet', () => {
    const f = SITUATIONER[0].eksempel;
    const rng = mulberry32(1);
    const antal = 20000;
    let kongeAnden = 0;
    for (let i = 0; i < antal; i++) {
      const s = nytSpil(f, rng);
      expect(s.west.length + s.east.length).toBe(5);
      if (s.east.length === 2 && s.east.includes(13)) kongeAnden++;
    }
    expect(kongeAnden / antal).toBeCloseTo(0.1357, 2);
  });
});

describe('dommen', () => {
  const [konge, smaat] = SITUATIONER.map((s) => s.eksempel);
  const med = (f: Farve, vest: string, oest: string): PlayState => {
    const [west, east] = [parseCards(vest), parseCards(oest)];
    return { north: parseCards(f.nord), south: parseCards(f.syd), west, east, deal: { west, east, layout: -1 }, tricks: [], current: null, won: 0 };
  };
  /** Spiller parrene (hånd, kort, 3. håndens kort) og derefter det højeste kort. */
  const spilles = (f: Farve, s: PlayState, valg: readonly ['N' | 'S', Rank, Rank][]) => {
    const rng = mulberry32(3);
    for (const [h, ud, tre] of valg) {
      s = laeg(s, h, ud, rng);
      if (s.current) s = laeg(s, h === 'N' ? 'S' : 'N', tre, rng);
    }
    return { s, d: dommen(f, s) };
  };

  it('skelner mellem planen fulgt til ende, planen begyndt og en anden vej', () => {
    // Kongen anden hos Øst: planen giver 4 stik.
    expect(spilles(konge, med(konge, '987', 'KT'), [['N', 2, 12], ['N', 3, 14], ['S', 11, 4], ['S', 6, 5]]).d).toEqual({ stik: 4, naaet: true, fulgt: true, planen: 4 });
    // Knibningen lykkes, men esset spilles, mens Øst har kongen tredje: planen er begyndt, ikke fulgt til ende.
    expect(spilles(konge, med(konge, '98', 'KT7'), [['N', 2, 12], ['S', 14, 3], ['S', 11, 4], ['S', 6, 5]]).d).toEqual({ stik: 3, naaet: false, fulgt: true, planen: 4 });
    // Damen ud fra hånden er ikke planen.
    expect(spilles(konge, med(konge, '987', 'KT'), [['S', 12, 2], ['S', 14, 3], ['S', 11, 4], ['S', 6, 5]]).d.fulgt).toBe(false);
  });

  it('godkender ligeværdige kort og småt fra begge hænder fra begge sider', () => {
    // Knægten i stedet for damen er den samme knibning.
    expect(fulgtePlanen(konge.plan, spilles(konge, med(konge, '987', 'KT'), [['N', 4, 11]]).s.tricks, begyndelsen(konge, med(konge, '987', 'KT')))).toBe(true);
    const s = med(smaat, 'A9', 'QJT8');
    expect(spilles(smaat, s, [['S', 5, 2], ['S', 6, 3], ['S', 13, 4], ['S', 7, 0]]).d).toEqual({ stik: 1, naaet: true, fulgt: true, planen: 1 });
    // Kongen for tidligt taber til esset.
    expect(spilles(smaat, s, [['S', 13, 2], ['S', 5, 3], ['S', 6, 4], ['S', 7, 0]]).d).toMatchObject({ stik: 0, fulgt: false });
  });

  it('bedømmer den løbende dame: kun fra hånden, og esset kun når Vest dækker', () => {
    const f = SITUATIONER.find((s) => s.id === 'damen-loeber')!.eksempel;
    const daekket = med(f, 'K9', '875');
    expect(spilles(f, daekket, [['S', 12, 14], ['S', 11, 2], ['S', 10, 3], ['S', 6, 4]]).d).toEqual({ stik: 4, naaet: true, fulgt: true, planen: 4 });
    // Esset bliver liggende, når Vest dækker, eller lægges, når Vest ikke gør.
    expect(spilles(f, daekket, [['S', 12, 2], ['S', 11, 3], ['S', 10, 4], ['N', 14, 6]]).d.fulgt).toBe(false);
    const oest = med(f, '98', 'K75');
    expect(spilles(f, oest, [['S', 12, 14], ['S', 11, 2], ['S', 10, 3], ['S', 6, 4]]).d.fulgt).toBe(false);
    expect(spilles(f, oest, [['N', 2, 12], ['S', 11, 3], ['N', 14, 6], ['S', 10, 4]]).d.fulgt).toBe(false);
  });

  it('kræver topkortet fra planens hånd', () => {
    const f = SITUATIONER.find((s) => s.id === 'gem-dame-ti')!.eksempel;
    // Damen fra bordet er ikke planen, heller ikke når farven sidder 3-2 og målet nås.
    expect(spilles(f, med(f, '98', 'J76'), [['N', 12, 4], ['S', 14, 2], ['S', 13, 3], ['S', 5, 10]]).d).toEqual({ stik: 4, naaet: true, fulgt: false, planen: 4 });
    expect(spilles(f, med(f, 'J987', '6'), [['N', 12, 4], ['S', 14, 2], ['S', 13, 3], ['S', 5, 10]]).d).toEqual({ stik: 3, naaet: false, fulgt: false, planen: 4 });
    // Kongen før esset er samme plan, også når der spilles småt fra bordet til dem.
    expect(spilles(f, med(f, '98', 'J76'), [['S', 13, 2], ['N', 3, 14], ['N', 12, 4], ['N', 10, 5]]).d).toEqual({ stik: 4, naaet: true, fulgt: true, planen: 4 });
    // Nr. 4: esset først bruger den honnør, der skulle fange Østs dame.
    const dame = SITUATIONER.find((s) => s.id === 'knib-dame')!.eksempel;
    const s = med(dame, 'T98', 'Q7');
    expect(fulgtePlanen(dame.plan, spilles(dame, s, [['S', 14, 2]]).s.tricks, begyndelsen(dame, s))).toBe(false);
    expect(fulgtePlanen(dame.plan, spilles(dame, s, [['N', 13, 5]]).s.tricks, begyndelsen(dame, s))).toBe(true);
  });

  it('tager knægten med damen, når der spilles til 10’eren', () => {
    const f = SITUATIONER.find((s) => s.id === 'dame-ti')!.eksempel;
    // Øst har kun knægten: damen er planens kort, 10'eren og et lille kort er det ikke.
    const s = med(f, 'AK987', 'J');
    expect(fulgtePlanen(f.plan, spilles(f, s, [['N', 2, 12]]).s.tricks, begyndelsen(f, s))).toBe(true);
    expect(fulgtePlanen(f.plan, spilles(f, s, [['N', 2, 5]]).s.tricks, begyndelsen(f, s))).toBe(false);
  });

  it('ved, hvornår en modspiller har vist renonce', () => {
    let s = med(konge, 'KT987', '');
    expect(renonce(s, 'E')).toBe(false);
    s = laeg(s, 'N', 2, mulberry32(1));
    expect(renonce(s, 'E')).toBe(true);
    expect(renonce(s, 'W')).toBe(false);
  });
});
