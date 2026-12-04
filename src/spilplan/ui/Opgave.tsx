import { ikkeBygget } from '../ikkeBygget';
import type { Svar } from '../model/dom';
import type { SpilplanOpgave } from '../model/opgaver';
import type { SpArt } from '../storage';

/**
 * Opgaven og facit i samme HTML ved alle bredder (SPEC-spilplan.md, trin 3, board 3–12 og 14–15 i mock-up'en). Stub
 * fra session 3a; 3b bygger den efter grænsefladen øverst i `src/spilplan/skaerme/hjaelp.tsx`.
 */
export interface OpgaveProps {
  opgave: SpilplanOpgave;
  /** Hovedet: "Dagens session · opgave 2 af 4" eller "Vælg selv · opgave 1 af 4". */
  art: SpArt;
  nummer: number;
  antal: number;
  /** Med svaret viser skærmen facit. */
  svar?: Svar;
  onSvar(svar: Svar): void;
  onNaeste(): void;
}

export function Opgave(_props: OpgaveProps): never {
  return ikkeBygget('Opgave');
}
