import { describe, expect, it } from 'vitest';
import { haender, solveBoard } from '../dds/dds';
import { ddsNode } from '../dds/node';
import { kortVaerdier, kravStik, nyttSpil, spilKort, trumfFra } from '../spil/spil';
import { SPIL } from './blokade';
import { SPILTEKST } from './ui/tekster';

describe('Indgange og blokader: de 21 spil', () => {
  it('har mindst tre spil af hver type, tre svarmuligheder og en forklaring', () => {
    expect(SPIL).toHaveLength(21);
    for (const type of 'koavds') expect(SPIL.filter((p) => p.id.startsWith(type)).length, type).toBeGreaterThanOrEqual(3);
    for (const p of SPIL) {
      expect(SPILTEKST[p.id].valg, p.id).toHaveLength(3);
      expect(p.tal.valg, p.id).toHaveLength(3);
    }
  });

  it('har 52 forskellige kort, og fordelingen til eget spil passer med Nord, Syd og udspillet', () => {
    for (const p of SPIL) {
      const h = haender(p.fordeling);
      expect(new Set([...h.N, ...h.E, ...h.S, ...h.W]).size, p.id).toBe(52);
      expect(h.W, p.id).toContain(p.udspil);
      const [, oest, , vest] = p.fordeling.split(' ');
      const ens = haender(`N:${p.nord} ${oest} ${p.syd} ${vest}`);
      expect([...h.N].sort(), p.id).toEqual([...ens.N].sort());
      expect([...h.S].sort(), p.id).toEqual([...ens.S].sort());
    }
  });

  it('har tal, hvor den rigtige plan holder mindst tre gange ud af fire og de andre går ned mindst dobbelt så ofte', () => {
    for (const p of SPIL) {
      const rigtig = p.tal.valg[p.svar];
      expect(rigtig, p.id).toBeGreaterThanOrEqual(0.75 * p.tal.af);
      p.tal.valg.forEach((n, i) => {
        if (i === p.svar) return;
        // Et sikkerhedsspil koster kun noget i skæve sidninger: kravet er mindst 8 procentpoint.
        if (p.id.startsWith('s')) expect(rigtig - n, p.id).toBeGreaterThanOrEqual(0.08 * p.tal.af);
        else expect(n, p.id).toBeLessThanOrEqual(0.75 * p.tal.af);
        expect(p.tal.af - n, p.id).toBeGreaterThanOrEqual(2 * (p.tal.af - rigtig));
      });
    }
  });

  it('kan vindes i fordelingen til eget spil (DDS efter udspillet)', async () => {
    const instans = await ddsNode();
    for (const p of SPIL) {
      const s = spilKort(nyttSpil(p.fordeling, trumfFra(p.kontrakt), 'W'), p.udspil);
      const vaerdier = await kortVaerdier(s, async (sp) => solveBoard(instans, sp));
      expect(Math.max(...vaerdier.map((v) => v.stik)), p.id).toBeGreaterThanOrEqual(kravStik(p.kontrakt));
    }
  }, 60000);
});
