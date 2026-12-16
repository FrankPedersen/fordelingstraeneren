# SPEC – Spilplan v2 (opgave Q): dobbeltdummy i browseren og "hvad kostede kortet?"

16. december 2026 · udkast til Franks gennemgang · intet er bygget · repo `fordelingstraeneren`, gren `spilplan-v2`, tag før: `v-foer-spilplan-v2` · Model: Sonnet; Opus kun hvis wasm-tallene ikke stemmer med endplay.

## Hvad Frank får
I Spilplan kan man spille et af datasættets spil færdigt kort for kort som spilfører (Syd) mod et modspil. Efter hvert kort står der, hvad kortet kostede i stik mod det bedste kort ("0 stik" eller "−1: ruder 8 var bedre"). Slutresultatet viser, hvor mange stik der gik tabt, og hvor. Det virker offline og uden server.

## Kritisk vurdering af planens linje
1. **"Venter på, at v1 bliver brugt"** er ikke en teknisk forudsætning. Datasættet (600 opgaver med DD-tal), generatoren og facit er færdige. Det eneste, der mangler, er Franks erfaring med v1; den kan komme undervejs, fordi trin 1 (wasm) ikke ændrer noget synligt. Forslag: byg trin 1 nu, og lad Frank prøve v1 før trin 2–3.
2. **"Slutstillingsløseren genbruges" holder ikke bogstaveligt.** Farvebehandlings løser regner én farvekombination (CFR) og kan ikke tage fire hænder. Post Mortems `slutloeser.py` og `endplay` er Python på serveren. Begge er ubrugelige i browseren. Det, der genbruges, er (a) metoden fra Post Mortem 2c (dobbeltdummy efter hvert kort, "kostede" = fald i stik), (b) dens testdata og krydskontrol mod endplay, og (c) Farvebehandlings regler for naturlige valg mellem lige gode kort. Selve løseren er DDS som wasm.
3. **Dobbeltdummy-tallet er en øvre grænse**, som i v1: det kender alle fire hænder. "Kortet kostede 1 stik" betyder, at kortet er dårligere end det bedste *med åbne kort*, ikke at en spilfører ville have set det. Det skal stå i facit (som v1's forbehold), og et kort, der kun er "dårligt" fordi det kræver at kende Vests hånd, markeres ikke som fejl, men som "kun set med åbne kort", når det er den eneste forskel på kortet og det bedste. (Spørgsmål 2.)
4. **Modspillet.** Perfekt dobbeltdummy-modspil gør hver gisning forkert. Forslag: modspillet spiller DD-bedste kort, og vælger tilfældigt (seedet) mellem lige gode, som i Farvebehandlings Spil den selv. Alternativt Modspils "normale modspil"; det er et valg, ikke en teknisk begrænsning. (Spørgsmål 1.)

## Kilder (tjekket 16. dec. 2026)
| Mulighed | Størrelse | Licens | Modenhed | Vurdering |
| --- | --- | --- | --- | --- |
| `@bridge-tools/dd` 0.2.2 (npm) | wasm 705 KB, 297 KB gzip, pakken 1,26 MB uden zip | MIT | sidst ændret 24. aug. 2024; README uden brugseksempel; API: `doubleDummySolve(deal, trick, toPlay, trump)` giver stik for hvert spilbart kort, og `doubleDummySolveTricks` | Passer præcis til "hvad kostede kortet?". Kan installeres og låses. Forældet, men DDS selv ændres sjældent. |
| `bridge-dds-wasm` (github.com/zdenecek) | ca. 150 KB gzip (opgivet) | Apache-2.0 | 0 stjerner, 4 commits, PR flettet 22. nov. 2026, ikke på npm; API `solveBoard`, `analysePlay`, `calcTable`, worker-klient; testet mod 40 klubspil | Bedre API og mindre, men ukendt og ikke på npm. Kan hentes som git-afhængighed eller kopieres ind. |
| Egen emscripten-bygning af `dds-bridge/dds` (Apache-2.0) | ca. 150–300 KB gzip | Apache-2.0 | fuld kontrol | Mest arbejde (emsdk, bygning, vedligehold). Kun hvis begge de andre fejler. |

**Hastighed.** Ikke målt her: auto-mode afviste min tidsmåling, og tallet nedenfor er derfor kun forfatterens: en hel DD-tabel ca. 150–200 ms på en computer. En stilling midt i spillet er langt hurtigere; Post Mortems 52 kald tog 0,02–0,2 s i alt med endplay. På en mobil regner jeg med 3–6 gange langsommere, altså højst nogle få sekunder for den *første* stilling (12–13 kort i hånden) og under 0,3 s for de senere. Det måles som del af trin 1 på Franks telefon (accepttest 4), ikke antages.

**Tre tekniske fund, som ændrer planen:**
- **CSP.** `scripts/csp.mjs` har `script-src 'self'` + hashes. Wasm kræver `'wasm-unsafe-eval'`; ellers nægter browseren `WebAssembly.instantiate`. Tillægget gælder kun Fordelingstræneren og kun script-src; det er en lille lempelse, som Frank skal vide om (sikkerhedstråden). `worker-src 'self' blob:` er allerede der.
- **Offline.** `vite.config.ts` pre-cacher kun `js,css,html,woff2`; wasm skal på listen (`wasm`). 300 KB gzip passer under PWA'ens 2 MB-grænse.
- **Hentning.** Wasm hentes først, når man åbner Spil selv (dovent, i en Web Worker som Farvebehandlings løser), så resten af appen ikke vokser.

## Plan i tre trin (hvert med egen gren/tag, Franks godkendelse mellem)
**Trin 1 – DDS i browseren (ingen synlig ændring).** `src/spilplan/dds/` (indpakning, worker, typer) med det valgte wasm kopieret ind (licens og kilde i en `NOTICE`), CSP og pre-cache. Accepttests: (1) wasm giver Syds stik i den *faktiske* fordeling for alle 600 opgaver lig `dd.faktisk` i datasættet (skrevet af endplay); (2) 50 fordelinger pr. opgave for 30 opgaver lig datasættet; (3) 200 tilfældige stillinger midt i spillet lig endplay; (4) tid for første og senere stillinger, målt på Franks telefon og pc og skrevet i Afklaret; (5) intet kald til nogen server (`connect-src` uændret); (6) appen virker offline efter første besøg.
**Trin 2 – model uden skærm.** Spillet kort for kort: lovlige kort, stikvinder, modspillets valg (seedet), `kostede(kort)` = bedste værdi − kortets værdi, tvungne kort regnes ikke (som Post Mortem), facit-tekster `{ da, en }`. Accepttest: pr. kort på 20 hele spil holdt op mod endplay.
**Trin 3 – skærme.** Mock-up først (Frank godkender). Spil selv som knap i facit og som ny opgave i Vælg selv; "hvad kostede kortet?" efter hvert kort og i slutregnskabet. Ingen ny skemaversion: spillet gemmer intet ud over eksisterende XP-regler (Spørgsmål 3).

## Afgrænsning
Nyt: `src/spilplan/dds/`, `src/spilplan/spil/`, tests, spec. Ændres med din godkendelse: `scripts/csp.mjs` (kun `'wasm-unsafe-eval'`), `vite.config.ts` (kun `wasm` i pre-cache), Spilplans skærme i trin 3. Røres ikke: Farvebehandling, Modspil, `tools/udspil`, `tools/spilplan` (genereringen).

## Spørgsmål til Frank
1. **Modspillet:** DD-bedste (hårdt, men enkelt og kan forklares) eller Modspils normale modspil (mere som ved bordet)? Anbefaling: DD-bedste, lige gode kort tilfældigt.
2. **Åbne kort:** skal facit skelne "dårligt kort" fra "dårligt kun fordi du ikke kunne se Vests hånd"? Anbefaling: ja, med én linje i facit.
3. **Hvad tæller:** giver et gennemspillet spil XP som en øvelse, eller er det kun til at lære af? Anbefaling: 5 XP for at gennemføre, ingen Leitner-post.
4. **Rækkefølge:** trin 1 nu, trin 2–3 først efter at du har prøvet v1?
5. **Wasm-kilde:** `@bridge-tools/dd` (installerbar, MIT, forældet) som første valg og `bridge-dds-wasm` som reserve. Jeg tester begge i trin 1 mod endplay, før jeg vælger.

## Afklaret (trin 1, 16. december 2026)
Frank godkendte trin 1 på kortet 16. dec. (spørgsmål 1–5 er ikke besvaret; trin 2–3 venter).
- **Valg af wasm:** `@bridge-tools/dd` 0.2.2 (MIT), låst i `package.json`, men kun dens wasm-fil og emscripten-modul bruges (`@bridge-tools/dd/wasm/compiled.js` og `.wasm`). Pakkens egen TypeScript-indpakning bruges ikke: den bygger deal-teksten forkert til browseren (kommaer), nulstiller resultatfeltet på de forkerte pladser (garbage-værdier) og ser kun på spillerens egne kort, når den finder ligeværdige kort. Vores `src/spilplan/dds/dds.ts` kalder `dds_solve_board` direkte. `bridge-dds-wasm` er ikke prøvet; den er stadig reserven.
- **Ligeværdige kort:** DDS giver kun det højeste kort i hver gruppe. De lavere kort i spillerens hånd får samme værdi, så længe intet kort i farven hos nogen anden med kort tilbage ligger imellem (testet mod endplay i 200 stillinger).
- **Tid (Node på cloud-maskinen, wasm uden tråde):** et nyt spil med 52 kort 0,1–0,3 s (`3NT` ca. 300 ms, `4H` ca. 110 ms), samme spil igen 0 ms (DDS husker). I Chrome uden vindue, med arbejderen og hentning af wasm: første spørgsmål 426 ms, næste nye 132 ms. Telefon er ikke målt (kræver Franks telefon); skøn 3–6 gange langsommere.
- **Størrelse:** wasm 705 KB, 297 KB gzip. Hentes først, når arbejderen får det første spørgsmål; pre-caches til offline (`vite.config.ts`).
- **CSP:** `script-src 'self' 'wasm-unsafe-eval'` i `scripts/csp.mjs` og `docs/specs/SPEC-sikkerhed-csp.md`; det tillader ikke eval.
- **Arbejderen** er en modularbejder som Farvebehandlings løser. Emscripten-modulen tror, den kører i en skal, hvis `importScripts` mangler, og kaster; arbejderen sætter derfor en tom `importScripts`, før modulen hentes.
- **Test:** `src/spilplan/dds/dds.test.ts` (accepttest 1–3) kører stikprøver i `npm test` (hver 6. opgave og bogens spil, 2 opgaver × 50 fordelinger, 200 stillinger fra endplay i `endplay-stillinger.json`, skrevet af `tools/spilplan/dds_stillinger.py`). `SPILPLAN_DDS_ALT=1 npx vitest run src/spilplan/dds` tager alle 600 opgaver og 60 × 50 fordelinger (ca. 15 minutter). Accepttest 5–6 (browser, CSP, intet eksternt kald, wasm hentet): `node scripts/tjek-dds.mjs`. Accepttest 4 (telefonens tid) og 6 (offline) mangler hos Frank.

## Afklaret (trin 2, 16. december 2026)
Franks svar 16. dec. 2026 (kl. 08:49): (1) modspillet spiller DD-bedste og vælger tilfældigt (seedet) mellem lige gode kort; (2) facit skelner reelle fejl fra "kun set med åbne kort" med én linje; (3) 5 XP for at gennemføre et spil, ingen Leitner-post og ingen ny skemaversion; (4) trin 2 nu, skærme og telefontest i trin 3; (5) wasm-valget fra PR 25 beholdes. Trin 2 er bygget på grenen `spilplan-v2-trin2` (appen før er tagget `v-foer-spilplan-v2-trin2`).
- **Model uden skærm:** `src/spilplan/spil/spil.ts` (reglerne, Nord og Syd spilles af brugeren, Øst og Vest af modspillet, `bedoemKort`, `spilHele`) og `tekster.ts` (linjen under hvert kort, slutregnskabet og forbeholdet som `{ da, en }`). DDS kommer udefra som en `Loeser`, så modellen kender ikke wasm.
- **Hvad kostede kortet:** kortets værdi mod det bedste kort med åbne kort, i stik for Nord–Syd. Tvungne kort (ét lovligt kort) regnes ikke og kalder ikke DDS.
- **Reel fejl eller "åbne kort":** koster kortet stik, sammenlignes alle lovlige kort over 20 blandinger af Vests og Østs skjulte kort (samme antal kort pr. hånd, ingen kort i en farve, de har vist sig renonce i; seedet). Er kortet i snit højst 0,1 stik under det bedste kort i snit, var det rimeligt ud fra det, spilføreren kan se, og kaldes `aabne`; ellers er det en `reel` fejl. Det er en tilnærmelse (dobbeltdummy over gættede fordelinger) og siges i `FORBEHOLD`. Grænsen 0,1 og 20 blandinger er Claude Codes valg (`TOLERANCE`, `FORDELINGER`) og kan ændres uden at røre andet.
- **Accepttest (`spil.test.ts`):** fordi Øst–Vest spiller DDS-bedste og bevarer værdien i hvert træk, er summen af, hvad Nords og Syds kort koster, præcis `dd.faktisk` minus stikkene Nord–Syd tog; det gælder for en spiller, der vælger tilfældigt (tre spil), og en spiller, der altid vælger DDS-bedste, taber intet og tager `dd.faktisk` (3NT og 4M). Samme seed giver samme spil.
- **Fund:** ligeværdige kort i `solveBoard` skal lukkes af kortene i det igangværende stik (♥D over ♥B, hvor ♥10 og ♥9 ikke er ligeværdige med ♥D); uden det gav `solveBoard` samme kort to værdier. Rettet i `dds.ts`; invarianten ovenfor fandt det, de 200 stillinger fra trin 1 gjorde ikke.
- **XP:** `XP_FOR_SPIL` = 5; gemmes først i trin 3 (ingen ny skemaversion).
- **Tid:** hele spil i Node tager 1–3 s med 2 blandinger pr. dyrt kort; med 20 blandinger skønnes 10–30 s pr. spil på en computer, så trin 3 beregner bedømmelsen af ét kort ad gangen i baggrunden, mens brugeren ser facit, og kan sænke antallet blandinger. Måles i trin 3 på Franks telefon.

## Afklaret (trin 3)

Franks "Ja tak" 16. december 2026 til de anbefalede valg: mock-up'en (`Spil spillet selv` i facit for opgave 1–3, ikke i opgave 0), tolerance 0,1 stik, 20 blandinger pr. bedømt kort på computer og 8 på telefon (skærm under 700 px). Bedømmelsen kører i baggrunden i DDS-arbejderen med lav prioritet; modspillets træk har forrang. 5 XP første gang pr. opgave i sessionen; "Spil det igen" giver ingen ny XP. Målt i headless Chrome på computer: et helt spil ca. 4 s; telefon og offline er ikke målt.
