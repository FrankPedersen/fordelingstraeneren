import { describe, expect, it } from 'vitest';
import { ALL_RANKS, missingCards, parseCards, type Rank } from '../model/cards';
import { fourthHandPlay, secondHandPlay } from '../model/normalDefense';
import { buildGame, layoutOf } from '../solver/game';
import { solveLine } from '../solver/solve';
import { linjen, planen } from './plan';
import { chancer, klasser } from './regn';
import { PAKKER, SITUATIONER, type Farve, type Tekst } from './situationer';
import { erHel, fordelingen, haenderne, laesStik, RAEKKEFOELGE, spilPlanen, stikketsSlut, stillingen, vores, vundne, type Haender, type Stik } from './spil';
import tal from './tal.json';

const farver = tal.farver as Record<string, { bedst: number; planer: Record<string, number> }>;
const talFor = (f: Farve) => farver[`${f.nord}/${f.syd}:${f.maal}`];

/** Stikkene er lovlige, modspillet er normalt, og vinderen spiller ikke nødvendigvis ud (I skifter hånd i en anden farve). */
function kontrol(h: Haender, alle: readonly Stik[]) {
  const rest: Haender = { N: [...h.N], E: [...h.E], S: [...h.S], W: [...h.W] };
  const uspillet = new Set<Rank>(ALL_RANKS);
  for (const stik of alle) {
    const raekke = RAEKKEFOELGE[stik.leder].map((p) => ({ p, kort: stik.kort.find((l) => l.plads === p)?.kort ?? null }));
    raekke.forEach(({ p, kort }, i) => {
      if (kort === null) {
        expect(rest[p], 'en hånd uden kort i stikket er renonce').toEqual([]);
        return;
      }
      expect(rest[p]).toContain(kort);
      const spillet = raekke.slice(0, i).map((x) => x.kort ?? 0);
      if (!vores(p)) {
        const valg = i === 1 ? secondHandPlay(rest[p], spillet[0], uspillet) : fourthHandPlay(rest[p], spillet[0], spillet[1], spillet[2], uspillet);
        expect([...valg.keys()], `${p} lægger ${kort} (${JSON.stringify(stik)})`).toContain(kort);
      }
      uspillet.delete(kort);
      rest[p] = rest[p].filter((k) => k !== kort);
    });
  }
}

describe('pakken', () => {
  it('har 10, 5, 5 og 5 situationer i hyppighedens orden, og ingen anden familie er hyppigere', () => {
    const h = tal.hyppighed as Record<string, number>;
    expect(PAKKER.map((p) => p.length)).toEqual([10, 5, 5, 5]);
    expect(new Set(SITUATIONER.map((s) => s.id)).size).toBe(25);
    const raekke = SITUATIONER.map((s) => h[s.id]);
    expect(raekke).toEqual([...raekke].sort((a, b) => b - a));
    const andre = Object.keys(h).filter((id) => !SITUATIONER.some((s) => s.id === id));
    for (const id of andre) expect(h[id]).toBeLessThan(raekke[raekke.length - 1]);
  });

  it('regner hyppigheden med alle klasser: 7-9 kort er den rigtige andel af alle spil', () => {
    const alle = klasser();
    const sum = alle.reduce((a, k) => a + Number(k.hyppighed.num) / Number(k.hyppighed.den), 0);
    // Det gennemsnitlige antal farver pr. spil med 7-9 kort og mindst 2 på hver hånd.
    expect(sum).toBeGreaterThan(1.5);
    expect(sum).toBeLessThan(2.2);
  });

  it('nævner det rigtige nummer, når en tekst henviser til en anden situation', () => {
    const nr = (id: string) => SITUATIONER.findIndex((s) => s.id === id) + 1;
    const henviser: Record<string, string> = {
      'knib-dame': 'ni-kort',
      'ni-kort': 'knib-dame',
      'damen-loeber': 'es-saa-dame',
      'konge-ti': 'dame-ti',
      'konge-ti-knaegt': 'op-mod-hver-sin',
      'es-saa-ti': 'es-saa-dame',
      'es-dame-ti': 'knib-konge',
      'es-knaegt-over-ti': 'to-knibninger',
      'es-dame-over-ti': 'es-dame-ti',
    };
    for (const s of SITUATIONER) {
      const tekst = JSON.stringify([s.regel, s.sits, s.hvorfor, s.faelde]);
      const maal = henviser[s.id];
      expect([...tekst.matchAll(/\bnr\. (\d+)/g)].map((m) => Number(m[1])), s.id).toEqual(maal ? [nr(maal)] : []);
      expect([...tekst.matchAll(/\bno\. (\d+)/g)].map((m) => Number(m[1])), s.id).toEqual(maal ? [nr(maal)] : []);
    }
  });

  it('har al tekst på begge sprog', () => {
    const se = (x: unknown): void => {
      if (Array.isArray(x)) return x.forEach(se);
      if (typeof x !== 'object' || x === null) return;
      if ('da' in x) {
        const { da, en } = x as Tekst;
        expect(da.length && en.length).toBeGreaterThan(0);
        expect(en).not.toMatch(/[æøåÆØÅ]/);
      } else Object.values(x).forEach(se);
    };
    se(SITUATIONER);
  });
});

