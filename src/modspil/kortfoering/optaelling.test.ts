import { describe, expect, it } from 'vitest';
import type { Kort } from '../../spilplan/dds/dds';
import data from '../content/kortfoering.json';
import { forloebet, kortene, makkerAf, OPGAVER, opgaverI, situationen, trumfen, type Opgave } from './kortfoering';
import { hpI, makkersHp, sikreStik, svarTal, udfyldt } from './optaelling';

const RANG = 'AKQJT98765432';
const FARVER = 'SHDC';
const hp = (k: readonly Kort[]) => hpI(k.map((x) => x[1]).join(''));

/** Kortet, Vest spiller ud fra en farve efter aftalen: toppen af en følge, fjerdehøjeste, højeste af to og tre små, laveste af tre med honnør. */
function udspilFra(kort: readonly Kort[]): string[] {
  const r = kort.map((k) => k[1]).sort((a, b) => RANG.indexOf(a) - RANG.indexOf(b));
  if (r.length < 3) return [r[0]];
  const foelge = 'AKQJT'.includes(r[0]) && RANG.indexOf(r[1]) === RANG.indexOf(r[0]) + 1 && 'KQJT9'.includes(r[1]);
  const ud = foelge ? [r[0], r[1]] : [];
  if (r.length >= 4) return [...ud, r[3]];
  return [...ud, 'AKQJT'.includes(r[0]) ? r[2] : r[0]];
}

/** Alle måder at dele de skjulte kort mellem Syd og makker, som passer med stikkene, meldingerne og udspillet. */
function delinger(o: Opgave) {
  const s = situationen(o);
  const makker = makkerAf(o.plads);
  const lagt = { S: [] as Kort[], M: [] as Kort[] };
  const renonce = { S: new Set<string>(), M: new Set<string>() };
  for (const stik of [...s.stik, s.igang])
    for (const x of stik) {
      const h = x.spiller === 'S' ? 'S' : x.spiller === makker ? 'M' : null;
      if (!h) continue;
      lagt[h].push(x.kort);
      if (x.kort[0] !== stik[0].kort[0]) renonce[h].add(stik[0].kort[0]);
    }
  const kendte = new Set<Kort>([...kortene(o.nord), ...kortene(o.dig), ...o.spillet]);
  const alle = [...FARVER].flatMap((f) => [...RANG].map((r) => `${f}${r}` as Kort));
  const skjult = alle.filter((k) => !kendte.has(k));
  const [lav, hoej] = forloebet(o).hp;
  const jaevn = forloebet(o).kontrakt.endsWith('NT');
  const trumf = trumfen(o);
  const ud = o.spillet[0];
  const former = new Set<string>();
  const hos = new Set<string>();
  const vaelg = (i: number, syd: Kort[], mk: Kort[]) => {
    if (syd.length + lagt.S.length > 13 || mk.length + lagt.M.length > 13) return;
    if (i < skjult.length) {
      const k = skjult[i];
      if (!renonce.S.has(k[0])) vaelg(i + 1, [...syd, k], mk);
      if (!renonce.M.has(k[0])) vaelg(i + 1, syd, [...mk, k]);
      return;
    }
    const S = [...lagt.S, ...syd];
    const n = hp(S);
    if (n < lav || n > hoej) return;
    const form = [...FARVER].map((f) => S.filter((k) => k[0] === f).length);
    if (jaevn && !['4333', '4432', '5332'].includes([...form].sort((a, b) => b - a).join(''))) return;
    if (trumf && form[FARVER.indexOf(trumf)] < 5) return;
    if (makker === 'W' && !udspilFra([...lagt.M, ...mk].filter((k) => k[0] === ud[0])).includes(ud[1])) return;
    former.add(form.join('='));
    hos.add(syd.includes(o.noegle!) ? 'S' : 'M');
  };
  vaelg(0, [], []);
  return { former: [...former], hos: [...hos], vist: hp(lagt.S) };
}

describe('Tæl spilføreren ned', () => {
  it.each(opgaverI('optaelling').map((o) => [o.id, o] as const))(
    '%s: præcis én fordeling passer, og nøglekortets plads følger',
    (_, o) => {
      const d = delinger(o);
      expect(d.former).toEqual([o.optael!.form.join('=')]);
      expect(d.vist).toBe(o.optael!.vist);
      expect(d.hos.length === 1 ? d.hos[0] : null).toBe(o.optael!.hos);
      expect([...kortene(o.nord), ...kortene(o.dig), ...o.spillet]).not.toContain(o.noegle);
    },
    60_000,
  );

  it('har alle tre svar blandt opgaverne', () => {
    expect(new Set(opgaverI('optaelling').map((o) => o.optael!.hos))).toEqual(new Set(['S', 'M', null]));
  });

  it('udfylder den fjerde farve af sig selv', () => {
    expect(udfyldt([3, 2, null, null])).toEqual([3, 2, null, null]);
    expect(udfyldt([3, 2, 3, null])).toEqual([3, 2, 3, 5]);
    expect(udfyldt([6, 5, 4, null])).toEqual([6, 5, 4, null]);
    expect(udfyldt([4, 4, 4, 4])).toEqual([4, 4, 4, 4]);
  });
});

describe('Planlægning i stik 1', () => {
  it('begynder med makkers udspil og bordets kort, og makkers hp passer i eksemplet', () => {
    for (const o of opgaverI('stik1')) {
      expect(o.spillet, o.id).toHaveLength(2);
      const r = makkersHp(o);
      expect(r.dig + r.bordet + r.syd + r.makker, o.id).toBe(40);
      expect(hpI(o.eksempel.makker), o.id).toBeLessThanOrEqual(r.makker);
      expect([0, 1, 2, 3], o.id).toContain(sikreStik(o));
    }
  });

  it('tæller de sikre stik fra esset og ned', () => {
    const med = (nord: string) => sikreStik({ ...OPGAVER[0], nord });
    expect(med('AKQ2.AJ3.KQ4.432')).toBe(4);
    expect(med('KQJ.QJ2.JT98.K32')).toBe(0);
  });

  it('har facit blandt fire forskellige svar over eller lig nul', () => {
    for (const o of OPGAVER.filter((x) => x.tema === 'stik1' || x.optael)) {
      const facit = o.optael ? o.optael.vist : makkersHp(o).makker;
      const svar = svarTal(o, facit);
      expect(svar, o.id).toContain(facit);
      expect(new Set(svar).size, o.id).toBe(4);
      expect(Math.min(...svar), o.id).toBeGreaterThanOrEqual(0);
    }
  });
});

it('meldeforløbene har Syds hp fra kravene', () => {
  for (const f of Object.values(data.forloeb)) {
    expect(f.hp).toHaveLength(2);
    expect(f.syd.da).toContain(`${f.hp[0]}–${f.hp[1]} hp`);
  }
});
