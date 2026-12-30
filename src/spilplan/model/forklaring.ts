import type { Card } from '../../domain/cards';
import type { Kilde } from './kilder';
import { farvensValoerer, type Kontrakt, type Regnskab } from './regnskab';

/**
 * Teksterne i Spilplan (SPEC-spilplan.md, trin 2): al tekst som `{ da, en }`, i beskrivende form og husets ord
 * (`../CLAUDE.md`). Opgavernes navne må stå i bydeform ("Tæl stikkene", "Find kilden"). Engelsk står kun i felter og
 * navne, som sprogkontrollen springer over (`en`, `…En` og `…_EN`).
 */

export interface Tekst {
  da: string;
  en: string;
}

export const FARVE = ['♠', '♥', '♦', '♣'] as const;

const TAL = ['ingen', 'ét', 'to', 'tre', 'fire', 'fem', 'seks', 'syv', 'otte', 'ni', 'ti'];
const TAL_EN = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const tal = (n: number) => TAL[n] ?? String(n);
const talEn = (n: number) => TAL_EN[n] ?? String(n);

const procent = (c: number) => `${(100 * c).toFixed(2).replace('.', ',')} %`;
const procentEn = (c: number) => `${(100 * c).toFixed(2)}%`;

const sikre = (n: number) => `${n} ${n === 1 ? 'sikkert stik' : 'sikre stik'}`;
const sikreEn = (n: number) => `${n} sure ${n === 1 ? 'trick' : 'tricks'}`;
const taberAntal = (n: number) => `${n} ${n === 1 ? 'taber' : 'tabere'}`;
const taberAntalEn = (n: number) => `${n} ${n === 1 ? 'loser' : 'losers'}`;
/** "ét stik", "to stik". */
const stik = (n: number) => `${tal(n)} stik`;
/** "one more trick", "two more tricks". */
const flereEn = (n: number) => (n === 1 ? 'one more trick' : `${talEn(n)} more tricks`);

/** Kontrakten med kulørtegn: 3NT, 4♥ eller 4♠. */
export const kontraktNavn = (k: Kontrakt) => (k === '3NT' ? '3NT' : `4${k === '4S' ? FARVE[0] : FARVE[1]}`);

/** Farverne som liste: "♦", "♦ og ♣", "♠, ♦ og ♣". */
export function farveListe(farver: readonly number[]): Tekst {
  const navne = [...farver].sort((a, b) => a - b).map((f) => FARVE[f]);
  const saml = (og: string) => (navne.length <= 1 ? navne.join('') : `${navne.slice(0, -1).join(', ')} ${og} ${navne[navne.length - 1]}`);
  return { da: saml('og'), en: saml('and') };
}

// ---------------------------------------------------------------- regnskabet

/** Reglen bag regnskabet, før farverne. */
export function regelTekst(r: Regnskab): Tekst {
  if (r.art === 'sans') {
    return {
      da: 'Sikre stik er de stik, der kan tages fra toppen uden at afgive stikket, også i den værste sidning.',
      en: 'Sure tricks are the tricks that can be cashed from the top without losing the lead, even in the worst split.',
    };
  }
  return r.trumfhaand === 'S'
    ? {
        da: 'Taberne tælles fra trumfhånden (Syd) i de tre første kort i hver farve, med bordets kort som dækning.',
        en: 'Losers are counted from the trump hand (South) in the first three cards of each suit, with dummy’s cards as cover.',
      }
    : {
        da: 'Taberne tælles fra trumfhånden, her bordet (Nord), i de tre første kort i hver farve, med håndens kort som dækning.',
        en: 'Losers are counted from the trump hand, here dummy (North), in the first three cards of each suit, with declarer’s cards as cover.',
      };
}

/** Regnskabet farve for farve, fx "♠ 3 sikre stik" eller "♥ 2 tabere". */
export function regnskabsLinjer(r: Regnskab): Tekst[] {
  if (r.art === 'sans') return r.sikre.map((n, f) => ({ da: `${FARVE[f]} ${sikre(n)}`, en: `${FARVE[f]} ${sikreEn(n)}` }));
  return r.tabere.map((n, f) => ({
    da: `${FARVE[f]} ${taberAntal(n)}${f === r.trumf ? ' (trumf)' : ''}`,
    en: `${FARVE[f]} ${taberAntalEn(n)}${f === r.trumf ? ' (trumps)' : ''}`,
  }));
}