describe.each(SITUATIONER.map((s) => [s.id, s] as const))('%s', (_, s) => {
  it('har planer, der er inden for 0,5 procentpoint af den bedste, og svar, der er mindst 2,5 dårligere', () => {
    for (const f of [s.eksempel, ...s.ogsaa, ...s.spoergsmaal]) {
      const { bedst, planer } = talFor(f);
      expect(planer[f.plan]).toBeGreaterThanOrEqual(bedst - 0.005);
    }
    for (const q of s.spoergsmaal) for (const p of q.forkerte) expect(talFor(q).planer[p]).toBeLessThanOrEqual(talFor(q).bedst - 0.025);
  });

  it('har sits med lovlige stik og normalt modspil, og målet nås som i løseren', () => {
    const { nord, syd, maal, plan } = s.eksempel;
    const game = buildGame(parseCards(nord), parseCards(syd), { objective: { kind: 'goal', goal: maal } });
    const linje = solveLine(game, { id: s.id, text: '', steps: linjen(plan) });
    for (const sit of s.sits) {
      const h = haenderne(s.eksempel, sit.vest, sit.oest);
      expect(erHel(h), sit.navn.da).toBe(true);
      const alle = sit.stik.map(laesStik);
      kontrol(h, alle);
      const lykkes = vundne(alle) >= maal;
      expect(lykkes, sit.navn.da).toBe(linje.layoutValues[layoutOf(game, h.W)] === 1);
    }
    expect(s.sits.some((x) => vundne(x.stik.map(laesStik)) >= maal)).toBe(true);
    expect(s.sits.some((x) => vundne(x.stik.map(laesStik)) < maal)).toBe(true);
  }, 60_000);

  it('spiller ens, så længe spilføreren har set det samme', () => {
    // Nøglen er alle kort, spilføreren har set, i spillerækkefølge.
    const set = new Map<string, Rank | string>();
    for (const sit of s.sits) {
      let historie = '';
      for (const stik of sit.stik.map(laesStik)) {
        for (const [i, p] of RAEKKEFOELGE[stik.leder].entries()) {
          const kort = stik.kort.find((l) => l.plads === p)?.kort ?? 0;
          if (vores(p)) {
            const valg = i === 0 ? `${p}${kort}` : `${kort}`;
            if (set.has(historie)) expect(valg, `${sit.navn.da}: ${historie}`).toBe(set.get(historie));
            else set.set(historie, valg);
          }
          historie += ` ${p}${kort}`;
        }
      }
    }
  });

  it('følger planen, til en af modpartens honnører er faldet', () => {
    for (const sit of s.sits) {
      const vist = sit.stik.map(laesStik);
      const plan = spilPlanen(s.eksempel, sit.vest, sit.oest).slice(0, planen(s.eksempel.plan).length);
      const faldet = vist.findIndex((x) => x.kort.some((l) => !vores(l.plads) && l.kort > 11));
      plan.forEach((x, i) => {
        if (faldet >= 0 && i > faldet) return;
        expect([vist[i].leder, vist[i].vinder], sit.navn.da).toEqual([x.leder, x.vinder]);
      });
    }
  });

  it('spiller farven lovligt efter svaret i Spørg mig, og målet nås', () => {
    for (const q of s.spoergsmaal) {
      const h = haenderne(q, q.vest, q.oest);
      expect(erHel(h)).toBe(true);
      const alle = spilPlanen(q, q.vest, q.oest);
      kontrol(h, alle);
      expect(vundne(alle), `${q.nord}/${q.syd} ${q.vest}/${q.oest}`).toBeGreaterThanOrEqual(q.maal);
    }
  });
});

