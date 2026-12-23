import { describe, expect, it } from 'vitest';
import { valoerer } from '../data/hjaelp';
import type { FarverFil } from './farver';
import { alleOpgaver, basisRaa, farveFra, laesFarver, noegle, PROEVE_FARVER, typeEfterReglen } from './hjaelp';
import { KILDE_GRAENSE, kilder, type Kilde } from './kilder';
import { regnskab, type Kontrakt, type RegnskabFarve } from './regnskab';

/*
 * Accepttest 5 i SPEC-spilplan.md, trin 2, for alle opgaver og bogens spil:
 * - hver kildes chancer er løserens: tæller og nævner er farver.json's (spilplan-facit.ts regner dem med `solve`, og
 *   spilplan-facit.test.ts regner en stikprøve igen), og et mål højst G har chancen 1;
 * - typen (etablering eller knibning) følger reglen med Vest og Øst byttet om, regnet her ud fra sidningerne i
 *   farver.json; trumfning kun, hvor regnskabet har trumfninger;
 * - ingen kilde under 20 % for +1, og ingen farve er udeladt, der har mindst 20 % for +1 eller en trumfning;
 * - kilderne står sorteret: de sikre først, så efter chancen for +1 (ved lige chance ♠ ♥ ♦ ♣).
 * Testen skriver også, hvor mange opgaver med underskud 1 der har en kilde (specen, Afklaret 3: færre end 150 pr.
 * kontrakttype rapporteres, og der laves en supplerende kørsel).
 *
 * Mod en prøvekørsel (SPILPLAN_FARVER) tjekkes kun de opgaver, hvis fire farver står i prøven.
 */

const ALLE = (() => {
  const alle = alleOpgaver();
  if (!PROEVE_FARVER) return alle;
  const fil = laesFarver();
  const i = alle.filter((o) => [0, 1, 2, 3].every((f) => fil.farver[noegle(valoerer(o.nord, f), valoerer(o.syd, f))]));
  console.log(`Prøvekørsel (${PROEVE_FARVER}): ${i.length} af ${alle.length} opgaver har alle fire farver i prøven.`);
  return i;
})();
const TUNG = { timeout: 120_000 };
const FARVE = '♠♥♦♣';

/** Chancen for basis + ekstra i farver.json: løserens tal, 1 for et mål højst G, ellers 0 eller en øvre grænse under 20 %. */
function maalet(fil: FarverFil, nord: number[], syd: number[], stik: number) {
  const m = farveFra(fil, nord, syd).maal.find((x) => x.stik === stik);
  return m ?? null;
}

describe('Kilderne (accepttest 5)', () => {
  it('chancerne er løserens, typen følger reglen, ingen under 20 %, og rækkefølgen er facits', TUNG, () => {
    const fil = laesFarver();
    const fejl: string[] = [];
    const tre = { '3NT': 0, '4M': 0 };
    for (const o of ALLE) {
      const navn = `${o.ref.type} ${o.ref.liste} ${o.ref.indeks}`;
      const r = regnskab(o.kontrakt as Kontrakt, o.nord, o.syd);
      const k: Kilde[] = kilder(r, o.nord, o.syd, (n, s) => farveFra(fil, n, s));
      if (r.underskud === 1 && k.length) tre[o.ref.type]++;

      for (let f = 0; f < 4; f++) {
        const nord = valoerer(o.nord, f);
        const syd = valoerer(o.syd, f);
        const basis = basisRaa(o, f);
        if (r.basis[f] !== basis) fejl.push(`${navn} ${FARVE[f]}: regnskabets stik i farven ${r.basis[f]}, generatoren ${basis}`);
        const plus1 = maalet(fil, nord, syd, basis + 1);
        const trumfninger = r.art === 'farve' ? (r as RegnskabFarve).trumfninger[f] : 0;
        const kilde = k.find((x) => x.farve === f);
        const ventet = trumfninger > 0 || (plus1 !== null && plus1.kilde !== 'dobbeltdummy' && plus1.chance >= KILDE_GRAENSE);
        if (!plus1 && !(basis + 1 > Math.max(nord.length, syd.length))) fejl.push(`${navn} ${FARVE[f]}: farver.json mangler +1`);
        if (Boolean(kilde) !== ventet) {
          fejl.push(`${navn} ${FARVE[f]}: ${kilde ? 'en kilde uden' : 'ingen kilde trods'} 20 % for +1 eller en trumfning`);
          continue;
        }
        if (!kilde) continue;
        // En trumfning er sikker, så den vinder over en etablering eller knibning i samme farve.
        if (trumfninger > 0 && kilde.type !== 'trumfning') fejl.push(`${navn} ${FARVE[f]}: ${kilde.type}, men farven kan trumfes`);
        if (kilde.type === 'trumfning') {
          if (!trumfninger) fejl.push(`${navn} ${FARVE[f]}: trumfning uden trumfninger i regnskabet`);
          if (kilde.trumfninger !== trumfninger || !kilde.sikker) fejl.push(`${navn} ${FARVE[f]}: trumfningen`);
          continue;
        }
        if (kilde.chancer[0]?.chance < KILDE_GRAENSE) fejl.push(`${navn} ${FARVE[f]}: kilde under 20 %`);
        for (const c of kilde.chancer) {
          const m = maalet(fil, nord, syd, basis + c.ekstra);
          if (!m) {
            fejl.push(`${navn} ${FARVE[f]} +${c.ekstra}: står ikke i farver.json`);
            continue;
          }
          const ok =
            m.kilde === 'G'
              ? c.chance === 1 && c.taeller === null
              : m.kilde === 'loeser' && c.taeller === m.taeller && c.naevner === m.naevner && c.chance === m.chance && c.stik === basis + c.ekstra;
          if (!ok) fejl.push(`${navn} ${FARVE[f]} +${c.ekstra}: chancen er ikke løserens`);
        }
        // +2 er med, når løseren giver over 0.
        const plus2 = maalet(fil, nord, syd, basis + 2);
        const har2 = kilde.chancer.some((c) => c.ekstra === 2);
        if (plus2 && plus2.chance > 0 && plus2.kilde !== 'dobbeltdummy' && !har2) fejl.push(`${navn} ${FARVE[f]}: +2 mangler`);
        const type = typeEfterReglen(farveFra(fil, nord, syd).dele, plus1!.kilde === 'loeser' ? plus1!.vinder : undefined);
        if (kilde.type !== type) fejl.push(`${navn} ${FARVE[f]}: ${kilde.type}, reglen giver ${type}`);
      }

      // Rækkefølgen: de sikre først, så efter chancen for +1, ved lige chance farvernes orden.
      for (let i = 1; i < k.length; i++) {
        const a = k[i - 1], b = k[i];
        const foer = a.sikker !== b.sikker ? a.sikker : a.chancer[0].chance !== b.chancer[0].chance ? a.chancer[0].chance > b.chancer[0].chance : a.farve < b.farve;
        if (!foer) fejl.push(`${navn}: ${FARVE[a.farve]} står før ${FARVE[b.farve]}`);
      }
    }
    console.log(`Opgaver med underskud 1 og mindst én kilde: 3NT ${tre['3NT']}, 4M ${tre['4M']} (bogens spil talt med)`);
    expect(fejl.slice(0, 20)).toEqual([]);
  });
});
