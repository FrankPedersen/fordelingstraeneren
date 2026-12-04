import { ikkeBygget } from '../ikkeBygget';

/**
 * Sporet Spilplan (SPEC-spilplan.md, trin 3): forsiden, sessionen, status og Indstillinger. Stub fra session 3a; 3b
 * bygger skærmen efter grænsefladen øverst i `src/spilplan/skaerme/hjaelp.tsx`. Indlæses dovent fra `src/app/App.tsx`.
 */
export interface SpilplanScreenProps {
  onBack(): void;
  /** Start Dagens session med det samme (forsidens I dag-knap). */
  start?: boolean;
}

export default function SpilplanScreen(_props: SpilplanScreenProps): never {
  return ikkeBygget('SpilplanScreen');
}