describe('tallene', () => {
  // En stikprøve regnes igen; `node scripts/univers.ts --forfra` regner alle.
  it.each([
    ['5432', 'AQJ6', 4, 'N>Q!'],
    ['5432', 'KJ6', 1, 'N>J,N>K'],
    ['A432', 'Q765', 2, 'N=A,N>Q'],
    ['Q432', 'K765', 2, 'N>-,N>K'],
    ['A432', 'QJT6', 4, 'S=Q!'],
    ['432', 'QT65', 1, 'N>T*'],
    ['A432', 'QT65', 3, 'N=A,N>T*'],
    ['32', 'AQT54', 4, 'N>T*'],
    ['QT32', 'AK54', 4, 'S=A,S=K'],
    ['T32', 'J654', 1, 'S>T*'],
    ['J32', 'AK54', 3, 'S=A,S>J*'],
    ['T2', 'AJ543', 3, 'S>T*'],
  ] as const)('er løserens: %s / %s, %i stik', (nord, syd, maal, plan) => {
    const { bedst, planer } = chancer({ nord, syd, maal }, [plan]);
    const gemt = farver[`${nord}/${syd}:${maal}`];
    expect(bedst).toBeCloseTo(gemt.bedst, 3);
    expect(planer[0]).toBeCloseTo(gemt.planer[plan], 3);
  }, 60_000);
});

describe('afspilningen', () => {
  const s = SITUATIONER[0];
  const alle = s.sits[0].stik.map(laesStik);

  it('viser ét kort pr. trin og tæller stikket, når det er færdigt', () => {
    expect(stillingen(alle, 0)).toMatchObject({ nummer: -1, felt: [], jeres: 0 });
    expect(stillingen(alle, 1).felt).toEqual([{ plads: 'N', kort: 2 }]);
    expect(stillingen(alle, 3).jeres).toBe(0);
    expect(stillingen(alle, 4)).toMatchObject({ nummer: 0, faerdigt: true, jeres: 1 });
    // Fra tredje stik er Øst uden kort; stikket er færdigt efter tre.
    expect(stillingen(alle, 11)).toMatchObject({ nummer: 2, faerdigt: true, jeres: 3 });
    expect(stikketsSlut(alle, 0)).toBe(4);
    expect(stikketsSlut(alle, 4)).toBe(8);
    expect(stikketsSlut(alle, 9)).toBe(11);
  });

  it('regner fordelingen som Fordelingstræneren: 4-4-3-2 er 21,6 %', () => {
    const f = fordelingen(haenderne(s.eksempel, s.sits[0].vest, s.sits[0].oest));
    expect(f.moenster.id).toBe('4-4-3-2');
    expect(f.procent).toBeCloseTo(21.6, 1);
    expect(f.sidder).toBeCloseTo(33.9, 1);
  });

  it('fordeler alle manglende kort', () => {
    for (const x of SITUATIONER) for (const sit of x.sits) {
      const h = haenderne(x.eksempel, sit.vest, sit.oest);
      expect([...h.W, ...h.E].sort((a, b) => b - a)).toEqual(missingCards(h.N, h.S));
    }
  });
});

describe('svarene i Spørg mig', () => {
  it('siger, om det er esset eller kongen, der toppes først', () => {
    let antal = 0;
    // Nr. 4 og 11: den første topper er esset eller kongen, alt efter hvor de sidder.
    for (const s of SITUATIONER.filter((x) => ['knib-dame', 'dyb-knibning'].includes(x.id)))
      for (const q of s.spoergsmaal) {
        const foerst = /^[NS]=([AK]),N>/.exec(q.plan)?.[1];
        const { da, en } = q.rigtig ?? s.rigtig;
        if (foerst) antal++;
        expect(/^(Esset|Kongen) toppes først/.exec(da)?.[1], `${s.id} ${q.nord}/${q.syd}`).toBe(foerst && { A: 'Esset', K: 'Kongen' }[foerst]);
        expect(/^The (ace|king) is cashed first/.exec(en)?.[1]).toBe(foerst && { A: 'ace', K: 'king' }[foerst]);
      }
    expect(antal).toBe(6);
  });
});