/** Underskuddet, fx "8 sikre stik i alt, og kontrakten kræver 9: der mangler ét stik." */
export function underskudTekst(r: Regnskab): Tekst {
  const u = r.underskud;
  if (r.art === 'sans') {
    return {
      da: `${sikre(r.iAlt)} i alt, og kontrakten kræver ${r.kraevet}: ${u > 0 ? `der mangler ${stik(u)}.` : u === 0 ? 'der mangler ingen stik.' : `der er ${stik(-u)} i overskud.`}`,
      en: `${sikreEn(r.iAlt)} in total, and the contract needs ${r.kraevet}: ${u > 0 ? `${talEn(u)} ${u === 1 ? 'trick is' : 'tricks are'} missing.` : u === 0 ? 'no trick is missing.' : `${talEn(-u)} ${u === -1 ? 'trick' : 'tricks'} to spare.`}`,
    };
  }
  return {
    da: `${taberAntal(r.iAlt)} i alt, og kontrakten har råd til ${r.raad}: ${u > 0 ? (u === 1 ? 'én taber for meget.' : `${tal(u)} tabere for mange.`) : u === 0 ? 'ingen tabere for mange.' : `der er plads til ${u === -1 ? 'én taber' : `${tal(-u)} tabere`} mere.`}`,
    en: `${taberAntalEn(r.iAlt)} in total, and the contract can afford ${r.raad}: ${u > 0 ? `${talEn(u)} ${u === 1 ? 'loser' : 'losers'} too many.` : u === 0 ? 'none too many.' : `room for ${talEn(-u)} more.`}`,
  };
}

// ---------------------------------------------------------------- kilderne

/**
 * Én kilde med type og chance, fx "♥ knibning: 50,48 % for ét stik mere." En trumfning siger kun "på bordet", når den
 * korte trumfhånd er Nord; ellers "i hånden". En sikker kilde i sans kan koste et stik til modparten, fordi sikre stik
 * tages uden at afgive stikket. Er både ét og to stik mere sikre, står de sammen: "sikker for ét og to stik mere"
 * (rettelse 3, Franks svar 4. december 2026).
 */
export function kildeTekst(k: Kilde, r: Regnskab): Tekst {
  const f = FARVE[k.farve];
  if (k.type === 'trumfning') {
    const n = k.trumfninger ?? k.chancer.length;
    const paaBordet = r.art === 'farve' && r.kortTrumfhaand === 'N';
    return {
      da: `${f} trumfning ${paaBordet ? 'på bordet' : 'i hånden'}: sikker for ${stik(n)} mere.`,
      en: `${f} ruff ${paaBordet ? 'in dummy' : 'in hand'}: sure for ${flereEn(n)}.`,
    };
  }
  const afgiver = r.art === 'sans' && k.sikker;
  const modparten = { da: afgiver ? ' (modparten kan få et stik i farven)' : '', en: afgiver ? ' (the opponents may win a trick in the suit)' : '' };
  const [et, to] = k.chancer;
  const begge = et?.ekstra === 1 && et.chance === 1 && to?.ekstra === 2 && to.chance === 1;
  const dele = begge
    ? [
        { da: `sikker for ét og to stik mere${modparten.da}`, en: `sure for one and two more tricks${modparten.en}` },
        ...k.chancer.slice(2).map((c) => ({ da: `${c.chance === 1 ? 'sikker' : procent(c.chance)} for ${stik(c.ekstra)} mere`, en: `${c.chance === 1 ? 'sure' : procentEn(c.chance)} for ${flereEn(c.ekstra)}` })),
      ]
    : k.chancer.map((c) => ({
        da: `${c.chance === 1 ? 'sikker' : procent(c.chance)} for ${stik(c.ekstra)} mere${c.ekstra === 1 ? modparten.da : ''}`,
        en: `${c.chance === 1 ? 'sure' : procentEn(c.chance)} for ${flereEn(c.ekstra)}${c.ekstra === 1 ? modparten.en : ''}`,
      }));
  return {
    da: `${f} ${k.type === 'etablering' ? 'etablering' : 'knibning'}: ${dele.map((d) => d.da).join(', ')}.`,
    en: `${f} ${k.type === 'etablering' ? 'establishment' : 'finesse'}: ${dele.map((d) => d.en).join(', ')}.`,
  };
}

