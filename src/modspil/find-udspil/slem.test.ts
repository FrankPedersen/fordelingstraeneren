import { describe, expect, it } from 'vitest';
import { lavFindUdspil, pulje, udspilFacit, type Datasaet } from '../model/findUdspil';
import type { Niveau } from '../model/generator';
import { udspilPris } from '../model/udspilPris';
import { datasaet, PROFILER, SLEM } from './hjaelp';

/*
 * Udspil mod slem (docs/specs/SPEC-udspil-slem-og-blokader.md, del 1): facit er chancen for at sætte. Udspil inden for
 * 2 procentpoint af det bedste er lige gode, en opgave bruges kun, når mindst én farve er 5 procentpoint dårligere, og
 * niveau 1–2 kræver et forspring på 5 procentpoint. Regnet her for sig selv ud fra datasættets antal sætninger.
 */

const data: Datasaet = datasaet();
const TUNG = { timeout: 120_000 };

describe.each(SLEM)('%s', (id) => {
  it('har 400 fordelinger, og mindst 45 opgaver er brugbare', () => {
    expect(data[id].fordelinger).toBe(400);
    expect(data[id].opgaver.length).toBe(id === 'S9-slem-farve' ? 200 : 135);
    for (const [, profil] of PROFILER) {
      expect(pulje(4, profil, data).filter((r) => r.situation === id).length).toBeGreaterThanOrEqual(45);
    }
  });

  it('facit er farverne inden for 2 procentpoint af den bedste chance, og puljen følger grænserne', TUNG, () => {
    for (const [, profil] of PROFILER) {
      data[id].opgaver.forEach((o, indeks) => {
        const f = udspilFacit(id, o, profil);
        const pct = f.tabel.map((r) => (100 * r.saet) / 400);
        const top = Math.max(...pct);
        expect(f.farver).toEqual(f.tabel.filter((_, i) => top - pct[i] < 2 - 1e-9).map((r) => r.farve).sort((a, b) => a - b));
        const sorteret = [...pct].sort((a, b) => b - a);
        expect(f.klar).toBe(sorteret.length < 2 || sorteret[0] - sorteret[1] >= 5 - 1e-9);
        const brugbar = top - Math.min(...pct) >= 5 - 1e-9;
        for (const niveau of [2, 3, 4] as Niveau[]) {
          const med = pulje(niveau, profil, data).some((r) => r.situation === id && r.indeks === indeks);
          const forventet = brugbar && (niveau === 4 || (niveau === 2 ? f.klar && !f.afviger : !f.afviger));
          expect(med, `${id} ${indeks} niveau ${niveau}`).toBe(forventet);
        }
      });
    }
  });

  it('prisen er forskellen i chancen for at sætte, og forklaringen nævner den', () => {
    const profil = PROFILER[0][1];
    for (let seed = 1; seed <= 200; seed++) {
      const o = lavFindUdspil(3, seed, profil, data);
      if (o.situation !== id) continue;
      expect(o.facit.slem).toBe(true);
      expect(o.forklaring.da).toContain('af fordelingerne');
      const top = Math.max(...o.facit.tabel.map((r) => r.saet));
      const daarlig = o.facit.tabel.reduce((a, r) => (r.saet < a.saet ? r : a));
      if (o.facit.farver.includes(daarlig.farve)) continue;
      const pris = udspilPris(o, { kort: daarlig.kort[0] }).pris!;
      expect(Math.abs(pris - Math.round(((top - daarlig.saet) * 10000) / 400))).toBeLessThanOrEqual(1);
      return;
    }
    throw new Error('Ingen opgave fundet');
  });
});
