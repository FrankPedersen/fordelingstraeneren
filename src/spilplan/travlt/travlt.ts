/**
 * Hvem har travlt? (docs/specs/SPEC-hvem-har-travlt.md): tempo, hold-up, den farlige hånd og rækkefølgen af chancer i 3NT
 * og i farvekontrakt (SPEC-hold-1-og-dyk.md og SPEC-chancer-og-tempo-i-farve.md). Spillene og planernes tal står i content/travlt.json og
 * content/travlt-farve.json, skrevet af tools/spilplan/travlt.py og travlt_farve.py (rettes aldrig i hånden). Her er kun
 * modellen: stillingen efter de viste stik, runden på fire spil og forklaringerne på dansk og engelsk. Ingen skærm.
 */
import data from '../content/travlt.json';
import farvedata from '../content/travlt-farve.json';
import { mulberry32 } from '../../engine/rng';
import { haender, type Kort, type Spiller } from '../dds/dds';
import type { Tekst } from '../model/forklaring';
import type { Kontrakt } from '../model/regnskab';
import { nyttSpil, spilKort, stikVinder, trumfFra, type Stilling } from '../spil/spil';
import { kortTekst } from '../spil/tekster';

export type TravltType = 'farlig' | 'holdup' | 'tempo' | 'raekkefoelge';

export interface TravltPlan {
  navn: Tekst;
  /** Antal af `antal` fordelinger, hvor kontrakten holder. */
  holdt: number;
  /** Stik til Nord–Syd på de viste hænder. */
  vist: number;
}

export interface TravltSpil {
  id: string;
  type: TravltType;
  /** Modeksempel: det oplagte svar er forkert. */
  negativ: boolean;
  kontrakt: Kontrakt;
  pbn: string;
  udspil: Kort;
  /** Udspillet er toppen af honnører i træk (sekvens, eller kun to som D B x x); ellers 4. højeste. */
  sekvens: boolean;
  /** De viste stik: [Vest, Nord, Øst, Syd]. Syds kort er null, når det er brugerens valg i stik 1. I farvekontrakt vises kun udspillet, ved rækkefølge af chancer dog Vests tre stik og skiftet til trumf. */
  stik: (Kort | null)[][];
  /** Indeks i `svar`. */
  facit: number;
  /** Indeks i `planer` med den anbefalede plan. */
  plan: number;
  spm: Tekst;
  svar: Tekst[];
  planer: TravltPlan[];
  antal: number;
  /** Farverne i spillet: L er udspilsfarven, A og B de andre. I farvekontrakt er C trumfen, og ved den farlige hånd er B farven med knibningen og A farven i fare. */
  farver: { L: string; A: string; B: string; C: string };
}

export const SPIL = [...data.spil, ...farvedata.spil] as unknown as TravltSpil[];
export const erFarvekontrakt = (p: TravltSpil) => !p.kontrakt.endsWith('NT');
export const XP_FOR_SVAR = 10;
export const RUNDE = 4;

const SYMBOL: Record<string, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
const RANG = '23456789TJQKA';
const rang = (k: Kort) => RANG.indexOf(k[1]) + 2;
const NAVN: Record<Spiller, Tekst> = {
  N: { da: 'Nord', en: 'North' },
  E: { da: 'Øst', en: 'East' },
  S: { da: 'Syd', en: 'South' },
  W: { da: 'Vest', en: 'West' },
};
const da = (k: Kort) => kortTekst(k, true);
const en = (k: Kort) => kortTekst(k, false);
const liste = (kort: Kort[], f: (k: Kort) => string, og: string) =>
  kort.length < 2 ? kort.map(f).join('') : `${kort.slice(0, -1).map(f).join(', ')} ${og} ${f(kort[kort.length - 1])}`;

