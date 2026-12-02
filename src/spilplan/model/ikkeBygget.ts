/** Stubbene i trin 2 (session 2a): typerne er færdige, og funktionerne bygges i session 2b. Filen slettes i 2b. */
export function ikkeBygget(navn: string): never {
  throw new Error(`${navn}: ikke bygget (SPEC-spilplan.md, trin 2, session 2b)`);
}
