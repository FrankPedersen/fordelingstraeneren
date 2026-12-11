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

### Session 1a (11. december 2026)

Bygget på grenen `haandevaluering-v2` (main før er `3f8ff8e`, tagget `v-foer-haandevaluering-v2`).

- **Puljen:** `src/haandevaluering/content/dd-pulje.json` med 600 par (300 pr. grænse; 240 enige og 60 uenige pr. grænse) fra `tools/haandevaluering/byg_dd_pulje.py`. Kørslen tager ca. 100 s. Scriptet bruger endplay 0.5.12 (samme som `tools/udspil`).
- **Afvigelse 1, Øst og Vest:** `fit_deals.csv` har kun Nord og Syd, så dens stik hører til en Øst–Vest-fordeling, der ikke er gemt og ikke kan regnes igen. Et stik pr. fordeling, som ingen kan kontrollere, var ikke den kontrol, specen kræver. Derfor deles Øst og Vest ud fra resten af kortene med en seedet række (seedet er parrets id, fx "fit:123"), og stikkene regnes med DDS (det bedste af Nords og Syds spil). Hver post har alle fire hænder, og tallet kan regnes igen. Stikkene er altså ikke csv-filens egne (25 af 40 var ens i en prøve), men Nord og Syd er rækken i csv-filen, og accepttest 4 viser, at modellens tal fra opgave E (83,0 %) stadig holder på alle 11.168 par. **Det er facit for ét tilfældigt valg af Øst–Vest, ikke for alle:** et par kan holde udgang i én Øst–Vest-fordeling og gå ned i en anden. Rådgiveren skal tage stilling til, om facit skal være dette ene resultat eller en frekvens over mange Øst–Vest-fordelinger ("holdt i 31 af 50"; samme form som resten af appen). Puljen er bygget, så det sidste kan tilføjes uden at ændre Nord og Syd.
- **Afvigelse 2, kontrollen:** `tools/haandevaluering/kontrol.py` regner alle 600 tal igen med DDS' `solve_board` (puljen blev bygget med `calc_dd_table`): 600 kontrolleret, 0 afvigelser; resultatet står i `tools/haandevaluering/raa/kontrol.json`.
- **Afvigelse 3, sans:** puljen har kun majorfit-par (opgave 4 og 8). 3NT er ikke med, fordi specen ikke siger, hvad facit skal være for "farve eller sans" (opgave 6).
- **Accepttest:** 1–4 står i `src/haandevaluering/dd-pulje/pulje.test.ts` og er grønne (der er rigtig data); 5–6 står i `facit.test.ts` og er røde (4 tests), fordi `makeDdTask` og `ddFacit` i `model/ddfacit.ts` er midlertidige funktioner, der bygges i 1b. 7 (sprogtjek og bydeform) dækkes af de eksisterende tests, når teksterne er skrevet; 8 (layout ved 320, 390 og 1280 px) kræver skærmene, og `scripts/tjek-bred-layout.mjs` udvides i 1b; 9 (ingen test slettet) er holdt: ingen eksisterende fil er ændret.
- **Testene:** `npx tsc` er ren. `npx vitest run src/haandevaluering src/sprog`: 156 grønne og de 4 røde fra accepttest 5–6 (21 testfiler). Hele suiten og `--spilplan`-tjekket kører først i afslutningen.
- **Tokenforbrug:** ikke målt; sessionen blev kørt i rådgivertråden og ikke i Claude Code.
