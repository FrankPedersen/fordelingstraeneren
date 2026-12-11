# G Håndevaluering v2: spec, trin G1 (version 1)

11. december 2026. Udkast til Franks gennemgang. Intet er bygget. Bygger på `SPEC-haandevaluering.md` (v1), `SPEC-modelvalg.md`, `bridge-model/resultater-normal-model.md` og planens punkt 4.

## Hvad G er, og hvad der allerede findes

Planen siger: "dobbeltdummy-facit pr. fordeling og makkers styrke ud fra meldingerne". I dag regner facit med den normale model (grænserne 25 / 31 / 35) og viser chancen som en naturlig frekvens fra tabellerne pr. værdi i `normal-model.json`. Det er en gennemsnitsdom, ikke hvad netop denne fordeling giver.

Bridge-modellen har allerede facit pr. fordeling: `data/fit_deals.csv` har 11 168 fordelinger med 8+ majorfit og kolonnerne `dd_trumf` og `dd_sans` (dobbeltdummy-stik), og `nt_balanced_deals.csv` (4 000) og `nt_anyshape_deals.csv` (5 024) dækker sans. **Første halvdel af G kræver derfor ingen nye kørsler i pipelinen**, kun en kurateret pulje leveret som JSON. Anden halvdel (makkers styrke ud fra meldinger) kræver nye kørsler.

## Forslag: to trin, hver for sig

### G1. Dobbeltdummy-facit pr. fordeling (ingen ny pipeline)

1. **Puljen:** `scripts/byg_dd_pulje.py` (i bridge-model) vælger fordelinger fra de tre csv-filer og skriver `src/haandevaluering/content/dd-pulje.json`. Hver post: nøgle (kilde + rækkenummer, så den er stabil), Nord, Syd, trumffarve, `dd_trumf`, `dd_sans`. Størrelse: mål højst ca. 600 KB før komprimering; se valg 2.
2. **Hvad bliver facit:** i opgave 4 (niveaubeslutningen) og opgave 8 (sammenlign metoder) er "den rigtige kontrakt" fordelingens faktiske resultat: delkontrakt, hvis udgang ikke holder (under 10 stik i farve / 9 i sans); udgang, hvis udgang holder men ikke slem (12 stik i farve); lilleslem; storeslem (13). Modellens grænse vises stadig som regnestykket, men facit siger tydeligt, om modellen og fordelingen er enige ("Modellen siger udgang, og udgangen holder: 10 stik").
3. **Valget af fordelinger:** som i v1 opgave 4 vælges fordelinger, hvor P ligger tæt på en grænse (±2), så beslutningen er reel. Nu kan man også sikre en blanding, hvor modellen har ret og tager fejl (se valg 3).
4. **Det eksisterende forbehold** ("0,2–0,3 stik optimistisk") bevares, men teksten ændres, fordi facit nu er selve dobbeltdummy-resultatet: forbeholdet siger, at ved bordet spiller man ikke dobbeltdummy.
5. **Maskinel kontrol (planens sikkerhed 2):** en test læser puljen og hver post og regner stikkene om med motorens egen løser (eller en stikprøve mod DDS, hvis den findes i miljøet); tallene i JSON skal stemme med csv-filerne, og modellens "rigtig" skal stemme med `resultater-normal-model.md` (4M ved 25 giver 83,0 % rigtige osv.) på hele puljen.
6. **Opus:** kun til kontrollen af tallene og til at beslutte, hvilke fordelinger der kommer i puljen. Selve skærmene kan bygges på Sonnet.

### G2. Makkers styrke ud fra meldingerne (kræver ny pipeline)

Invit giver kun mening, når makkers hånd ikke er kendt. Opgaven: man ser sin egen hånd og en kort meldingsrække (fx 1♥ – 2♥ – 3♥), og skal vælge pas, udgang eller invit/slem ud fra, hvad makker har vist.

1. **Nyt:** Franks Python-pipeline skal levere makkers forventede hp og p givet meldingsrækken, og facit pr. fordeling (dobbeltdummy) for de fordelinger, der passer til rækken. Det kræver, at dealer-reglerne (`dealer/regler/*.yaml`) bruges til at lave fordelinger ud fra meldingerne. Det er den store usikkerhed i G.
2. **Afgrænsning for v2:** kun et lille antal standardrækker (fx 1M – 2M, 1M – 3M, 1NT – 2NT), ikke konventioner. Brugerens eget system ("Mine konventioner") er ikke med.
3. **Facit:** makkers interval af hp, brugerens P-sum for hele intervallet, og hvor stor en del af fordelingerne i intervallet, der holder udgangen ("ca. 3 ud af 5 gange"). Her er dobbeltdummy som gennemsnit over intervallet, ikke pr. enkelt hånd.
4. **Afhængigheder:** G2 bør først specificeres, når G1 er brugt, og når vi har set, om dealer-reglerne kan give de rækker, vi vil bruge.

