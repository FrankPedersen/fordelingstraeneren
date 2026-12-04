import type { Kilde } from './kilder';
import type { Kontrakt, Regnskab } from './regnskab';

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
 * Én kilde med type og chance, fx "♥ kipning: 50,48 % for ét stik mere." En trumfning siger kun "på bordet", når den
 * korte trumfhånd er Nord; ellers "i hånden". En sikker kilde i sans kan koste et stik til modparten, fordi sikre stik
 * tages uden at afgive stikket.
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
  const dele = k.chancer.map((c) => ({
    da: `${c.chance === 1 ? 'sikker' : procent(c.chance)} for ${stik(c.ekstra)} mere${c.ekstra === 1 && afgiver ? ' (modparten kan få et stik i farven)' : ''}`,
    en: `${c.chance === 1 ? 'sure' : procentEn(c.chance)} for ${flereEn(c.ekstra)}${c.ekstra === 1 && afgiver ? ' (the opponents may win a trick in the suit)' : ''}`,
  }));
  return {
    da: `${f} ${k.type === 'etablering' ? 'etablering' : 'kipning'}: ${dele.map((d) => d.da).join(', ')}.`,
    en: `${f} ${k.type === 'etablering' ? 'establishment' : 'finesse'}: ${dele.map((d) => d.en).join(', ')}.`,
  };
}

/** Kilderne i facit: overskriften og en linje pr. kilde, eller at der ingen er. */
export function kildeLinjer(k: readonly Kilde[], r: Regnskab): Tekst[] {
  if (k.length === 0) {
    return [{ da: 'Ingen farve giver ét stik mere med en chance på mindst 20 %.', en: 'No suit gives one more trick with odds of at least 20%.' }];
  }
  const ud: Tekst[] = [{ da: 'Kilderne, den sikreste først:', en: 'The sources, safest first:' }, ...k.map((x) => kildeTekst(x, r))];
  if (k.length > 1) ud.push({ da: 'Ved flere kilder vælges den sikreste.', en: 'With several sources, the safest one is chosen.' });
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

/** Dobbeltdummy fra datasættet: i hvor mange af 10 fordelinger kontrakten holder (rundet), og stikkene i den viste. */
export function dobbeltdummyLinjer(r: Regnskab, dd: { faktisk: number; fordelinger: number[] }): Tekst[] {
  const kraevet = r.art === 'sans' ? r.kraevet : 13 - r.raad;
  const n = dd.fordelinger.length;
  const holder = dd.fordelinger.filter((x) => x >= kraevet).length;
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
      da: 'Trumfning regnes som sikker: det er ikke regnet med, at modparten trumfer over, eller at trumfen skal trækkes først.',
      en: 'Ruffs count as sure: overruffs and drawing trumps first are not taken into account.',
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

/** Noter til bogens spil (Franks svar på session 2a, punkt 2, og på session 2b, spørgsmål 1). */
const tempoNote = (spil: number): Tekst => ({
  da: `Bogens spil ${spil} viser, hvorfor kipningen i ♣ vælges alligevel: modparten har tempoet, så stikket må ikke afgives. Tempoet er ikke med her.`,
  en: `Deal ${spil} in the book shows why the ♣ finesse is chosen anyway: the opponents have the tempo, so the lead must not be given up. Tempo is not included here.`,
});
const BOG_NOTER: Record<number, Tekst> = { 1: tempoNote(1), 5: tempoNote(5) };

/** Hele facits forklaring linje for linje: reglen, regnskabet, underskuddet, kilderne, dobbeltdummy og forbeholdene. */
export function facitForklaring(r: Regnskab, k: readonly Kilde[], dd: { faktisk: number; fordelinger: number[] }, bog?: number): Tekst[] {
  return [
    regelTekst(r),
    ...regnskabsLinjer(r),
    underskudTekst(r),
    ...kildeLinjer(k, r),
    ...(bog !== undefined && BOG_NOTER[bog] ? [BOG_NOTER[bog]] : []),
    ...dobbeltdummyLinjer(r, dd),
    ...forbehold(r),
  ];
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
