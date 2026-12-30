import { describe, expect, it } from 'vitest';
import { haender, solveBoard, type Kort, type Spiller } from '../dds/dds';
import { ddsNode } from '../dds/node';
import { erFaerdig, erNS, kortRang, kortVaerdier, lovlige, spilKort, stikVinder, tur, type Loeser, type Stilling } from '../spil/spil';
import { bydeform } from '../../sprog/bydeform';
import { fund } from '../../sprog/fagord';
import { AABNE_NAVNE, SLUTSTILLINGER, fastModspil, slutstilling, vurder } from './aabne';

/**
 * Accepttest for Åbne kort (SPEC-aabne-kort.md): kravet kan nås, og i hver bedste spillelinje er der mindst to
 * afgørende kort, hvor kun én gruppe ligeværdige kort holder, og tommelfingerreglen ikke giver den.
 */

async function loeser(): Promise<Loeser> {
  const dds = await ddsNode();
  return async (sp) => solveBoard(dds, sp);
}

const SPILLERE: Spiller[] = ['N', 'E', 'S', 'W'];

/** Ligeværdige kort: nabokort blandt de kort, der stadig er i spil. */
function grupper(s: Stilling): Kort[][] {
  const lov = lovlige(s);
  const ud: Kort[][] = [];
  for (const farve of 'SHDC') {
    const mine = lov.filter((k) => k[0] === farve);
    if (!mine.length) continue;
    const alle = [...SPILLERE.flatMap((p) => s.haender[p]), ...s.stik].filter((k) => k[0] === farve).sort((a, b) => kortRang(b) - kortRang(a));
    let nu: Kort[] = [];
    for (const k of alle) {
      if (mine.includes(k)) nu.push(k);
      else if (nu.length) {
        ud.push(nu);
        nu = [];
      }
    }
    if (nu.length) ud.push(nu);
  }
  return ud;
}

/** Tommelfingerreglen: lavt i 2. hånd, højt i 3., stik billigt i 4., ellers en top; ved afkast det laveste. */
function regelKort(s: Stilling): Kort[] {
  const lov = lovlige(s);
  const lavest = (k: Kort[]) => [...k].sort((a, b) => kortRang(a) - kortRang(b))[0];
  const hoejest = (k: Kort[]) => [...k].sort((a, b) => kortRang(b) - kortRang(a))[0];
  if (!s.stik.length) {
    const toppe = [...'SHDC']
      .map((f) => SPILLERE.flatMap((p) => s.haender[p]).filter((k) => k[0] === f))
      .filter((k) => k.length)
      .map(hoejest)
      .filter((k) => lov.includes(k));
    return toppe.length ? toppe : [hoejest(lov)];
  }
  const spiller = tur(s);
  const vinder = (kort: Kort[]) => stikVinder(kort, s.udspiller, s.trumf);
  const foerer = () => erNS(vinder(s.stik)) === erNS(spiller);
  if (lov[0][0] !== s.stik[0][0]) {
    const trumf = lov.filter((k) => k[0] === s.trumf);
    if (trumf.length && !foerer()) return [lavest(trumf)];
    const andre = lov.filter((k) => k[0] !== s.trumf);
    return [lavest(andre.length ? andre : lov)];
  }
  if (s.stik.length === 1) return [lavest(lov)];
  if (s.stik.length === 2) return [hoejest(lov)];
  if (foerer()) return [lavest(lov)];
  const tager = lov.filter((k) => vinder([...s.stik, k]) === spiller);
  return [lavest(tager.length ? tager : lov)];
}

/** Det mindste antal afgørende valg på tværs af alle bedste linjer. */
async function afgoerende(start: Stilling, l: Loeser): Promise<number> {
  const husk = new Map<string, number>();
  async function gaa(s: Stilling): Promise<number> {
    if (erFaerdig(s)) return 0;
    const noegle = JSON.stringify([SPILLERE.map((p) => [...s.haender[p]].sort()), s.udspiller, s.stik, s.ns]);
    const gammel = husk.get(noegle);
    if (gammel !== undefined) return gammel;
    let r: number;
    if (!erNS(tur(s))) r = await gaa(spilKort(s, await fastModspil(s, l)));
    else {
      const v = await kortVaerdier(s, l);
      const bedst = Math.max(...v.map((x) => x.stik));
      const g = grupper(s);
      const gode = g.filter((x) => v.find((y) => y.kort === x[0])!.stik === bedst);
      const regel = regelKort(s);
      const taeller = g.length >= 2 && gode.length === 1 && !gode[0].some((k) => regel.includes(k));
      let min = Infinity;
      for (const x of gode) min = Math.min(min, await gaa(spilKort(s, x[x.length - 1])));
      r = min + (taeller ? 1 : 0);
    }
    husk.set(noegle, r);
    return r;
  }
  return gaa(start);
}

describe('slutstillingerne', () => {
  it('der er 12 stillinger på 6–7 kort med nye id, kendte teknikker og voksende sværhed', () => {
    expect(SLUTSTILLINGER).toHaveLength(12);
    expect(SLUTSTILLINGER.map((p) => p.id)).toEqual(Array.from({ length: 12 }, (_, i) => `t${23 + i}`));
    for (const p of SLUTSTILLINGER) {
      expect(Object.keys(AABNE_NAVNE)).toContain(p.teknik);
      const h = haender(p.pbn);
      expect(h.S.length).toBeGreaterThanOrEqual(6);
      expect(h.S.length).toBeLessThanOrEqual(9);
      for (const s of SPILLERE) expect(h[s]).toHaveLength(h.S.length);
      const alle = SPILLERE.flatMap((s) => h[s]);
      expect(new Set(alle).size, p.id).toBe(alle.length);
    }
    const sv = SLUTSTILLINGER.map((p) => p.svaerhed);
    expect(sv).toEqual([...sv].sort((a, b) => a - b));
  });

  it('DDS: kravet er det højst mulige, og der er mindst to afgørende kort i hver bedste linje', async () => {
    const l = await loeser();
    for (const p of SLUTSTILLINGER) {
      const s = slutstilling(p);
      const v = await kortVaerdier(s, l);
      expect(Math.max(...v.map((x) => x.stik)), `${p.id}: kravet`).toBe(p.kraev);
      expect(await afgoerende(s, l), p.id).toBeGreaterThanOrEqual(2);
    }
  }, 300_000);

  it('vurderingen viser, hvad et kort koster, og hvad der så højst kan nås', async () => {
    const l = await loeser();
    const p = SLUTSTILLINGER[0];
    const s = slutstilling(p);
    const v = await kortVaerdier(s, l);
    for (const x of v) {
      const d = await vurder(s, x.kort, l);
      expect(d.koster).toBe(p.kraev - x.stik);
      expect(d.muligt).toBe(x.stik);
      expect(d.bedste.length).toBeGreaterThan(0);
    }
    await expect(vurder(s, 'D2', l)).rejects.toThrow();
  }, 60_000);

  it('teksterne er på begge sprog i beskrivende form med husets ord', () => {
    const fejl: string[] = [];
    const tekster = [...Object.values(AABNE_NAVNE), ...SLUTSTILLINGER.flatMap((p) => p.forklaring)];
    for (const t of tekster) {
      if (!t.da.trim() || !t.en.trim()) fejl.push('tom tekst');
      fejl.push(...fund(t.da).map((f) => `"${f.word}" i "${t.da}"`), ...bydeform(t.da).map((b) => `bydeform "${b}" i "${t.da}"`));
      if (/[æøåÆØÅ]/.test(t.en)) fejl.push(`dansk i "${t.en}"`);
    }
    expect(fejl).toEqual([]);
  });
});
