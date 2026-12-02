import { describe, expect, it } from 'vitest';
import { antalOpgaver, appSti, kontrolSti, laes, opsaetning, TYPER, type AppData, type Kontrol } from './hjaelp';

/*
 * Accepttest 3 i SPEC-spilplan.md, trin 1: dobbeltdummy-tallene stemmer for alle opgaver i stikprøven. Rød, indtil Frank
 * har kørt generatoren og derefter `python tools/spilplan/kontrol.py`, som regner hver tyvende opgave (5 %) og bogens spil
 * igen med DDS-tabellen (calc_dd_table, en anden indgang i DDS end generatorens solve_board) og skriver
 * tools/spilplan/raa/kontrol.json. Testen sammenligner med appens data, så den også fanger en fil, der er ændret bagefter.
 */

const fil = opsaetning();

describe.each(TYPER.map((t) => [t] as const))('%s', (type) => {
  it('dobbeltdummy-tallene stemmer for alle opgaver i stikprøven (accepttest 3)', () => {
    const kontrol = laes<Kontrol>(kontrolSti(), 'python tools/spilplan/kontrol.py');
    const app = laes<AppData>(appSti(type));
    const k = kontrol.kontrakter[type];
    expect(k, `${type} står i kontrol.json`).toBeDefined();
    expect(k.opgaver).toBe(app.opgaver.length);
    expect(app.opgaver).toHaveLength(antalOpgaver(fil));

    // Stikprøven: hver tyvende opgave (opgave 1, 21, …), mindst 5 %, og alle bogens spil.
    expect(kontrol.hver).toBe(20);
    const forventet = [
      ...app.opgaver.flatMap((_, i) => (i % kontrol.hver === 0 ? [`opgave ${i + 1}`] : [])),
      ...app.faste.map((f) => `bog ${f.bog}`),
    ];
    expect(k.stikproeve.map((x) => x.noegle)).toEqual(forventet);
    expect(20 * (forventet.length - app.faste.length)).toBeGreaterThanOrEqual(app.opgaver.length);

    for (const x of k.stikproeve) {
      const [art, tal] = x.noegle.split(' ');
      const o = art === 'opgave' ? app.opgaver[Number(tal) - 1] : app.faste.find((f) => f.bog === Number(tal))!;
      expect([x.seed, x.pbn, x.kontrakt], `${type} ${x.noegle}: opgaven`).toEqual([o.seed, o.pbn, o.kontrakt]);
      expect(x.faktisk, `${type} ${x.noegle}: den faktiske fordeling`).toBe(o.dd.faktisk);
      expect(x.fordelinger, `${type} ${x.noegle}: fordelingerne`).toEqual(o.dd.fordelinger);
      expect(x.ens).toBe(true);
    }
    expect(k.afvigelser).toBe(0);
  });
});
