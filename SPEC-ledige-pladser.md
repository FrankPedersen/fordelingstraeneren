# SPEC – Ledige pladser (kortlæsning): ny opgavetype i Farvebehandling

10. december 2026 · Fordelingstræneren · opgave I i `PLAN-aabne-opgaver.md` · gren `ledige-pladser`, tag før: `v60-foer-ledige-pladser` (sættes på `main`, når Frank har godkendt). **Udkast til Franks gennemgang. Intet er bygget.**

## Formål

Princippet om ledige pladser siger: har en modspiller vist flere kort i de andre farver, har han færre ledige pladser tilbage, og et bestemt kort, der mangler, sidder så oftere hos den anden. Med Vest 3 og Øst 4 ledige pladser sidder damen hos Øst i 4/7 = 57 % af tilfældene, ikke 50 %. Det er det, der får en spilfører til at kippe mod den modspiller, der har flest ledige pladser.

Farvebehandling bruger allerede de ledige pladser, når opgaven "Med optælling" regner chancerne om (`vacantWeights` i `training/tasks.ts`), men brugeren ser kun resultatet som valg mellem linjer. Princippet selv trænes ikke. Ledige pladser bliver en lille opgavetype, der træner tælling og tommelfingerreglen direkte, så "hvem har damen?" kan afgøres uden regnemaskine.

## Afgrænsning

| Må ændres | Må ikke ændres |
| --- | --- |
| `src/farvebehandling/`: den nye opgavetype (`training/ledige.ts`, `training/tasks.ts`, `storage.ts` med `TaskType`), selvvalgt træning, sessionens vægte, facit og statistik | de eksisterende opgavetyper, linjerne, løseren, analysen og `vacantWeights` (bruges som bibliotek) |
| `src/farvebehandling/ui/`: `Ledige.tsx` (opgave og facit) og tekster i `texts.ts` på begge sprog | Fordelingssporets data og 13-sudokuens generator (bruges som bibliotek, som "Med optælling" gør) |
| vejledningen: et nyt afsnit om Ledige pladser i Farvebehandlings guide, dansk og engelsk | de eksisterende afsnit |
| forsidens og sporets statustests, hvis de tæller opgavetyper; `CLAUDE.md` og `docs/specs/README.md` | forsiden, sporenes antal og menuen (ingen nyt spor) |
| `scripts/ordliste.txt` og undtagelseslisten i `src/sprog/bydeform.ts` for opgavenavnet, kun efter Franks ja | – |

Vagttesten `src/spilplan/skaerme/intet-andet.test.ts` er allerede afgrænset til fletningen `f7b0df2` (sammenligningen er `v55-foer-spilplan-skaerme` mod `f7b0df2`, ikke arbejdsmappen; gjort i `0895d33` ved del 1 af navigation og layout). Jeg har kontrolleret filen på `main` (`fd04276`) og har ikke ændret den. Opgaven får sin egen vagttest, `src/farvebehandling/ledige/intet-andet.test.ts`, der sammenligner `v60-foer-ledige-pladser` med arbejdsmappen, og som afgrænses til fletningen, så snart grenen er flettet (rettelsen går med i den gren, der flettes).

## Opgaverne

Hver opgave får sine tal fra en ny 13-sudoku fra generatoren (`makeSudoku(seed)`), som "Med optælling" gør: Nord og Syd har `13 − n` kort i den spurgte farve, og Vests og Østs længder i de tre andre farver vises. Vest og Øst har så `13 − Σ viste` ledige pladser, og de to tal summer til n, antallet kort ude. Ledige pladser er `v_V` og `v_Ø`, og ingen tal tastes ind.

