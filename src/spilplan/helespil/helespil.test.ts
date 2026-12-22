import { describe, expect, it } from 'vitest';
import { haender, solveBoard, type Kort } from '../dds/dds';
import { ddsNode } from '../dds/node';
import { erFaerdig, erNS, kortRang, lovlige, spilKort, tur, type Loeser } from '../spil/spil';
import { mulberry32 } from '../../engine/rng';
import { bydeform } from '../../sprog/bydeform';
import { fund } from '../../sprog/fagord';
import { SPIL, TEKNIKNAVNE, begynd, krav, modspil, modspilsKandidater, spilEget, vaelgFordeling, vaerste, type HeltSpil, type Parti, type Vendepunkt } from './helespil';

/** Accepttest i SPEC-hele-spil.md: hvert spil spilles med DDS (samme wasm som i appen). */

async function loeser(): Promise<Loeser> {
  const dds = await ddsNode();
  return async (sp) => solveBoard(dds, sp);
}

const spilMedId = (id: string) => SPIL.find((p) => p.id === id)!;

/**
 * Spiller med appens modspil. Nord–Syd tager næste kort fra `linje`, når det er lovligt; ellers det laveste kort, der
 * holder kontrakten. Uden `helt` stopper spillet efter linjens sidste kort; med `helt` spilles alle 13 stik.
 * `tilfaeldig` lader modspillet vælge tilfældigt mellem alle DDS-bedste kort i stedet.
 */
async function koer(p: HeltSpil, linje: string, l: Loeser, { helt = false, tilfaeldig }: { helt?: boolean; tilfaeldig?: number } = {}) {
  const oenske = linje.split(' ');
  const rng = tilfaeldig === undefined ? null : mulberry32(tilfaeldig);
  let parti: Parti = begynd(p);
  let tabt: Vendepunkt | null = null;
  let brugt = 0;
  while (!erFaerdig(parti.s) && (helt || brugt < oenske.length)) {
    if (erNS(tur(parti.s))) {
      // Linjens næste kort; ellers det laveste lovlige kort, der holder kontrakten i alle mulige fordelinger.
      const naeste = oenske[brugt] as Kort;
      let r = lovlige(parti.s).includes(naeste) ? await spilEget(p, parti, naeste, l) : null;
      if (r && (!rng || !r.tabt)) brugt++;
      else {
        r = null;
        for (const k of [...lovlige(parti.s)].sort((a, b) => kortRang(a) - kortRang(b))) {
          r = await spilEget(p, parti, k, l);
          if (!r.tabt) break;
        }
      }
      parti = r!.parti;
      tabt ??= r!.tabt;
    } else if (rng) {
      parti = await vaelgFordeling(p, parti, l);
      const k = await modspilsKandidater(parti, l);
      parti = { ...parti, s: spilKort(parti.s, k[rng.int(k.length)]) };
    } else parti = await modspil(p, parti, l);
  }
  return { parti, tabt, brugt, muligt: (await vaerste(p, parti, l)).stik };
}

/** Den rigtige linje, til kontrakten er sikret, og den fristende linje til fejlen (Nord–Syds kort i rækkefølge). */
const LINJER: Record<string, { rigtig: string; fristende: string }> = {
  h1: { rigtig: 'S4 S2 S6 S5 SA', fristende: 'S4 SA' },
  h2: { rigtig: 'S2 SA', fristende: 'S2 SA D5 D2' },
  h3: { rigtig: 'CA C3 SQ S7 SJ S8 HA H4 HK H8 H5 S9 CK C4 C5', fristende: 'CA C3 SQ S7 SJ S8 D5 DT' },
  h4: { rigtig: 'S4 SA', fristende: 'S4 S2' },
  h5: { rigtig: 'H2 HK D5 D2', fristende: 'H2 HK D5 DA DK' },
  h6: { rigtig: 'CA C3 SQ S7 SJ S8 HA H4 HK H8 HQ C5', fristende: 'CA C3 SQ S7 SJ S8 HA H4 HK H8 HQ S9' },
};

describe('spillene', () => {
  it('der er seks spil: hver teknik én gang, hvor den vinder, og én gang, hvor den kun ligner', () => {
    expect(SPIL).toHaveLength(6);
    for (const t of Object.keys(TEKNIKNAVNE)) expect(SPIL.filter((p) => p.teknik === t).map((p) => p.negativ).sort()).toEqual([false, true]);
  });

  it('hver fordeling har 4 × 13 forskellige kort, udspillet på Vests hånd, og to fordelinger kun flytter Ø-V-kort', () => {
    for (const p of SPIL) {
      const start = haender(p.fordelinger[0]);
      for (const f of p.fordelinger) {
        const h = haender(f);
        for (const s of ['N', 'E', 'S', 'W'] as const) expect(h[s]).toHaveLength(13);
        expect(new Set(Object.values(h).flat()).size).toBe(52);
        expect(h.W).toContain(p.udspil);
        expect([...h.N].sort()).toEqual([...start.N].sort());
        expect([...h.S].sort()).toEqual([...start.S].sort());
      }
    }
  });

  it('forklaringerne er i beskrivende form og husets ord', () => {
    for (const p of SPIL)
      for (const t of p.forklaring) {
        expect(bydeform(t.da)).toEqual([]);
        expect(fund(t.da)).toEqual([]);
      }
  });

  it('hvert spil kan vindes efter udspillet i alle fordelinger', async () => {
    const l = await loeser();
    for (const p of SPIL) expect((await vaerste(p, begynd(p), l)).stik, p.id).toBeGreaterThanOrEqual(krav(p));
  }, 60000);

  it.each(SPIL.map((p) => p.id))('%s: den rigtige linje holder, og den fristende går ned', async (id) => {
    const l = await loeser();
    const p = spilMedId(id);
    const r = await koer(p, LINJER[id].rigtig, l, { helt: true });
    expect(r.brugt).toBe(LINJER[id].rigtig.split(' ').length);
    expect(r.tabt).toBeNull();
    expect(r.parti.s.ns).toBeGreaterThanOrEqual(krav(p));
    const f = await koer(p, LINJER[id].fristende, l);
    expect(f.brugt).toBe(LINJER[id].fristende.split(' ').length);
    expect(f.tabt?.kort).toBe(LINJER[id].fristende.split(' ').at(-1));
    expect(f.muligt).toBeLessThan(krav(p));
  }, 120000);

  it.each(SPIL.map((p) => p.id))('%s: den rigtige linje holder også mod 200 andre udgaver af det bedste modspil', async (id) => {
    const l = await loeser();
    const p = spilMedId(id);
    for (let seed = 1; seed <= 200; seed++) {
      const r = await koer(p, LINJER[id].rigtig, l, { helt: true, tilfaeldig: seed });
      expect(r.parti.s.ns, `seed ${seed}`).toBeGreaterThanOrEqual(krav(p));
    }
  }, 300000);

  it('i elimineringen med to fordelinger går begge gæt mod damen ned', async () => {
    const l = await loeser();
    const p = spilMedId('h3');
    for (const linje of ['CA C3 SQ S7 SJ S8 D5 DT', 'CA C3 SQ S7 SJ SA D4 DJ']) {
      const r = await koer(p, linje, l);
      expect(r.brugt).toBe(linje.split(' ').length);
      expect(r.muligt, linje).toBeLessThan(12);
    }
  }, 60000);
});
