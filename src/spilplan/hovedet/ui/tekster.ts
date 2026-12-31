import { tx } from '../../../i18n';
import type { InfoTopic } from '../../../ui/Info';

/** Al tekst til "Med hovedet ved bordet". */
export const HT = {
  titel: () => tx('Med hovedet ved bordet', 'Head at the table'),
  hjaelp: (): InfoTopic[] => [
    {
      id: 'runden',
      title: tx('Runden', 'The round'),
      text: tx(
        'Fem spil blandet fra "Træk trumf eller vent?", "Indgange og blokader", "Hvem har travlt?" og ekstra spil i 4♠ og 4♥. Hvor et spil kommer fra, vises ikke, og der er intet ur.',
        'Five deals mixed from "Draw trumps or wait?", "Entries and blocked suits", "Who is in a hurry?" and extra deals in 4♠ and 4♥. Where a deal comes from is not shown, and there is no clock.',
      ),
    },
    {
      id: 'trin',
      title: tx('De to trin', 'The two steps'),
      text: tx(
        'Først vælges det, hvad der er faren, og derefter hvad der gøres. Faren på et spil giver 5 XP, første gang den findes.',
        'First you name the danger, then you choose what to do. The danger on a deal gives 5 XP the first time it is found.',
      ),
    },
  ],
  spilAf: (n: number, af: number) => tx(`Spil ${n} af ${af}`, `Deal ${n} of ${af}`),
  faren: () => tx('Hvad er faren her?', 'What is the danger here?'),
  bagefter: () => tx('Bagefter vælges, hvad der gøres.', 'Then you choose what to do.'),
  dinFare: (s: string) => tx(`Din fare: ${s}`, `Your danger: ${s}`),
  fareRigtig: (s: string, xp: number) => (xp > 0 ? tx(`✓ Faren: ${s} · +${xp} XP`, `✓ The danger: ${s} · +${xp} XP`) : tx(`✓ Faren: ${s}`, `✓ The danger: ${s}`)),
  fareForkert: (s: string) => tx(`✗ Faren var en anden: ${s}`, `✗ The danger was different: ${s}`),
  naeste: () => tx('Næste spil', 'Next deal'),
  afslut: () => tx('Afslut runden', 'Finish the round'),
  faerdig: () => tx('Runden er gennemført', 'The round is finished'),
  resultat: (farer: number, planer: number, af: number) => tx(`${farer} af ${af} farer og ${planer} af ${af} planer var rigtige.`, `${farer} of ${af} dangers and ${planer} of ${af} plans were right.`),
  igen: () => tx('Ny runde', 'New round'),
  tilbage: () => tx('Tilbage til Spilplan', 'Back to Game plan'),
};
