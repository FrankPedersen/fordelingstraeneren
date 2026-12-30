// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../../i18n';
import { kildeTekst } from '../model/forklaring';
import { bogensOpgave, haandFacit, type OpgaveNr, type OpgaveRef } from '../model/opgaver';
import { BOG_TYPE, bogRef, celler, data, etiket, foer, holder, opgaveFra, opgaveRef, raekker, visOpgave, visAlleHaender } from './hjaelp';

/*
 * Accepttest 6 i SPEC-spilplan.md, trin 3: de fire rettelser fra gennemgangen af session 2c (Franks svar 4. december
 * 2026), med specens ordlyd:
 *
 * 1. Spil 1's nye note (`BOG_NOTER` i `forklaring.ts`) i boksen Pointen; spil 5's note er uændret.
 * 2. Boksen Tempoet med linjen, når dobbeltdummy holder i under 5 af 10 fordelinger (under 25 af 50): 3NT-opgave 10,
 *    3NT-opgave 2 og 4M-opgave 2; ikke ved 5 af 10 eller mere (spil 1).
 * 3. "sikker for ét og to stik mere" (3NT-opgave 1 og 3NT-opgave 10), med "(modparten kan få et stik i farven)" efter,
 *    når den gælder; i tabellen "sikker" i begge kolonner.
 * 4. Linjen om op til to stik mere pr. farve ved underskud over 2 (3NT-opgave 1) under tabellen over kilderne; ikke ved
 *    underskud 1–2.
 *
 * Modellen: linjerne står i `haandFacit(ref, data).forklaring` (som noterne til bogens spil i trin 2), og rettelse 3 i
 * `kildeTekst`. Skærmen: Tempoet og Pointen er bokse med etiketten; linjen i rettelse 4 står efter tabellen over
 * kilderne og før Alle fire hænder. Trin 2's tests rettes kun for disse rettelser (Afgrænsning).
 */

afterEach(() => {
  cleanup();
  setLang('da');
});

const SPIL1 = {
  da: 'Vest har fem ♥ og spiller dem ud, og Øst har kun to. Syd lader Øst få første stik og tager anden runde med esset. Så har Øst ingen ♥ tilbage, og nu er det kun Vest, der ikke må komme ind. Derfor spilles ♣ som knibning, lille fra hånden mod bordets E\u00a0D: taber den, er det til Øst.',
  en: 'West has five ♥ and leads the suit, and East has only two. South lets East win the first round and takes the second with the ace. Then East has no ♥ left, and only West must be kept out. So ♣ is played as a finesse, low from hand towards dummy’s A\u00a0Q: if it loses, it loses to East.',
};
const SPIL1_FOER = 'Bogens spil 1 viser, hvorfor knibningen i ♣ vælges alligevel';
const SPIL5 = '♣ giver med sikkerhed det niende stik, men kan koste et stik til modparten. ♦ koster ikke noget at prøve, så det sker først: sidder modpartens ♦ 3-3, er det fjerde ♦ det niende stik. Ellers tages knibningen i ♣ bagefter, lille fra bordet mod D\u00a010 i hånden.';
const TEMPO = {
  da: 'Kontrakten går ned i de fleste fordelinger (dobbeltdummy). En typisk årsag er tempoet: modparten kommer først til og tager sine stik.',
  en: 'The contract fails in most deals (double dummy). A typical cause is tempo: the opponents get in first and take their tricks.',
};
const UNDERSKUD = {
  da: 'Chancerne er regnet for op til to stik mere pr. farve; et større underskud kræver flere farver.',
  en: 'The odds are computed for up to two more tricks per suit; a larger deficit needs several suits.',
};

const forklaring = (ref: OpgaveRef) => haandFacit(ref, data()).forklaring;
const har = (ref: OpgaveRef, t: { da: string; en: string }) => forklaring(ref).some((x) => x.da === t.da && x.en === t.en);

/** Alle hænder i datasættet, også bogens spil. */
function alle(): OpgaveRef[] {
  const ud: OpgaveRef[] = [];
  for (const type of ['3NT', '4M'] as const) {
    data()[type].opgaver.forEach((_, indeks) => ud.push({ type, liste: 'opgaver', indeks }));
    data()[type].faste.forEach((_, indeks) => ud.push({ type, liste: 'faste', indeks }));
  }
  return ud;
}

/** Facit for opgave nr på hånden (bogens spil med bogensOpgave). */
function visFacit(nr: OpgaveNr, ref: OpgaveRef) {
  const o = ref.liste === 'faste' ? bogensOpgave(nr as 1 | 2 | 3, data()) : opgaveFra(nr, ref);
  visOpgave(o, { svar: nr === 3 ? { farver: [] } : { tal: 0 } });
  visAlleHaender();
  return o;
}

describe('Rettelse 1: noten i spil 1 (accepttest 6, trin 3)', () => {
  it('modellen: spil 1 har den nye note på dansk og engelsk og ikke den gamle; spil 5 er uændret', () => {
    expect(har(bogRef(1), SPIL1)).toBe(true);
    expect(forklaring(bogRef(1)).some((x) => x.da.startsWith(SPIL1_FOER))).toBe(false);
    expect(forklaring(bogRef(5)).some((x) => x.da === SPIL5)).toBe(true);
  });

  it('skærmen: noten står i boksen Pointen i spil 1 og 5', () => {
    for (const spil of [1, 5]) {
      visFacit(BOG_TYPE[spil], bogRef(spil));
      const pointe = etiket('Pointen');
      const boks = pointe.parentElement!;
      expect(boks.textContent).toContain(spil === 1 ? SPIL1.da : SPIL5);
      cleanup();
    }
  });
});