/** Reglen ved flere kilder; skærmen viser den altid under I ord (SPEC-spilplan.md, trin 3, facit punkt 3). */
export const VED_FLERE: Tekst = { da: 'Ved flere kilder vælges den sikreste.', en: 'With several sources, the safest one is chosen.' };

/** Kilderne i facit: overskriften og en linje pr. kilde, eller at der ingen er. */
export function kildeLinjer(k: readonly Kilde[], r: Regnskab): Tekst[] {
  if (k.length === 0) {
    return [{ da: 'Ingen farve giver ét stik mere med en chance på mindst 20 %.', en: 'No suit gives one more trick with odds of at least 20%.' }];
  }
  const ud: Tekst[] = [{ da: 'Kilderne, den sikreste først:', en: 'The sources, safest first:' }, ...k.map((x) => kildeTekst(x, r))];
  if (k.length > 1) ud.push(VED_FLERE);
  if (r.art === 'farve' && k.some((x) => x.type !== 'trumfning')) {
    ud.push({ da: 'I en farvekontrakt er et stik mere i en farve en taber mindre eller et afkast.', en: 'In a suit contract, one more trick in a suit is one loser fewer or a discard.' });
  }
  if (r.art === 'farve' && r.trumfninger.reduce((a, b) => a + b, 0) > r.trumfningerIAlt) {
    const n = r.trumfningerIAlt;
    ud.push({
      da: `Den korte trumfhånd har ${n} trumf, så trumfning giver højst ${stik(n)} i alt.`,
      en: `The short trump hand has ${n} ${n === 1 ? 'trump' : 'trumps'}, so ruffing gives at most ${talEn(n)} ${n === 1 ? 'trick' : 'tricks'} in total.`,
    });
  }
  return ud;
}

// ---------------------------------------------------------------- dobbeltdummy og forbehold

/** Fordelingerne i datasættet, hvor kontrakten holder med dobbeltdummy, og antallet af fordelinger. */
function holderI(r: Regnskab, dd: { fordelinger: number[] }): { holder: number; n: number } {
  const kraevet = r.art === 'sans' ? r.kraevet : 13 - r.raad;
  return { holder: dd.fordelinger.filter((x) => x >= kraevet).length, n: dd.fordelinger.length };
}

/** Dobbeltdummy fra datasættet: i hvor mange af 10 fordelinger kontrakten holder (rundet), og stikkene i den viste. */
export function dobbeltdummyLinjer(r: Regnskab, dd: { faktisk: number; fordelinger: number[] }): Tekst[] {
  const { holder, n } = holderI(r, dd);
  const tiendedele = n ? Math.round((10 * holder) / n) : 0;
  const hvor =
    holder === n
      ? { da: `i alle ${n} fordelinger`, en: `in all ${n} deals` }
      : holder === 0
        ? { da: `ikke i nogen af de ${n} fordelinger`, en: `in none of the ${n} deals` }
        : tiendedele === 10
          ? { da: 'i over 9 af 10 fordelinger', en: 'in over 9 of 10 deals' }
          : tiendedele === 0
            ? { da: 'i under 1 af 10 fordelinger', en: 'in under 1 of 10 deals' }
            : { da: `i ca. ${tiendedele} af 10 fordelinger`, en: `in about ${tiendedele} of 10 deals` };
  return [
    { da: `Dobbeltdummy: kontrakten holder ${hvor.da} af Øst–Vests kort.`, en: `Double dummy: the contract makes ${hvor.en} of the East–West cards.` },
    { da: `Med de viste hænder giver dobbeltdummy ${dd.faktisk} stik.`, en: `With the hands shown, double dummy gives ${dd.faktisk} tricks.` },
  ];
}

