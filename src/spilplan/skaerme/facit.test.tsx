// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../../i18n';
import type { Svar } from '../model/dom';
import { bedoem } from '../model/dom';
import { dobbeltdummyLinjer, forbehold, kildeTekst, regelTekst, underskudTekst } from '../model/forklaring';
import { haender } from '../model/datasaet';
import { bogensOpgave, haandFacit, type SpilplanOpgave } from '../model/opgaver';
import {
  BOG_TYPE,
  celler,
  data,
  dom,
  domElement,
  etiket,
  FARVER,
  farveTekst,
  foer,
  haandTekst,
  opgaveFra,
  opgaveRef,
  raekker,
  taet,
  visOpgave,
} from './hjaelp';

/*
 * Accepttest 5 i SPEC-spilplan.md, trin 3: facit for bogens spil 1, 2 og 5 viser regnskabet farve for farve, kilderne i
 * tabellen med to decimaler (fx 95,16 % og 26,48 % i spil 1), I ord, alle fire hænder og dobbeltdummy, i rækkefølgen
 * fra specen (board 11C); Om tallene er foldet sammen.
 *
 * Accepttest 8: facit i opgave 0 har den nye linje (♦ D986 / E52 og ♥ 9654 / 87 som i specen).
 *
 * Grænsefladen står øverst i hjaelp.tsx: `Opgave` med `svar`, dommen med `data-dom`, etiketterne ("Regnskabet",
 * "Kilderne, den sikreste først", "I ord", "Bogens pointe", "Tempoet", "Alle fire hænder"), de to `<table>`, `<details>`
 * med "Om tallene" og knappen "Næste opgave".
 */

afterEach(() => {
  cleanup();
  setLang('da');
});

/** Svaret i mock-up'en: spil 5 og 2 med det rigtige tal, spil 1 med ♣ alene (halvt rigtigt, board 11C). */
const SVAR: Record<number, Svar> = { 5: { tal: 8 }, 2: { tal: 4 }, 1: { farver: [3] } };

/** Procenten i tabellen: "95,16%" (uden mellemrum), "sikker" eller "–". */
const celle = (c: number | undefined) => (c === undefined ? '–' : c === 1 ? 'sikker' : `${(100 * c).toFixed(2).replace('.', ',')}%`);

/** Det mindste element omkring etiketten, der også har teksten (fx sektionen "Alle fire hænder" med Vests hånd). */
function sektion(etiketten: HTMLElement, indhold: string): HTMLElement {
  let e: HTMLElement | null = etiketten;
  while (e && !taet(e.textContent).includes(taet(indhold))) e = e.parentElement;
  expect(e, `sektionen med "${etiketten.textContent}" og "${indhold}"`).not.toBeNull();
  return e!;
}

/** Elementet med den egne tekst (et afsnit som regellinjen), det første efter `efter`. */
function linje(tekst: string, efter?: Node): HTMLElement {
  const alle = [...document.body.querySelectorAll<HTMLElement>('*')].filter((e) => (e.textContent ?? '').trim() === tekst && ![...e.children].some((c) => (c.textContent ?? '').trim() === tekst));
  const e = alle.find((x) => !efter || foer(efter, x));
  expect(e, `linjen "${tekst}"${efter ? ' efter det forrige' : ''}`).toBeTruthy();
  return e!;
}

function facit(spil: number): { o: SpilplanOpgave; svar: Svar } {
  const o = bogensOpgave(BOG_TYPE[spil], data());
  const svar = SVAR[spil];
  visOpgave(o, { svar, art: 'dagens', nummer: 2 });
  return { o, svar };
}

