import { describe, expect, it } from 'vitest';
import { binomial } from '../../domain/combinatorics';
import { valoerer } from '../data/hjaelp';
import { garantiAlle, sikreStikAlle } from './bruteforce';
import { kontrollerG, regnFarve } from './chancer';
import type { FarveFacit } from './farver';
import { alleOpgaver, basisRaa, farveFra, laesFarver, loeser, noegle, sidninger } from './hjaelp';
import { KILDE_GRAENSE } from './kilder';

/*
 * Testen af `scripts/spilplan-facit.ts` (SPEC-spilplan.md, trin 2): scriptet regner hver farve i datasættet med
 * Farvebehandlings løser (dubletter én gang) og skriver src/spilplan/content/farver.json. `npm test` kører ikke løseren
 * på hele datasættet (session 2a målte 12–36 procestimer); testene læser farver.json og regner kun en stikprøve igen.
 *
 * - farver.json har alle farvekombinationer i datasættet med målene regnskabets stik + 1 og + 2 (generatorens regnskab:
 *   sikre stik i 3NT, L − tabere i 4♥/4♠); +2 kan mangle, når +1 ikke er en kilde.
 * - Hvert mål er regnet efter reglen: over den længste hånd 0, højst G 1, ellers løseren (eller en øvre grænse under
 *   20 %, se forslaget i Afklaret). Løserens tæller er summen af vægtene af de sidninger, linjen vinder i (regnet her
 *   med binomialkoefficienter: C(26 − m, 13 − k) gange C(del, w) for hver del), og nævneren er C(26, 13).
 * - G er kontrolleret mod spiltræet, og kontrollen stopper ved en uenighed (accepttest 3).
 * - En stikprøve af de små mål regnes igen med `solve` direkte, og `regnFarve` giver farver.json's tal for små farver.
 */

const TUNG = { timeout: 30_000 };
/** Løseren i stikprøverne kan tage minutter, når hele suiten kører parallelt (Franks svar 6 på session 3a, SPEC-spilplan.md). */
const LOESER = { timeout: 300_000 };
const ALLE = alleOpgaver();

/** Hver farvekombination i datasættet med regnskabets stik fra hver opgave. */
function bestillinger() {
  const ud = new Map<string, { nord: number[]; syd: number[]; baser: number[] }>();
  for (const o of ALLE) {
    for (let f = 0; f < 4; f++) {
      const nord = valoerer(o.nord, f);
      const syd = valoerer(o.syd, f);
      const b = ud.get(noegle(nord, syd)) ?? { nord, syd, baser: [] };
      const basis = basisRaa(o, f);
      if (!b.baser.includes(basis)) b.baser.push(basis);
      ud.set(noegle(nord, syd), b);
    }
  }
  return [...ud.values()];
}
const BESTILLINGER = bestillinger();

/** Tælleren for sidningerne, linjen vinder i, og nævneren: vægtene a priori (13 ledige pladser hos hver modspiller). */
function vaegte(dele: readonly number[], vinder: string) {
  const m = dele.reduce((a, b) => a + b, 0);
  let taeller = 0n;
  sidninger(dele).forEach((s, i) => {
    if (vinder[i] !== '1') return;
    const k = s.reduce((a, b) => a + b, 0);
    taeller += s.reduce((p, w, d) => p * binomial(dele[d], w), binomial(26 - m, 13 - k));
  });
  return { taeller: taeller.toString(), naevner: binomial(26, 13).toString() };
}

