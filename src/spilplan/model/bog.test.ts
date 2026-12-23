import { describe, expect, it } from 'vitest';
import { fraPbn, laes, raaSti, valoerer, type Raa } from '../data/hjaelp';
import { kildeTekst } from './forklaring';
import { direkte, farveFra, laesFarver, loeser, typeEfterReglen, type LoeserTal } from './hjaelp';
import type { Kilde, KildeType } from './kilder';
import { kilder } from './kilder';
import { regnskab, type Kontrakt, type RegnskabFarve } from './regnskab';

/*
 * Accepttest 1 i SPEC-spilplan.md, trin 2: bogens spil 1, 2 og 5 (Planen der vinder, kapitel 1, 2 og 5) giver tallene og
 * kilderne i specens tabel (med Franks svar på session 2a). Bordet (Nord) står først.
 *
 * | Spil | Kontrakt | Regnskab | Kilder |
 * | 1 | 3NT af Syd | 8 sikre stik: ♠3 ♥1 ♦3 ♣1 | ♣ etablering, ♦ etablering (3-3) |
 * | 2 | 4♠ af Syd | 4 tabere: ♠0 ♥2 ♦0 ♣2; råd til 3 | ♣ trumfning på bordet (sikker), ♥ spil mod kongen (50 %),
 *   ♦ afkast på bordets fjerde ruder ved 3-3 (ca. 36 %) |
 * | 5 | 3NT af Syd | 8 sikre stik: ♠2 ♥2 ♦3 ♣1 | ♣ sikker, når kongen drives ud (etablering); +2 ved knibning (50 %),
 *   ♦ etablering (ca. 36 %), ♥ etablering (ca. 36 %) |
 *
 * Chancerne er løserens eksakte tal (tæller og nævner), aldrig tastet ind: farverne, som session 2a målte til få
 * sekunder (DIREKTE i hjaelp.ts), regnes her med Farvebehandlings `solve`; resten tages fra farver.json, som
 * spilplan-facit.ts skriver og selv kontrollerer. Tabellen viser kilderne, ikke rækkefølgen (Franks svar 3): facit
 * sorterer efter specens regel (de sikre først, så efter chancen); testen tjekker rækkefølgen i alle tre spil. I spil 1 står
 * ♣ (95,16 %) før ♦ og er etablering (Franks svar på session 2b, spørgsmål 1).
 *
 * Typen følger reglen fra Franks svar 1 (etablering, når mindst halvdelen af chancen kommer fra sidninger, linjen vinder
 * i begge veje). ♣ E B 3 / D 10 5 i spil 5 giver +1 sikkert (G = 2) og +2 ved knibning (Franks svar 2).
 */

interface ForventetKilde {
  farve: number;
  type: KildeType;
  sikker?: boolean;
  /** Typen af +2 efter reglen (kun ♣ i spil 5). */
  plus2?: 'etablering' | 'knibning';
}

const BOG: { bog: number; type: '3NT' | '4M'; kontrakt: Kontrakt; regnskab: number[]; kilder: ForventetKilde[]; orden: boolean }[] = [
  { bog: 1, type: '3NT', kontrakt: '3NT', regnskab: [3, 1, 3, 1], kilder: [{ farve: 3, type: 'etablering' }, { farve: 2, type: 'etablering' }], orden: true },
  {
    bog: 2,
    type: '4M',
    kontrakt: '4S',
    regnskab: [0, 2, 0, 2],
    kilder: [{ farve: 3, type: 'trumfning', sikker: true }, { farve: 1, type: 'knibning' }, { farve: 2, type: 'etablering' }],
    orden: true,
  },
  {
    bog: 5,
    type: '3NT',
    kontrakt: '3NT',
    regnskab: [2, 2, 3, 1],
    kilder: [{ farve: 3, type: 'etablering', sikker: true, plus2: 'knibning' }, { farve: 2, type: 'etablering' }, { farve: 1, type: 'etablering' }],
    orden: true,
  },
];

const TUNG = { timeout: 60_000 };

function spil(bog: number, type: '3NT' | '4M') {
  const o = laes<Raa>(raaSti(type)).faste.find((f) => f.bog === bog);
  if (!o) throw new Error(`spil ${bog} står ikke i datasættet`);
  return fraPbn(o.pbn);
}

const regnet = new Map<string, LoeserTal>();