| Niveau | Spørgsmål | Svar |
| --- | --- | --- |
| 1. Tæl pladserne | "Hvor mange ledige pladser har Vest i ♣?" (tabellen viser længderne i de tre andre farver) | 4 knapper med tal; de forkerte er ±1 og ±2 fra det rigtige og mindst 1 |
| 2. Hvem har den? | "Hvem har oftest ♣D?" Samme tabel, plus teksten "Du og makker har 6 ♣ og mangler damen" | Vest, Øst, Lige ofte (kun når `v_V = v_Ø`; mindst én opgave i fem har lige mange) |
| 3. Hvor ofte? | "Hvor ofte sidder ♣D hos Øst?" | 4 knapper med hele procent: det rigtige `v/n`, det omvendte `1 − v/n`, 50 % (a priori) og ét tal mere; alle mindst 5 procentpoint fra hinanden |
| 4. To kort | "Hvor ofte sidder både ♣K og ♣D hos Øst?" = `v_Ø/n · (v_Ø − 1)/(n − 1)` | 4 knapper med hele procent: det rigtige, "uden optælling" (25 %), tallet for Vest og tallet for én hos hver |

- Opgaverne spørger kun om damen på niveau 1–3 og om kongen og damen på niveau 4; honnøren og farven vælges af seedet, så ♥ og ♦ også kommer med (rød kun ved symbolet).
- n ligger mellem 4 og 9 (grænsen er et forslag; den afhænger af, hvilke farver bankens kombinationer har), og `|v_V − v_Ø| ≥ 1` på niveau 3–4, så svaret adskiller sig fra 50 %.
- Opgaven siger altid "uden anden viden": princippet bruger kun længderne, ikke meldinger eller udspil. ⓘ forklarer det.
- **Facit:** svaret med én decimal, tabellen "Ledige pladser" (viste, ledige og chance pr. hånd), et søjlebånd med de to andele, huskereglen ("ledige pladser delt med alle ledige pladser") og hvad det betyder ved bordet ("Du kipper mod Øst"). Er `v_V = v_Ø`, siger facit, at ingen side er bedre, og at andre ting må afgøre (fx melding og udspil).

## Skærme og mock-up

Den nye opgavetype bruger Farvebehandlings opgave- og facitlayout (to spalter fra 1000 px, som Splitprocenter). Nyt er tabellen "Det, Vest og Øst har vist" og facit-kortet "Ledige pladser" med søjlebåndet. Mock-up'en ligger i `docs/specs/design/ledige-pladser/ledige-pladser-mockup.html` og viser niveau 1–3 på 390 px, facit på 390 px og niveau 4 bredt. Alle tal i den er regnet i hånden og er kun eksempler.

## Placering i Farvebehandling

1. **Selvvalgt træning:** kortet Opgavetyper får knappen "Ledige pladser" med ⓘ-emne på begge sprog; niveauerne blandes, som Splitprocenter gør.
2. **Den daglige session:** typen får vægt 1 i blandingen (som Spil den selv), højst to af samme type i træk. Motoren vælger den kun, når der er introduceret mindst 4 kombinationer, så nye brugere ikke møder den før de første linjer.
3. **Leitner-bunke:** ingen i første version. Opgaverne er ubegrænsede (nye tal hver gang), så der er ingen faste emner at gentage; niveauet følger de seneste svar som i Splitprocenter. Spørgsmål 3 nedenfor.
4. **Statistik:** den nye type tæller som de andre, og lagringen får ingen ny skemaversion (nye felter er valgfrie; en bruger uden typen indlæses uændret).

## Maskinel kontrol af facit

Der er ingen dobbeltdummy her, så DDS bruges ikke. Facit kontrolleres på tre uafhængige måder:
- **Opregning:** en testfil tæller alle placeringer af de `n` kort hos Vest og Øst med BigInt (`C(n, v_V)`) og sammenligner med opgavens facit for ét kort og to kort, for alle `(v_V, v_Ø)` med `v_V + v_Ø` fra 4 til 9.
- **Bibliotek:** facit for ét kort er lig med `vacantWeights` fra "Med optælling", når kombinationen er det kort alene.
- **Simulering:** 200.000 seedede fordelinger af de `n` kort mellem Vest og Øst (`mulberry32`, som kortgiveren) ligger for hver `(v_V, v_Ø)` inden for 0,5 procentpoint af facit.

