import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../i18n';
import { lavOpgave } from './model/generator';
import { aflaesForsinket, kraeverHoejLav, tilspilsart, vaelgAfblokering, vaelgForsinket } from './model/markering';
import { medMetode, profil } from './model/metoder';
import { vaerdiAf } from './model/tekst';
import { honnoerUdspil } from './model/udspil';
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
