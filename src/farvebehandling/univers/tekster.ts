import { formatDecimal } from '../../engine/format';
import { getLang, tx } from '../../i18n';
import { rankText, TEN, type Rank } from '../model/cards';
import type { Dom } from './selv';
import type { Tekst } from './situationer';
import { vores, type Plads, type Stik } from './spil';

/** Al ordlyd i De 10 hyppigste uden for situationerne (`situationer.ts`), på dansk og engelsk. */

/** Teksten på det aktuelle sprog; en fordeling som 4-1 brydes ikke over to linjer. */
export const tekst = (t: Tekst) => (getLang() === 'en' ? t.en : t.da).replace(/(\d)-(?=\d)/g, '$1\u2011');
/** Et tal i procent med én decimal, fx "33,9 %". */
export const procent = (x: number) => tx(`${formatDecimal(x, 1)}\u00a0%`, `${formatDecimal(x, 1)}%`);
/** En chance mellem 0 og 1. */
export const chance = (x: number) => procent(100 * x);

/** Under denne hyppighed får en situation mærket "Sjælden": højst 1 ud af 67 spil. */
const SJAELDEN = 0.015;
export const erSjaelden = (hyppighed: number) => hyppighed < SJAELDEN;
/** "1 ud af 80 spil", afrundet til nærmeste ti. */
const udAf = (hyppighed: number) => Math.round(1 / hyppighed / 10) * 10;

const KORT: Record<number, Tekst> = {
  14: { da: 'esset', en: 'the ace' },
  13: { da: 'kongen', en: 'the king' },
  12: { da: 'damen', en: 'the queen' },
  11: { da: 'knægten', en: 'the jack' },
};
export const kortNavn = (k: Rank) => (KORT[k] ? tekst(KORT[k]) : tx(`${rankText(k)}’eren`, `the ${rankText(k)}`));
const stort = (s: string) => s[0].toUpperCase() + s.slice(1);
const spiller = (p: Plads) => ({ N: tx('bordet', 'dummy'), S: tx('hånden', 'hand'), W: tx('Vest', 'West'), E: tx('Øst', 'East') })[p];

/** Stikket i ord: udspillet, 3. håndens kort, og hvem der tager det. */
export function stikTekst(x: Stik): string {
  const [ud, ...andre] = x.kort;
  const tredje = andre.find((l) => vores(l.plads));
  const fra = spiller(ud.plads);
  const lille = ud.kort < TEN;
  const begge = lille && !!tredje && tredje.kort < TEN;
  const start = begge ? tx('Småt fra begge hænder', 'Low from both hands') : lille ? tx(`Småt fra ${fra}`, `Low from ${fra}`) : tx(`${stort(kortNavn(ud.kort))} fra ${fra}`, `${stort(kortNavn(ud.kort))} from ${fra}`);
  const til = tredje && tredje.kort >= TEN ? tx(` til ${kortNavn(tredje.kort)}`, ` to ${kortNavn(tredje.kort)}`) : '';
  const vinder = x.kort.find((l) => l.plads === x.vinder)!;
  const falder = x.kort.filter((l) => !vores(l.plads) && l.kort > 11 && l !== vinder).map((l) => l.kort);
  const fald = falder.length ? tx(` ${stort(falder.map(kortNavn).join(' og '))} falder.`, ` ${stort(falder.map(kortNavn).join(' and '))} ${falder.length > 1 ? 'fall' : 'falls'}.`) : '';
  // Udspillet tager selv stikket.
  if (vinder === ud) return `${tx(`${stort(kortNavn(ud.kort))} fra ${fra} ${lille ? 'er god' : 'tager stikket'}.`, `${stort(kortNavn(ud.kort))} from ${fra} ${lille ? 'is good' : 'takes the trick'}.`)}${fald}`;
  const slut = vores(vinder.plads)
    ? tx(`${stort(kortNavn(vinder.kort))} holder.`, `${stort(kortNavn(vinder.kort))} holds.`)
    : tx(`${spiller(vinder.plads)} tager stikket med ${kortNavn(vinder.kort)}.`, `${spiller(vinder.plads)} takes the trick with ${kortNavn(vinder.kort)}.`);
  return `${start}${til}. ${slut}${fald}`;
}

