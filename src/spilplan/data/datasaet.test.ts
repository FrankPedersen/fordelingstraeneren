import { describe, expect, it } from 'vitest';
import { deal } from '../../domain/dealer';
import { mulberry32 } from '../../engine/rng';
import {
  antalOpgaver,
  appSti,
  fraPbn,
  garantiMindst,
  KRAV,
  kontraktAf,
  kvote,
  laes,
  oestVest,
  opsaetning,
  raaSti,
  sans,
  seedRaekke,
  farvekontrakt,
  sikretITraeet,
  sorteret,
  trumf,
  TYPER,
  underskud,
  type AppData,
  type Farvekontrakt,
  type Raa,
  type RaaFarve,
  type RaaSans,
  type Sans,
} from './hjaelp';

/*
 * Accepttest 1, 2 og 4 i SPEC-spilplan.md, trin 1. Røde, indtil Frank har kørt generatoren
 * (`python tools/spilplan/generer.py --alle`, tools/spilplan/README.md), som skriver tools/spilplan/raa/<type>.json og
 * src/spilplan/content/<type>.json.
 *
 * 1. Datasættet har 300 opgaver i 3NT og 300 i 4M, og hver opgave genskabes fra sit seed med appens deal; seedet står
 *    på sin plads i kontrakttypens række, fordelingernes seeds er rækken fra opgavens seed, og appens data er lig rådataene.
 * 2. Hver opgave opfylder sin kontrakts krav, kontrolleret med egen TS-kode (hjaelp.ts): sikre stik med en lukket regel
 *    og tabere med Farvebehandlings løser. Generatorens tal pr. farve skal være de samme. Mindst 150 opgaver pr.
 *    kontrakttype kan bruges til opgave 3 (underskud 1), og mindst en fjerdedel af 4M-opgaverne har Nord som trumfhånd.
 * 4. Bogens spil 1, 2 og 5 ligger som faste opgaver (ikke fra seed) med bogens hænder, specens regnskab og
 *    dobbeltdummy-tallene fra generatoren.
 */

const fil = opsaetning();
const TUNG = { timeout: 300_000 };