/** Forbeholdene i facit: trumfning regnes som sikker (uden overtrumfning og trumfudtræk), og dobbeltdummy ser alle kort. */
export function forbehold(r: Regnskab): Tekst[] {
  const ud: Tekst[] = [{ da: 'Chancerne gælder farven for sig, a priori og med ubegrænsede forbindelser.', en: 'The odds apply to the suit on its own, a priori and with unlimited entries.' }];
  if (r.art === 'farve' && r.trumfningerIAlt > 0) {
    ud.push({
      da: 'Trumfning regnes som sikker: det er ikke regnet med, at modparten trumfer over, eller at trumfen skal trækkes først. Det øves i "Træk trumf eller vent?".',
      en: 'Ruffs count as sure: overruffs and drawing trumps first are not taken into account. That is practised in "Draw trumps or wait?".',
    });
  }
  if (r.art === 'sans') {
    ud.push({ da: 'Tempoet er ikke med: kilderne regnes, som om der er tid til at afgive et stik.', en: 'Tempo is not included: the sources count as if there is time to lose a trick.' });
  }
  ud.push({
    da: 'Dobbeltdummy ser alle fire hænder, så tallene viser det bedst mulige spil, ikke hvad spilføreren kan regne med.',
    en: 'Double dummy sees all four hands, so the numbers show the best possible play, not what declarer can count on.',
  });
  return ud;
}

/**
 * Pointen i de faste spil 1 og 5 (boksen Pointen): den står for sig selv uden henvisning til en bog (Franks valg 23.
 * december 2026). Nøglen er spillets nummer i datasættet.
 */
export const BOG_NOTER: Readonly<Record<number, Tekst>> = {
  1: {
    da: 'Vest har fem ♥ og spiller dem ud, og Øst har kun to. Syd lader Øst få første stik og tager anden runde med esset. Så har Øst ingen ♥ tilbage, og nu er det kun Vest, der ikke må komme ind. Derfor spilles ♣ som knibning, lille fra hånden mod bordets E\u00a0D: taber den, er det til Øst.',
    en: 'West has five ♥ and leads the suit, and East has only two. South lets East win the first round and takes the second with the ace. Then East has no ♥ left, and only West must be kept out. So ♣ is played as a finesse, low from hand towards dummy’s A\u00a0Q: if it loses, it loses to East.',
  },
  5: {
    da: '♣ giver med sikkerhed det niende stik, men kan koste et stik til modparten. ♦ koster ikke noget at prøve, så det sker først: sidder modpartens ♦ 3-3, er det fjerde ♦ det niende stik. Ellers tages knibningen i ♣ bagefter, lille fra bordet mod D\u00a010 i hånden.',
    en: '♣ is sure to give the ninth trick, but may cost a trick to the opponents. ♦ costs nothing to try, so that comes first: if the opponents’ ♦ split 3-3, the fourth ♦ is the ninth trick. If not, the ♣ finesse is taken afterwards, low from dummy towards Q\u00a010 in hand.',
  },
};

/** Farvernes chancer for ét stik mere i hele procent; "over 99 %" og "under 1 %", så kun en sikker chance hedder sikker. */
export function chanceKort(c: number, decimaler = 0): Tekst {
  if (c === 1) return { da: 'sikker', en: 'sure' };
  const t = (100 * c).toFixed(decimaler);
  if (Number(t) >= 100) return { da: 'over 99\u00a0%', en: 'over 99%' };
  if (Number(t) === 0) return { da: 'under 1\u00a0%', en: 'under 1%' };
  return { da: `${t.replace('.', ',')}\u00a0%`, en: `${t}%` };
}

/** Linjen over tabellen: hvilken farve der er bedst til ét stik mere, og hvorfor. Kilderne er sorteret, bedste først. */
export function bedsteKilde(k: readonly Kilde[]): Tekst {
  const c = k[0].chancer[0].chance;
  const lige = k.filter((x) => x.chancer[0].chance === c);
  if (lige.length > 1) {
    const navne = farveListe(lige.map((x) => x.farve));
    const p = chanceKort(c);
    return c === 1
      ? { da: `${navne.da} giver hver især med sikkerhed ét stik mere.`, en: `${navne.en} each give one more trick for sure.` }
      : { da: `${navne.da} har samme chance for ét stik mere: ${p.da}.`, en: `${navne.en} have the same odds of one more trick: ${p.en}.` };
  }
  const f = FARVE[k[0].farve];
  if (c === 1) return { da: `${f} giver med sikkerhed ét stik mere.`, en: `${f} gives one more trick for sure.` };
  if (k.length === 1) {
    const p = chanceKort(c);
    return { da: `Kun ${f} kan give ét stik mere: chancen er ${p.da}.`, en: `Only ${f} can give one more trick: the odds are ${p.en}.` };
  }
  const n = k[1].chancer[0].chance;
  const d = chanceKort(c).da === chanceKort(n).da ? 1 : 0;
  const [p, q] = [chanceKort(c, d), chanceKort(n, d)];
  const g = FARVE[k[1].farve];
  return { da: `${f} er bedst til ét stik mere: ${p.da} mod ${q.da} i ${g}.`, en: `${f} is best for one more trick: ${p.en} against ${q.en} in ${g}.` };
}

