import { describe, expect, it } from 'vitest';
import { haender, solveBoard } from '../dds/dds';
import { ddsNode } from '../dds/node';
import { kortVaerdier, kravStik, nyttSpil, spilKort, trumfFra, tur } from '../spil/spil';
import { SPIL, SVAR } from './trumf';
import { FORKLARING } from './ui/tekster';

describe('Træk trumf eller vent?: de 30 spil', () => {
  it('har mindst tre spil til hvert svar og en forklaring til hvert', () => {
    expect(SPIL).toHaveLength(30);
    for (const s of SVAR) expect(SPIL.filter((p) => p.svar === s).length, s).toBeGreaterThanOrEqual(3);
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

  it('trumfkontrol: Syd har to kort i farven, Nord mindst tre, og ét af spillene er et modeksempel', () => {
    const kontrol = SPIL.filter((p) => p.gentager && !p.taber);
    expect(kontrol).toHaveLength(4);
    for (const p of kontrol) {
      const h = haender(p.fordeling);
      expect(p.udspil[0], p.id).toBe(p.gentager);
      expect(h.S.filter((k) => k[0] === p.gentager), p.id).toHaveLength(2);
      expect(h.N.filter((k) => k[0] === p.gentager).length, p.id).toBeGreaterThanOrEqual(3);
    }
    expect(kontrol.filter((p) => p.svar === 'traek').map((p) => p.id)).toEqual(['t04']);
  });

  it('taber på taber: Nord og Øst har to kort i farven, Syd tre, og ét af spillene er et modeksempel', () => {
    const taber = SPIL.filter((p) => p.taber);
    expect(taber.map((p) => [p.id, p.svar])).toEqual([['t05', 'kontrol'], ['t06', 'kontrol'], ['t07', 'trumf']]);
    for (const p of taber) {
      const h = haender(p.fordeling);
      expect((['N', 'E', 'S'] as const).map((s) => h[s].filter((k) => k[0] === p.gentager).length), p.id).toEqual([2, 2, 3]);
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