/** Runden: ét spil af hver slags, de uløste først, i tilfældig orden. */
export function vaelgRunde(loest: readonly string[], seed: number): TravltSpil[] {
  const rng = mulberry32(seed >>> 0);
  const bland = <T>(a: T[]) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = rng.int(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const kandidater = [...bland(SPIL.filter((p) => !loest.includes(p.id))), ...bland(SPIL.filter((p) => loest.includes(p.id)))];
  const valgt: TravltSpil[] = [];
  const antal: Record<TravltType, number> = { farlig: 0, holdup: 0, tempo: 0, raekkefoelge: 0 };
  for (const p of kandidater) {
    if (valgt.length < RUNDE && antal[p.type] < 1) {
      valgt.push(p);
      antal[p.type] += 1;
    }
  }
  return valgt;
}

/** Stillingen efter de viste stik (ved hold-up mangler Syds kort i stik 1; i farvekontrakt ligger kun Vests kort i det sidste stik). */
export function begyndStilling(p: TravltSpil): Stilling {
  let s = nyttSpil(p.pbn, trumfFra(p.kontrakt), 'W');
  for (const stik of p.stik) {
    for (const spiller of ['W', 'N', 'E', 'S'] as const) {
      const k = stik[['W', 'N', 'E', 'S'].indexOf(spiller)];
      if (k === null) return s;
      s = spilKort(s, k);
    }
  }
  return s;
}

export const alleHaender = (p: TravltSpil): Record<Spiller, Kort[]> => haender(p.pbn);

/** Holder kontrakten i hele procent. */
export const procent = (p: TravltSpil, plan: TravltPlan) => Math.round((100 * plan.holdt) / p.antal);

/** En rigtig sekvens har et tredje kort lige under eller med højst ét hul (D B 10 eller D B 9); ellers er det kun to honnører. */
function treITraek(p: TravltSpil): boolean {
  const [kulor] = p.udspil;
  const lavere = alleHaender(p)
    .W.filter((k) => k[0] === kulor && rang(k) <= rang(p.udspil))
    .map(rang)
    .sort((a, b) => b - a);
  return lavere.length >= 3 && rang(p.udspil) - lavere[2] <= 3;
}

/** Hvad der er sket, før spørgsmålet: udspillet og de viste stik. */
export function forloeb(p: TravltSpil): Tekst {
  const foerste = p.stik[0];
  const w = foerste[0] as Kort;
  const slags: Tekst = !p.sekvens
    ? { da: '4. højeste', en: '4th best' }
    : treITraek(p)
      ? { da: 'toppen af en sekvens', en: 'top of a sequence' }
      : { da: 'toppen af to honnører i træk', en: 'top of two touching honours' };
  const udspil: Tekst = { da: `Vest spiller ud med ${da(w)} (${slags.da}).`, en: `West leads the ${en(w)} (${slags.en}).` };
  if (erFarvekontrakt(p) && p.stik.length > 1) {
    const vests = p.stik.map((x) => x[0] as Kort);
    const skift = vests.pop() as Kort;
    return {
      da: `Vest tager ${liste(vests, da, 'og')}, og Øst bekender alle tre gange. Så skifter Vest til ${da(skift)}. Det er din tur.`,
      en: `West cashes ${liste(vests, en, 'and')}, and East follows all three times. Then West switches to the ${en(skift)}. It is your turn.`,
    };
  }
  if (foerste[1] === null) return { da: `${udspil.da} Det er din tur.`, en: `${udspil.en} It is your turn.` };
  const [, n, e, s] = foerste as [Kort, Kort, Kort, Kort | null];
  if (s === null) {
    return { da: `${udspil.da} Bordet lægger ${da(n)}, og Øst lægger ${da(e)}. Det er din tur.`, en: `${udspil.en} Dummy plays the ${en(n)} and East the ${en(e)}. It is your turn.` };
  }
  if (p.stik.length > 1) {
    const vests = p.stik.map((x) => x[0] as Kort);
    const tag = p.stik[p.stik.length - 1][3] as Kort;
    return {
      da: `Vest spiller ${liste(vests, da, 'og')} (${slags.da} først). Du lægger lavt, indtil du tager tredje gang med ${da(tag)}.`,
      en: `West plays ${liste(vests, en, 'and')} (the first: ${slags.en}). You play low until you take the third round with the ${en(tag)}.`,
    };
  }
  const vinder = stikVinder([w, n, e, s], 'W', 'NT');
  const med = vinder === 'S' ? { da: `og du tager stikket med ${da(s)}`, en: `and you win the trick with the ${en(s)}` } : vinder === 'N' ? { da: `du lægger ${da(s)}, og bordet tager stikket`, en: `you play the ${en(s)} and dummy wins the trick` } : { da: `du lægger ${da(s)}, og ${NAVN[vinder].da} vinder stikket`, en: `you play the ${en(s)} and ${NAVN[vinder].en} wins the trick` };
  return { da: `${udspil.da} Øst lægger ${da(e)}, ${med.da}.`, en: `${udspil.en} East plays the ${en(e)}, ${med.en}.` };
}

/** Sikre stik i Nord–Syd med de fulde hænder: højeste kort fra esset og ned, højst den længste hånds længde. */
export function sikreStik(p: TravltSpil): number {
  const h = alleHaender(p);
  return ['S', 'H', 'D', 'C'].reduce((sum, f) => {
    const n = h.N.filter((k) => k[0] === f);
    const s = h.S.filter((k) => k[0] === f);
    const vore = new Set([...n, ...s].map(rang));
    let top = 0;
    while (vore.has(14 - top)) top += 1;
    return sum + Math.min(top, Math.max(n.length, s.length));
  }, 0);
}

const laengde = (p: TravltSpil, spiller: Spiller, farve: string) => alleHaender(p)[spiller].filter((k) => k[0] === farve).length;

/** Hvorfor svaret er rigtigt (et par korte afsnit). */
export function hvorfor(p: TravltSpil): Tekst[] {
  if (erFarvekontrakt(p)) return p.type === 'farlig' ? farligIFarve(p) : FARVE_HVORFOR[p.id];
  const L = SYMBOL[p.farver.L];
  const B = SYMBOL[p.farver.B];
  const A = SYMBOL[p.farver.A];
  const sikre = sikreStik(p);
  const mangler: Tekst = {
    da: `Du har ${sikre} sikre stik og mangler ${9 - sikre}.`,
    en: `You have ${sikre} sure tricks and need ${9 - sikre} more.`,
  };
  if (p.type === 'farlig') {
    const hovedsag: Tekst[] = [
      {
        da: `Kommer Vest ind, indkasserer Vest resten af ${L}. Øst har ingen ${L} tilbage og kan ikke spille farven.`,
        en: `If West gets in, West cashes the rest of the ${L}. East has no ${L} left and cannot lead the suit.`,
      },
      {
        da: `Kommer Øst ind, kan Øst spille ${L} gennem din honnør, og så løber Vest farven. Kommer Vest selv ind, holder din honnør.`,
        en: `If East gets in, East can lead a ${L} through your honour and West runs the suit. If West gets in, your honour holds.`,
      },
      {
        da: `${L} kan ikke give modparten nok stik, uanset hvem der kommer ind. Begge planer holder.`,
        en: `The ${L} cannot give the opponents enough tricks, whoever gets in. Both plans make.`,
      },
    ];
    return [hovedsag[p.facit], { da: `${mangler.da} Det kommer i ${B}, og planen afgør, hvem der kan få stik på damen.`, en: `${mangler.en} It comes from the ${B}, and the plan decides who can win a trick with the queen.` }];
  }
  if (p.type === 'holdup') {
    // Farven, der rejses, står sidst i planens navn; i den mangler esset. Det er ikke altid farven `B`.
    const R = p.planer[p.plan].navn.da.slice(-1);
    const oest = laengde(p, 'E', p.farver.L);
    const antal = { 2: { da: 'to', en: 'two' }, 3: { da: 'tre', en: 'three' } }[oest as 2 | 3];
    if (p.facit === 0) {
      return [
        {
          da: `Vest har kun fire ${L}. Modparten kan højst få tre stik i ${L} og ét på esset i ${R}, og det er ikke nok til at sætte kontrakten.`,
          en: `West has only four ${L}. The opponents can take at most three ${L} tricks and one with the ${R} ace, which is not enough to beat the contract.`,
        },
        {
          da: `Venter du med esset, får modparten tid til at skifte til en farve, hvor de har flere stik. Derfor tages esset straks.`,
          en: `If you hold up, the opponents get time to switch to a suit where they have more tricks. So the ace is taken at once.`,
        },
      ];
    }
    const nr = { 1: { da: 'anden', en: 'second' }, 2: { da: 'tredje', en: 'third' } }[p.facit as 1 | 2];
    return [
      {
        da: `Vest har fem ${L}, så Øst har ${antal?.da}. Tages esset ${nr.da} gang, har Øst ingen ${L} tilbage og kan ikke spille Vest ind i farven.`,
        en: `West has five ${L}, so East has ${antal?.en}. Taking the ace the ${nr.en} time leaves East with no ${L}, so East cannot get West back into the suit.`,
      },
      {
        da: `Har Øst esset i ${R}, holder kontrakten. Har Vest det, løber farven alligevel, og det kan du ikke gøre noget ved. ${mangler.da}`,
        en: `If East holds the ${R} ace, the contract makes. If West holds it, the suit runs anyway and nothing can be done. ${mangler.en}`,
      },
    ];
  }
  if (p.type === 'raekkefoelge') return raekkefoelgeHvorfor(p, mangler);
  if (p.plan === 0) {
    return [
      { da: `${mangler.da} De kommer i ${B}, når modparten har fået deres stik i farven.`, en: `${mangler.en} They come from the ${B} once the opponents have had their winner there.` },
      {
        da: `Modparten kan få stikket ${p.facit === 1 ? 'én gang' : 'to gange'} uden skade, og det er nok til at rejse ${B}.`,
        en: `The opponents can get the lead ${p.facit === 1 ? 'once' : 'twice'} without harm, and that is enough to set up the ${B}.`,
      },
    ];
  }
  return [
    {
      da: `${mangler.da} ${B} kan ikke rejses i tide: det kræver, at modparten kommer ind flere gange, end de må.`,
      en: `${mangler.en} The ${B} cannot be set up in time: that would give the opponents the lead more often than they can have it.`,
    },
    {
      da: `${p.facit === 0 ? 'Kommer modparten ind bare én gang, går kontrakten ned.' : 'Modparten må kun komme ind én gang.'} Derfor vælges knibningen i ${A}: kun en mislykket knibning lukker dem ind.`,
      en: `${p.facit === 0 ? 'If the opponents get the lead even once, the contract fails.' : 'The opponents may get the lead only once.'} So take the finesse in ${A}: only a losing finesse lets them in.`,
    },
  ];
}

/** Den farlige hånd i farvekontrakt: kongen i A er i fare fra den ene side, og knibningen i B vælger, hvem der kan komme ind. */
function farligIFarve(p: TravltSpil): Tekst[] {
  const A = SYMBOL[p.farver.A];
  const B = SYMBOL[p.farver.B];
  const oest = p.facit === 1;
  const [farlig, anden] = oest ? [NAVN.E, NAVN.W] : [NAVN.W, NAVN.E];
  return [
    {
      da: `Kommer ${farlig.da} ind, kan ${farlig.da} spille ${A} gennem ${oest ? 'din' : 'bordets'} ${A}K. ${anden.da} har ${A}E, så modparten får tre stik i ${A} og ét på ${B}D, og kontrakten går ned.`,
      en: `If ${farlig.en} gets in, ${farlig.en} can lead a ${A} through ${oest ? 'your' : 'dummy’s'} ${A}K. ${anden.en} has the ${A}A, so the opponents take three ${A} tricks and the ${B}Q, and the contract fails.`,
    },
    {
      da: `Kommer ${anden.da} ind, giver ${A} fra den side ${A}K et stik. Så er der tid til at kaste en ${A} på den lange ${B}, og der tabes højst tre stik.`,
      en: `If ${anden.en} gets in, a ${A} lead from that side gives the ${A}K a trick. Then there is time to throw a ${A} on the long ${B}, and at most three tricks are lost.`,
    },
    oest
      ? {
          da: `Derfor spilles ${B}B fra bordet. Sidder ${B}D hos Øst, fanges den, og sidder den hos Vest, kommer kun Vest ind.`,
          en: `So the ${B}J is led from dummy. If East has the ${B}Q, it is caught, and if West has it, only West gets in.`,
        }
      : {
          da: `Derfor spilles ${B}10 fra hånden. Sidder ${B}D hos Vest, fanges den, og sidder den hos Øst, kommer kun Øst ind.`,
          en: `So the ${B}10 is led from hand. If West has the ${B}Q, it is caught, and if East has it, only East gets in.`,
        },
  ];
}

/** Hold-up, tempo og rækkefølge af chancer i farvekontrakt: forklaringen skrives pr. spil, fordi taberne er forskellige (kontrolleret mod fordelingerne). */
const FARVE_HVORFOR: Record<string, Tekst[]> = {
  h7: [
    {
      da: 'Vest har fem ♣, så Øst har to. Tages ♣E første gang, kan Øst komme ind på ♥E og spille sin sidste ♣ til Vest. Så tabes to ♣, ♥E og en ♦.',
      en: 'West has five ♣, so East has two. If the ♣A is taken the first time, East can get in with the ♥A and lead the last ♣ to West. Then two ♣, the ♥A and a ♦ are lost.',
    },
    {
      da: 'Tages esset anden gang, har Øst ingen ♣ tilbage. Når ♥E er ude, tager ♥K og ♥D to af dine tabere. Tredje gang er for sent, for så kan Øst trumfe.',
      en: 'If the ace is taken the second time, East has no ♣ left. Once the ♥A is gone, the ♥K and ♥Q take care of two of your losers. The third time is too late, because East can ruff.',
    },
  ],
  h8: [
    {
      da: 'Vest har fem ♠, så Øst har to. Tages ♠E første gang, og får Øst stik på ♦K, spiller Øst sin sidste ♠ til Vest. Så tabes to ♠, ♦K og en ♣.',
      en: 'West has five ♠, so East has two. If the ♠A is taken the first time and East wins the ♦K, East leads the last ♠ to West. Then two ♠, the ♦K and a ♣ are lost.',
    },
    {
      da: 'Tages esset anden gang, har Øst ingen ♠ tilbage. Kommer Øst ind på ♦K, kan Øst ikke spille ♠, og bordets sidste ♠ kastes på den tredje ♦. Tredje gang er for sent, for så kan Øst trumfe.',
      en: 'If the ace is taken the second time, East has no ♠ left. If East gets in with the ♦K, East cannot lead a ♠, and dummy’s last ♠ is thrown on the third ♦. The third time is too late, because East can ruff.',
    },
  ],
  h9: [
    {
      da: 'Vest har fem ♠, så Øst har to. Modparten har ♣E og ♣D. Tages ♠E første gang, og kommer Øst ind i ♣, spiller Øst sin sidste ♠ til Vest. Så tabes to ♠ og to ♣.',
      en: 'West has five ♠, so East has two. The opponents have the ♣A and ♣Q. If the ♠A is taken the first time and East gets in with a ♣, East leads the last ♠ to West. Then two ♠ and two ♣ are lost.',
    },
    {
      da: 'Tages esset anden gang, har Øst ingen ♠ tilbage. Det giver tid til at etablere ♣ og kaste bordets sidste ♠. Tredje gang er for sent, for så kan Øst trumfe.',
      en: 'If the ace is taken the second time, East has no ♠ left. That gives time to set up the ♣ and throw dummy’s last ♠. The third time is too late, because East can ruff.',
    },
  ],
  h10: [
    {
      da: 'Du har travlt. ♦E tages straks, trumfen trækkes, og ♣E, ♣K og ♣D giver plads til at kaste begge de tabende ♦. Så kan der kun tabes tre stik i ♠.',
      en: 'You are in a hurry. The ♦A is taken at once, trumps are drawn, and the ♣A, ♣K and ♣Q let you throw both losing ♦. Then only three ♠ tricks can be lost.',
    },
    {
      da: 'Venter du, er et stik i ♦ tabt, og modparten kan skifte til ♠. Tre stik dér sætter kontrakten.',
      en: 'If you hold up, a ♦ trick is lost and the opponents can switch to ♠. Three tricks there beat the contract.',
    },
  ],
  h11: [
    {
      da: 'Du har travlt. ♦E tages straks, og ♥D overtages på bordet. De næste høje ♥ giver plads til at kaste begge de tabende ♦, og derefter følger knibningen i trumf.',
      en: 'You are in a hurry. The ♦A is taken at once, and the ♥Q is overtaken in dummy. The next high ♥ let you throw both losing ♦, and then you finesse in trumps.',
    },
    {
      da: 'Venter du, er et stik i ♦ tabt, og modparten kan skifte til ♣. Sidder ♣E hos Øst, er bordets ♣K ikke noget værd. Så tabes en ♦ og to ♣, og mislykkes knibningen i trumf, går kontrakten ned.',
      en: 'If you hold up, a ♦ trick is lost and the opponents can switch to ♣. If East has the ♣A, dummy’s ♣K is worth nothing. Then a ♦ and two ♣ are lost, and if the trump finesse fails, so does the contract.',
    },
  ],
  t7: [
    {
      da: 'Du kan tabe ♠E, to ♦ og en ♣. Modparten må få stikket én gang, for ♠E og to ♦ er kun tre stik.',
      en: 'You can lose the ♠A, two ♦ and a ♣. The opponents may get the lead once, because the ♠A and two ♦ are only three tricks.',
    },
    {
      da: 'Den ene gang bruges til at drive ♠E ud. Så kastes ♣D på en høj ♠, og knibningen er ikke nødvendig. Tages knibningen først, og sidder ♣K hos Vest, skal modparten ind to gange, og så tabes fire stik. Efter planen er der ti stik: seks ♥, to ♠, ♦E og ♣E.',
      en: 'That one time is used to drive out the ♠A. Then the ♣Q is thrown on a high ♠, and the finesse is not needed. If you finesse first and West has the ♣K, the opponents get in twice, and four tricks are lost. Following the plan there are ten tricks: six ♥, two ♠, the ♦A and the ♣A.',
    },
  ],
  t8: [
    {
      da: 'Du har travlt. Får modparten stikket nu, tager de to ♦, og de har stadig ♠E og ♥E. Det er fire stik.',
      en: 'You are in a hurry. If the opponents get the lead now, they take two ♦, and they still have the ♠A and ♥A. That is four tricks.',
    },
    {
      da: 'Derfor kan hverken trumfen eller ♥ spilles først. Lykkes knibningen i ♣, kastes en ♦ på ♣E, og så tabes kun tre stik. Det sker i omkring halvdelen af spillene, men de andre planer holder næsten aldrig.',
      en: 'So neither trumps nor ♥ can be played first. If the ♣ finesse works, a ♦ is thrown on the ♣A, and only three tricks are lost. That happens in about half of the deals, but the other plans almost never make.',
    },
  ],
  t9: [
    {
      da: 'Du har god tid. ♣E og ♣K stopper farven to gange, så modparten kan få stikket to gange og kun nå ét stik i ♣. Med ♥E og ♥K er det tre stik.',
      en: 'You have plenty of time. The ♣A and ♣K stop the suit twice, so the opponents can get the lead twice and take only one ♣ trick. With the ♥A and ♥K that makes three tricks.',
    },
    {
      da: 'Når ♥E og ♥K er ude, giver bordets sidste to ♥ plads til at kaste ♦D. Knibningen er ikke nødvendig, og mislykkes den, har modparten et stik for meget.',
      en: 'Once the ♥A and ♥K are gone, dummy’s last two ♥ make room to throw the ♦Q. The finesse is not needed, and if it loses, the opponents have one trick too many.',
    },
  ],
  r7: [
    {
      da: 'Du har ni sikre stik og må ikke tabe flere. ♣E, ♣K og en trumfet ♣ koster ingen stik. Falder ♣D, kastes ♦D på en af bordets høje ♣.',
      en: 'You have nine sure tricks and cannot lose another. The ♣A, ♣K and a ♣ ruff cost no tricks. If the ♣Q falls, the ♦Q is thrown on a high ♣ from dummy.',
    },
    {
      da: 'Falder ♣D ikke, er ♠B en forbindelse til bordet, og knibningen i ♦ er der stadig. Det giver to chancer. Tages knibningen først, og sidder ♦K hos Vest, er kontrakten tabt med det samme.',
      en: 'If the ♣Q does not fall, the ♠J is an entry to dummy, and the ♦ finesse is still there. That gives two chances. If you finesse first and West has the ♦K, the contract is lost at once.',
    },
  ],
  r8: [
    {
      da: 'Du har ni sikre stik og må ikke tabe flere. ♦E, ♦K og en trumfet ♦ koster ingen stik. Falder ♦D, kastes ♣D på en af bordets høje ♦.',
      en: 'You have nine sure tricks and cannot lose another. The ♦A, ♦K and a ♦ ruff cost no tricks. If the ♦Q falls, the ♣Q is thrown on a high ♦ from dummy.',
    },
    {
      da: 'Falder ♦D ikke, er ♥B en forbindelse til bordet, og knibningen i ♣ er der stadig. Hver af de to knibninger er kun én chance, og mislykkes den, er kontrakten tabt med det samme.',
      en: 'If the ♦Q does not fall, the ♥J is an entry to dummy, and the ♣ finesse is still there. Each of the two finesses is only one chance, and if it loses, the contract is lost at once.',
    },
  ],
  r9: [
    {
      da: 'Du har ni sikre stik og må ikke tabe flere. De små ♣ på bordet kan ikke blive til et stik: selv om farven sidder 3-3, er der ingen forbindelse til bordet, når ♣E og ♣K er brugt.',
      en: 'You have nine sure tricks and cannot lose another. Dummy’s small ♣ cannot become a trick: even if the suit breaks 3-3, there is no entry to dummy once the ♣A and ♣K are gone.',
    },
    {
      da: 'Knibningen i ♥ er den eneste chance, og den kræver et udspil fra bordet. Derfor tages den, mens ♣E har givet adgang til bordet. Den lykkes i omkring halvdelen af spillene.',
      en: 'The ♥ finesse is the only chance, and it must be led from dummy. So take it while the ♣A has put you in dummy. It works in about half of the deals.',
    },
  ],
};

/** Rækkefølge af chancer: hvad der er bedst, og hvorfor. */
function raekkefoelgeHvorfor(p: TravltSpil, mangler: Tekst): Tekst[] {
  const L = SYMBOL[p.farver.L];
  const A = SYMBOL[p.farver.A];
  const B = SYMBOL[p.farver.B];
  if (p.facit === 0) {
    return [
      {
        da: `${mangler.da} Det lange kort i ${B} kan først rejses, når der er givet et stik fra. Får Vest det stik, indkasserer Vest resten af ${L}, og kontrakten går ned.`,
        en: `${mangler.en} The long ${B} card can only be set up by giving up a trick. If West wins it, West cashes the rest of the ${L} and the contract fails.`,
      },
      {
        da: `Knibningen i ${A} giver det niende stik med det samme, når den lykkes. Derfor tages den straks.`,
        en: `The ${A} finesse gives the ninth trick at once when it works. So it is taken straight away.`,
      },
    ];
  }
  // farverne, der toppes i den anbefalede plan: symbolerne i navnet uden knibningsfarven
  const toppes = [...new Set(p.planer[p.plan].navn.da.match(/[♠♥♦♣]/g))].filter((x) => x !== A);
  const farver: Tekst = { da: toppes.join(' og '), en: toppes.join(' and ') };
  return [
    {
      da: `${mangler.da} Vinderne i ${farver.da} indkasseres uden at give udspillet væk. Falder modpartens kort, er de ni stik der, og knibningen kan undværes.`,
      en: `${mangler.en} The winners in ${farver.en} are cashed without giving up the lead. If the defenders’ cards fall, the nine tricks are there and the finesse is not needed.`,
    },
    {
      da: `Falder de ikke, er knibningen i ${A} der stadig, hvis der kan spilles ud fra bordet. Derfor gemmes en forbindelse til bordet. Tages knibningen straks, og mislykkes den, indkasserer Vest resten af ${L}, og den anden chance nås aldrig.`,
      en: `If they do not, the ${A} finesse is still there as long as the lead can be made from dummy. So an entry to dummy is kept. If the finesse is taken first and loses, West cashes the rest of the ${L}, and the other chance is never reached.`,
    },
  ];
}

/** Hvem der har esset i udspilsfarven, når udspillet er et lavt kort, og Øst har lagt sit højeste; ellers null. */
export function essetHos(p: TravltSpil): Tekst[] | null {
  if (p.sekvens || p.type === 'holdup') return null;
  const [w, , e] = p.stik[0] as [Kort, Kort, Kort];
  const h = alleHaender(p);
  const L = p.farver.L;
  const usete = h.W.filter((k) => k[0] === L && rang(k) > rang(e)).sort((a, b) => rang(b) - rang(a));
  const es = `${L}A` as Kort;
  if (!usete.includes(es)) return null;
  const linjer: Tekst[] = [
    {
      da: `Øst lægger normalt sit højeste (${da(e)}), så højere kort i farven, som du ikke kan se, sidder hos Vest: ${liste(usete, da, 'og')}.`,
      en: `East normally plays high (the ${en(e)}), so higher cards of the suit that you cannot see are with West: ${liste(usete, en, 'and')}.`,
    },
  ];
  const r = rang(w);
  if (r <= 9) {
    const vores = [...h.N, ...h.S].filter((k) => k[0] === L && rang(k) > r).length;
    const oest = 11 - r - vores;
    linjer.push({
      da: `Regel 11: 11 − ${r} = ${11 - r} kort over ${da(w)} hos de tre andre. Du og bordet har ${vores}, så Øst har ${oest}.`,
      en: `Rule of 11: 11 − ${r} = ${11 - r} cards above the ${en(w)} in the other three hands. You and dummy have ${vores}, so East has ${oest}.`,
    });
  }
  return linjer;
}