describe('Rettelse 2: Tempoet ved under 5 af 10 (accepttest 6, trin 3)', () => {
  it('modellen: linjen står præcis, når dobbeltdummy holder i under 25 af 50 fordelinger, for alle hænder i datasættet', () => {
    const forkerte = alle().filter((ref) => har(ref, TEMPO) !== holder(ref) < 25);
    expect(forkerte.map((r) => `${r.type}:${r.liste}:${r.indeks} (${holder(r)} af 50)`)).toEqual([]);
    expect(holder(opgaveRef('3NT', 10))).toBe(0);
    expect(holder(opgaveRef('3NT', 2))).toBe(15);
    expect(holder(opgaveRef('4M', 2))).toBe(1);
    expect(holder(bogRef(1))).toBe(49);
  }, 60_000);

  it('skærmen: boksen Tempoet efter kilderne i 3NT-opgave 10, 3NT-opgave 2 og 4M-opgave 2, ikke i spil 1', () => {
    for (const [nr, ref] of [[3, opgaveRef('3NT', 10)], [1, opgaveRef('3NT', 2)], [2, opgaveRef('4M', 2)]] as const) {
      visFacit(nr, ref);
      const tempo = etiket('Tempoet');
      expect(tempo.parentElement!.textContent, `${ref.type}-opgave ${ref.indeks + 1}`).toContain(TEMPO.da);
      expect(foer(etiket('Farver, der kan give flere stik'), tempo) && foer(tempo, etiket('Alle fire hænder'))).toBe(true);
      cleanup();
    }
    visFacit(3, bogRef(1));
    expect(screen.queryByText('Tempoet')).toBeNull();
    expect(document.body.textContent).not.toContain(TEMPO.da);
  }, 30_000);
});

describe('Rettelse 3: "sikker for ét og to stik mere" (accepttest 6, trin 3)', () => {
  const sikkerBegge = (ref: OpgaveRef, farve: number) => {
    const f = haandFacit(ref, data());
    const k = f.kilder.find((x) => x.farve === farve)!;
    return kildeTekst(k, f.regnskab);
  };

  it('modellen: ♠ i 3NT-opgave 1 og ♦ i 3NT-opgave 10 på dansk og engelsk', () => {
    expect(sikkerBegge(opgaveRef('3NT', 1), 0)).toEqual({
      da: '♠ etablering: sikker for ét og to stik mere (modparten kan få et stik i farven).',
      en: '♠ establishment: sure for one and two more tricks (the opponents may win a trick in the suit).',
    });
    expect(sikkerBegge(opgaveRef('3NT', 10), 2).da).toBe('♦ etablering: sikker for ét og to stik mere (modparten kan få et stik i farven).');
  });

  it('modellen: ingen kilde i datasættet gentager "sikker", og en sikker +1 uden sikker +2 er uændret', () => {
    const gentaget: string[] = [];
    for (const ref of alle()) {
      const f = haandFacit(ref, data());
      for (const k of f.kilder) {
        const t = kildeTekst(k, f.regnskab);
        if (/sikker for ét stik mere.*sikker for to stik mere/.test(t.da) || /sure for one more trick.*sure for two more tricks/.test(t.en)) gentaget.push(t.da);
      }
    }
    expect(gentaget).toEqual([]);
    const f = haandFacit(opgaveRef('4M', 3), data());
    expect(kildeTekst(f.kilder.find((x) => x.farve === 2)!, f.regnskab).da).toBe('♦ etablering: sikker for ét stik mere, 87,61 % for to stik mere.');
  }, 60_000);

  it('skærmen: "sikker" i begge kolonner i tabellen (3NT-opgave 1 og 3NT-opgave 10)', () => {
    for (const [nr, ref, farve] of [[1, opgaveRef('3NT', 1), '♠'], [3, opgaveRef('3NT', 10), '♦']] as const) {
      visFacit(nr, ref);
      const tabel = screen.getAllByRole('table')[1];
      const r = raekker(tabel).find((x) => celler(x)[0] === farve)!;
      expect(celler(r).slice(2), `${ref.type}-opgave ${ref.indeks + 1}`).toEqual(['sikker', 'sikker']);
      cleanup();
    }
  }, 30_000);
});

describe('Rettelse 4: underskud over 2 (accepttest 6, trin 3)', () => {
  it('modellen: linjen står præcis, når underskuddet er over 2, for alle hænder i datasættet', () => {
    const forkerte = alle().filter((ref) => har(ref, UNDERSKUD) !== haandFacit(ref, data()).regnskab.underskud > 2);
    expect(forkerte.map((r) => `${r.type}:${r.liste}:${r.indeks}`)).toEqual([]);
    expect(haandFacit(opgaveRef('3NT', 1), data()).regnskab.underskud).toBe(3);
  }, 60_000);

  it('skærmen: linjen står under tabellen over kilderne i 3NT-opgave 1 og ikke ved underskud 1–2', () => {
    visFacit(1, opgaveRef('3NT', 1));
    const tabel = screen.getAllByRole('table')[1];
    const tekst = [...document.body.querySelectorAll('*')].find((e) => (e.textContent ?? '').trim() === UNDERSKUD.da);
    expect(tekst, 'linjen').toBeTruthy();
    expect(foer(tabel, tekst!) && foer(tekst!, etiket('Alle fire hænder'))).toBe(true);
    cleanup();
    for (const [nr, ref] of [[3, bogRef(1)], [2, bogRef(2)], [1, bogRef(5)]] as const) {
      expect(haandFacit(ref, data()).regnskab.underskud).toBeLessThanOrEqual(2);
      visFacit(nr, ref);
      expect(document.body.textContent).not.toContain(UNDERSKUD.da);
      cleanup();
    }
  }, 30_000);
});