describe('farver.json (scriptets resultat)', () => {
  it('mangler filen, siger testene det læsbart', () => {
    expect(() => laesFarver('findes-ikke/farver.json')).toThrow(/farver\.json mangler – kør spilplan-facit\.ts/);
  });

  it(`alle ${BESTILLINGER.length} farvekombinationer i datasættet med deres mål`, TUNG, () => {
    const fil = laesFarver();
    const fejl: string[] = [];
    for (const b of BESTILLINGER) {
      const k = noegle(b.nord, b.syd);
      const f = fil.farver[k];
      if (!f) {
        fejl.push(`${k}: mangler`);
        continue;
      }
      const laengst = Math.max(b.nord.length, b.syd.length);
      for (const basis of b.baser) {
        const plus1 = f.maal.find((m) => m.stik === basis + 1);
        if (!plus1 && basis + 1 <= laengst) fejl.push(`${k}: +1 (${basis + 1} stik) mangler`);
        const kilde = plus1 && (plus1.kilde === 'G' || (plus1.kilde === 'loeser' && plus1.chance >= KILDE_GRAENSE));
        if (kilde && basis + 2 <= laengst && !f.maal.some((m) => m.stik === basis + 2)) fejl.push(`${k}: +2 (${basis + 2} stik) mangler`);
      }
    }
    expect(fejl.slice(0, 20)).toEqual([]);
    expect(Object.keys(fil.farver).length).toBe(BESTILLINGER.length);
  });

  it('hvert mål er regnet efter reglen, og løserens tal passer med sidningerne', TUNG, () => {
    const fil = laesFarver();
    const fejl: string[] = [];
    for (const [k, f] of Object.entries(fil.farver) as [string, FarveFacit][]) {
      const laengst = Math.max(f.nord.length, f.syd.length);
      if (k !== noegle(f.nord, f.syd)) fejl.push(`${k}: nøglen passer ikke med kortene`);
      if (!f.gKontrolleret) fejl.push(`${k}: G er ikke kontrolleret mod spiltræet`);
      if (f.dele.reduce((a, b) => a + b, 0) !== 13 - f.nord.length - f.syd.length) fejl.push(`${k}: delene`);
      for (const m of f.maal) {
        const hvor = `${k} ${m.stik} stik`;
        const ventet = m.stik > laengst ? 'umulig' : m.stik <= f.G ? 'G' : null;
        if (ventet && m.kilde !== ventet) fejl.push(`${hvor}: ${m.kilde}, reglen giver ${ventet}`);
        if (!ventet && m.kilde !== 'loeser' && m.kilde !== 'dobbeltdummy') fejl.push(`${hvor}: ${m.kilde}`);
        if (m.kilde === 'umulig' && m.chance !== 0) fejl.push(`${hvor}: chancen er ikke 0`);
        if (m.kilde === 'G' && m.chance !== 1) fejl.push(`${hvor}: chancen er ikke 1`);
        if (m.kilde === 'dobbeltdummy' && !(m.chance < KILDE_GRAENSE)) fejl.push(`${hvor}: dobbeltdummy over 20 %`);
        if (m.kilde === 'loeser') {
          if (!m.vinder || !m.taeller || !m.naevner) {
            fejl.push(`${hvor}: løserens tal mangler`);
            continue;
          }
          if (m.vinder.length !== sidninger(f.dele).length) fejl.push(`${hvor}: antal sidninger`);
          const v = vaegte(f.dele, m.vinder);
          if (v.taeller !== m.taeller || v.naevner !== m.naevner) fejl.push(`${hvor}: tæller og nævner passer ikke med sidningerne`);
          if (m.certificeret && m.chance !== Number(m.taeller) / Number(m.naevner)) fejl.push(`${hvor}: chancen er ikke tæller/nævner`);
        }
      }
    }
    expect(fejl.slice(0, 20)).toEqual([]);
  });

  it('sikre stik og G er gennemregningens (alle sidninger)', TUNG, () => {
    const fil = laesFarver();
    const fejl: string[] = [];
    for (const [k, f] of Object.entries(fil.farver) as [string, FarveFacit][]) {
      if (f.sikre !== sikreStikAlle(f.nord, f.syd) || f.G !== garantiAlle(f.nord, f.syd)) fejl.push(k);
    }
    expect(fejl.slice(0, 20)).toEqual([]);
  });
});

describe('Kontrollen af G (accepttest 3)', () => {
  it('stopper ved en uenighed med spiltræet', TUNG, () => {
    // 7 3 / K 8 5 4: G = 0 (esset kan sidde efter kongen, og 7 kort ude giver intet længdestik).
    expect(garantiAlle([7, 3], [13, 8, 5, 4])).toBe(0);
    expect(() => kontrollerG([7, 3], [13, 8, 5, 4], 0)).not.toThrow();
    expect(() => kontrollerG([7, 3], [13, 8, 5, 4], 1)).toThrow(/uenig/i);
    expect(() => kontrollerG([14, 13, 11, 9, 5], [12, 8, 3], 4)).toThrow(/uenig/i);
  });
});

describe('Stikprøven regnes igen med løseren', () => {
  it('små mål i farver.json er løserens tal', LOESER, () => {
    const fil = laesFarver();
    const smaa = Object.values(fil.farver).flatMap((f) => f.maal.filter((m) => m.kilde === 'loeser' && (m.knuder ?? Infinity) <= 3000).map((m) => ({ f, m })));
    const proeve = smaa.filter((_, i) => i % Math.max(1, Math.floor(smaa.length / 25)) === 0).slice(0, 25);
    expect(proeve.length).toBeGreaterThan(10);
    for (const { f, m } of proeve) {
      const tal = loeser(f.nord, f.syd, m.stik);
      expect([m.taeller, m.naevner, m.vinder], `${noegle(f.nord, f.syd)} ${m.stik} stik`).toEqual([tal.taeller, tal.naevner, tal.vinder]);
    }
  });

  it('regnFarve giver farver.json for små farver', LOESER, () => {
    const fil = laesFarver();
    const smaa = BESTILLINGER.filter((b) => b.nord.length + b.syd.length <= 4).slice(0, 5);
    expect(smaa.length).toBe(5);
    for (const b of smaa) expect(regnFarve(b, fil.valg), noegle(b.nord, b.syd)).toEqual(farveFra(fil, b.nord, b.syd));
  });
});