/**
 * Rettelse 2 (Franks svar 4. december 2026): holder kontrakten med dobbeltdummy i under 5 af 10 fordelinger (under 25 af
 * 50), får facit boksen Tempoet med linjen.
 */
export const TEMPO_LINJE: Tekst = {
  da: 'Kontrakten går ned i de fleste fordelinger (dobbeltdummy). En typisk årsag er tempoet: modparten kommer først til og tager sine stik.',
  en: 'The contract fails in most deals (double dummy). A typical cause is tempo: the opponents get in first and take their tricks.',
};
export function tempoGaelder(r: Regnskab, dd: { fordelinger: number[] }): boolean {
  const { holder, n } = holderI(r, dd);
  return n > 0 && 2 * holder < n;
}

/** Rettelse 4 (Franks svar 4. december 2026): ved underskud over 2 står linjen under tabellen over kilderne. */
export const UNDERSKUD_LINJE: Tekst = {
  da: 'Chancerne er regnet for op til to stik mere pr. farve; et større underskud kræver flere farver.',
  en: 'The odds are computed for up to two more tricks per suit; a larger deficit needs several suits.',
};
export const underskudGaelder = (r: Regnskab): boolean => r.underskud > 2;

/**
 * Hele facits forklaring linje for linje: reglen, regnskabet, underskuddet, kilderne, linjen om op til to stik mere
 * (rettelse 4), Tempoet (rettelse 2), noten til bogens spil, dobbeltdummy og forbeholdene.
 */
export function facitForklaring(r: Regnskab, k: readonly Kilde[], dd: { faktisk: number; fordelinger: number[] }, bog?: number): Tekst[] {
  return [
    regelTekst(r),
    ...regnskabsLinjer(r),
    underskudTekst(r),
    ...kildeLinjer(k, r),
    ...(underskudGaelder(r) ? [UNDERSKUD_LINJE] : []),
    ...(tempoGaelder(r, dd) ? [TEMPO_LINJE] : []),
    ...(bog !== undefined && BOG_NOTER[bog] ? [BOG_NOTER[bog]] : []),
    ...dobbeltdummyLinjer(r, dd),
    ...forbehold(r),
  ];
}

// ---------------------------------------------------------------- opgave 0: linjen, der forklarer farven

const HONNOER = { 14: 'E', 13: 'K', 12: 'D', 11: 'B' } as Record<number, string>;
const HONNOER_EN = { 14: 'A', 13: 'K', 12: 'Q', 11: 'J' } as Record<number, string>;

/** Kortene i farven som "D986" ("Q986" på engelsk); en renonce er "–". */
function kortTekst(valoerer: readonly number[], en: boolean): string {
  if (valoerer.length === 0) return '–';
  return valoerer.map((v) => (en ? HONNOER_EN : HONNOER)[v] ?? String(v)).join('');
}

/**
 * Facit i opgave 0 (SPEC-spilplan.md, trin 3, Franks valg): linjen, der forklarer farven efter reglen. Sikre stik:
 * "♦ D986 / E52: 1 stik kan tages fra toppen uden at afgive stikket, også i den værste sidning." Tabere: "Syd har 2 kort
 * i ♥, og farven giver 0 garanterede stik med bordets ♥ 9654 som dækning. Af Syds 2 første kort er 2 tabere."
 * Trumfhånden og den anden hånd navngives efter, hvem der er trumfhånd.
 */
