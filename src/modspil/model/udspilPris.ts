import type { Card } from '../../domain/cards';
import { bedoemUdspil, vaerdiH, type FindUdspilOpgave, type KortRaekke, type UdspilSvar } from './findUdspil';

/*
 * Prisen i øvelse 8 (SPEC-modspil-v2.md, trin 3, "Prisen"; Franks valg 25. nov. 2026, mock-up'ens variant med prisen).
 * Prisen er det bedste svars middelstik minus det valgte svars, regnet i hundrededele, fordi middelstikkene har to
 * decimaler, og forskellen mellem to kommatal ikke altid er præcis. "Det bedste svar" er den bedste farves værdi
 * (`tabel`), så et kort, der ikke er profilens, kan koste under 0,1 stik eller mindre end nul. Accepttest 10
 * (src/modspil/udspil-skaerme/pris.test.tsx) beskriver det. Modellen fra trin 2 (`findUdspil.ts`) ændres ikke; dommen
 * er stadig rigtigt eller forkert (`bedoemUdspil`).
 */

/** Én række i facit-tabellen med kolonnerne Udspil, Stik, Sætter og Koster. */
export interface PrisRaekke {
  farve: number;
  /**
   * Niveau 3–5: kortet i rækkens første celle, dvs. profilens kort, der giver farvens værdi, eller det valgte kort i
   * rækken "dit svar". Niveau 1–2: undefined (rækken er farven).
   */
  kort?: Card;
  /** Middelstik med to decimaler, som i datasættet. */
  middel: number;
  /** Antal fordelinger, hvor kontrakten sættes. */
  saet: number;
  /** Rækken er rigtig (grøn kant og ✓). */
  rigtig: boolean;
  /** Rækken er brugerens forkerte svar ("dit svar", stiplet kant og grå flade). */
  ditSvar: boolean;
  /**
   * Kolonnen "Koster" i hundrededele stik: det bedste svars middelstik minus rækkens. null står som "–": de rigtige
   * rækker og alle rækker efter et rigtigt svar (Franks valg 25. nov. 2026, session 3a).
   */
  koster: number | null;
  /**
   * Niveau 3–5: rækken med det andet kort ved "table feeling" (profilen giver to kort i farven). Den står lige under
   * farvens række med kortets egne stik og sætninger, mærket "table feeling" og altid sin pris; "dit svar" står her, når
   * brugeren valgte kortet (SPEC-modspil-kompas.md, Franks valg 25. nov. 2026).
   */
  tableFeeling?: true;
}

export interface UdspilPris {
  /**
   * Svarets pris i hundrededele stik: det bedste svars middelstik minus det valgte svars (niveau 1–2 farvens værdi fra
   * `tabel`, niveau 3–5 kortets middelstik fra `kortTabel`). null ved et rigtigt svar. Med et kort, der ikke er
   * profilens, kan den være under 10 og endda negativ.
   */
  pris: number | null;
  /**
   * Tabellens rækker i skærmens rækkefølge: flest stik først, og under en farves række først rækken "table feeling" og
   * så rækken "dit svar" med et kort, der ikke er profilens.
   */
  raekker: PrisRaekke[];
}

/** Under så mange hundrededele står prisen som "under 0,1 stik". */
export const UNDER_TIENDEDEL = 10;

/** Middelstikket i hundrededele. */
const h = (middel: number): number => Math.round(middel * 100);
/** Værdien i opgaven: middelstikket, eller i slem chancen for at sætte (hundrededele procentpoint). */
const vaerdi = (o: FindUdspilOpgave, r: { middel: number; saet: number }): number => vaerdiH(r, o.facit.slem ? o.facit.fordelinger : undefined);
const farveAf = (c: Card): number => Math.floor(c / 13);

function kortRaekke(o: FindUdspilOpgave, kort: Card): KortRaekke {
  const k = o.facit.kortTabel.find((x) => x.kort === kort);
  if (!k) throw new Error(`Kortet ${kort} er ikke Vests`);
  return k;
}

/**
 * Kortet, der giver farvens værdi, som i modellen: blandt profilens kort (stigende) det med det højeste middelstik og,
 * står to lige, flest sætninger; står de helt lige, det første.
 */
export function vaerdikort(o: FindUdspilOpgave, kort: readonly Card[]): Card {
  let bedst: KortRaekke | undefined;
  for (const c of kort) {
    const k = kortRaekke(o, c);
    const slem = o.facit.slem === true;
    const v = (x: KortRaekke) => (slem ? [x.saet, h(x.middel)] : [h(x.middel), x.saet]);
    if (!bedst || v(k)[0] > v(bedst)[0] || (v(k)[0] === v(bedst)[0] && v(k)[1] > v(bedst)[1])) bedst = k;
  }
  if (!bedst) throw new Error('Farven har intet kort');
  return bedst.kort;
}

/** Det bedste svars middelstik i hundrededele: den bedste farves værdi. */
const topAf = (o: FindUdspilOpgave): number => Math.max(...o.facit.tabel.map((r) => vaerdi(o, r)));

