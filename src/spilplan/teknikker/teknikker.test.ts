import { describe, expect, it } from 'vitest';
import { solveBoard } from '../dds/dds';
import { ddsNode } from '../dds/node';
import { haender } from '../dds/dds';
import type { Tekst } from '../model/forklaring';
import type { Loeser } from '../spil/spil';
import { bydeform } from '../../sprog/bydeform';
import { fund } from '../../sprog/fagord';
import { STILLINGER, TEKNIKNAVNE, antalStik, dom, facit, lovligeKort, syd } from './teknikker';

/**
 * Accepttest 1–4 i SPEC-avancerede-teknikker.md, trin 1: hver stilling kontrolleres mod DDS (wasm, samme løser som i appen):
 * nøglekortene er præcis de lovlige kort, der giver `kraev`, og alle andre taber mindst ét stik.
 */

async function loeser(): Promise<Loeser> {
  const dds = await ddsNode();
  return async (sp) => solveBoard(dds, sp);
}

describe('stillingerne', () => {
  it('der er 12 stillinger med unikke id, kendte teknikker og lige mange kort pr. hånd', () => {
    expect(STILLINGER).toHaveLength(12);
    expect(new Set(STILLINGER.map((p) => p.id)).size).toBe(12);
    for (const p of STILLINGER) {
      expect(Object.keys(TEKNIKNAVNE)).toContain(p.teknik);
      const h = haender(p.pbn);
      const antal = antalStik(p);
      expect(antal).toBeGreaterThanOrEqual(2);
      expect(antal).toBeLessThanOrEqual(6);
      for (const s of ['N', 'E', 'S', 'W'] as const) expect(h[s]).toHaveLength(antal);
      const alle = [...h.N, ...h.E, ...h.S, ...h.W];
      expect(new Set(alle).size, p.id).toBe(alle.length);
    }
  });

  it('hver teknik har en positiv stilling, og der er mindst fire negative', () => {
    for (const t of Object.keys(TEKNIKNAVNE)) {
      expect(STILLINGER.some((p) => p.teknik === t && !p.negativ), t).toBe(true);
    }
    expect(STILLINGER.filter((p) => p.negativ).length).toBeGreaterThanOrEqual(4);
  });

  it('sværheden vokser (ikke aftagende) gennem rækken', () => {
    const s = STILLINGER.map((p) => p.svaerhed);
    expect(s).toEqual([...s].sort((a, b) => a - b));
  });

  it('DDS: nøglekortene er præcis de kort, der holder kravet, og andre kort taber (højst tre nøglekort)', async () => {
    const l = await loeser();
    for (const p of STILLINGER) {
      const f = await facit(p, l);
      expect(f.bedste, `${p.id}: kravet`).toBe(p.kraev);
      const noegle = f.kort.filter((k) => k.noegle).map((k) => k.kort).sort();
      expect(noegle, `${p.id}: nøglekort`).toEqual([...p.noegle].sort());
      expect(noegle.length, p.id).toBeLessThanOrEqual(3);
      expect(f.kort.some((k) => !k.noegle), `${p.id}: mindst ét kort taber`).toBe(true);
      // Alle Syds lovlige kort er med i facit.
      expect(f.kort.map((k) => k.kort).sort(), p.id).toEqual([...lovligeKort(p)].sort());
      expect(syd(p).length).toBe(antalStik(p));
    }
  }, 120_000);

  it('dommen: nøglekort giver 10 XP, andre kort 0 og viser, hvad de kostede', async () => {
    const l = await loeser();
    const p = STILLINGER[0];
    const f = await facit(p, l);
    expect(dom(p, p.noegle[0], f)).toEqual({ rigtigt: true, xp: 10, kostede: 0 });
    const forkert = f.kort.find((k) => !k.noegle)!;
    const d = dom(p, forkert.kort, f);
    expect(d.rigtigt).toBe(false);
    expect(d.xp).toBe(0);
    expect(d.kostede).toBeGreaterThan(0);
    expect(() => dom(p, 'D2', f)).toThrow();
  }, 60_000);
});

function tjek(hvor: string, t: Tekst): string[] {
  const fejl: string[] = [];
  if (!t.da.trim() || !t.en.trim()) fejl.push(`${hvor}: tom tekst`);
  fejl.push(...fund(t.da).map((f) => `${hvor}: "${f.word}" (husets ord: ${f.house}) i "${t.da}"`));
  fejl.push(...bydeform(t.da).map((b) => `${hvor}: bydeform "${b}" i "${t.da}"`));
  const m = t.en.match(/[æøåÆØÅ]|\b(og|af|til|med|ikke|eller|kort|stik|kontrakten)\b/i);
  if (m) fejl.push(`${hvor}: dansk "${m[0]}" i "${t.en}"`);
  return fejl;
}

describe('teksterne', () => {
  it('forklaringerne og teknikkernes navne er på begge sprog i beskrivende form med husets ord', () => {
    const fejl: string[] = [];
    for (const [id, n] of Object.entries(TEKNIKNAVNE)) fejl.push(...tjek(id, n));
    for (const p of STILLINGER) {
      expect(p.forklaring.length, p.id).toBeGreaterThanOrEqual(1);
      expect(p.forklaring.length, p.id).toBeLessThanOrEqual(3);
      p.forklaring.forEach((t, i) => fejl.push(...tjek(`${p.id}[${i}]`, t)));
    }
    expect(fejl).toEqual([]);
  });

  it('ingen makkernavne på sitet', () => {
    const tekst = JSON.stringify(STILLINGER) + JSON.stringify(TEKNIKNAVNE);
    expect(tekst).not.toMatch(/Karina/i);
  });
});
