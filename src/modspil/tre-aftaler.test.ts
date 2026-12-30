import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../i18n';
import { lavOpgave } from './model/generator';
import { forklarUdspil, hentDatasaet, makkersMelding, udspilFacit } from './model/findUdspil';
import { aflaesForsinket, kraeverHoejLav, tilspilsart, vaelgAfblokering, vaelgForsinket } from './model/markering';
import { medMetode, profil } from './model/metoder';
import { vaerdiAf } from './model/tekst';
import { honnoerUdspil, udspilIMakkersFarve } from './model/udspil';
import { defaultMsSaved, readMsSaved } from './storage';
import { aftale, facitTekst, opslag, spilbareKort, spoergsmaal, svarValg, vaelgerKort, vedBordet } from './ui/opgavetekst';

/** Fransk Smith, konge for afblokering og udspil i makkers farve (30. december 2026, SPEC-modspil.md, "Flere aftaler"). */

const FRANSK = medMetode(profil('standard'), 'forsinket', 'fransk-smith');
const KONGE = medMetode(profil('standard'), 'honnoerudspil', 'konge-for-afblokering');
afterEach(() => setLang('da'));

describe('Fransk Smith', () => {
  it('udspilleren og hans makker signalerer modsat hinanden', () => {
    expect(aflaesForsinket(8, 3, FRANSK, 'E')).toEqual({ type: 'forsinket', vaerdi: 'god' });
    expect(aflaesForsinket(3, 8, FRANSK, 'E')).toEqual({ type: 'forsinket', vaerdi: 'ikke-god' });
    expect(aflaesForsinket(3, 8, FRANSK, 'W')).toEqual({ type: 'forsinket', vaerdi: 'god' });
    expect(aflaesForsinket(8, 3, FRANSK, 'W')).toEqual({ type: 'forsinket', vaerdi: 'ikke-god' });
    expect([kraeverHoejLav('god', FRANSK, 'E'), kraeverHoejLav('god', FRANSK, 'W')]).toEqual([true, false]);
    expect([vaelgForsinket([9, 5, 2], 'god', FRANSK, 'E'), vaelgForsinket([9, 5, 2], 'god', FRANSK, 'W')]).toEqual([9, 2]);
  });
  it('Smith og omvendt Smith er ens for begge modspillere', () => {
    for (const [id, vaerdi] of [['smith', 'god'], ['omvendt-smith', 'ikke-god']] as const) {
      const p = medMetode(profil('standard'), 'forsinket', id);
      for (const fra of ['W', 'E'] as const) expect(aflaesForsinket(8, 3, p, fra)).toEqual({ type: 'forsinket', vaerdi });
    }
  });
});

describe('Konge for afblokering', () => {
  it('kongen spilles fra de stærkeste farver og ellers esset eller damen', () => {
    const tabel: [number[], number | 'table-feeling' | null][] = [
      [[14, 13, 11, 10], 13],
      [[14, 13, 12, 10, 4], 13],
      [[14, 13, 12, 5], 14],
      [[14, 13, 6, 2], 14],
      [[14, 13, 7, 6, 2], 'table-feeling'],
      [[13, 12, 11, 3], 13],
      [[13, 12, 10, 3], 13],
      [[13, 12, 6, 3], 12],
      [[13, 12], null],
      [[12, 11, 9, 2], 12],
      [[11, 10, 9, 2], 11],
    ];
    for (const [h, kort] of tabel) expect(honnoerUdspil(h, 'sans', KONGE), h.join()).toBe(kort);
    expect(honnoerUdspil([14, 13, 11, 10], 'farve', KONGE)).toBe(14);
  });
  it('makker lægger sin honnør og viser ellers længden', () => {
    expect(vaelgAfblokering([14, 6, 2], KONGE)).toBe(14);
    expect(vaelgAfblokering([11, 6, 2], KONGE)).toBe(11);
    expect(vaelgAfblokering([9, 6], KONGE)).toBe(9);
    expect(vaelgAfblokering([9, 6, 2], KONGE)).toBe(2);
    expect(vaelgAfblokering([9, 6], medMetode(KONGE, 'laengde', 'lavt-hoejt-lige'))).toBe(6);
    expect(tilspilsart('3NT', 14, KONGE)).toBe('kald');
    expect(tilspilsart('3NT', 12, KONGE)).toBe('kald');
  });
  it('opgaverne har spørgsmål, svar og forklaring på begge sprog, og begge slags kort kommer', { timeout: 60_000 }, () => {
    let honnoer = 0;
    let laengde = 0;
    let aflaes = 0;
    for (const ovelse of ['vaelg-kort', 'markering'] as const) {
      for (let seed = 1; seed <= 1500; seed++) {
        const o = lavOpgave(ovelse, 3, seed, KONGE);
        if (o.kontrakt !== '3NT' || vaerdiAf(o.spillet[0].kort) !== 13) continue;
        for (const sprog of ['da', 'en'] as const) {
          setLang(sprog);
          for (const t of [spoergsmaal(o), facitTekst(o), vedBordet(o), opslag(o).tekst, o.forklaring[sprog]]) expect(t).not.toMatch(/undefined|NaN|^$/);
        }
        if (vaelgerKort(o)) {
          expect(o.sporgsmaal.onske).toBe('kongen');
          expect(aftale(o)?.tekst).toBeTruthy();
          if (o.facit.type !== 'kort') throw new Error('facit er ikke et kort');
          expect(spilbareKort(o)).toContain(o.facit.kort[0]);
          if (vaerdiAf(o.facit.kort[0]) > 10) honnoer++;
          else laengde++;
        } else {
          aflaes++;
          if (o.facit.type === 'laengder') expect(svarValg(o).map((v) => JSON.stringify(v.svar))).toContain(JSON.stringify(o.facit));
        }
      }
    }
    expect(Math.min(honnoer, laengde, aflaes)).toBeGreaterThan(5);
  });
});