/** Prisen og facit-tabellens rækker for svaret. */
export function udspilPris(opgave: FindUdspilOpgave, svar: UdspilSvar): UdspilPris {
  const rigtigt = bedoemUdspil(opgave, svar).rigtig;
  const top = topAf(opgave);
  const valgt = 'farve' in svar ? opgave.facit.tabel.find((r) => r.farve === svar.farve) : kortRaekke(opgave, svar.kort);
  if (valgt === undefined) throw new Error('Vest har ingen kort i farven');

  // Flest stik først; står to farver lige, i orden ♠ ♥ ♦ ♣ (sorteringen er stabil).
  const sorteret = [...opgave.facit.tabel].sort((a, b) => vaerdi(opgave, b) - vaerdi(opgave, a));
  const raekker: PrisRaekke[] = [];
  for (const r of sorteret) {
    const rigtig = opgave.facit.farver.includes(r.farve);
    const vk = opgave.svar === 'kort' ? vaerdikort(opgave, [...r.kort].sort((a, b) => a - b)) : undefined;
    // "Table feeling": profilens andet kort i farven får sin egen række lige under (SPEC-modspil-kompas.md).
    const andet = vk !== undefined && r.kort.length === 2 ? r.kort.find((c) => c !== vk) : undefined;
    const valgtAndet = andet !== undefined && 'kort' in svar && svar.kort === andet;
    const ditSvar = !rigtigt && !valgtAndet && ('farve' in svar ? svar.farve === r.farve : r.kort.includes(svar.kort));
    raekker.push({
      farve: r.farve,
      ...(vk !== undefined ? { kort: vk } : {}),
      middel: r.middel,
      saet: r.saet,
      rigtig,
      ditSvar,
      koster: rigtigt || rigtig ? null : top - vaerdi(opgave, r),
    });
    if (andet !== undefined) {
      const k = kortRaekke(opgave, andet);
      raekker.push({ farve: r.farve, kort: andet, middel: k.middel, saet: k.saet, rigtig: false, ditSvar: valgtAndet, koster: top - vaerdi(opgave, k), tableFeeling: true });
    }
    // Et kort, der ikke er profilens, får sin egen række lige under sin farves række.
    if (!rigtigt && 'kort' in svar && farveAf(svar.kort) === r.farve && !r.kort.includes(svar.kort)) {
      const k = kortRaekke(opgave, svar.kort);
      raekker.push({ farve: r.farve, kort: svar.kort, middel: k.middel, saet: k.saet, rigtig: false, ditSvar: true, koster: top - vaerdi(opgave, k) });
    }
  }
  return { pris: rigtigt ? null : top - vaerdi(opgave, valgt), raekker };
}

/** "Tæt på": prisen er under så mange hundrededele stik (samme grænse som en klar opgave). */
export const TAET_STIK = 20;
/** "Tæt på": kontrakten sættes højst så mange procentpoint sjældnere end med det bedste udspil. */
export const TAET_SAET = 5;

/**
 * Et forkert svar er "tæt på" (docs/specs/SPEC-analysetrin-og-taet-paa.md), når det koster under 0,2 stik mod det bedste
 * og sætter kontrakten højst 5 procentpoint sjældnere. Dommen er uændret: svaret tæller ikke som rigtigt. Slem er ikke
 * med, før reglen er efterprøvet på nye fordelinger.
 */
export function erTaetPaa(opgave: FindUdspilOpgave, svar: UdspilSvar): boolean {
  if (opgave.facit.slem || bedoemUdspil(opgave, svar).rigtig) return false;
  const valgt = 'farve' in svar ? opgave.facit.tabel.find((r) => r.farve === svar.farve) : kortRaekke(opgave, svar.kort);
  if (!valgt) return false;
  const bedst = opgave.facit.tabel.reduce((a, b) => (h(b.middel) > h(a.middel) || (h(b.middel) === h(a.middel) && b.saet > a.saet) ? b : a));
  return h(bedst.middel) - h(valgt.middel) < TAET_STIK && (bedst.saet - valgt.saet) * 100 <= TAET_SAET * opgave.facit.fordelinger;
}

/** Prisen med én decimal, rundet halvt op fra hundrededele som `tiendedele`: 45 → "0,5", 44 → "0,4"; på engelsk "0.5". */
export function prisTekst(hundrededele: number, sprog: 'da' | 'en'): string {
  const t10 = Math.floor((Math.round(hundrededele) + 5) / 10);
  return `${Math.floor(t10 / 10)}${sprog === 'en' ? '.' : ','}${t10 % 10}`;
}

/**
 * De rigtige svar som tekst til overskriften, med flest stik først: de rigtige farver (niveau 1–2) eller kortet, der
 * giver hver rigtig farves værdi (niveau 3–5), fx "♥" eller "♥E".
 */
export function bedsteSvar(opgave: FindUdspilOpgave): ({ farve: number } | { kort: Card })[] {
  return [...opgave.facit.tabel]
    .sort((a, b) => vaerdi(opgave, b) - vaerdi(opgave, a))
    .filter((r) => opgave.facit.farver.includes(r.farve))
    .map((r) => (opgave.svar === 'kort' ? { kort: vaerdikort(opgave, r.kort) } : { farve: r.farve }));
}
