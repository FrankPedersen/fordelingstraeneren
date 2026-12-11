# SPEC – Ledige pladser (kortlæsning): ny opgavetype i Farvebehandling

10. december 2026 · Fordelingstræneren · opgave I i `PLAN-aabne-opgaver.md` · gren `ledige-pladser`, tag før: `v60-foer-ledige-pladser` (sættes på `main`, når Frank har godkendt). **Version 2 efter Franks svar 10. december 2026 (ja til alle seks spørgsmål, plus Vælg selv). Intet er bygget; venter på Franks godkendelse af specen og mock-up'en.**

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
| `src/sprog/bydeform.ts` (undtagelseslisten: "Vælg niveau"), `scripts/ordliste.txt`, `src/app/screens/GuideScreen.tsx` (afsnittet i vejledningen), `src/app/info-og-knapper/hjaelpetekster.json` og `knapper.test.tsx` (det nye ⓘ-emne, kun rettet) | – |

Vagttesten `src/spilplan/skaerme/intet-andet.test.ts` er allerede afgrænset til fletningen `f7b0df2` (sammenligningen er `v55-foer-spilplan-skaerme` mod `f7b0df2`, ikke arbejdsmappen; gjort i `0895d33` ved del 1 af navigation og layout). Jeg har kontrolleret filen på `main` (`fd04276`) og har ikke ændret den. Opgaven får sin egen vagttest, `src/farvebehandling/ledige/intet-andet.test.ts`, der sammenligner `v60-foer-ledige-pladser` med arbejdsmappen, og som afgrænses til fletningen, så snart grenen er flettet (rettelsen går med i den gren, der flettes).

## Opgaverne

Hver opgave får sine tal fra en ny 13-sudoku fra generatoren (`makeSudoku(seed)`), som "Med optælling" gør: Nord og Syd har `13 − n` kort i den spurgte farve, og Vests og Østs længder i de tre andre farver vises. Vest og Øst har så `13 − Σ viste` ledige pladser, og de to tal summer til n, antallet kort ude. Ledige pladser er `v_V` og `v_Ø`, og ingen tal tastes ind.

| Niveau | Spørgsmål | Svar |
| --- | --- | --- |
| 1. Tæl pladserne | "Hvor mange ledige pladser har Vest i ♣?" (tabellen viser længderne i de tre andre farver) | 4 knapper med tal; de forkerte er ±1 og ±2 fra det rigtige og mindst 1 |
| 2. Hvem har den? | "Hvem har oftest ♣D?" Samme tabel, plus teksten "Du og makker har 6 ♣ og mangler damen" | Vest, Øst og Lige ofte (knappen står altid der og er kun rigtig, når `v_V = v_Ø`; mellem en femtedel og to femtedele af opgaverne har lige mange) |
| 3. Hvor ofte? | "Hvor ofte sidder ♣D hos Øst?" | 4 knapper med hele procent: det rigtige `v/n`, det omvendte `1 − v/n`, 50 % (a priori) og ét tal mere; alle mindst 5 procentpoint fra hinanden |
| 4. To kort | "Hvor ofte sidder både ♣K og ♣D hos Øst?" = `v_Ø/n · (v_Ø − 1)/(n − 1)` | 4 knapper med hele procent: det rigtige, "uden optælling" (25 %), tallet for Vest og tallet for én hos hver |

- Opgaverne spørger kun om damen på niveau 1–3 og om kongen og damen på niveau 4; honnøren og farven vælges af seedet, så ♥ og ♦ også kommer med (rød kun ved symbolet).
- n ligger mellem 4 og 9 (grænsen er et forslag; den afhænger af, hvilke farver bankens kombinationer har), og `|v_V − v_Ø| ≥ 1` på niveau 3–4, så svaret adskiller sig fra 50 %.
- Opgaven siger altid "uden anden viden": princippet bruger kun længderne, ikke meldinger eller udspil. ⓘ forklarer det.
- **Facit:** svaret med én decimal, tabellen "Ledige pladser" (viste, ledige og chance pr. hånd), et søjlebånd med de to andele, huskereglen ("ledige pladser delt med alle ledige pladser") og hvad det betyder ved bordet ("Du kipper mod Øst"). Er `v_V = v_Ø`, siger facit, at ingen side er bedre, og at andre ting må afgøre (fx melding og udspil).

## Skærme og mock-up

Den nye opgavetype bruger Farvebehandlings opgave- og facitlayout (to spalter fra 1000 px, som Splitprocenter). Nyt er tabellen "Det, Vest og Øst har vist" og facit-kortet "Ledige pladser" med søjlebåndet. Mock-up'en ligger i `docs/specs/design/ledige-pladser/ledige-pladser-mockup.html` og viser niveau 1–3 på 390 px, facit på 390 px og niveau 4 bredt. Alle tal i den er regnet i hånden og er kun eksempler.

## Vælg selv: brugeren vælger niveau (Franks tilføjelse 10. dec. 2026)

Som Spilplans kort "Vælg selv" ("En session med fire opgaver af én type") kan brugeren selv vælge niveau i stedet for at lade motoren tilpasse det:
- Kortet "Vælg selv" åbnes fra knappen "Ledige pladser" i Selvvalgt (Opgavetyper) og har fire felter, ét pr. niveau (Tæl pladserne, Hvem har den?, Hvor ofte?, To kort), og en session har fire opgaver af det valgte niveau. Det har også knappen Blandet (niveauerne blandes). Svarene logges i `practice` som Selvvalgts andre svar og tæller i statistikken, men giver ingen XP, og de påvirker ikke det tilpassede niveau.
- Et valgt niveau flytter ikke det tilpassede niveau (motorens niveau ændres kun af dagens session), og svarene tæller i statistik og XP som de andre.
- Kortet har én ⓘ i overskriften, og hjælpen er et emne dér (ⓘ-reglen). Teksten står på begge sprog.