export const TU = {
  titel: () => tx('De 10 hyppigste', 'The 10 most frequent'),
  /** Boksen på Træning. */
  boks: () => tx('De 10 situationer, du oftest får i en farve. Hver har en gennemgang, der spilles kort for kort.', 'The 10 situations you get most often in a suit. Each has a walkthrough played card by card.'),
  gaaInd: () => tx('Gå ind i universet', 'Enter the universe'),
  overtitel: () => tx('Læringsunivers', 'Learning universe'),
  fremgang: (laert: number, igang: number, alle: number) => tx(`${laert} af ${alle} lært · ${igang} i gang`, `${laert} of ${alle} learned · ${igang} in progress`),
  dinFremgang: () => tx('Din fremgang', 'Your progress'),
  begynd: (nr: number, ny: boolean) => (ny ? tx(`Begynd med nr. ${nr}`, `Begin with no. ${nr}`) : tx(`Fortsæt med nr. ${nr}`, `Continue with no. ${nr}`)),
  situationerne: () => tx('Situationerne', 'The situations'),
  procentNote: () => tx('Procenten er, hvor mange gange I får situationen på 100 spil, når farver med 7-9 kort tilsammen tælles med. Den siger intet om chancen for at lykkes.', 'The percentage is how many times you get the situation in 100 deals, counting suits with 7-9 cards between you. It says nothing about the chance of success.'),
  prSpil: (p: string) => tx(`${p} af spillene`, `${p} of deals`),
  status: { ny: () => tx('Ny', 'New'), 'i-gang': () => tx('I gang', 'In progress'), laert: () => tx('✓ Lært', '✓ Learned') },
  spoergMig: () => tx('Spørg mig', 'Quiz me'),
  spoergIntro: (antal: number) =>
    tx(
      `${antal} spørgsmål, først om det, du mangler. Bagefter ser du, hvad du har lært, og hvad der er værd at se igen.`,
      `${antal} questions, starting with what you have not learned. Afterwards you see what you know and what is worth another look.`,
    ),
  laertNaar: () => tx('En situation er lært efter to rigtige svar i træk.', 'A situation is learned after two correct answers in a row.'),
  blivSpurgt: (igang: boolean) => (igang ? tx('Fortsæt runden', 'Continue the round') : tx('Start', 'Start')),
  pakken: (fra: number, til: number) => tx(`Nr. ${fra} til ${til}`, `No. ${fra} to ${til}`),
  pakkeIntro: () => tx('De næste på listen. De er lettest, når de 10 første er lært.', 'The next on the list. They are easiest once the first 10 are learned.'),
  sjaelden: (hyppighed: number) => tx(`Sjælden · 1 ud af ${udAf(hyppighed)} spil`, `Rare · 1 deal in ${udAf(hyppighed)}`),
  sjaeldne: () => tx('Sjældne', 'Rare'),
  /** Over de sjældne på listen; tallet er gennemsnittet af pakkens hyppigheder. */
  sjaeldneIntro: (gennemsnit: number) =>
    tx(`Hver af dem kommer kun i omkring 1 ud af ${udAf(gennemsnit)} spil. De kan vente, til resten er lært.`, `Each of them comes up in only about 1 deal in ${udAf(gennemsnit)}. They can wait until the rest is learned.`),
  numre: (fra: number, til: number) => tx(`Nr. ${fra} til ${til}: `, `No. ${fra} to ${til}: `),
  tilbageTilTraening: () => tx('← Farvebehandling', '← Suit combinations'),
  tilbage: () => tx('← De 10 hyppigste', '← The 10 most frequent'),

  nummer: (nr: number, p: string) => tx(`Nr. ${nr} · ${p} af spillene`, `No. ${nr} · ${p} of deals`),
  maal: (n: number, p: string) => tx(`Målet er ${n} stik. Chancen er ${p}.`, `The goal is ${n} ${n === 1 ? 'trick' : 'tricks'}. The chance is ${p}.`),
  sits: () => tx('Sådan kan kortene sidde', 'How the cards may lie'),
  bordet: () => tx('Bordet med alle 13 kort i farven', 'The table with all 13 cards in the suit'),
  nord: () => tx('Nord · bordet', 'North · dummy'),
  syd: () => tx('Syd · hånden', 'South · hand'),
  vest: () => tx('Vest', 'West'),
  oest: () => tx('Øst', 'East'),
  bogstav: (p: Plads) => ({ N: 'N', S: tx('S', 'S'), W: tx('V', 'W'), E: tx('Ø', 'E') })[p],
  spillet: () => tx('spillet', 'played'),
  jeresStik: (n: number, maal: number) => tx(`Jeres stik: ${n} · mål ${maal}`, `Your tricks: ${n} · goal ${maal}`),
  klar: () => tx('Hvert tryk på Næste er ét kort. Mellem stikkene skiftes der hånd i en anden farve.', 'Each press of Next is one card. Between the tricks the lead changes hands in another suit.'),
  igang: (nr: number) => tx(`Stik ${nr}`, `Trick ${nr}`),
  stik: (nr: number, t: string) => tx(`Stik ${nr}: ${t}`, `Trick ${nr}: ${t}`),
  naaet: (n: number) => tx(`✓ ${n} stik.`, `✓ ${n} ${n === 1 ? 'trick' : 'tricks'}.`),
  ikkeNaaet: (n: number, maal: number) => tx(`✗ ${n} stik, målet var ${maal}.`, `✗ ${n} ${n === 1 ? 'trick' : 'tricks'}, the goal was ${maal}.`),
  forrige: () => tx('Forrige', 'Back'),
  naeste: () => tx('Næste', 'Next'),
  heltStik: () => tx('Helt stik', 'Whole trick'),
  afspil: () => tx('Afspil', 'Play'),
  pause: () => tx('Pause', 'Pause'),
  forfra: () => tx('Forfra', 'Restart'),
  styring: () => tx('Afspilning', 'Playback'),

  // Spil selv
  visMig: () => tx('Vis mig', 'Show me'),
  spilSelv: () => tx('Spil selv', 'Play it yourself'),
  maade: () => tx('Måden, farven spilles på', 'How the suit is played'),
  sitsVises: () => tx('Et tryk på en af dem viser, hvordan den spilles.', 'Pressing one of them shows how it is played.'),
  kortFra: (p: Plads, kort: string, brugt: boolean) => `${stort(spiller(p))}: ${kort}${brugt ? tx(', spillet', ', played') : ''}`,
  ditUdspil: () => tx('Vest og Øst er skjult, og kortene er givet tilfældigt. Et tryk på et kort fra bordet eller hånden spiller det ud.', 'West and East are hidden, and the cards are dealt at random. Pressing a card in dummy or hand leads it.'),
  detNaeste: () => tx('Du spiller ud igen fra den hånd, du vil.', 'You lead again from either hand.'),
  dinTur: (anden: Plads, kort: Rank | null, haand: Plads) => {
    const lagt = kort === null ? tx(`${spiller(anden)} bekender ikke.`, `${spiller(anden)} shows out.`) : tx(`${spiller(anden)} lægger ${kortNavn(kort)}.`, `${spiller(anden)} plays ${kortNavn(kort)}.`);
    return `${lagt} ${tx(`Nu et kort fra ${spiller(haand)}.`, `Now a card from ${spiller(haand)}.`)}`;
  },
  dom: (d: Dom, maal: number, p: string) => {
    const stik = (n: number) => tx(`${n} stik`, `${n} ${n === 1 ? 'trick' : 'tricks'}`);
    if (d.fulgt && d.naaet) return [tx('✓ Du fulgte planen og nåede målet.', '✓ You followed the plan and reached the goal.'), tx(`I alt ${stik(d.stik)}.`, `${stort(stik(d.stik))} in all.`)];
    if (d.fulgt && d.planen < maal) return [tx('✓ Du fulgte planen.', '✓ You followed the plan.'), tx(`Den når ikke målet, når kortene sidder sådan. Den lykkes i ${p}.`, `It does not reach the goal with this lie of the cards. It succeeds in ${p}.`)];
    if (d.fulgt) return [tx('✗ Planen blev ikke fulgt til ende.', '✗ The plan was not followed to the end.'), tx(`Den giver ${stik(d.planen)} her.`, `It gives ${stik(d.planen)} here.`)];
    if (d.naaet) return [tx('Målet er nået, men ikke efter planen.', 'The goal is reached, but not by the plan.'), d.planen >= maal ? tx('Planen når også målet her.', 'The plan also reaches the goal here.') : tx(`Planen når det ikke her, men den lykkes i ${p}.`, `The plan does not reach it here, but it succeeds in ${p}.`)];
    return [tx('✗ Planen blev ikke fulgt.', '✗ The plan was not followed.'), d.planen >= maal ? tx(`Den giver ${stik(d.planen)} her.`, `It gives ${stik(d.planen)} here.`) : tx('Den når heller ikke målet, når kortene sidder sådan.', 'It does not reach the goal with this lie of the cards either.')];
  },
  spilIgen: () => tx('Spil igen med nye kort', 'Play again with new cards'),
  iAnalyse: () => tx('Alle linjer i Analyse →', 'All lines in Analysis →'),

  fordeling: () => tx('Fordelingen', 'The distribution'),
  fordelt: (s: number, v: number, n: number, oe: number, m: string, p: string) =>
    tx(`Syd ${s}, Vest ${v}, Nord ${n} og Øst ${oe}: en farve fordeler sig ${m} i ${p} af tilfældene.`, `South ${s}, West ${v}, North ${n} and East ${oe}: a suit is distributed ${m} in ${p} of cases.`),
  sidder: (n: number, s: number, v: number, oe: number, p: string) =>
    tx(`Når I har ${n} og ${s}, har Vest ${v} og Øst ${oe} i ${p}.`, `When you have ${n} and ${s}, West has ${v} and East ${oe} in ${p}.`),
  oevFordelinger: () => tx('Øv fordelinger →', 'Practise distributions →'),

  hvorfor: () => tx('Hvorfor', 'Why'),
  faelde: () => tx('Fælden', 'The trap'),
  ogsaa: () => tx('Gælder også', 'Also applies to'),
  overFor: (n: string, s: string) => tx(`${n} over for ${s}`, `${n} opposite ${s}`),
  stikOgChance: (n: number, p: string) => tx(`${n} stik · ${p}`, `${n} ${n === 1 ? 'trick' : 'tricks'} · ${p}`),
  spoergOm: () => tx('Spørg mig om den', 'Quiz me on it'),
  naesteSituation: (nr: number) => tx(`Nr. ${nr} →`, `No. ${nr} →`),
  forrigeSituation: (nr: number) => tx(`← Nr. ${nr}`, `← No. ${nr}`),
  situationer: () => tx('Flere situationer', 'More situations'),

  spoergsmaal: (maal: number) => tx(`Målet er ${maal} stik. Hvordan spilles farven?`, `The goal is ${maal} ${maal === 1 ? 'trick' : 'tricks'}. How is the suit played?`),
  rigtigt: () => tx('✓ Rigtigt.', '✓ Correct.'),
  forkert: () => tx('✗ Ikke den bedste plan.', '✗ Not the best plan.'),
  laertNu: (navn: string) => tx(`${navn} er lært.`, `${navn} is learned.`),
  svarKort: () => tx('De tre planer', 'The three plans'),
  spilles: () => tx('Sådan spilles det', 'How it is played'),
  naesteSpoergsmaal: () => tx('Næste spørgsmål', 'Next question'),
  seGennemgang: () => tx('Se gennemgangen', 'See the walkthrough'),
  spoergsmaalNr: (nr: number, alle: number) => tx(`Spørgsmål ${nr} af ${alle}`, `Question ${nr} of ${alle}`),
  seResultat: () => tx('Se resultatet', 'See the result'),
  resultat: () => tx('Resultatet', 'The result'),
  antalSvar: (rigtige: number, alle: number) => tx(`${rigtige} af ${alle} rigtige`, `${rigtige} of ${alle} correct`),
  resultatNote: (igen: number) =>
    igen
      ? tx('En ny runde begynder med det, der er værd at se igen.', 'A new round starts with what is worth another look.')
      : tx('Alle svar var rigtige.', 'Every answer was correct.'),
  igen: () => tx('Værd at se igen', 'Worth another look'),
  sidderNu: () => tx('Det sidder', 'What you know'),
  naestenLaert: () => tx('Næsten lært', 'Nearly learned'),
  tilGennemgang: () => tx('Gennemgangen →', 'Walkthrough →'),
  nyRunde: () => tx('Ny runde', 'New round'),
  faerdig: () => tx('Færdig', 'Done'),
};