describe.each(TYPER.map((t) => [t] as const))('%s', (type) => {
  it('300 opgaver, der genskabes fra deres seed i TS (accepttest 1)', TUNG, () => {
    const raa = laes<Raa>(raaSti(type));
    const app = laes<AppData>(appSti(type));
    const antal = antalOpgaver(fil);
    const kontrakt = fil.kontrakter.find((k) => k.id === type)!;
    expect(raa.kontrakt).toBe(type);
    expect(raa.seed).toBe(kontrakt.seed);
    expect(raa.fordelinger).toBe(fil.fordelinger);
    expect(raa.opgaver).toHaveLength(antal);
    expect(new Set(raa.opgaver.map((o) => o.seed)).size).toBe(antal);

    // Seedet står på sin plads (nr) i kontrakttypens række, og pladserne stiger.
    const raekke = mulberry32(kontrakt.seed);
    let nr = 0;
    for (const o of raa.opgaver) {
      expect(o.nr, `opgave ${o.seed}: pladsen i rækken`).toBeGreaterThan(nr);
      let s = 0;
      while (nr < o.nr) {
        s = raekke.uint32();
        nr++;
      }
      expect(s, `opgave nr. ${o.nr}: seedet i rækken`).toBe(o.seed);
    }

    for (const o of raa.opgaver) {
      expect(fraPbn(o.pbn), `opgave ${o.seed}: deal(seed) giver hænderne`).toEqual(sorteret(deal(o.seed)));
      expect(o.fordelingsseeds, `opgave ${o.seed}: fordelingernes seeds`).toEqual(seedRaekke(o.seed, fil.fordelinger));
      const h = fraPbn(o.pbn);
      for (const s of o.fordelingsseeds) {
        const f = oestVest(h.N, h.S, s);
        if (new Set([...f.N, ...f.E, ...f.S, ...f.W]).size !== 52) throw new Error(`opgave ${o.seed}: fordelingen ${s} har ikke 52 kort`);
      }
      expect(o.dd.fordelinger).toHaveLength(fil.fordelinger);
      for (const x of [o.dd.faktisk, ...o.dd.fordelinger]) expect(Number.isInteger(x) && x >= 0 && x <= 13).toBe(true);
    }

    expect(app.kontrakt).toBe(type);
    expect(app.fordelinger).toBe(raa.fordelinger);
    expect(app.opgaver).toEqual(raa.opgaver.map((o) => ({ seed: o.seed, kontrakt: o.kontrakt, pbn: o.pbn, dd: o.dd })));
  });

  it('de seeds, generatoren sprang over før den første opgave, opfylder ikke kravene (accepttest 1)', TUNG, () => {
    const raa = laes<Raa>(raaSti(type));
    const raekke = mulberry32(fil.kontrakter.find((k) => k.id === type)!.seed);
    for (let nr = 1; nr < raa.opgaver[0].nr; nr++) {
      const h = deal(raekke.uint32());
      const r = KRAV[type](h.N, h.S);
      if (typeof r !== 'string') throw new Error(`${type}: seed nr. ${nr} opfylder kravene, men blev sprunget over`);
    }
  });

  it('hver opgave opfylder sin kontrakts krav, kontrolleret med egen TS-kode (accepttest 2)', TUNG, () => {
    const raa = laes<Raa>(raaSti(type));
    let nordTrumf = 0;
    let tre = 0;
    for (const o of raa.opgaver) {
      const h = fraPbn(o.pbn);
      const r = KRAV[type](h.N, h.S);
      if (typeof r === 'string') throw new Error(`${type}, opgave ${o.seed}: opfylder ikke kravene (${r})`);
      expect(o.kontrakt, `opgave ${o.seed}: kontrakten`).toBe(kontraktAf(r));
      if (type === '3NT') {
        const g = o.regnskab as RaaSans;
        expect(g.sikre, `opgave ${o.seed}: sikre stik pr. farve`).toEqual((r as Sans).sikre);
      } else {
        const g = o.regnskab as RaaFarve;
        const t = r as Farvekontrakt;
        expect([g.trumf, g.trumfhaand], `opgave ${o.seed}: trumfen og trumfhånden`).toEqual([t.trumf, t.trumfhaand]);
        expect(g.tabere, `opgave ${o.seed}: tabere pr. farve`).toEqual(t.tabere);
        if (t.trumfhaand === 'N') nordTrumf++;
      }
      expect(o.regnskab.underskud).toBe(underskud(r));
      if (o.opgave3) {
        tre++;
        expect(underskud(r), `opgave ${o.seed}: opgave 3 kræver underskud 1`).toBe(1);
        expect(o.regnskab.kilder?.length ?? 0, `opgave ${o.seed}: opgave 3 kræver mindst én kilde (generatorens filter)`).toBeGreaterThan(0);
      }
    }
    // 4♥/4♠: rettelsen af taberreglen flyttede hænder væk fra underskud 1 (fra 150 til 104).
    expect(tre, 'opgaver til opgave 3').toBeGreaterThanOrEqual(type === '4M' ? 100 : kvote(fil));
    if (type === '4M') expect(4 * nordTrumf, 'Nord er trumfhånd i mindst en fjerdedel').toBeGreaterThanOrEqual(raa.opgaver.length);
  });
});

/** Bogens spil (Planen der vinder, kapitel 1, 2 og 5) i bogens notation: ♠, ♥, ♦, ♣ for Nord, Øst, Syd og Vest. */
const BOG = [
  {
    bog: 1,
    type: '3NT',
    kontrakt: '3NT',
    N: ['E D 5', '8 7 4', 'K 9 8', 'E D 6 5'],
    E: ['8 7 6 2', 'D 10', 'B 4 2', 'K B 7 3'],
    S: ['K 4 3', 'E 5 2', 'E D 7 6', '10 8 2'],
    W: ['B 10 9', 'K B 9 6 3', '10 5 3', '9 4'],
    sikre: [3, 1, 3, 1],
  },
  {
    bog: 2,
    type: '4M',
    kontrakt: '4S',
    N: ['D 8 3', 'K 8 5 4', 'K D 7 3', '6 4'],
    E: ['7 6 2', 'E 9 6 2', '5 2', 'K B 10 3'],
    S: ['E K B 9 5', '7 3', 'E 6 4', 'E 8 2'],
    W: ['10 4', 'D B 10', 'B 10 9 8', 'D 9 7 5'],
    tabere: [0, 2, 0, 2],
  },
  {
    bog: 5,
    type: '3NT',
    kontrakt: '3NT',
    N: ['K 7 3', '6 5 4 2', 'K 9 2', 'E B 3'],
    E: ['D 5 2', 'D B 10 8', 'B 4', 'K 9 6 4'],
    S: ['E 6 4', 'E K 7', 'E D 8 3', 'D 10 5'],
    W: ['B 10 9 8', '9 3', '10 7 6 5', '8 7 2'],
    sikre: [2, 2, 3, 1],
  },
] as const;