describe('Udspil i makkers farve', () => {
  it('data fra før kategorien får "som i andre farver" uden fejl', () => {
    const gammel = JSON.parse(JSON.stringify(defaultMsSaved()));
    delete gammel.metoder['makkers-farve'];
    const { saved, problems } = readMsSaved(gammel);
    expect(problems).toEqual([]);
    expect(saved.metoder['makkers-farve']).toBe('som-andre-farver');
  });
});

describe('Udspil i makkers farve', () => {
  const MOD_SANS = medMetode(profil('standard'), 'makkers-farve', 'honnoer-mod-sans');
  const STOETTE = medMetode(profil('standard'), 'makkers-farve', 'efter-stoette');
  it('lavt med honnør, højt uden, toppen fra doubleton og to honnører i træk', () => {
    const tabel: [number[], number][] = [[[9, 7, 5], 9], [[9, 7, 5, 2], 9], [[13, 7, 5], 5], [[14, 12, 4, 2], 2], [[12, 11, 5], 12], [[13, 4], 13], [[8, 3], 8], [[6], 6], [[10, 9, 4], 10]];
    for (const [h, kort] of tabel) {
      expect(udspilIMakkersFarve(h, 'sans', false, MOD_SANS), h.join()).toBe(kort);
      expect(udspilIMakkersFarve(h, 'farve', true, STOETTE), h.join()).toBe(kort);
    }
  });
  it('ellers følger udspillet de andre aftaler', () => {
    expect(udspilIMakkersFarve([9, 7, 5], 'farve', true, MOD_SANS)).toBeNull();
    expect(udspilIMakkersFarve([9, 7, 5], 'sans', false, STOETTE)).toBeNull();
    expect(udspilIMakkersFarve([9, 7, 5], 'sans', true, profil('standard'))).toBeNull();
  });
  it('makkers melding læses af forløbet', () => {
    expect(makkersMelding(['E:1H', 'S:1NT', 'W:P', 'N:3NT'])).toEqual({ farve: 1, stoettet: false });
    expect(makkersMelding(['E:1H', 'S:1S', 'W:2H', 'N:4S'])).toEqual({ farve: 1, stoettet: true });
    expect(makkersMelding(['S:1NT', 'W:P', 'N:3NT', 'E:P'])).toBeNull();
  });
  it('Find udspillet følger aftalen, når makker har åbnet med 1♥, og forklaringen nævner den', async () => {
    const data = await hentDatasaet();
    const i = data['S7-makker-aabnet'].opgaver.findIndex((o) => {
      const h = o.vest.filter((c) => Math.floor(c / 13) === 1).map(vaerdiAf);
      return h.length === 4 && Math.max(...h) < 11;
    });
    const o = data['S7-makker-aabnet'].opgaver[i];
    const top = Math.max(...o.vest.filter((c) => Math.floor(c / 13) === 1));
    const f = udspilFacit('S7-makker-aabnet', o, MOD_SANS);
    expect(f.tabel.find((r) => r.farve === 1)!.kort).toEqual([top]);
    if (f.farver.includes(1)) expect(forklarUdspil('S7-makker-aabnet', o, MOD_SANS, 'kort').forklaring.da).toContain('honnør vises mod sans');
  });
});

describe('Svarmulighederne efter kongen', () => {
  it('har altid begge pariteter, også når svaret er "Kan ikke afgøres"', () => {
    for (const p of [KONGE, profil('standard'), profil('kompendiet')]) {
      for (const niveau of [2, 3] as const) {
        for (let seed = 0; seed < 300; seed += 3) {
          const o = lavOpgave('markering', niveau, seed, p);
if (tilspilsart(o.kontrakt, vaerdiAf(o.spillet[0].kort), p) !== 'laengde') continue;
          const valg = svarValg(o).filter((v) => v.svar.type === 'laengder');
          expect(valg.length, `${niveau}/${seed}`).toBeGreaterThanOrEqual(2);
        }
      }
    }
  }, 30_000);
});
