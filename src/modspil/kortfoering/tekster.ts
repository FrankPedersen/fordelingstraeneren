import { formatDecimal } from '../../engine/format';
import { getLang, tx } from '../../i18n';
import type { Spiller } from '../../spilplan/dds/dds';
import type { InfoTopic } from '../../ui/Info';

const SPILLER: Record<Spiller, [string, string]> = { N: ['Nord', 'North'], E: ['Øst', 'East'], S: ['Syd', 'South'], W: ['Vest', 'West'] };
const kontrakten = (k: string) => (k.endsWith('NT') ? k : `${k[0]}${'♠♥♦♣'['SHDC'.indexOf(k[1])]}`);

/** Al ordlyd på Kortføring-skærmen, på dansk og engelsk. */
export const TK = {
  titel: () => tx('Kortføring', 'Card play'),
  intro: () => tx('Du er modspiller og vælger ét kort. To hænder er skjulte som ved bordet.', 'You are a defender and choose one card. Two hands are hidden, as at the table.'),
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
  spoergsmaal: (udspil: boolean) => (udspil ? tx('Du er inde. Hvilket kort spiller du?', 'You have the lead. Which card do you play?') : tx('Hvilket kort lægger du?', 'Which card do you play?')),
  dineKort: () => tx('Dine kort', 'Your cards'),
  svar: () => tx('Svar', 'Answer'),
  rigtigt: (xp: number) => (xp > 0 ? tx(`✓ Rigtigt · +${xp} XP`, `✓ Right · +${xp} XP`) : tx('✓ Rigtigt', '✓ Right')),
  forkert: (kort: string) => tx(`✗ ${kort} er bedre`, `✗ ${kort} is better`),
  ellerListe: (kort: readonly string[]) => (kort.length === 1 ? kort[0] : `${kort.slice(0, -1).join(', ')} ${tx('eller', 'or')} ${kort[kort.length - 1]}`),
  modeksempel: () => tx('Undtagelse fra reglen', 'Exception to the rule'),
  tabel: () => tx('Dine kort i tal', 'Your cards in numbers'),
  kol: () => [tx('Kort', 'Card'), tx('Stik i snit', 'Tricks on average'), tx('Bet', 'Contract beaten')] as const,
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
      id: 'udspil',
      title: tx('Udspil og markeringer', 'Leads and signals'),
      text: tx(
        'Makker spiller fjerdehøjeste ud, den øverste af honnører i følge, det højeste fra to og fra tre små og det laveste fra tre med en honnør. Makkers andre kort tæller ikke som markeringer i facit.',
        'Partner leads fourth highest, the top of touching honours, the highest from two and from three small, and the lowest from three with an honour. Partner’s other cards do not count as signals in the answer.',
      ),
    },
    {
      id: 'taeller',
      title: tx('Hvordan tæller det?', 'How does it count?'),
      text: tx(
        'Et rigtigt kort giver 10 XP første gang pr. opgave. Opgaverne står uden for dagens session og ændrer ikke niveauet.',
        'A right card gives 10 XP the first time for each problem. The problems are outside the daily session and do not change your level.',
      ),
    },
  ],
};