/** Løserens tal for målet: direkte (én gang pr. mål), når farven er billig, ellers fra farver.json. */
function loeserensTal(nord: number[], syd: number[], stik: number): LoeserTal | 'G' | 0 {
  const d = direkte(nord, syd);
  if (d?.stik.includes(stik)) {
    const n = `${d.navn}|${stik}`;
    if (!regnet.has(n)) regnet.set(n, loeser(nord, syd, stik));
    return regnet.get(n)!;
  }
  const m = farveFra(laesFarver(), nord, syd).maal.find((x) => x.stik === stik);
  if (!m) throw new Error(`farver.json har ikke målet ${stik}`);
  if (m.kilde === 'G') return 'G';
  if (m.kilde !== 'loeser') return 0;
  return { taeller: m.taeller!, naevner: m.naevner!, chance: m.chance, vinder: m.vinder! };
}

describe.each(BOG.map((b) => [b.bog, b] as const))('Bogens spil %i (accepttest 1)', (_, b) => {
  const h = spil(b.bog, b.type);

  it('regnskabet: tallene pr. farve, i alt og underskuddet 1', () => {
    const r = regnskab(b.kontrakt, h.N, h.S);
    if (r.art === 'sans') {
      expect(r.sikre).toEqual(b.regnskab);
      expect([r.iAlt, r.kraevet, r.underskud]).toEqual([8, 9, 1]);
    } else {
      expect([r.trumf, r.trumfhaand, r.kortTrumfhaand]).toEqual([0, 'S', 'N']);
      expect(r.tabere).toEqual(b.regnskab);
      expect([r.iAlt, r.raad, r.underskud]).toEqual([4, 3, 1]);
    }
  });

  it('kilderne med typen og løserens chancer', TUNG, () => {
    const r = regnskab(b.kontrakt, h.N, h.S);
    const fil = laesFarver();
    const k: Kilde[] = kilder(r, h.N, h.S, (n, s) => farveFra(fil, n, s));
    const fundet = k.map((x) => ({ farve: x.farve, type: x.type, ...(x.sikker ? { sikker: true } : {}) }));
    const forventet = b.kilder.map(({ plus2: _, ...x }) => x);
    if (b.orden) expect(fundet).toEqual(forventet);
    else expect([...fundet].sort((p, q) => p.farve - q.farve)).toEqual([...forventet].sort((p, q) => p.farve - q.farve));

    for (const kilde of k) {
      if (kilde.type === 'trumfning') {
        expect((r as RegnskabFarve).trumfninger[kilde.farve], 'trumfninger i farven').toBeGreaterThan(0);
        expect(kilde.chancer[0]).toMatchObject({ ekstra: 1, chance: 1 });
        continue;
      }
      const nord = valoerer(h.N, kilde.farve);
      const syd = valoerer(h.S, kilde.farve);
      for (const c of kilde.chancer) {
        const tal = loeserensTal(nord, syd, c.stik);
        expect(c.stik, 'målet er regnskabets stik + ekstra').toBe(r.basis[kilde.farve] + c.ekstra);
        if (tal === 'G') expect([c.chance, c.taeller]).toEqual([1, null]);
        else if (tal === 0) throw new Error(`${'♠♥♦♣'[kilde.farve]} +${c.ekstra}: en kilde har ikke chancen 0`);
        else expect([c.taeller, c.naevner, c.chance], `${'♠♥♦♣'[kilde.farve]} +${c.ekstra}`).toEqual([tal.taeller, tal.naevner, tal.chance]);
      }
      // Typen følger reglen med Vest og Øst byttet om (for +1); tabellens type står i forventningen ovenfor.
      const plus1 = loeserensTal(nord, syd, r.basis[kilde.farve] + 1);
      const dele = farveFra(fil, nord, syd).dele;
      expect(typeEfterReglen(dele, plus1 === 'G' || plus1 === 0 ? undefined : plus1.vinder), `typen af ${'♠♥♦♣'[kilde.farve]}`).toBe(kilde.type);
      const plus2 = b.kilder.find((x) => x.farve === kilde.farve)?.plus2;
      if (plus2) {
        const tal = loeserensTal(nord, syd, r.basis[kilde.farve] + 2);
        expect(tal === 'G' || tal === 0, `${'♠♥♦♣'[kilde.farve]} +2 er løserens`).toBe(false);
        expect(typeEfterReglen(dele, (tal as LoeserTal).vinder), `typen af +2 i ${'♠♥♦♣'[kilde.farve]}`).toBe(plus2);
        expect(kilde.chancer.map((c) => c.ekstra)).toEqual([1, 2]);
      }
    }
  });

  if (b.bog === 2) {
    it('trumfningen står "på bordet", fordi den korte trumfhånd er Nord', () => {
      const r = regnskab(b.kontrakt, h.N, h.S);
      const fil = laesFarver();
      const trumf = kilder(r, h.N, h.S, (n, s) => farveFra(fil, n, s)).find((x) => x.type === 'trumfning')!;
      expect(kildeTekst(trumf, r).da).toContain('på bordet');
    });
  }
});