export function farveForklaring(r: Regnskab, farve: number, nord: readonly Card[], syd: readonly Card[]): Tekst {
  const f = FARVE[farve];
  const n = farvensValoerer(nord, farve);
  const s = farvensValoerer(syd, farve);
  if (r.art === 'sans') {
    const x = r.sikre[farve];
    return {
      da: `${f} ${kortTekst(n, false)} / ${kortTekst(s, false)}: ${x} stik kan tages fra toppen uden at afgive stikket, også i den værste sidning.`,
      en: `${f} ${kortTekst(n, true)} / ${kortTekst(s, true)}: ${x} ${x === 1 ? 'trick' : 'tricks'} can be cashed from the top without losing the lead, even in the worst split.`,
    };
  }
  const nordTrumf = r.trumfhaand === 'N';
  const lang = nordTrumf ? n : s;
  const anden = nordTrumf ? s : n;
  const t = r.tabere[farve];
  const m = Math.min(lang.length, 3);
  // Taberne tæller kun de garanterede stik i de første m runder; har hele farven flere, nævnes runderne.
  const g = m - t;
  const runder =
    r.garanti[farve] > g
      ? { da: m === 1 ? ' i første runde' : ` i de første ${m} runder`, en: m === 1 ? ' in the first round' : ` in the first ${m} rounds` }
      : { da: '', en: '' };
  const haand = nordTrumf ? { da: 'Nord', genitiv: 'Nords', en: 'North', genitivEn: 'North’s' } : { da: 'Syd', genitiv: 'Syds', en: 'South', genitivEn: 'South’s' };
  const daekning =
    anden.length > 0
      ? { da: `med ${nordTrumf ? 'håndens' : 'bordets'} ${f} ${kortTekst(anden, false)} som dækning`, en: `with ${nordTrumf ? 'declarer’s' : 'dummy’s'} ${f} ${kortTekst(anden, true)} as cover` }
      : { da: `uden dækning fra ${nordTrumf ? 'hånden' : 'bordet'}`, en: `without cover from ${nordTrumf ? 'declarer’s hand' : 'dummy'}` };
  const tabere =
    m === 1
      ? { da: `${haand.genitiv} ene kort er ${t === 1 ? 'en taber' : 'ingen taber'}.`, en: `${haand.genitivEn} single card ${t === 1 ? 'is a loser' : 'is not a loser'}.` }
      : {
          da: `Af ${haand.genitiv} ${m} første kort er ${t} ${t === 1 ? 'taber' : 'tabere'}.`,
          en: `Of ${haand.genitivEn} first ${m} cards, ${t} ${t === 1 ? 'is a loser' : 'are losers'}.`,
        };
  return {
    da: `${haand.da} har ${lang.length} kort i ${f}, og farven giver ${g} ${g === 1 ? 'garanteret stik' : 'garanterede stik'}${runder.da} ${daekning.da}. ${tabere.da}`,
    en: `${haand.en} has ${lang.length} ${lang.length === 1 ? 'card' : 'cards'} in ${f}, and the suit gives ${g} guaranteed ${g === 1 ? 'trick' : 'tricks'}${runder.en} ${daekning.en}. ${tabere.en}`,
  };
}

// ---------------------------------------------------------------- spørgsmålene og dommene

/** Opgave 0: sikre stik i farven (3NT) eller trumfhåndens tabere i farven (4♥/4♠). */
export function farveSpoergsmaal(spoergsmaal: 'sikre' | 'tabere', farve: number, r: Regnskab): Tekst {
  const f = FARVE[farve];
  if (spoergsmaal === 'sikre') return { da: `Hvor mange sikre stik giver ${f} i sans?`, en: `How many sure tricks does ${f} give in notrump?` };
  const nord = r.art === 'farve' && r.trumfhaand === 'N';
  return {
    da: `${kontraktNavn(r.kontrakt)} med ${nord ? 'Nord' : 'Syd'} som trumfhånd: Hvor mange tabere har trumfhånden i ${f}?`,
    en: `${kontraktNavn(r.kontrakt)} with ${nord ? 'North' : 'South'} as the trump hand: How many losers does the trump hand have in ${f}?`,
  };
}

