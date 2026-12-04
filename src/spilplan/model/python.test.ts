import { describe, expect, it } from 'vitest';
import { alleOpgaver } from './hjaelp';
import { regnskab, type Kontrakt } from './regnskab';

/*
 * Accepttest 4 i SPEC-spilplan.md, trin 2: Python og TS er enige. Generatorens regnskab (tools/spilplan/raa/<type>.json,
 * `regnskab` i regnskab.py) er lig med modellens for alle opgaver og bogens spil: sikre stik pr. farve i 3NT; trumfen,
 * trumfhånden, G, tabere pr. farve og trumfningerne pr. farve i 4♥/4♠; i alt og underskuddet.
 */

const ALLE = alleOpgaver();

describe('Python og TS er enige (accepttest 4)', () => {
  it(`regnskabet for alle ${ALLE.length} opgaver`, { timeout: 60_000 }, () => {
    const fejl: string[] = [];
    for (const o of ALLE) {
      const navn = `${o.ref.type} ${o.ref.liste} ${o.ref.indeks}${o.bog ? ` (spil ${o.bog})` : ''}`;
      const r = regnskab(o.kontrakt as Kontrakt, o.nord, o.syd);
      const g = o.raa;
      if (r.iAlt !== g.iAlt || r.underskud !== g.underskud) fejl.push(`${navn}: i alt eller underskud`);
      if (r.art === 'sans') {
        if (!('sikre' in g) || r.sikre.join() !== g.sikre.join()) fejl.push(`${navn}: sikre stik`);
      } else {
        if (!('tabere' in g)) {
          fejl.push(`${navn}: generatoren har ikke et farveregnskab`);
          continue;
        }
        if (['S', 'H'][r.trumf] !== g.trumf || r.trumfhaand !== g.trumfhaand) fejl.push(`${navn}: trumfen eller trumfhånden`);
        if (r.garanti.join() !== g.garanti.join()) fejl.push(`${navn}: G`);
        if (r.tabere.join() !== g.tabere.join()) fejl.push(`${navn}: tabere`);
        if (r.trumfninger.join() !== g.trumfninger.join()) fejl.push(`${navn}: trumfninger`);
      }
    }
    expect(fejl.slice(0, 20)).toEqual([]);
    expect(ALLE.length).toBe(603);
  });
});
