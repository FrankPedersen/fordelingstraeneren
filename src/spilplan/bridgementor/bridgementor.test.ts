import { describe, expect, it } from 'vitest';
import { solveBoard } from '../dds/dds';
import { ddsNode } from '../dds/node';
import { mulberry32 } from '../../engine/rng';
import { kortVaerdier, erFaerdig, erNS, kravStik, lovlige, spilKort, tur, type Loeser } from '../spil/spil';
import { SPIL, afslut, begynd, forbi, laesBm, modspillet, stopFor, tomtBm, tvilling } from './bridgementor';

const loeser: Loeser = async (sp) => solveBoard(await ddsNode(), sp);

describe('BridgeMentor: spillene', () => {
  it('er seksten spil i otte par med hver sin tvilling', () => {
    expect(SPIL.map((p) => p.id)).toEqual(Array.from({ length: 16 }, (_, i) => `b${String(i + 1).padStart(2, '0')}`));
    for (const p of SPIL) {
      expect(tvilling(p)?.par).toBe(p.par);
      expect(p.planer[p.rigtig]).toBeTruthy();
      expect(p.hint).toHaveLength(3);
      expect(p.stop.length).toBeGreaterThan(0);
    }
  });

  it.each(SPIL.map((p) => [p.id, p] as const))('%s: kan vindes uden stop mod appens modspil, og stoppet kan nås', async (_, p) => {
    let parti = begynd(p);
    let stoppet = 0;
    while (!erFaerdig(parti.s)) {
      const s = parti.s;
      if (!erNS(tur(s))) {
        parti = await modspillet(p, parti, loeser);
        continue;
      }
      stoppet += lovlige(s).filter((k) => stopFor(p, s, k)).length;
      const v = (await kortVaerdier(s, loeser)).filter((x) => !stopFor(p, s, x.kort));
      const bedst = Math.max(...v.map((x) => x.stik));
      parti = { ...parti, s: spilKort(s, v.find((x) => x.stik === bedst)!.kort) };
    }
    expect(parti.s.ns).toBeGreaterThanOrEqual(kravStik(p.kontrakt));
    // Står stoppet ikke på den bedste vej, spilles tilfældige lovlige kort, til det findes.
    for (let seed = 1; stoppet === 0 && seed <= 10; seed++) {
      const rng = mulberry32(seed);
      let x = begynd(p);
      while (stoppet === 0 && !erFaerdig(x.s)) {
        if (!erNS(tur(x.s))) x = await modspillet(p, x, loeser);
        else {
          const lov = lovlige(x.s);
          stoppet += lov.filter((k) => stopFor(p, x.s, k)).length;
          x = { ...x, s: spilKort(x.s, lov[rng.int(lov.length)]) };
        }
      }
    }
    expect(stoppet).toBeGreaterThan(0);
  }, 60000);

  it('b13: en harmløs trumfning stoppes ikke, når modparten er uden trumf, og kritikken er forbi', () => {
    const p = SPIL[12];
    const s = begynd(p).s;
    const stilling = { ...s, haender: { N: [], E: ['H9'], W: ['H8'], S: ['S2', 'D2'] }, stik: ['HQ', 'H9'], udspiller: 'N' as const };
    expect(stopFor(p, { ...stilling, haender: { ...stilling.haender, E: ['S9'] } }, 'S2')).toBeTruthy();
    expect(stopFor(p, stilling, 'S2')).toBeNull();
    expect(forbi(p, stilling)).toBe(true);
  });

  it('XP kun første gang uden stop, tvillingen kommer igen efter et stop, og gemte data renses', () => {
    const p = SPIL[0];
    const a = afslut(tomtBm(), p, { holdt: true, stop: 1, hint: 0 }, '2026-12-29');
    expect(a.xp).toBe(0);
    expect(a.gemt.loest).toEqual(['b01']);
    expect(a.gemt.igen.b02.due).toBe('2026-12-30');
    expect(a.gemt.vaerktoej).toContain('tael-tabere');
    const b = afslut(tomtBm(), p, { holdt: true, stop: 0, hint: 2 }, '2026-12-29');
    expect(b.xp).toBe(10);
    expect(afslut(b.gemt, p, { holdt: true, stop: 0, hint: 0 }, '2026-12-30').xp).toBe(0);
    expect(afslut(tomtBm(), p, { holdt: true, stop: 2, hint: 0 }, '2026-12-29').loest).toBe(false);
    expect(laesBm(a.gemt)).toEqual(a.gemt);
    expect(laesBm({ loest: ['b01', 'b01', 'x', 3], igen: { b02: { box: 9 } } })).toEqual({ ...tomtBm(), loest: ['b01'] });
  });
});