/** Opgave 1–3. */
export function haandSpoergsmaal(nr: 1 | 2 | 3, r: Regnskab): Tekst {
  const k = kontraktNavn(r.kontrakt);
  if (nr === 1) return { da: `${k}: Hvor mange sikre stik har du?`, en: `${k}: How many sure tricks do you have?` };
  if (nr === 2) return { da: `${k}: Hvor mange tabere har trumfhånden?`, en: `${k}: How many losers does the trump hand have?` };
  const sporg = { da: 'Hvilke farver kan give det manglende stik?', en: 'Which suits can provide the missing trick?' };
  if (r.art === 'sans') {
    return { da: `${k}: Du har ${sikre(r.iAlt)} og skal bruge ${r.kraevet}. ${sporg.da}`, en: `${k}: You have ${sikreEn(r.iAlt)} and need ${r.kraevet}. ${sporg.en}` };
  }
  return {
    da: `${k}: Trumfhånden har ${taberAntal(r.iAlt)}, og kontrakten har råd til ${r.raad}. ${sporg.da}`,
    en: `${k}: The trump hand has ${taberAntalEn(r.iAlt)}, and the contract can afford ${r.raad}. ${sporg.en}`,
  };
}

/** Dommen over et tal: opgave 0–2. */
export function talDom(rigtigt: boolean, svar: number, givet: number, hvad: 'sikre' | 'tabere', farve: number | null): Tekst {
  const f = farve === null ? null : FARVE[farve];
  const fakta =
    hvad === 'sikre'
      ? f
        ? { da: `${f} giver ${sikre(svar)}`, en: `${f} gives ${sikreEn(svar)}` }
        : { da: `der er ${sikre(svar)}`, en: `there ${svar === 1 ? 'is' : 'are'} ${sikreEn(svar)}` }
      : { da: `trumfhånden har ${taberAntal(svar)}${f ? ` i ${f}` : ''}`, en: `the trump hand has ${taberAntalEn(svar)}${f ? ` in ${f}` : ''}` };
  return rigtigt ? { da: `Rigtigt: ${fakta.da}.`, en: `Correct: ${fakta.en}.` } : { da: `Forkert: ${fakta.da}, ikke ${givet}.`, en: `Wrong: ${fakta.en}, not ${givet}.` };
}

/** Dommen i opgave 3 (Find kilden). */
export function kildeDom(dom: 'rigtigt' | 'halvt' | 'forkert', kilderne: readonly number[], valgt: readonly number[]): Tekst {
  const alle = farveListe(kilderne);
  const flere = kilderne.length > 1;
  const kilderTekst = { da: `${flere ? 'Kilderne er' : 'Kilden er'} ${alle.da}.`, en: `${flere ? 'The sources are' : 'The source is'} ${alle.en}.` };
  if (dom === 'rigtigt') return { da: `Rigtigt: ${kilderTekst.da.charAt(0).toLowerCase()}${kilderTekst.da.slice(1)}`, en: `Correct: ${kilderTekst.en.charAt(0).toLowerCase()}${kilderTekst.en.slice(1)}` };
  if (dom === 'halvt') {
    const fundet = farveListe(valgt);
    const mangler = farveListe(kilderne.filter((f) => !valgt.includes(f)));
    const enkelt = valgt.length === 1;
    const enMangler = kilderne.length - valgt.length === 1;
    return {
      da: `Halvt rigtigt: ${fundet.da} ${enkelt ? 'er en kilde' : 'er kilder'}, men ${mangler.da} mangler.`,
      en: `Half right: ${fundet.en} ${enkelt ? 'is a source' : 'are sources'}, but ${mangler.en} ${enMangler ? 'is' : 'are'} missing.`,
    };
  }
  const forkerte = valgt.filter((f) => !kilderne.includes(f));
  if (forkerte.length === 0) return { da: `Forkert: ingen farve er valgt. ${kilderTekst.da}`, en: `Wrong: no suit is chosen. ${kilderTekst.en}` };
  const liste = farveListe(forkerte);
  const enkelt = forkerte.length === 1;
  return {
    da: `Forkert: ${liste.da} ${enkelt ? 'er ikke en kilde' : 'er ikke kilder'}. ${kilderTekst.da}`,
    en: `Wrong: ${liste.en} ${enkelt ? 'is not a source' : 'are not sources'}. ${kilderTekst.en}`,
  };
}
