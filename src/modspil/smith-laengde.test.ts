import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../i18n';
import { harOvelse, lavOpgave } from './model/generator';
import { medMetode, profil } from './model/metoder';
import { facitTekst, opslag, ovelsesNavn, spilbareKort, spoergsmaal, svarValg, vaelgerKort, vedBordet } from './ui/opgavetekst';

/** Smith og længde i første afkast (SPEC-modspil.md, "Flere aftaler"): skærmens tekster og svar passer til facit. */

const P = medMetode(medMetode(profil('standard'), 'forsinket', 'smith'), 'afkast', 'laengdemarkering');

describe('Smith og længde i første afkast på skærmen', () => {
  afterEach(() => setLang('da'));
  for (const ovelse of ['forsinket', 'afkast'] as const) {
    it(`${ovelse}: hver opgave har et spørgsmål, og facit kan vælges, på begge sprog`, { timeout: 60_000 }, () => {
      expect(harOvelse(ovelse, P)).toBe(true);
      const varianter = new Set<string>();
      for (let seed = 1; seed <= 60; seed++) {
        const o = lavOpgave(ovelse, 3, seed, P);
        varianter.add(o.sporgsmaal.variant!);
        for (const sprog of ['da', 'en'] as const) {
          setLang(sprog);
          for (const t of [ovelsesNavn(o), spoergsmaal(o), facitTekst(o), vedBordet(o), opslag(o).tekst, o.forklaring[sprog]]) expect(t).not.toMatch(/undefined|NaN|^$/);
          if (vaelgerKort(o)) {
            expect(o.facit.type).toBe('kort');
            if (o.facit.type === 'kort') for (const k of o.facit.kort) expect(spilbareKort(o)).toContain(k);
          } else if (o.facit.type !== 'kan-ikke-afgoeres') {
            expect(svarValg(o).map((v) => JSON.stringify(v.svar))).toContain(JSON.stringify(o.facit));
          }
        }
      }
      expect([...varianter].sort()).toEqual(['aflaes', 'vaelg']);
    });
  }
  it('Smith stilles kun mod sans', () => {
    for (let seed = 1; seed <= 20; seed++) expect(lavOpgave('forsinket', 3, seed, P).kontrakt).toMatch(/NT/);
  });
});
