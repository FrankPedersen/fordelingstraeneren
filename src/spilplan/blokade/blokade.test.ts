import { describe, expect, it } from 'vitest';
import { haender, solveBoard, type Kort } from '../dds/dds';
import { ddsNode } from '../dds/node';
import { kortVaerdier, kravStik, lovlige, nyttSpil, spilKort, trumfFra, tur } from '../spil/spil';
import { SPIL, type BlokadeSpil } from './blokade';
import { SPILTEKST } from './ui/tekster';

/** Stillingen efter udspillet og de viste stik; hvert kort skal være lovligt. */
function stilling(p: BlokadeSpil) {
  return [p.udspil, ...(p.forspil ?? [])].reduce((s, k) => {
    expect(lovlige(s), p.id).toContain(k);
    return spilKort(s, k as Kort);
  }, nyttSpil(p.fordeling, trumfFra(p.kontrakt), 'W'));
}

describe('Indgange og blokader: de 27 spil', () => {
  it('har mindst tre spil af hver type, tre svarmuligheder og en forklaring', () => {
    expect(SPIL).toHaveLength(27);
    for (const type of 'koavdstm') expect(SPIL.filter((p) => p.id.startsWith(type)).length, type).toBeGreaterThanOrEqual(3);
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

  it('har tal, hvor den rigtige plan holder mindst tre gange ud af fire (trumfkup 70 %) og de andre går ned mindst dobbelt så ofte', () => {
    for (const p of SPIL) {
      const rigtig = p.tal.valg[p.svar];
      expect(rigtig, p.id).toBeGreaterThanOrEqual((p.id.startsWith('t') ? 0.7 : 0.75) * p.tal.af);
      p.tal.valg.forEach((n, i) => {
        if (i === p.svar) return;
        // Et sikkerhedsspil koster kun noget i skæve sidninger: kravet er mindst 8 procentpoint.
        if (p.id.startsWith('s')) expect(rigtig - n, p.id).toBeGreaterThanOrEqual(0.08 * p.tal.af);
        else expect(n, p.id).toBeLessThanOrEqual(0.75 * p.tal.af);
        expect(p.tal.af - n, p.id).toBeGreaterThanOrEqual(2 * (p.tal.af - rigtig));
      });
    }
  });

  it('trumfkup: teksten passer med de viste stik, og kun t03 har en trumf tilbage på bordet', () => {
    for (const p of SPIL.filter((x) => x.id.startsWith('t'))) {
      const s = stilling(p);
      const trumf = p.kontrakt[1];
      const antal = (h: 'N' | 'E' | 'S' | 'W') => s.haender[h].filter((k) => k[0] === trumf).length;
      expect(tur(s), p.id).toBe('S');
      expect(p.forspil!.filter((_, i) => i % 4 === 3).slice(0, 3), p.id).toEqual(['DK', 'DQ', 'C3']);
      expect(s.haender.E, p.id).toContain(`${trumf}J`);
      expect([antal('E'), antal('W'), antal('N')], p.id).toEqual([2, 0, p.id === 't03' ? 1 : 0]);
      expect(antal('S'), p.id).toBe(p.id === 't03' ? 3 : 4);
    }
  });

  it("Morton's Fork: Vest har klør es, og bordet har konge og dame", () => {
    for (const p of SPIL.filter((x) => x.id.startsWith('m'))) {
      const h = haender(p.fordeling);
      expect(h.W, p.id).toContain('CA');
      for (const k of ['CK', 'CQ']) expect(h.N, p.id).toContain(k);
      expect(h.S, p.id).toContain('C4');
      expect(SPILTEKST[p.id].foer!.da, p.id).toContain('♣E');
    }
  });

  it('kan vindes i fordelingen til eget spil (DDS, hvor valget står)', async () => {
    const instans = await ddsNode();
    for (const p of SPIL) {
      const s = stilling(p);
      const vaerdier = await kortVaerdier(s, async (sp) => solveBoard(instans, sp));
      expect(s.ns + Math.max(...vaerdier.map((v) => v.stik)), p.id).toBeGreaterThanOrEqual(kravStik(p.kontrakt));
    }
  }, 60000);
});
