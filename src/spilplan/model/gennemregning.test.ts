import { describe, expect, it } from 'vitest';
import { garanti, sikreStik as sikreTrin1, tabere as tabereTrin1 } from '../data/hjaelp';
import { garantiAlle, sikreStikAlle, sikrerAlle, tabereAlle } from './bruteforce';
import { garanteredeStik, sikreStik, tabere } from './farve';
import { alleOpgaver, farveFra, laesFarver, noegle, trumfhaand, valoerer } from './hjaelp';

/*
 * Accepttest 3 i SPEC-spilplan.md, trin 2: modellen og den uafhængige gennemregning (bruteforce.ts: alle sidninger, uden
 * løseren) giver samme sikre stik og tabere for alle farver i datasættet. Sikre stik regnes for alle farver i begge
 * kontrakttyper, tabere for 4♥/4♠-opgavernes farver med opgavens trumfhånd. G sammenlignes for alle farver.
 *
 * Anden halvdel: spilplan-facit.ts finder samme G med Farvebehandlings spiltræ for de farver, det regner. Scriptet
 * skriver G og `gKontrolleret` i farver.json og stopper ved en uenighed (det sidste prøves i spilplan-facit.test.ts).
 *
 * Gennemregningen er selv kontrolleret mod trin 1's kontrol (src/spilplan/data/hjaelp.ts, en lukket regel for sikre stik
 * og et spil med hullernes antal for G), som er tjekket mod løserens spiltræ i trin 1.
 */

const TUNG = { timeout: 120_000 };

interface Farve {
  nord: number[];
  syd: number[];
  trumfhaand: ('N' | 'S')[];
}

/** Hver farvekombination i datasættet én gang med de trumfhænder, den står med. */
function farver(): Farve[] {
  const ud = new Map<string, Farve>();
  for (const o of alleOpgaver()) {
    for (let f = 0; f < 4; f++) {
      const nord = valoerer(o.nord, f);
      const syd = valoerer(o.syd, f);
      const k = noegle(nord, syd);
      const fa = ud.get(k) ?? { nord, syd, trumfhaand: [] };
      const t = trumfhaand(o);
      if (t && !fa.trumfhaand.includes(t)) fa.trumfhaand.push(t);
      ud.set(k, fa);
    }
  }
  return [...ud.values()];
}

const FARVER = farver();

describe('Den uafhængige gennemregning er enig med trin 1’s kontrol (forudsætning for accepttest 3)', () => {
  it(`sikre stik, G og tabere for alle ${FARVER.length} farver i datasættet`, TUNG, () => {
    const fejl: string[] = [];
    for (const f of FARVER) {
      const k = noegle(f.nord, f.syd);
      if (sikreStikAlle(f.nord, f.syd) !== sikreTrin1(f.nord, f.syd)) fejl.push(`${k}: sikre stik`);
      if (garantiAlle(f.nord, f.syd) !== garanti(f.nord, f.syd)) fejl.push(`${k}: G ${garantiAlle(f.nord, f.syd)} mod ${garanti(f.nord, f.syd)}`);
      for (const t of f.trumfhaand) {
        const lang = t === 'N' ? f.nord : f.syd;
        if (tabereAlle(f.nord, f.syd, t) !== tabereTrin1(lang, f.nord, f.syd)) fejl.push(`${k}: tabere med trumfhånd ${t}`);
      }
    }
    expect(fejl.slice(0, 20)).toEqual([]);
  });

  it('testen kan se forskel: specens eksempler', () => {
    expect(sikreStikAlle([14, 13, 12, 3, 2], [6, 5, 4])).toBe(3);
    expect(sikreStikAlle([14, 12, 5], [13, 4, 3])).toBe(3);
    expect(sikreStikAlle([13, 12, 11], [4, 3])).toBe(0);
    expect(tabereAlle([13, 8, 5, 4], [7, 3], 'S')).toBe(2);
    expect(tabereAlle([12, 8, 3], [14, 13, 11, 9, 5], 'S')).toBe(0);
    expect(tabereAlle([4, 3], [13, 12, 2], 'S')).toBe(2);
    expect(garantiAlle([13, 12, 11], [4, 3])).toBe(2);
    expect(sikrerAlle([14, 11, 3], [12, 10, 5], 3)).toBe(false);
  });
});

describe('Modellen og gennemregningen (accepttest 3)', () => {
  it('samme sikre stik, G og tabere for alle farver i datasættet', TUNG, () => {
    const fejl: string[] = [];
    for (const f of FARVER) {
      const k = noegle(f.nord, f.syd);
      if (sikreStik(f.nord, f.syd) !== sikreStikAlle(f.nord, f.syd)) fejl.push(`${k}: sikre stik`);
      if (garanteredeStik(f.nord, f.syd) !== garantiAlle(f.nord, f.syd)) fejl.push(`${k}: G`);
      for (const t of f.trumfhaand) if (tabere(f.nord, f.syd, t) !== tabereAlle(f.nord, f.syd, t)) fejl.push(`${k}: tabere med trumfhånd ${t}`);
    }
    expect(fejl.slice(0, 20)).toEqual([]);
  });

  it('farver.json har G fra spiltræet, og det er modellens og gennemregningens G', TUNG, () => {
    const fil = laesFarver();
    const fejl: string[] = [];
    for (const f of FARVER) {
      const e = farveFra(fil, f.nord, f.syd);
      const k = noegle(f.nord, f.syd);
      if (!e.gKontrolleret) fejl.push(`${k}: G er ikke kontrolleret mod spiltræet`);
      if (e.G !== garantiAlle(f.nord, f.syd)) fejl.push(`${k}: G ${e.G} i farver.json, ${garantiAlle(f.nord, f.syd)} i gennemregningen`);
      if (e.sikre !== sikreStikAlle(f.nord, f.syd)) fejl.push(`${k}: sikre stik i farver.json`);
    }
    expect(fejl.slice(0, 20)).toEqual([]);
  });
});
