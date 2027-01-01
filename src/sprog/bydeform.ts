/**
 * Beskrivende form (SPEC-beskrivende-form.md; husets regel i ../CLAUDE.md, Franks valg 30. oktober 2026): instruktioner
 * og forklaringer skrives i beskrivende form, ikke i bydeform. Knapper og links og navnene på opgaver og øvelser er
 * undtaget. Bruges af testen `bydeform.test.ts` (i `npm test`).
 */

/**
 * Udsagnsord i bydeform, der kan stå først i en dansk instruktion. "Pas" og "lav" mangler med vilje: det er meldingen og
 * tillægsordet ("lav" = de laveste kort).
 */
export const BYDEFORMER: ReadonlySet<string> = new Set(
  `afbryd angiv annullér behold bemærk brug byg eksportér erstat find fjern flyt fold følg fortsæt gem gentag giv gruppér
  gå gæt hent hold husk importér indsæt kig kip klik kom kopiér kryds lad luk lås læg læs markér navngiv noter notér
  nulstil opdatér overskriv prøv regn ret ryd sammenlign se send sikr skift skriv slet slå spil spring start stop svar sæt
  tag tast tjek træk træn tryk tæl tænk udfyld udled undgå vent vis vælg vurdér øv åbn`.split(/\s+/),
);

/**
 * Knapper, links og navne på opgaver og øvelser, der bliver i bydeform (gruppe 1 og 2 i docs/beskrivende-form.md). Et
 * regulært udtryk dækker en tekst med et indsat navn eller tal.
 */
export const UNDTAGELSER: readonly (string | RegExp)[] = [
  // Knapper og links
  'Start dagens session',
  'Start dagens træning',
  /^Start Niveau\b/,
  'Vælg et bestemt niveau',
  /^Start dagens session i\b/,
  'Tag en ekstra session',
  /^Tag en ekstra session i\b/,
  'Start med Fordeling',
  'Se en klubaften: 100 hænder',
  'Læs vejledningen',
  'Opdatér',
  'Skift sprog til engelsk',
  'Luk',
  'Skift',
  'Prøv igen senere',
  'Lås op med tre spørgsmål',
  'Brug skabelonen',
  'Vis ledetråd',
  'Afbryd',
  'Afbryd sessionen',
  // Knapper i Dagens blanding
  'Gå til forsiden',
  'Afbryd blandingen',
  'Fortsæt sessionen',
  'Gæt',
  'Svar',
  'Gem som fil',
  'Hent fra fil',
  'Eksportér data',
  'Importér data',
  'Eksportér nu',
  'Overskriv mine data',
  'Erstat mine data',
  'Annullér',
  'Vis som tabel',
  'Vis løsningen',
  'Ryd cellen',
  'Ryd',
  'Slet',
  /^Fjern\b/,
  /^Flyt .* op$/,
  'Skriv til mig',
  'Spil den selv ▶',
  // Find udspillet som egen øvelse (knappernes navne) og knappen i Spilplans facit.
  /^Find udspillet, niveau\b/,
  'Vis alle fire hænder',
  // BridgeMentor: sloganet (Franks) og knappen på planskærmen.
  'Spil.',
  'Tænk.',
  'Spil kortene',
  'Spring til planen',
  'Spring til udspillet',
  'Prøv den',
  'Vælg kombination',
  'Regn den ud',
  'Stop',
  'Angiv situationen',
  'Fold sammen',
  'Nulstil',
  'Regn med situationen',
  'Vis alle sidninger',
  'Vis kun de afgørende',
  'Gruppér',
  'Vis alle udspil',
  'Vis kun de vigtigste udspil',
  'Sammenlign',
  /^Sammenlign linje\b/,
  'Importér',
  'Eksportér',
  'Erstat',
  'Regn',
  'Gem',
  'Lås',
  'Gem og regn',
  'Ret',
  /^Ret\s/,
  /^Start ·/,
  'Skift filter',
  'Åbn i Analyse',
  'Åbn',
  // Statistikkens knap "Vælg <teknik>" (forslaget til Selvvalgt).
  'Vælg',
  /^Øv .*i Selvvalgt$/,
  'Vælg fil',
  /^Vælg en fil med .+ data$/,
  // Topbjælkens ☰ og ✕ (topbjaelke.json; ../SPEC-navigation-og-layout.md, del 2)
  'Åbn menuen',
  'Luk menuen',
  // Navne på opgaver og øvelser
  'Spil den selv',
  'Find hullet',
  'Vælg linjen',
  'Gæt chancen (valgfrit)',
  'Hold eller par',
  'Vælg selv',
  'Vælg niveau',
  'Sammenlign metoder',
  'Regn oppefra',
  'Spil mod honnør',
  // Modspils øvelser (SPEC-modspil.md, trin 2; Franks svar 18. nov. 2026).
  'Vælg kortet',
  'Vælg afkastet',
  // Modspil v2, øvelse 8 (SPEC-modspil-v2.md, trin 3).
  'Find udspillet',
  // Spilplans opgavetyper (SPEC-spilplan.md, trin 3; Franks svar på session 3a, spørgsmål 2).
  'Tæl stikkene',
  'Tæl taberne',
  'Find kilden',
  // Spilplan v2, Spil spillet selv (SPEC-spilplan-v2.md, trin 3).
  'Spil spillet selv',
  'Spil det igen',
  // Hele spil (SPEC-hele-spil.md): rækkerne hedder "Spil 1" til "Spil 6" (navneord).
  'Spil',
  // Avancerede teknikker (SPEC-avancerede-teknikker.md, trin 2): knapper.
  'Start med stilling 1',
  'Fortsæt med stilling',
  'Gå igennem stillingerne igen',
  'Prøv igen',
  'Spil stillingen færdig',
  // Åbne kort (docs/specs/SPEC-aabne-kort.md): knapper.
  'Start med åbne kort',
  'Fortsæt med åbne kort',
  'Gå igennem de åbne kort igen',
  'Spil videre',
  // Skvisskolen (docs/specs/SPEC-skvisskolen.md): knapper og navne på lektionerne.
  'Start med lektion 1',
  // Hvem har travlt? (docs/specs/SPEC-hvem-har-travlt.md): knapper og slagsen Hold-up.
  'Start (4 spil)',
  'Spil planen',
  'Hold-up',
  'Fortsæt med lektion',
  'Gå igennem lektionerne igen',
  'Giv et stik væk',
  'Giv et stik væk først',
  'Find den selv',
  'Find truslerne',
  // Træk trumf eller vent? (docs/specs/SPEC-traek-trumf.md): navn, svarknapper og knapper.
  'Træk trumf eller vent?',
  'Træk trumf nu',
  'Trumf, og træk derefter trumf',
  'Trumf på begge hænder først',
  'Trumf på den lange trumfhånd først',
  'Hent et afkast først',
  'Kast en taber i stedet for at trumfe',
  'Rejs en sidefarve først',
  'Start med spil 1',
  'Fortsæt med spil',
  'Gå igennem spillene igen',
  // Kortføring i Modspil (SPEC-kortfoering-i-modspil.md): temaernes navne og knapperne.
  'Giv makker en trumfning',
  'Tæl spilføreren ned',
  // Tæl modspillerne ud (docs/specs/SPEC-taelmodspillerne.md): navnet.
  'Tæl modspillerne ud',
  'Fortsæt',
  'Tjek svar',
  'Spil først en sidefarve',
  'Vælg tema',
  'Start med første opgave',
  'Fortsæt med næste opgave',
  'Gå igennem opgaverne igen',
  // De 10 hyppigste (SPEC-de-10-hyppigste.md): situationernes navne og knapperne.
  'Læg småt først',
  'Spil to gange op mod dem',
  'Spil op mod kongen og damen',
  'Spil op mod knægten først',
  'Giv et stik først',
  'Spil op mod dem hver for sig',
  'Top farven med 9 kort',
  'Lad damen løbe',
  'Start',
  'Gå ind i universet',
  'Fortsæt med nr.',
  'Øv fordelinger →',
  'Se gennemgangen',
  'Se resultatet',
  'Fortsæt runden',
  'Vis mig',
  'Spil selv',
  'Spil igen med nye kort',
];