describe('Facit for bogens spil (accepttest 5, trin 3)', () => {
  for (const spil of [1, 2, 5]) {
    it(`spil ${spil}: dommen, Regnskabet, Kilderne, I ord, ${spil === 2 ? '' : 'Bogens pointe, '}Alle fire hænder, Om tallene og Næste opgave i den rækkefølge`, () => {
      const { o, svar } = facit(spil);
      const r = o.facit.regnskab;
      const k = o.facit.kilder;

      // 1. Dommen med dommen fra modellen og "Dit svar"/"Dit valg".
      const d = domElement()!;
      expect(d).not.toBeNull();
      expect(dom()).toBe(bedoem(o, svar).dom);
      expect(screen.getByRole('heading', { name: bedoem(o, svar).tekst.da })).toBeTruthy();
      expect(document.body.textContent).toContain('tal' in svar ? `Dit svar: ${svar.tal}` : `Dit valg: ${svar.farver.map((f) => FARVER[f]).join(', ')}`);

      // 2. Regnskabet: regellinjen, tabellen farve for farve og I alt, og underskuddet.
      const regnskabet = etiket('Regnskabet');
      expect(foer(d, regnskabet)).toBe(true);
      const regel = linje(regelTekst(r).da, regnskabet);
      const [tabel, kildeTabel] = screen.getAllByRole('table');
      expect(foer(regel, tabel)).toBe(true);
      const rk = raekker(tabel);
      for (let f = 0; f < 4; f++) {
        const c = celler(rk[f]);
        const tal = r.art === 'sans' ? r.sikre[f] : r.tabere[f];
        expect(c[0].startsWith(FARVER[f]), `række ${f + 1}: ${c}`).toBe(true);
        expect(c.slice(1, 3), `${FARVER[f]}: Nord og Syd`).toEqual([farveTekst(o.haender.nord, f), farveTekst(o.haender.syd, f)]);
        expect(c[c.length - 1].startsWith(String(tal)) || c[c.length - 1].endsWith(String(tal)), `${FARVER[f]}: ${tal}`).toBe(true);
        expect(taet(rk[f].textContent).includes('(trumf)'), `${FARVER[f]}: (trumf)`).toBe(r.art === 'farve' && r.trumf === f);
      }
      const iAlt = rk.find((x) => taet(x.textContent).startsWith('Ialt'));
      expect(iAlt, 'rækken I alt').toBeTruthy();
      expect(taet(iAlt!.textContent)).toBe(`Ialt${r.iAlt}`);
      const underskud = linje(underskudTekst(r).da, tabel);

      // 3. Kilderne, den sikreste først: tabellen med to decimaler, linjen om kolonnerne og I ord.
      const kilderne = etiket('Kilderne, den sikreste først');
      expect(foer(underskud, kilderne) && foer(kilderne, kildeTabel)).toBe(true);
      expect(taet(kildeTabel.textContent)).toContain('+1stik');
      expect(taet(kildeTabel.textContent)).toContain('+2stik');
      const kr = raekker(kildeTabel);
      expect(kr.map((x) => celler(x)[0])).toEqual(k.map((x) => FARVER[x.farve]));
      k.forEach((x, i) => {
        const c = celler(kr[i]);
        expect(c[1].startsWith(x.type), `${FARVER[x.farve]}: typen`).toBe(true);
        expect(c.slice(2), `${FARVER[x.farve]}: +1 og +2`).toEqual([celle(x.chancer[0]?.chance), celle(x.chancer[1]?.chance)]);
      });
      if (spil === 1) {
        expect(celler(kr[0]).slice(2)).toEqual(['95,16%', '26,48%']);
        expect(celler(kr[1]).slice(2)).toEqual(['47,74%', '–']);
      }
      const iOrd = etiket('I ord');
      expect(foer(kildeTabel, iOrd)).toBe(true);
      let sidst: Node = iOrd;
      for (const x of k) sidst = linje(kildeTekst(x, r).da, sidst);
      linje('Ved flere kilder vælges den sikreste.', iOrd);

      // 4. Bogens pointe (spil 1 og 5); ingen Tempoet, da dobbeltdummy holder i 5 af 10 eller flere.
      const hænder = etiket('Alle fire hænder');
      if (spil === 2) expect(screen.queryByText('Bogens pointe')).toBeNull();
      else {
        const pointe = etiket('Bogens pointe');
        expect(foer(sidst, pointe) && foer(pointe, hænder)).toBe(true);
      }
      expect(screen.queryByText('Tempoet')).toBeNull();

      // 5. Alle fire hænder med Vest og Øst og dobbeltdummy-linjerne.
      expect(foer(sidst, hænder)).toBe(true);
      const s = sektion(hænder, haandTekst(o.haender.vest));
      expect(taet(s.textContent)).toContain(haandTekst(o.haender.oest));
      expect(taet(s.textContent)).toContain(haandTekst(o.haender.nord));
      expect(taet(s.textContent)).toContain(haandTekst(o.haender.syd));
      expect(s.textContent).not.toContain('Regnskabet');
      for (const t of dobbeltdummyLinjer(r, o.facit.dd)) expect(s.textContent).toContain(t.da);

      // 6. Om tallene, foldet sammen, med forbeholdene.
      const details = [...document.querySelectorAll('details')].find((x) => x.querySelector('summary')?.textContent?.trim() === 'Om tallene');
      expect(details, 'Om tallene').toBeTruthy();
      expect(details!.open).toBe(false);
      expect(foer(hænder, details!)).toBe(true);
      for (const t of forbehold(r)) expect(details!.textContent).toContain(t.da);

      // 7. Næste opgave.
      expect(foer(details!, screen.getByRole('button', { name: 'Næste opgave' }))).toBe(true);
    });
  }

  it('opgaven før svaret: Vest og Øst er "?", og deres kort står ikke på skærmen', () => {
    for (const spil of [1, 2, 5]) {
      const o = bogensOpgave(BOG_TYPE[spil], data());
      visOpgave(o);
      const tekst = taet(document.body.textContent);
      expect(tekst, `spil ${spil}: Vests kort`).not.toContain(haandTekst(o.haender.vest));
      expect(tekst, `spil ${spil}: Østs kort`).not.toContain(haandTekst(o.haender.oest));
      expect(tekst).toContain(haandTekst(o.haender.nord));
      expect(tekst).toContain(haandTekst(o.haender.syd));
      expect(document.body.textContent).toMatch(/Nord · bordet/);
      expect(document.body.textContent).toMatch(/Syd · dig/);
      expect((document.body.textContent ?? '').match(/\?/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
      expect(domElement()).toBeNull();
      cleanup();
    }
  });
});

describe('Facit i opgave 0 (accepttest 8, trin 3)', () => {
  it('sikre stik: "♦ D986 / E52: 1 stik kan tages fra toppen …" efter dommen og reglen', () => {
    const o = opgaveFra(0, opgaveRef('3NT', 1), 2);
    visOpgave(o, { svar: { tal: 1 } });
    expect(dom()).toBe('rigtigt');
    const regel = linje(regelTekst(o.facit.regnskab).da, domElement()!);
    linje('♦ D986 / E52: 1 stik kan tages fra toppen uden at afgive stikket, også i den værste sidning.', regel);
    expect(screen.queryAllByRole('table')).toHaveLength(0);
    cleanup();
    setLang('en');
    visOpgave(o, { svar: { tal: 1 } });
    expect(document.body.textContent).toContain('♦ Q986 / A52');
  }, 30_000);

  it('tabere: "Syd har 2 kort i ♥, og farven giver 0 garanterede stik med bordets ♥ 9654 som dækning. …" og "Dit svar: 3"', () => {
    const o = opgaveFra(0, opgaveRef('4M', 1), 1);
    visOpgave(o, { svar: { tal: 3 } });
    expect(dom()).toBe('forkert');
    expect(screen.getByRole('heading', { name: 'Forkert: trumfhånden har 2 tabere i ♥, ikke 3.' })).toBeTruthy();
    expect(document.body.textContent).toContain('Dit svar: 3');
    const regel = linje(regelTekst(o.facit.regnskab).da, domElement()!);
    linje('Syd har 2 kort i ♥, og farven giver 0 garanterede stik med bordets ♥ 9654 som dækning. Af Syds 2 første kort er 2 tabere.', regel);
    cleanup();
    setLang('en');
    visOpgave(o, { svar: { tal: 3 } });
    expect(document.body.textContent).toContain('♥ 9654');
  }, 30_000);

  it('tabere med Nord som trumfhånd: trumfhånden og den anden hånd navngives efter, hvem der er trumfhånd', () => {
    const i = data()['4M'].opgaver.findIndex((_, j) => {
      const f = haandFacit(opgaveRef('4M', j + 1), data()).regnskab;
      return f.art === 'farve' && f.trumfhaand === 'N';
    });
    expect(i).toBeGreaterThanOrEqual(0);
    const r = haandFacit(opgaveRef('4M', i + 1), data()).regnskab;
    const nord = haender(data()['4M'].opgaver[i].pbn).nord;
    const farve = [0, 1, 2, 3].find((f) => r.art === 'farve' && f !== r.trumf && nord.some((c) => Math.floor(c / 13) === f))!;
    const o = opgaveFra(0, opgaveRef('4M', i + 1), farve);
    visOpgave(o, { svar: { tal: 0 } });
    expect(document.body.textContent).toMatch(new RegExp(`Nord har \\d+ kort i ${FARVER[farve]}, og farven giver \\d+ garantere`));
    expect(document.body.textContent).toMatch(/Af Nords \d+ første kort er \d+ taber/);
    expect(document.body.textContent).not.toMatch(/med bordets/);
  }, 30_000);
});
