import { formatDecimal } from '../../engine/format';
import { getLang, tx } from '../../i18n';
import type { Spiller } from '../../spilplan/dds/dds';
import type { InfoTopic } from '../../ui/Info';

const SPILLER: Record<Spiller, [string, string]> = { N: ['Nord', 'North'], E: ['Øst', 'East'], S: ['Syd', 'South'], W: ['Vest', 'West'] };
const kontrakten = (k: string) => (k.endsWith('NT') ? k : `${k[0]}${'♠♥♦♣'['SHDC'.indexOf(k[1])]}`);

/** Al ordlyd på Kortføring-skærmen, på dansk og engelsk. */
export const TK = {
  titel: () => tx('Kortføring', 'Card play'),
  intro: () => tx('Du er modspiller og vælger ét kort ad gangen. To hænder er skjulte som ved bordet, og i tre temaer er alle fire åbne.', 'You are a defender and choose one card at a time. Two hands are hidden, as at the table, and in three themes all four are open.'),
  loest: (n: number, af: number) => tx(`${n} af ${af} løst`, `${n} of ${af} solved`),
  aabn: () => tx('Vælg tema', 'Choose a theme'),
  naesteUloeste: (n: number) => (n === 0 ? tx('Start med første opgave', 'Start with the first problem') : tx('Fortsæt med næste opgave', 'Continue with the next problem')),
  igen: () => tx('Gå igennem opgaverne igen', 'Go through the problems again'),
  opgave: (n: number) => tx(`Opgave ${n}`, `Problem ${n}`),
  opgaveAf: (tema: string, n: number, af: number) => tx(`${tema} · ${n} af ${af}`, `${tema} · ${n} of ${af}`),
  spiller: (p: Spiller) => tx(...SPILLER[p]),
  bogstav: (p: Spiller) => tx({ N: 'N', E: 'Ø', S: 'S', W: 'V' }[p], p),
  bordet: () => tx('Nord · bordet', 'North · dummy'),
  dig: () => tx('dig', 'you'),
  makker: () => tx('makker', 'partner'),
  spilfoerer: () => tx('Syd · spilfører', 'South · declarer'),
  kort: (n: number) => tx(`${n} kort`, `${n} cards`),
  bord: () => tx('Bordet', 'The table'),
  midten: () => tx('Stikket', 'The trick'),
  bordAlle: () => tx('Et spil, der passer med alt, du kan se', 'A deal that fits everything you can see'),
  meldeforloebet: () => tx('Meldeforløbet', 'The auction'),
  stikkene: () => tx('Stikkene indtil nu', 'The tricks so far'),
  stikLinje: (n: number, t: string) => tx(`${n}. stik: ${t}`, `Trick ${n}: ${t}`),
  status: (kontrakt: string, har: number, krav: number) =>
    tx(
      `${kontrakten(kontrakt)} af Syd. Modspillet har ${har} stik og skal have ${krav} for at sætte kontrakten.`,
      `${kontrakten(kontrakt)} by South. The defence has ${har} ${har === 1 ? 'trick' : 'tricks'} and needs ${krav} to beat the contract.`,
    ),
  statusAaben: (trumf: string | null, krav: number, af: number) =>
    tx(
      `Alle fire hænder er åbne, og ${trumf ? `${'♠♥♦♣'['SHDC'.indexOf(trumf)]} er trumf` : 'der er ingen trumf'}. Modspillet kan tage ${krav} af de sidste ${af} stik.`,
      `All four hands are open, and ${trumf ? `${'♠♥♦♣'['SHDC'.indexOf(trumf)]} is trumps` : 'there are no trumps'}. The defence can take ${krav} of the last ${af} tricks.`,
    ),
  spoergsmaal: (udspil: boolean) => (udspil ? tx('Du er inde. Hvilket kort spiller du?', 'You have the lead. Which card do you play?') : tx('Hvilket kort lægger du?', 'Which card do you play?')),
  // Planlægning i stik 1
  trin: (n: number, af: number) => tx(`Trin ${n} af ${af}`, `Step ${n} of ${af}`),
  makkersHp: () => tx('Hvor mange hp kan makker højst have?', 'How many HCP can partner have at most?'),
  makkersHpFacit: (r: { dig: number; bordet: number; syd: number; makker: number }) =>
    tx(
      `Makker har højst ${r.makker} hp: 40 minus dine ${r.dig}, bordets ${r.bordet} og Syds mindst ${r.syd}.`,
      `Partner has at most ${r.makker} HCP: 40 minus your ${r.dig}, dummy’s ${r.bordet} and South’s minimum of ${r.syd}.`,
    ),
  sikre: () => tx('Hvor mange sikre stik har bordet lige nu?', 'How many certain tricks does dummy have right now?'),
  sikreFacit: (n: number, krav: number) =>
    tx(
      `Bordet har ${n === 0 ? 'ingen sikre stik' : `${n} ${n === 1 ? 'sikkert' : 'sikre'} stik`}. Modspillet skal have ${krav} stik for at sætte kontrakten.`,
      `Dummy has ${n === 0 ? 'no certain tricks' : `${n} certain ${n === 1 ? 'trick' : 'tricks'}`}. The defence needs ${krav} tricks to beat the contract.`,
    ),
  // Tæl spilføreren ned
  laengder: () => tx('Hvor mange kort fik Syd i hver farve?', 'How many cards was South dealt in each suit?'),
  laengderNote: () => tx('Tallene gælder hånden fra start. Den fjerde farve udfyldes af sig selv.', 'The numbers are for the hand as dealt. The fourth suit fills in by itself.'),
  farve: (f: string) => ({ S: tx('spar', 'spades'), H: tx('hjerter', 'hearts'), D: tx('ruder', 'diamonds'), C: tx('klør', 'clubs') })[f]!,
  faerre: (f: string) => tx(`Færre ${f}`, `Fewer ${f}`),
  flere: (f: string) => tx(`Flere ${f}`, `More ${f}`),
  tom: () => '?',
  sum: (n: number) => tx(`${n} af 13 kort`, `${n} of 13 cards`),
  laengderFacit: (form: readonly number[]) => tx(`Syd har ${form.join('=')} (♠=♥=♦=♣).`, `South has ${form.join('=')} (♠=♥=♦=♣).`),
  vist: () => tx('Hvor mange hp har Syd vist i de spillede stik?', 'How many HCP has South shown in the tricks played?'),
  vistFacit: (vist: number, [lav, hoej]: readonly [number, number]) =>
    tx(`Syd har vist ${vist} hp og har ${lav}–${hoej} i alt efter meldingerne.`, `South has shown ${vist} HCP and has ${lav}–${hoej} in all from the auction.`),
  hvor: (kort: string) => tx(`Hvor sidder ${kort}?`, `Where is the ${kort}?`),
  hos: (h: 'S' | 'M' | null) => (h === 'S' ? tx('Hos Syd', 'With South') : h === 'M' ? tx('Hos makker', 'With partner') : tx('Kan ikke afgøres', 'Cannot be decided')),
  hosFacit: (kort: string, h: 'S' | 'M' | null) =>
    h === 'S' ? tx(`✗ ${kort} er hos Syd`, `✗ The ${kort} is with South`) : h === 'M' ? tx(`✗ ${kort} er hos makker`, `✗ The ${kort} is with partner`) : tx(`✗ ${kort} kan sidde begge steder`, `✗ The ${kort} can be in either hand`),
  dommen: (rigtigt: boolean, tekst: string) => `${rigtigt ? '✓' : '✗'} ${tekst}`,
  passer: () => tx('Bordet viser nu et spil, der passer med alt, du kunne se.', 'The table now shows a deal that fits everything you could see.'),
  dineKort: () => tx('Dine kort', 'Your cards'),
  svar: () => tx('Svar', 'Answer'),
  rigtigt: (xp: number) => (xp > 0 ? tx(`✓ Rigtigt · +${xp} XP`, `✓ Right · +${xp} XP`) : tx('✓ Rigtigt', '✓ Right')),
  forkert: (kort: string) => tx(`✗ ${kort} er bedre`, `✗ ${kort} is better`),
  ellerListe: (kort: readonly string[]) => (kort.length === 1 ? kort[0] : `${kort.slice(0, -1).join(', ')} ${tx('eller', 'or')} ${kort[kort.length - 1]}`),
  videreRigtigt: (kort: string) => tx(`✓ ${kort} var rigtigt. Appen har spillet videre til næste valg.`, `✓ The ${kort} was right. The app has played on to the next choice.`),
  videreForkert: (kort: string) => tx(`✗ ${kort} var bedre. Appen lægger det og spiller videre til næste valg.`, `✗ The ${kort} was better. The app plays it and goes on to the next choice.`),
  valgAf: (n: number, af: number) => tx(`Valg ${n} af ${af}`, `Choice ${n} of ${af}`),
  sidenSidst: (t: string) => tx(`Siden sidst: ${t}.`, `Since your choice: ${t}.`),
  alleRigtige: (xp: number) => (xp > 0 ? tx(`✓ Alle valg var rigtige · +${xp} XP`, `✓ Every choice was right · +${xp} XP`) : tx('✓ Alle valg var rigtige', '✓ Every choice was right')),
  nogleRigtige: (n: number, af: number) => tx(`✗ ${n} af ${af} valg var rigtige`, `✗ ${n} of ${af} choices were right`),
  heleLinjen: () => tx('Hele linjen', 'The whole line'),
  saet: () => tx('Bordet viser alle fire hænder, og under det står stikkene til kontrakten er sat.', 'The table shows all four hands, and below it are the tricks until the contract is beaten.'),
  modeksempel: () => tx('Undtagelse fra reglen', 'Exception to the rule'),
  tabel: () => tx('Dine kort i tal', 'Your cards in numbers'),
  kol: () => [tx('Kort', 'Card'), tx('Stik i snit', 'Tricks on average'), tx('Bet', 'Contract beaten')] as const,
  kolAaben: () => [tx('Kort', 'Card'), tx('Modspillets stik', 'Defence’s tricks')] as const,
  regnetAaben: () => tx('Regnet med bedste spil fra alle fire hænder.', 'Computed with best play from all four hands.'),
  snit: (n: number) => formatDecimal(n, 1),
  procent: (n: number) => (getLang() === 'en' ? `${n}%` : `${n} %`),
  dit: () => tx('dit kort', 'your card'),
  regnet: (af?: number) =>
    af
      ? tx(`Regnet over alle ${af} fordelinger, der passer med det, du kan se.`, `Computed over all ${af} deals that fit what you can see.`)
      : tx('Regnet over 1.000 fordelinger, der passer med det, du kan se.', 'Computed over 1,000 deals that fit what you can see.'),
  eksempel: (afgoer: boolean) =>
    afgoer
      ? tx('Bordet viser nu et spil, hvor kortet afgør kontrakten.', 'The table now shows a deal where the card decides the contract.')
      : tx('Bordet viser nu et spil, der passer med alt, du kunne se.', 'The table now shows a deal that fits everything you could see.'),
  proevIgen: () => tx('Prøv igen', 'Try again'),
  naeste: () => tx('Næste opgave', 'Next problem'),
  tilTemaer: () => tx('Tilbage til temaerne', 'Back to the themes'),
  tilbage: () => tx('Tilbage til Modspil', 'Back to Defence'),
  hjaelp: (): InfoTopic[] => [
    {
      id: 'hvad',
      title: tx('Hvad er det?', 'What is it?'),
      text: tx(
        'Opgaver i modspillets kortføring, hvor du ser bordet og din egen hånd. Meldingerne og de spillede kort fortæller resten.',
        'Problems in defensive card play where you see dummy and your own hand. The auction and the cards played tell you the rest.',
      ),
    },
    {
      id: 'facit',
      title: tx('Hvordan findes facit?', 'How is the answer found?'),
      text: tx(
        'Hvert kort er spillet til ende med bedste spil fra alle fire hænder i 1.000 fordelinger, der passer med det, du kan se. Et kort er rigtigt, når det ligger under 0,1 stik fra det bedste og giver næsten samme chance for bet.',
        'Every card is played out with best play from all four hands in 1,000 deals that fit what you can see. A card is right when it is less than 0.1 tricks from the best and gives almost the same chance of beating the contract.',
      ),
    },
    {
      id: 'aabne',
      title: tx('Hvorfor er nogle opgaver med åbne kort?', 'Why are some problems with open cards?'),
      text: tx(
        'Krokodillekup, Deschapelles, udgangskort og garder afgøres i slutspillet, hvor kortene ofte er talt op. Dér ses alle fire hænder, og ét kort giver mindst ét stik mere end de andre.',
        'Crocodile and Deschapelles coups, exit cards and guards are decided in the ending, where the cards have often been counted. There you see all four hands, and one card gives at least one trick more than the others.',
      ),
    },
    {
      id: 'flere',
      title: tx('Flere valg i samme spil', 'Several choices in one deal'),
      text: tx(
        'Appen spiller kortene mellem valgene, og XP kræver, at alle valg er rigtige første gang. Senere stik regnes, som om alle så alle kort, så kun klare valg er med.',
        'The app plays the cards between the choices, and XP needs every choice to be right the first time. Later tricks are computed as if everyone saw all the cards, so only clear choices are used.',
      ),
    },
    {
      id: 'udspil',
      title: tx('Udspil og markeringer', 'Leads and signals'),
      text: tx(
        'Makker spiller fjerdehøjeste ud, den øverste af honnører i følge, det højeste fra to og fra tre små og det laveste fra tre med en honnør. Makkers andre kort tæller ikke som markeringer i facit.',
        'Partner leads fourth highest, the top of touching honours, the highest from two and from three small, and the lowest from three with an honour. Partner’s other cards do not count as signals in the answer.',
      ),
    },
    {
      id: 'sikre',
      title: tx('Hvad er et sikkert stik?', 'What is a certain trick?'),
      text: tx(
        'I Planlægning i stik 1 er det bordets høje kort i følge fra esset, altså E, E K eller E K D i samme farve.',
        'In Planning at trick 1 it is dummy’s top cards in a row from the ace: A, A K or A K Q in the same suit.',
      ),
    },
    {
      id: 'taeller',
      title: tx('Hvordan tæller det?', 'How does it count?'),
      text: tx(
        'Et rigtigt kort giver 10 XP første gang pr. opgave, og i Tæl spilføreren ned er det kortets plads, der tæller. Opgaverne står uden for dagens session og ændrer ikke niveauet.',
        'A right card gives 10 XP the first time for each problem, and in Count declarer’s hand it is the location of the card that counts. The problems are outside the daily session and do not change your level.',
      ),
    },
  ],
};