/** Sætninger, der begynder med et af ordene, men ikke er bydeform: meldingen pas, en knap eller opgave som grundled og lister med navne. */
export const FALSKE_TRÆF: readonly RegExp[] = [
  /^Eksportér gemmer\b/,
  /^"?Gem som fil"? gemmer\b/,
  /^"?Hent fra fil"? viser\b/,
  /^Importér viser\b/,
  /^Start giver\b/,
  /^"Vis alle sidninger" folder\b/,
  /^"Noter" lader\b/,
  /^"Angiv situationen" åbner\b/,
  /^Spil den selv, åbnet fra\b/,
  // "Spil 3 af 12" (Træk trumf eller vent?): navneord.
  /^Spil\s+af\b/,
  /^Gæt: /,
  /^Vælg linjen, Hvor stor er chancen\?/,
  /^Sammenlign metoder, hvor\b/,
];

const PREFIX = /^[\s"'“„«(\[▶→←↓↑✓✗·•–—#*>-]*/;

const excepted = (text: string) => {
  const t = text.trim();
  return UNDTAGELSER.some((u) => (typeof u === 'string' ? u === t : u.test(t)));
};

/**
 * Sætningerne i en dansk tekst, der begynder med et udsagnsord i bydeform, også efter kolon og semikolon, fx
 * "13-sudoku: udled …". Knapper, links og navne på undtagelseslisten og de falske træf tæller ikke.
 */
export function bydeform(text: string): string[] {
  // Et enkelt ord med små bogstaver er kode (fx 'hold', 'vælg-linjen'), ikke en instruktion.
  if (excepted(text) || /^[a-zæøå-]+$/.test(text.trim())) return [];
  const out: string[] = [];
  // Sætninger (ikke efter forkortelser som "pr." og "fx."), led efter kolon og semikolon (også "**Knap:**" i guiden) og linjer.
  for (const segment of text.split(/(?<=[.!?])(?<!\b(?:[Pp]r|[Cc]a|[Ff]x|[Kk]l|[Nn]r)\.)\s+|[:;]\**\s+|\n+/)) {
    const s = segment.replace(PREFIX, '').trim();
    const first = s.match(/^[A-Za-zÆØÅæøåÉé]+/)?.[0];
    if (!first || !BYDEFORMER.has(first.toLowerCase())) continue;
    if (excepted(s) || FALSKE_TRÆF.some((r) => r.test(segment.trim()) || r.test(s))) continue;
    out.push(s);
  }
  return out;
}

/**
 * Filer, testen springer over. Løserens linjer i bankens data og deres skabeloner var undtaget (A1, Franks valg
 * 30. oktober 2026); siden 31. oktober 2026 følger de også beskrivende form (SPEC-sprog-kipning-toppe), så listen er tom.
 */
export const IKKE_INSTRUKTIONER: readonly RegExp[] = [];