Jeg foreslår, at denne tråd skriver G1 helt færdigt (med accepttest) og kun en skitse af G2, og at G2 får sin egen spec bagefter.

## Accepttest for G1 (udkast)

1. Puljen er gyldig JSON med de aftalte felter, og hver nøgle er unik.
2. Hver post har 26 kort uden dubletter, og Nord og Syd har hver 13.
3. `dd_trumf` og `dd_sans` er mellem 0 og 13 og stemmer med csv-filen for samme nøgle.
4. Modellens beslutning og facit stemmer med `resultater-normal-model.md` på hele puljen (tallene fra E).
5. Facit viser fordelingens eget resultat, når opgaven kommer fra puljen, og stadig modellen, når den kommer fra den seedede kortgiver.
6. Samme seed giver samme opgave.
7. Sprogtjekket og bydeformstesten er grønne på de nye tekster (dansk og engelsk).
8. Bredt layout ved 320, 390 og 1280 px.
9. Ingen eksisterende test slettes; tests, der skal rettes, står på en liste i specen.

## Franks svar 11. december 2026: som anbefalet

1. G1 først, G2 bagefter i egen spec. 2. Puljen er 600 fordelinger (storeslem kun de få, der findes). 3. Ca. en femtedel er fordelinger, hvor modellen tager fejl. 4. Facit giver en kort, maskinelt udledt grund. 5. Opgave 8 bruger også dobbeltdummy-facit.

## Valgene (besvaret ovenfor)

1. **Rækkefølge:** G1 først og G2 bagefter (min anbefaling), eller begge i én spec?
2. **Puljens størrelse:** 600 fordelinger (ca. 150 pr. kontrakttype, som i Spilplan) eller flere? Jeg anbefaler 600 for 4M, 3NT, lilleslem og delkontrakt tilsammen, men kun de ca. 6 over 35 til storeslem, fordi de er så få.
3. **Skal puljen indeholde fordelinger, hvor modellen tager fejl?** Jeg anbefaler ja, ca. en femtedel, så man ser, at en grænse ikke er et facit ("Modellen siger udgang, men netop her giver dobbeltdummy kun 9 stik, fordi ...").
4. **Hvis opgaven mangler en forklaring:** skal facit give en kort, maskinelt udledt grund (fx "singleton i bordets sidefarve, men kun to trumf: ingen støttepoint")? Jeg anbefaler ja, men kun de grunde, modellen selv kan regne.
5. **Skal opgave 8 (sammenlign metoder) også bruge dobbeltdummy-facit** (som SPEC-haandevaluering.md linje 132 siger)? Jeg anbefaler ja.

## Besked til Claude Code, G1 (godkendt)

> Læs `CLAUDE.md`, `SPEC-haandevaluering.md`, `SPEC-modelvalg.md` og denne spec (G1). Tag `main` som `v-foer-haandevaluering-v2`, opret grenen `haandevaluering-v2`. Lav session 1a: accepttest 1–9 (røde), `byg_dd_pulje.py` og puljen. Kør testene i forgrunden. Skriv under Afklaret (valg, afvigelser og tokenforbrug i fire tal), og stop før skærmene. Opus kun til puljen og kontrollen; resten Sonnet, medium.

## Afklaret

### Franks valg 11. december 2026: frekvens, ikke ét resultat

`fit_deals.csv` har kun Nord og Syd, så dens stik hører til en Øst–Vest-fordeling, der ikke er gemt. Facit er derfor en **frekvens over 50 fordelinger af Øst og Vest** (Frank valgte det på rådgiverens spørgsmål): hver fordeling af Øst og Vest er seedet ("<id>:<k>"), og stikkene er regnet med DDS. Facit-kontrakten er den højeste kontrakt, der holder i mindst halvdelen af de 50 fordelinger (udgang 10 stik, lilleslem 12, storeslem 13). Er den næste kontrakt oppe i mindst 40 %, er den også et rigtigt svar.

### Sessionerne 1a og 1b (11. december 2026)

Bygget på grenen `haandevaluering-v2` (main før er `3f8ff8e`; tagget `v-foer-haandevaluering-v2` kan ikke pushes fra cloud-miljøet).

