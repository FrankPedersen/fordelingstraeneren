/*
 * jsdom 31 har en indbygget `matchMedia` og et vindue på 1024 px, så `(min-width: 1000px)` passer. Før manglede
 * `matchMedia`, og koden (Info, TopBar, Spil) faldt tilbage til det smalle layout. Testene forudsætter det smalle
 * layout, så den indbyggede fjernes her; de tests, der skal bruge bredden, sætter selv en `matchMedia`
 * (se info-boks.test.tsx).
 */
if (typeof window !== 'undefined' && 'matchMedia' in window) {
  delete (window as { matchMedia?: unknown }).matchMedia;
}
