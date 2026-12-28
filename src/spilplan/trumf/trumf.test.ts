import { describe, expect, it } from 'vitest';
import { haender, solveBoard } from '../dds/dds';
import { ddsNode } from '../dds/node';
import { kortVaerdier, kravStik, nyttSpil, spilKort, trumfFra, tur } from '../spil/spil';
import { SPIL, SVAR } from './trumf';
import { FORKLARING } from './ui/tekster';

describe('Træk trumf eller vent?: de femten spil', () => {
  it('har tre spil til hvert svar og en forklaring til hvert', () => {
    expect(SPIL).toHaveLength(15);
    for (const s of SVAR) expect(SPIL.filter((p) => p.svar === s)).toHaveLength(3);
    for (const p of SPIL) expect(FORKLARING[p.id]).toBeTruthy();
  });

  it('har 52 forskellige kort, og fordelingen til eget spil passer med Nord, Syd og udspillet', () => {
    for (const p of SPIL) {
      const h = haender(p.fordeling);
      const alle = [...h.N, ...h.E, ...h.S, ...h.W];
      expect(new Set(alle).size, p.id).toBe(52);
      expect(h.W, p.id).toContain(p.udspil);
      const [, oest, , vest] = p.fordeling.split(' ');
      const ens = haender(`N:${p.nord} ${oest} ${p.syd} ${vest}`);
      expect([...h.N].sort(), p.id).toEqual([...ens.N].sort());
      expect([...h.S].sort(), p.id).toEqual([...ens.S].sort());
    }
  });

  it('har tal, hvor den rigtige plan holder mindst tre gange ud af fire og tydeligt oftere end fristelsen', () => {
    for (const p of SPIL) {
      expect(p.tal.rigtig, p.id).toBeGreaterThanOrEqual(0.75 * p.tal.af);
      expect(p.tal.af - p.tal.anden, p.id).toBeGreaterThanOrEqual(2 * (p.tal.af - p.tal.rigtig));
      expect(p.fristelse, p.id).not.toBe(p.svar);
    }
  });

  it('kan vindes i fordelingen til eget spil (DDS efter udspillet)', async () => {
    const instans = await ddsNode();
    for (const p of SPIL) {
      const s = spilKort(nyttSpil(p.fordeling, trumfFra(p.kontrakt), 'W'), p.udspil);
      expect(tur(s), p.id).toBe('N');
      const vaerdier = await kortVaerdier(s, async (sp) => solveBoard(instans, sp));
      expect(Math.max(...vaerdier.map((v) => v.stik)), p.id).toBeGreaterThanOrEqual(kravStik(p.kontrakt));
    }
  }, 60000);
});