## Accepttest (skrives først, røde)

1. **Tallene:** de tre kontroller ovenfor; summen af Vest og Øst er 100 % for ét kort, og de tre rækker for to kort (begge Vest, begge Øst, en hos hver) giver 100 %.
2. **Opgaverne:** niveau 1–4 genereres fra et seed og kan genskabes; `v_V + v_Ø = n`; præcis én knap er rigtig; de forkerte følger afstandsreglerne ovenfor; niveau 3–4 har aldrig lige mange ledige pladser.
3. **Sudokuen:** de viste længder i de tre farver er de samme som `makeSudoku(seed)` giver, og dagens sudoku og fordelingssporets data er uændrede.
4. **Selvvalgt og session:** typen findes i begge og gemmes i `TaskType`; gamle data uden typen indlæses uændret; kun efter fire introducerede kombinationer trækkes den i sessionen.
5. **Facit:** tabellen, søjlebåndet, huskereglen og "Ved bordet" vises på begge sprog; "lige mange" har sin egen tekst. Fagords- og bydeformstjekkene (`sprog.test.ts` og `bydeform.test.ts`) og i18n-testene er grønne.
6. **Layout:** `node scripts/tjek-bred-layout.mjs` er i orden og har ingen pixelforskelle på andre skærme end Selvvalgts Opgavetyper og den nye opgave; ⓘ-reglen (`info-og-knapper`) er overholdt (højst én ⓘ pr. kort, ingen ved en knap).
7. **Uændret i øvrigt:** alle eksisterende tests består (`npm test`), og vagttesten `ledige/intet-andet.test.ts` er grøn.

## Arbejdsgang og model (styringens punkt 7 og 8)

| Session | Indhold | Model |
| --- | --- | --- |
| 1 | tag og gren, accepttestene røde (tal, opgaver, sudoku, lagring) | Sonnet; facit er ren kombinatorik med tre uafhængige kontroller |
| 2 | byggeri: `ledige.ts`, tabel, opgave, facit, tekster på begge sprog, vejledningen | Sonnet |
| 3 | hele suiten og browsertjekkene i en frisk session, skærmbilleder til Franks gennemgang | Sonnet |

Stop før fletning. Kun Frank godkender. Frank gennemgår det bridgefaglige (tallene, huskereglen og "Ved bordet"), før der flettes.

## Spørgsmål til Frank (svar i én besked)

1. **Placering:** ny opgavetype i Farvebehandling (anbefalet; ingen nyt spor, små ændringer) eller et eget kort under Optælling?
2. **Niveauer:** er de fire niveauer rigtige (tæl, hvem, hvor ofte, to kort)? Skal "Hvem kipper du mod?" hedde noget andet, eller skal opgaven på niveau 2 have flere spørgsmål (fx kongen)?
3. **Leitner:** ingen bunke i v1 (anbefalet, opgaverne er nye hver gang) eller en bunke med par af ledige pladser (v_V, v_Ø)?
4. **Kortlæsning fra melding og udspil:** v1 bruger kun de viste længder. Skal en senere version (Q) lade kortene komme fra meldingerne ("Vest åbnede 1♠, så han har mindst fem") eller fra spillet (en modspiller viser renonce)? Det bliver en egen spec.
5. **Begrænset valg:** princippet, når et kort er faldet ("damen er faldet, hvor ligger knægten?"), er nært beslægtet. Skal det med som niveau 5 senere, eller helt udenfor?
6. **Opgavenavnet:** "Ledige pladser" (dansk) og "Vacant places" (engelsk); det skal på bydeformens undtagelsesliste. Er det i orden?
7. **Rettelserne fra planens Småting** ("find_opgaver springer et seed over", "3NT → 4" i `hjaelp.ts`) hører til Modspil og tages ikke med her, medmindre du siger det.

## Afklaret

(udfyldes af Claude Code under byggeriet. Tokenforbruget skrives i fire tal: nye input, skrevet til cachen, læst fra cachen og output.)
