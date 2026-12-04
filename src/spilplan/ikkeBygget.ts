/**
 * Stub fra session 3a (SPEC-spilplan.md, trin 3): kastes af det, der endnu ikke er bygget, så accepttestene er røde med
 * en læsbar besked, og `tsc` er ren. Session 3b bygger det og sletter filen (som `ikkeBygget.ts` i trin 2).
 */
export function ikkeBygget(hvad: string): never {
  throw new Error(`ikke bygget: ${hvad} (SPEC-spilplan.md, trin 3, session 3b)`);
}