**Gælder alle trænerne.** Franks ønske er, at muligheden for selv at vælge niveau (og type) tilføjes alle trænerne og skrives på listen over åbne opgaver. Det er en tværgående opgave på tværs af seks repoer og spor og indgår ikke i denne spec; jeg har bedt rådgiveren om at sætte den på listen. Ledige pladser får valget i v1, så det kan bruges som forbillede.

## Placering i Farvebehandling

1. **Selvvalgt træning:** kortet Opgavetyper får knappen "Ledige pladser" med ⓘ-emne på begge sprog; niveauerne blandes, som Splitprocenter gør.
2. **Den daglige session:** typen får vægt 1 i blandingen (som Spil den selv), højst to af samme type i træk. Motoren vælger den kun, når der er introduceret mindst 4 kombinationer, så nye brugere ikke møder den før de første linjer.
3. **Leitner-bunke:** ingen i første version. Opgaverne er ubegrænsede (nye tal hver gang), så der er ingen faste emner at gentage; Dagens sessions niveau (Claude Codes forslag, Frank kan ændre det): start 1, ét op efter tre rigtige i træk på niveauet, ét ned efter to forkerte (mindst 1); kun svar i Træning tæller.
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
7. **Vælg selv:** kortet findes med fire niveauer, en session med valgt niveau har fire opgaver af præcis det niveau, motorens tilpassede niveau er uændret bagefter, og Selvvalgt har niveauvælgeren (1–4 eller Blandet).
8. **Uændret i øvrigt:** alle eksisterende tests består (`npm test`), og vagttesten `ledige/intet-andet.test.ts` er grøn.

## Arbejdsgang og model (styringens punkt 7 og 8)

| Session | Indhold | Model |
| --- | --- | --- |
| 1 | tag og gren, accepttestene røde (tal, opgaver, sudoku, lagring) | Sonnet; facit er ren kombinatorik med tre uafhængige kontroller |
| 2 | byggeri: `ledige.ts`, tabel, opgave, facit, tekster på begge sprog, vejledningen | Sonnet |
| 3 | hele suiten og browsertjekkene i en frisk session, skærmbilleder til Franks gennemgang | Sonnet |

Stop før fletning. Kun Frank godkender. Frank gennemgår det bridgefaglige (tallene, huskereglen og "Ved bordet"), før der flettes.

## Franks svar, 10. dec. 2026

Frank svarede "ja til alle" på de seks spørgsmål (med anbefalingerne) og tilføjede Vælg selv:
1. Ny opgavetype i Farvebehandling.
2. De fire niveauer er rigtige.
3. Ingen Leitner-bunke i v1.
4. Kortlæsning fra melding og udspil er en senere, egen spec.
5. Begrænset valg som niveau 5 kommer senere, ikke i v1.
6. Opgavenavnet "Ledige pladser" / "Vacant places" på bydeformens undtagelsesliste.
7. Småtingene fra planen (Modspil) tages ikke med.
8. Vælg selv med niveauvalg, som i Spilplan (se afsnittet ovenfor); på listen for alle trænere.

## Afklaret

**Session 2: byggeri (10. dec. 2026, Sonnet).** `npm test` er grøn bortset fra, hvad der står nedenfor.

- **Kortet Vælg selv hedder "Vælg niveau"** ("Choose a level"), fordi Selvvalgts egen titel allerede er "Vælg selv". Det åbnes af knappen "Ledige pladser · fire niveauer" under Opgavetyper og har ingen egen ⓘ: hjælpen er emnet "Ledige pladser" i Opgavetypers ⓘ (ⓘ-reglen: ét emne, højst to sætninger).
- **Sessionen:** typen får chancen 0,08 pr. plads i niveaufasen (ca. vægt 1 af 17) og kun, når der var introduceret mindst 4 kombinationer ved start (`FbSession.ledige`); aldrig i lynrunden, højst to i træk. Opgaven er knyttet til niveauets første emne (kombinationen vises ikke).
- **Ændrede eksisterende tests** (kun tal): `training/stats.test.ts` og `ui/FarvebehandlingScreen.test.tsx` (11 opgavetyper i stedet for 10), `training/training.test.ts` (svar for den nye type) og `info-og-knapper/knapper.test.tsx` (emnet "Ledige pladser" under Opgavetyper).
- **Farvebehandlings CSS:** den spurgte farve i tabellen er markeret med `surface-2` og fed; `accent-soft` og `fb-hit` kræver 2 px og kanter, som `components.test.ts` og `theme.test.ts` ikke tillader i den fil.
- **Skærmbilleder** (Chrome uden vindue, 500 px som mindste bredde og 1280 px; ingen vandret scroll ved 500 px) ligger i `/mnt/project-files/ledige-pladser/skaermbilleder/`. Facit-tabellen har korte overskrifter (Viste, Ledige, Ét kort, Begge), så den kan stå på 390 px.
- **Ikke gjort endnu:** `node scripts/tjek-bred-layout.mjs` (kræver de gamle tags i en worktree, som ikke findes i cloud-miljøet; Frank kører den lokalt), målingen ved 390 og 320 px og tag-pushet af `v60-foer-ledige-pladser` (cloud-miljøet kan ikke pushe tags).
- Tokenforbrug: ikke målt i denne session.
