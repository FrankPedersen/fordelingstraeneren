import { describe, expect, it } from 'vitest';
import type { Card } from '../domain/cards';
import { lavOpgave, type Niveau } from './model/generator';
import { laengdekort } from './model/markering';
import { medMetode, profil, type Profil } from './model/metoder';

/** Facit om spilførers længde passer med hans rigtige hånd, når makker viser længden (SPEC-modspil.md, "Makkers længde"). */

const iFarven = (kort: readonly Card[], f: number) => kort.filter((c) => Math.floor(c / 13) === f);

/** Opgaverne med en længde som facit: farven og spilførers rigtige antal i den. */
function taelOp(ovelse: 'markering' | 'afkast', p: Profil, niveauer: readonly Niveau[], seeds: number) {
  const fejl: string[] = [];
  let antal = 0;
  for (const niveau of niveauer) {
    for (let seed = 0; seed < seeds; seed++) {
      const o = lavOpgave(ovelse, niveau, seed, p);
      if (o.facit.type !== 'laengder') continue;
      antal++;
      const vist = o.spillet[o.spillet.length - 1].kort;
      const rigtig = iFarven(o.haender.S, Math.floor(vist / 13)).length;
      if (!o.facit.laengder.includes(rigtig)) fejl.push(`${niveau}/${seed}: ${o.facit.laengder.join(' eller ')}, spilfører har ${rigtig}`);
    }
  }
  return { antal, fejl };
}

describe('Facit om spilførers længde passer med hans hånd', () => {
  it('Aflæs markeringen efter ALA-kongen', { timeout: 120_000 }, () => {
    for (const p of [profil('kompendiet'), medMetode(profil('standard'), 'honnoerudspil', 'ala-mod-sans')]) {
      const { antal, fejl } = taelOp('markering', p, [2, 3, 4], 2000);
      expect(antal).toBeGreaterThan(20);
      expect(fejl).toEqual([]);
    }
  });
  it('Aflæs afkastet med længdemarkering', { timeout: 120_000 }, () => {
    for (const laengde of ['hoejt-lavt-lige', 'lavt-hoejt-lige'] as const) {
      const p = medMetode(medMetode(profil('standard'), 'afkast', 'laengdemarkering'), 'laengde', laengde);
      const { antal, fejl } = taelOp('afkast', p, [3, 4, 5], 1000);
      expect(antal).toBeGreaterThan(20);
      expect(fejl).toEqual([]);
    }
  });
  it('kortet, der viser længden, er det laveste eller det højeste under B', () => {
    const p = profil('standard'); // højt-lavt = lige
    expect(laengdekort([9, 8, 5], [14, 13, 6, 3, 2, 12, 11, 10], p)).toBe(5);
    expect(laengdekort([12, 9, 4, 3], [14, 13, 10], p)).toBe(9);
    expect(laengdekort([12, 11], [14, 13], p)).toBeNull();
    // 4 fra 4 2 er blandt de to laveste, læseren ikke kan se, og ville vise et ulige antal.
    expect(laengdekort([4, 2], [14, 13, 3], p)).toBeNull();
  });
});