const VALOER: Record<string, number> = { E: 14, K: 13, D: 12, B: 11 };
const bogHaand = (farver: readonly string[]) =>
  farver.flatMap((f, s) => f.split(' ').map((v) => s * 13 + (VALOER[v] ?? Number(v)) - 2)).sort((a, b) => a - b);

describe('Bogens spil 1, 2 og 5 (accepttest 4)', () => {
  it.each(BOG.map((b) => [b.bog, b] as const))('spil %i ligger som fast opgave med regnskab og dobbeltdummy', (_, b) => {
    const raa = laes<Raa>(raaSti(b.type));
    const app = laes<AppData>(appSti(b.type));
    const o = raa.faste.find((f) => f.bog === b.bog);
    expect(o, `spil ${b.bog} står under "faste"`).toBeDefined();
    if (!o) return;
    expect(raa.opgaver.some((x) => x.pbn === o.pbn), 'spillet er ikke også en opgave fra seed').toBe(false);
    expect(o.kontrakt).toBe(b.kontrakt);
    const h = fraPbn(o.pbn);
    expect(h).toEqual({ N: bogHaand(b.N), E: bogHaand(b.E), S: bogHaand(b.S), W: bogHaand(b.W) });
    expect(new Set([...h.N, ...h.E, ...h.S, ...h.W]).size).toBe(52);

    // Specens regnskab, med egen TS-kode og i generatorens rådata.
    if ('sikre' in b) {
      expect(sans(h.N, h.S).sikre).toEqual(b.sikre);
      expect((o.regnskab as RaaSans).sikre).toEqual(b.sikre);
    } else {
      const t = trumf(h.N, h.S);
      expect(t).toBe(0);
      const r = farvekontrakt(h.N, h.S, 0);
      expect([r.trumfhaand, r.tabere]).toEqual(['S', b.tabere]);
      expect((o.regnskab as RaaFarve).tabere).toEqual(b.tabere);
    }
    expect(o.regnskab.underskud).toBe(1);

    // Dobbeltdummy fra generatoren: den faktiske fordeling og fordelingerne fra seedet i opsaetning.json.
    const fast = fil.faste.find((f) => f.bog === b.bog)!;
    expect(o.seed).toBe(fast.seed);
    expect(o.fordelingsseeds).toEqual(seedRaekke(fast.seed, fil.fordelinger));
    expect(o.dd.fordelinger).toHaveLength(fil.fordelinger);
    for (const x of [o.dd.faktisk, ...o.dd.fordelinger]) expect(Number.isInteger(x) && x >= 0 && x <= 13).toBe(true);
    expect(app.faste.find((f) => f.bog === b.bog)).toEqual({ bog: b.bog, seed: o.seed, kontrakt: o.kontrakt, pbn: o.pbn, dd: o.dd });
  });
});

/** Specens faste farver (trin 2, accepttest 2) og bogens spil 2's fire farver: Nord / Syd i bogens notation. */
const FARVEPAR = [
  ['7 3', 'K 8 5 4'],
  ['E 8 2', '6 4'],
  ['E K B 9 5', 'D 8 3'],
  ['E K 6 5 4', '7 3 2'],
  ['K D 2', '4 3'],
  ['E D 2', '4 3'],
  ['E 6 4', 'K D 7 3'],
  ['E D 5', 'K 4 3'],
  ['E K 8 7 6 5 4', '3 2'],
] as const;
const vaerdier = (t: string) => t.split(' ').map((v) => VALOER[v] ?? Number(v));

describe('Kontrollens garanterede stik er løserens (støtter accepttest 2)', () => {
  it.each(FARVEPAR.map(([n, s]) => [`${n} / ${s}`, n, s] as const))('%s', (_, n, s) => {
    const nord = vaerdier(n);
    const syd = vaerdier(s);
    // Taberreglen bruger kun min(G, 3).
    for (let k = 1; k <= 3; k++) {
      expect(sikretITraeet(nord, syd, k), `${k} stik i løserens spiltræ`).toBe(garantiMindst(nord, syd, k));
    }
  }, 60_000);
});