- **Puljen:** `src/haandevaluering/content/dd-pulje.json`, 600 par (300 pr. grænse) fra `tools/haandevaluering/byg_dd_pulje.py`. Hvert par har fordelingen af Nord–Syds stik over de 50 Øst–Vest-fordelinger (DDS `solve_board`, ca. 10 minutter på 4 kerner). Pr. grænse er nøjagtig 240 par enige med modellen og 60 uenige (Franks svar 11. december: en femtedel); der blev regnet 450 par igennem pr. grænse (258 og 272 enige), og scriptet trækker 50 par ad gangen, til begge kvoter er fyldt.
- **Kontrollen:** `tools/haandevaluering/kontrol.py` regner hvert sjette par (100 par × 50 fordelinger) igen med `calc_dd_table`, en anden indgang i DDS end puljens `solve_board`: 0 afvigelser igen efter genbygningen (`tools/haandevaluering/raa/kontrol.json`). Kun hvert sjette par er kontrolleret, fordi kontrollen tager ca. 6 minutter pr. 100 par.
- **Facit og opgaven:** `model/ddfacit.ts` (`makeDdTask`, `ddFacit`, `ddContract`). Med den normale model kommer opgave 4 fra puljen (`makeTaskFor`), udgang og lilleslem lige ofte, og svaret bedømmes mod facit-kontrakten (`scoring.ts`). Opgaven fra kortgiveren (`makeNormalTask`) har uændret modellens facit. Facit viser modellens regnestykke og så: antal fordelinger, hvor 4M og 6M holder, om dobbeltdummy og modellen er enige, nabokontrakten (mindst 40 %) og en kort, maskinelt udledt iagttagelse (antal trumf, når de er 8 eller mindst 10, ellers at point ligger tæt på grænsen). Teksterne står på dansk og engelsk i `ui/texts.ts`.
- **Opgave 8 (session 1c):** med den normale model kommer opgaven fra en egen pulje, `src/haandevaluering/content/dd-sammenlign.json` (200 par, skrevet af `byg_dd_pulje.py --sammenlign`, kontrolleret af `kontrol.py`, 0 afvigelser). Parrene er valgt blandt de 1952, hvor hp (23) og Zar (52) er uenige om udgang, og har et klart svar: udgang holder i højst 20 eller mindst 30 af 50 fordelinger og slem i under 25. 100 har udgang som facit og 100 delkontrakt. Den rigtige metode er den, hvis beslutning rammer dobbeltdummy-kontrakten. Facit viser frekvensen, hvem der har ret, og det, der kan ses i hænderne. P-modellens opgave 8 er uændret (accepttest 6).
- **Accepttest:** 1–6 står i `src/haandevaluering/dd-pulje/`, opgave 8 i `sammenlign.test.ts`. 7: sprogtest og bydeform kører i hele suiten. 8: `scripts/tjek-bred-layout.mjs` er ikke udvidet, og facit af opgave 8 er ikke målt i en browser ved 320, 390 og 1280 px (tagget til scriptet findes ikke i cloud-miljøet); facit bruger de samme afsnit som opgave 4. 9: ingen eksisterende test er slettet.
- **Testene og tokenforbrug:** se PR 4.
- **Læs bordet (Franks ønske 11. december):** når modellen og dobbeltdummy er uenige, nævner facit det, der kan ses i Nord–Syds hænder (`model/laesBordet.ts`). Modellen melder for meget ved: honnører (K, D, B) over makkers korthed (højst 2 kort), højst 2 af de fem øverste trumfkort, eller kun 8 trumf. Den melder for lidt ved: mindst 4 af de fem øverste trumfkort, eller mindst 9 trumf. Hver iagttagelse er udledt af kortene og kontrolleret på alle 11.168 par i `fit_deals.csv` (`dd-pulje/laes-bordet.test.ts`): ved samme point er stikkene i snit 0,20 lavere ved spildte honnører, 0,61 lavere ved svage trumfer, 0,91 lavere ved 8 trumf mod 9 eller flere, 0,38 højere ved stærke trumfer og 0,91 højere ved mindst 9 trumf. To iagttagelser blev prøvet og droppet, fordi tallene ikke bar dem: dobbelt korthed (stikkene var 0,10 højere, ikke lavere) og en lang sidefarve (kun 0,06). Iagttagelserne er det, der oftest følger med, ikke en forklaring på ét par.
- **Forbeholdet** står nu i selve frekvenssætningen ("Dobbeltdummy (perfekt spil med alle kort synlige, typisk 0,2–0,3 stik for optimistisk): …"), så "x af 50" tydeligt er dobbeltdummy.
- **Fejl rettet:** nabosætningen fra modellen ("ligger lige under grænsen …") kunne komme med i facit for en opgave fra puljen; den er fjernet dér.
- **Franks svar 11. december på de to sidste spørgsmål:** andelen er præcis en femtedel (60 af 300 pr. grænse), og 40 %-reglen for nabokontrakten bevares.
