# SPEC-modelvalg

26. november 2026 · rådgiveren efter Franks valg · version 4 (27. nov.: Claude Codes syv uklarheder fra gennemlæsningen og de to bemærkninger efter session 1 er afklaret)

Opgave F i `PLAN-aabne-opgaver.md`. Håndevaluering får et modelvalg mellem **den normale model** (hp + støttepoint) og **P-modellen**, og en ny skærm "Hvilken model?" viser de to modeller side om side med tallene fra opgave E. Den normale model er standardvalget (beslutning 4).

Grundlaget er opgave E: `../bridge-model/SPEC-normal-model.md` (Franks valg under Afklaret) og `../bridge-model/resultater-normal-model.md`.

## Franks valg (26. nov.)

1. **Den normale model er `sp_bord3`:** point = hp + støttepoint. Kun bordet tæller støttepoint, og kun med mindst 3 trumf: renonce 5, singleton 3, doubleton 1, kun i sidefarverne. Bordet er hånden med færrest trumf. Har begge hænder lige mange trumf, er bordet den hånd, der giver flest støttepoint (ved lighed Nord). Den lange hånd tæller kun hp. Der er ingen længdepoint.
2. **Grænserne:**

   | Kontrakt | Grænse | Kontroltjek |
   | --- | --- | --- |
   | 4M | 25 | – |
   | 3NT | 25 hp (som i dag: sansmodellen) | stoppere |
   | Lilleslem | **31** (rettet fra 33) | højst ét manglende nøglekort |
   | Storeslem i farve | 35 | alle fem nøglekort |

   Delkontrakt er under 25. 5m trænes ikke (E har kun majorfit).
3. **Standardvalget** er den normale model. P-modellen kan vælges under Indstillinger.

## Afgrænsning

1. Tag `main` som `v52-foer-modelvalg`, og arbejd på grenen `modelvalg`.
2. Kør `npm test` før og efter. Eksisterende tests må kun rettes, hvor tabellen nedenfor giver lov.

| Sted | Må ske | Må ikke ske |
| --- | --- | --- |
| `src/haandevaluering/` | modelvalget, den normale model, skærmen "Hvilken model?", nye tests | P-modellens regning og facit ændres |
| `src/haandevaluering/content/normal-model.json` | ny fil, skrevet af `normal_model.py --app` (se Data) | tastes i hånden |
| `../bridge-model/scripts/normal_model.py` | flaget `--app`, der skriver JSON-filen (tilføjelsen er godkendt med denne spec; E's regel om kun tre nye filer gjaldt E's kørsel) | ændre regningen, resultaterne eller `resultater-normal-model.md` |
| `docs/MODEL.md` | nyt afsnit "Den normale model" med grænserne, tabellerne pr. værdi og henvisning til `bridge-model` (Franks ja med denne spec) | ændre de eksisterende afsnit |
| `../bridge-model/scripts/normal_model_test.py` | nye tests 11–13 (frisk kørsel med `--app`, md5 af `resultater-normal-model.md`, JSON-filens tal) | ændre de eksisterende 10 tests |
| `scripts/tjek-bred-layout.mjs` | Håndevaluerings sammenligning med `v47` (uden flag) sætter `settings.model: 'p'` i localStorage før skærmbillederne, så P-skærmene stadig sammenlignes med de gamle; flaget `--modelvalg` (som `--modspil`), der tjekker vandret scroll på de nye skærme ved 320, 390 og 1280 px | ændre de eksisterende tjek |
| `CLAUDE.md` | undtagelsen fra "intet tal tastes ind" udvides til `normal-model.json` | andet |
| `SPEC-haandevaluering.md` | nyt afsnit "Modelvalg"; ankrene, opgave 2–5, 7 og 9 og Husketeknikker får en linje om den normale model | ændre P-modellens regler |
| `src/app/screens/GuideScreen.tsx` | afsnittet om Håndevaluering nævner modelvalget | andre afsnit |
| `src/app/tracks.ts` | sporets korttekst, sporets ⓘ og gruppen Vurderings ⓘ i `GROUPS`, når de kun nævner P-modellen (ⓘ-teksterne er Franks: de nye står i "Tekster til gennemgang") | andre linjer |
| Lagring `haandevaluering:v1` | det valgfrie felt `settings.model` og valgfri `model` i svarloggen | ny skemaversion, andre nøgler |
| Eksisterende tests | tests, der forudsætter P som eneste model, får P sat eksplicit | P-facit ændres |

Kræver noget andet en ændring, stopper Claude Code og spørger.

## Indhold

### Modelvalget

- `settings.model: 'normal' | 'p'`, valgfrit. Mangler feltet (også i gemte data fra før F), er modellen `'normal'`.
- Indstillinger får kortet **Model** med to valg: "hp og støttepoint (standard)" og "P-modellen", et ⓘ og linket "Hvilken model?".
- Skift af model bevarer niveau, XP, streak, sessioner og træfsikkerhed. Niveauet, `levelLog` og træfsikkerheden pr. øvelse er **fælles** for de to modeller; de nulstilles og deles ikke op ved et skift. Gemte svar fra før F bliver stående urørt. Leitner-emner, der kun gælder én model, har præfikset `normal:` (fx `normal:anker:game`, `normal:makker:16`); P's emner beholder deres nuværende id. Emnerne for kortfarvepoint pr. mønster er fælles.
- Svarloggen får det valgfrie felt `model`, så statistikken senere kan deles op. Et svar uden feltet er givet med P-modellen (alle svar fra før F).

### Opgaverne med den normale model

| Opgave | Med den normale model |
| --- | --- |
| 1 Honnørpoint (også lynrunden) | hp tastes; heltal |
| 2 Fordelingsled | "Hvad er dine point nu?" Linjen viser begge antal trumf, fx "Fit fundet i ♠: du har 3, makker 5". Har du færrest trumf og mindst 3, er du bordet, og svaret er hp + støttepoint; ellers er svaret hp. Generatoren springer lige mange trumf over og giver "du har færrest" og "du har flest" lige ofte; 6-2-fit er med (du har 2: kun hp) |
| 3 Må det lægges til? | valgene "kun hp", "hp + støttepoint" og "sansmodellen". Situationen `fit` kræver med den normale model 3–4 kort i makkers åbnede major (makker har 5+), så du altid er bordet med mindst 3 trumf, og "hp + støttepoint" er rigtigt |
| 4 Niveaubeslutningen | grænserne ovenfor. Som med P vælges grænsen først (25 eller 31 lige ofte), og parrets point ligger inden for ±2 af den: 23–27 eller 29–33. Storeslem er derfor aldrig det rigtige svar (som P højst 37) |
| 5 Hvad makker skal have | "Du har X point. Hvad skal makker have til udgang?" Svaret er 25 − X. Dine point er din del af parrets point: hp, plus støttepoint når du er bordet med mindst 3 trumf; X ligger mellem 10 og 24 som i dag og står i spørgsmålet. Leitner-rækkerne: 12 → 13, 14 → 11, 16 → 9, 18 → 7, 21 → 4, 24 → 1 |
| 6 Farve eller sans | facit er uændret ("Fit først": 4M med 8+ majorfit, 3NT uden majorfit og med alle fire farver stoppede). Generatoren vælger farvehænderne i den normale models udgangszone, **25 ≤ point < 31** (i stedet for 28½ ≤ P < 35); sanshænderne er som i dag (`NOTRUMP_HCP`, balancerede, alle farver stoppede) |
| 7 Spildte værdier | trækkes ikke med den normale model |
| 8 Sammenlign metoder | uændret (hp, Zar og P) |
| 9 Turneringsform | trækkes ikke med den normale model |

Opgave 7 og 9 er **kun med P-modellen i F**: med den normale model trækkes de aldrig, og der defineres ingen grænser for dem (heller ikke turneringsformens IMP-grænser). Niveau 3 er da kun opgave 4, og niveau 5 kun blandede opgaver. Opgave 8 regner som i dag med hp (23), Zar og P, uanset modelvalget.

**Nabovalg ved grænsen:** den normale model har heltal, så P's regel om ½ point gælder ikke. Præcis én værdi, den lige under grænsen, giver begge nabovalg rigtige: **24** (delkontrakt eller udgang) og **30** (udgang eller lilleslem, når højst ét nøglekort mangler). Ved 23 og derunder er kun delkontrakt rigtig, ved 25–29 kun udgang og ved 31–33 kun lilleslem (med nøglekortene i orden). Det svarer til E's lige gode grænser (24–25 ved 4M) og 50 %-punktet (30–31 ved lilleslem). Med P-modellen gælder ½-reglen fra `SPEC-haandevaluering.md` uændret.

**Facit** viser parrets point med regnestykket (fx "Syd 10 hp; Nord 17 hp; Syd er bordet, men har kun 2 trumf, så der er ingen støttepoint: 27"), chancen for kontrakten som naturlig frekvens ud fra `normal-model.json` og forbeholdet om dobbeltdummy. Over tabellens højeste værdi med mindst 50 fordelinger bruges sidste række. Ved storeslem vises ingen chance, kun "for få fordelinger til en chance" og nøglekortreglen.

**Opvarmningen og Leitner-bunken:** ankrene 25 – 31 – 35, reglen som et kort med fire valg (`normal:regel`: "Hvem tæller støttepoint?" med valgene begge hænder, kun bordet, kun bordet med mindst 3 trumf og ingen; det rigtige er det tredje), korthed 5-3-1 og de seks rækker fra opgave 5. Genvejen og stikformlen er kun med P-modellen.

### Skærmen "Hvilken model?"

En skærm i sporet (adressen `#haandevaluering/hvilken-model`), der nås fra Indstillinger og fra facit i opgave 4. Dansk og engelsk. Indhold:

1. **De to modeller kort:** sådan regnes point i hver (de to regnestykker fra facit som eksempel) og grænserne: 25 – 31 – 35 mod 28½ – 35 – 41.
2. **Tallene fra opgave E** som tabel, med kilden nævnt:

   | | hp og støttepoint | P-modellen |
   | --- | --- | --- |
   | Rigtige udgangsbeslutninger (4M) | 83,0 % ved 25 | 87,5 % ved 28½ |
   | Lilleslem: holder, når modellen melder den | 73,9 % (≥ 31) | 72,9 % (≥ 35) |
   | Lilleslem: andel af de slemmer, der holder, som modellen finder | 32,9 % | 57,1 % |
   | Storeslem over grænsen | 25 af 34 (73,5 %) | 31 af 47 (66,0 %) |

   Tallene læses fra `normal-model.json`, ikke tastes i teksten. **Alle tal i tabellen er E's rå regning på `fit_deals.csv` uden nøglekortreglen** (dataene har ingen nøglekort, og E regnede alle modeller, også P, uden den). Skærmen siger det under tabellen. Nøglekortreglen er en regneregel i appen, som ved bordet; den indgår ikke i tallene. Ved storeslem er tallene i tabellen tal over grænsen ("25 af 34"), ikke en chance.

   **Afrunding:** JSON-filen gemmer antal (rigtige, over grænsen, holder) og ikke procenter; appen regner procenterne og runder til én decimal med decimalkomma. Tallene skal give præcis de samme værdier som `resultater-normal-model.md` (83,0 %, 87,5 %, 73,9 %, 72,9 %, 32,9 %, 57,1 %, 73,5 %, 66,0 %).
3. **Hvad tallene betyder:** P giver ca. 4½ procentpoint flere rigtige udgangsbeslutninger og finder næsten dobbelt så mange lilleslemmer med samme præcision. Den normale model er lettere at regne ved bordet og er den, de fleste makkere bruger.
4. **Forbehold:** dobbeltdummy, kun majorfit, nøglekort er ikke med i dataene, og ved storeslem er der få fordelinger.
5. Knapperne til at skifte model har modellernes navne som i Indstillinger ("hp og støttepoint" og "P-modellen"; engelsk "HCP and support points" og "The P model"), den valgte markeret. Så er der ingen ny knap i bydeform, og `src/sprog/bydeform.ts` ændres ikke.

Teksterne er rådgiverens forslag; Claude Code skriver dem i tabellen "Tekster til gennemgang" under Afklaret, og Frank godkender dem før fletning.

### Data

`normal_model.py --app <sti>` (i `bridge-model/scripts/`) skriver `normal-model.json` med modellens navn, grænserne, kontroltjekket, og for `sp_bord3`: andelen, hvor 4M holder, pr. værdi (20–30) og andelen, hvor lilleslem holder, pr. værdi (28–36) med antal fordelinger, samt tallene til tabellen på skærmen "Hvilken model?" (også P's, fra samme kørsel), alle som antal. Filen har `kilde` med stien til `resultater-normal-model.md` og datoen. En kørsel uden `--app` skriver `resultater-normal-model.md` som før, byte for byte.

## Accepttest

Skrives først og skal være røde (session 1). De ligger i `src/haandevaluering/model/normalmodel.test.ts`, `src/haandevaluering/ui/modelvalg.test.tsx` og `../bridge-model/scripts/normal_model_test.py` (nye tests 11–13; de eksisterende 10 ændres ikke). Det, der kræver `py` eller `../bridge-model` (frisk kørsel og md5), ligger kun i `normal_model_test.py`, fordi GitHub Actions har ingen af dem; Vitest tjekker kun tallene i JSON-filen. Vandret scroll måles med `node scripts/tjek-bred-layout.mjs --modelvalg` i Chrome; det tjek er rødt, indtil skærmene findes (session 2), og køres i session 3.

1. **Regningen på faste hænder** (♥ trumf medmindre andet står):
   - Nord `JT64.AQT93.962.5`, Syd `Q985.K8742..QT63`: begge har 5 trumf; Syd er bordet (renonce ♦ 5 mod Nords singleton ♣ 3) og giver 14 + 5 = **19**.
   - Nord `T6.A985.K962.AT8`, Syd `842.KJT762.T53.6`: Nord er bordet (4 trumf mod 6) og tæller doubleton ♠ 1: 15 + 1 = **16**. Syds singleton ♣ tæller ikke.
   - ♠ trumf, Nord `AKJ985.K32.Q4.A2`, Syd `43.AQ654.KJ762.5`: Syd er bordet, men har kun 2 trumf, så singleton ♣ tæller ikke: 17 + 10 = **27**; niveaubeslutningen er udgang. Nords doubletons tæller ikke, fordi Nord er den lange hånd.
2. **Grænserne:** 23 → kun delkontrakt; 24 → delkontrakt og udgang rigtige; 25 og 29 → kun udgang; 30 → udgang og lilleslem rigtige, når højst ét nøglekort mangler, ellers kun udgang; 31 med to manglende nøglekort → kun udgang; 31 med højst ét manglende → kun lilleslem.
3. **Data:** i `normal_model_test.py`: `normal-model.json` er lig med en frisk kørsel af `normal_model.py --app`, og uden `--app` er `resultater-normal-model.md` uændret (md5 før og efter). I Vitest: 4M ved 25 er 62,8 % (702 fordelinger), lilleslem ved 31 er 68,0 % (147), og appens afrundede tal til skærmen er præcis de otte værdier under "Afrunding" samt 25 af 34 og 31 af 47.
4. **Lagringen:** data uden `settings.model` læses som `'normal'`; gemte svar uden `model` læses som P og ændres ikke; skift til P og tilbage bevarer niveau, XP, streak og træfsikkerhed; emner med præfikset `normal:` oprettes kun med den normale model; eksport og import bevarer feltet.
5. **Opgaverne:** med den normale model trækkes opgave 7 og 9 aldrig (1000 seeds); opgave 4 holder sig til 23–33 point; farvehænderne i opgave 6 har 25 ≤ point < 31; opgave 2 har aldrig lige mange trumf og giver "du har færrest" og "du har flest" hver 40–60 % over 1000 seeds; situationen `fit` i opgave 3 har 3–4 kort hos dig; opgave 5 har 10–24 point; Leitner-kortet `normal:regel` har fire valg med det tredje som rigtigt.
6. **P uændret:** med `model: 'p'` giver de eksisterende facit-tests og `p-model.facit.json` samme resultat som før.
7. **Skærmen "Hvilken model?"** findes på dansk og engelsk, nås fra Indstillinger og fra facit i opgave 4, viser tallene i tabellen ovenfor (læst fra JSON) med linjen om, at de er regnet uden nøglekortreglen, og har de to knapper med modellernes navne.
8. **Sprog:** fagordstesten, bydeformstesten og i18n-testene er grønne; ingen dansk tekst på den engelske skærm.
9. `npm test` er grøn, `node scripts/sprogtjek.ts` finder ingen nye ord uden for `scripts/ordliste.txt`, og `node scripts/tjek-bred-layout.mjs --modelvalg` finder ingen vandret scroll på de nye skærme ved 320, 390 og 1280 px (session 3).

## Sessioner

| Session | Model | Indhold |
| --- | --- | --- |
| 1 | Opus, high | tag og gren; accepttest 1–9 (røde); `--app` i `normal_model.py`; `normal-model.json`; den normale model i `src/haandevaluering/model/` (test 1–3 og 5–6 grønne) |
| 2 | Opus, high | lagringen, opgaverne, facit, Indstillinger og skærmen "Hvilken model?"; `SPEC-haandevaluering.md`, `docs/MODEL.md`, `CLAUDE.md` og vejledningen; "Tekster til gennemgang" |
| 3 | Sonnet, medium | hele `npm test`, sprogtjek, tjek af vandret scroll, skærmbilleder (390 og 1280 px, begge modeller, begge sprog) i `skaermbilleder\modelvalg\` |
| Afslutning | Sonnet, medium | efter Franks "godkendt": flet, push, live-tjek, arkivér specen, slet grenen, opdatér `../SYSTEM.md` |

Claude Code stopper efter hver session og skriver under Afklaret: valg, afvigelser og tokenforbruget i fire tal (nye input, skrevet til cachen, læst fra cachen og output).

## Besked til Claude Code (session 1)

> Læs `SPEC-modelvalg.md`, `CLAUDE.md`, `../CLAUDE.md`, `SPEC-haandevaluering.md` og `../bridge-model/SPEC-normal-model.md`. Tag `main` som `v52-foer-modelvalg`, og opret grenen `modelvalg`. Lav session 1: skriv accepttest 1–9 (de skal være røde), tilføj `--app` til `normal_model.py` (kør med `py -3.13`), skriv `normal-model.json`, og byg den normale model i `src/haandevaluering/model/`, til test 1–3 og 5–6 er grønne. Kør testene i forgrunden. Skriv under Afklaret, og stop.

## Afklaret

- **Rådgiverens valg (Frank kan ændre ved gennemgangen):** gemte data uden `settings.model` får den normale model, fordi den er standardvalget; niveau og træfsikkerhed er fælles for de to modeller; opgave 7 og 9 er kun med P i F; opgave 8 er uændret; nabovalget ved præcis én værdi under grænsen.
- **Version 2 (26. nov. aften):** rettet efter Franks kritiske rådgiver: opgave 6's generator med den normale models udgangszone, nabovalget præciseret, tallenes oprindelse (uden nøglekort) og afrundingen, fælles træfsikkerhed og gamle svar som P, og `--app` udtrykkeligt godkendt i afgrænsningen.
- **Version 3 (27. nov., rådgiverens svar på Claude Codes gennemlæsning):** alle syv forslag er taget med. Opgave 2 viser begge antal trumf og springer lige mange over; opgave 3's `fit` kræver 3–4 kort; opgave 4 vælger grænsen først (23–33); opgave 5's point er din del af parrets point (10–24); testene, der kræver `py`, ligger i `normal_model_test.py` (11–13), og vandret scroll måles med `tjek-bred-layout.mjs --modelvalg`; knapperne har modellernes navne, så `bydeform.ts` ikke ændres; reglen er kortet `normal:regel` med fire valg. Claude Codes gennemlæsning bekræftede alle tal og de tre hænder (19, 16 og 27).
- **Session 1 (27. nov., Claude Code, Opus 5.5, efter version 3):**
  - **Tag og gren:** `main` (`1c868e4`) er tagget `v52-foer-modelvalg`, og arbejdet ligger på grenen `modelvalg`. Specen er committet som første commit på grenen.
  - **Før ændringen:** `npm test` havde én rød test, vagten i udspilstal (accepttest 8 i SPEC-udspilstal.md), fordi `SPEC-modelvalg.md` lå som ny, usporet fil. Vagten sammenligner to tags, så snart et `v52-foer-*`-tag findes, og den blev grøn, da tagget var lavet. `normal_model_test.py` bestod 10 af 10, og md5 af `resultater-normal-model.md` var `2b3924055f4a4d78cda3d3ffdf39ff53`.
  - **Røde først:** testene blev committet røde (`e77f7e9`). `normalmodel.test.ts` (test 1–3, 5 og 6) fejlede, fordi modellen ikke fandtes; `modelvalg.test.tsx` (test 4, 7 og 8) havde 10 af 10 røde; `normal_model_test.py` havde test 11 og 13 røde (JSON-filen fandtes ikke); `node scripts/tjek-bred-layout.mjs --modelvalg` (test 9) gav 12 fejl. Test 12 (md5 uden `--app`) var grøn allerede før ændringen: den holder fast, at resultatfilen er uændret, og kan derfor ikke være rød, før noget er ændret.
  - **Efter session 1:** `normalmodel.test.ts` 21 af 21 grønne (test 1–3, 5 og 6), `normal_model_test.py` 13 af 13, og md5 af resultatfilen er den samme som før. `npm test`: tsc er grøn, 1431 tests består (179 filer), og de 10 tests i `modelvalg.test.tsx` er røde, fordi lagringen, Indstillinger, facit og skærmen kommer i session 2. Hver af de 10 fejler af den grund (ingen radioknapper, ingen `answerModel`, sessionen bruger endnu P's bunke, ingen kontrol af modelnavnet ved import, ingen skærm, intet link i facit og intet facit med støttepoint). `--modelvalg` er rødt indtil session 2 og køres i session 3.
  - **Filer:** `src/haandevaluering/model/normalmodel.ts` (ny), `generator.ts` og `training/deck.ts` (modelvalget), `content/normal-model.json` (skrevet af `normal_model.py --app`), testene, `model/pUaendret.ts` og `model/foer-modelvalg.json` (test 6) og flaget `--modelvalg` i `scripts/tjek-bred-layout.mjs`. I bridge-model: `--app` i `normal_model.py` og test 11–13 i `normal_model_test.py`. Intet andet er ændret.
- **Claude Codes valg (session 1):**
  - **JSON-filen:** `kilde` (stierne til resultatfilen, scriptet og datafilen, relativt til `Kontraktbridge`, og datoen `2026-11-26`), `model` (`sp_bord3`), `stoettepoint` (5, 3, 1 og mindst 3 trumf), `graenser` (4M 25, 3NT 25, lilleslem 31, storeslem 35), `kontroltjek`, `prVaerdi` (4M 20–30 og lilleslem 28–36 med `fordelinger` og `holder`) og `sammenligning` (rigtige udgangsbeslutninger samt over grænsen og holder ved lilleslem og storeslem for begge modeller, alt som antal). Datoen er resultatfilens, ikke kørslens, så en frisk kørsel giver den samme fil. Franks grænser står i scriptet som `APP_GRAENSER`, fordi E's `FASTE` har lilleslem 33; P's grænser kommer fra `FASTE`.
  - **Test 11** sammenligner med linjeskiftene gjort ens, fordi git på maskinen kan skrive filen med CRLF ved checkout (`core.autocrlf`). Ellers er den byte for byte.
  - **Grænsefladen:** `makeTaskFor(model, opgave, seed)`, `exercisesFor(niveau, model)`, `deckOrder(model)` og `warmupQueue(…, model)`. Uden model regner funktionerne med P, så sessionen og de eksisterende tests er uændrede, indtil session 2 læser `settings.model` (standardvalget er `STANDARD_MODEL = 'normal'`). P's opgaver har intet modelfelt, og den normale models har `model: 'normal'`, så gemte P-opgaver genskabes som før.
  - **Test 6:** `foer-modelvalg.json` er én sha256 over P's 540 opgaver (opgave 1–9 med 60 seeds hver) med facit, niveauernes øvelser, bunken med kortene og facitfilens resultater, skrevet med koden ved tagget (`pUaendret.ts`).
  - **Fælles hjælpere:** opgave 3 (`addTask`, med højst 4 kort i situationen `fit` med den normale model) og sanshænderne i opgave 6 (`isNotrumpPair`) bruges af begge modeller. P's opgaver er de samme (test 6).
  - **Opgave 8** med den normale model er P's opgave med `model: 'normal'`.
  - **Nabovalget** gælder også 34 (lilleslem og storeslem med alle fem nøglekort) efter samme regel, værdien lige under grænsen; opgave 4 når aldrig 34.
  - **Chancen** (`normalChance`): delkontrakt og udgang læser 4M-tabellen, som P's facit viser 4M-chancen ved delkontrakt; under tabellen bruges første række. Chancen gemmes uafrundet til den naturlige frekvens. Skærmens procenter regnes med heltal og rundes halve op til én decimal.
  - **`normal:regel`** er et kort med fire valg, der har valgenes numre 0–3 (`RULE_CHOICES`: begge hænder, kun bordet, kun bordet med mindst 3 trumf og ingen), så kortformatet og opvarmningen er uændrede; teksterne kommer i session 2. Korthed og mønstrene er fælles emner (`korthed:*`, `moenster:*`); den normale bunke har desuden `normal:anker:*`, `normal:regel` og `normal:makker:*`.
  - **Test 5** tjekker trækningen på modelniveau (niveauernes øvelser og 1000 seeds). At sessionen bruger modellen fra lagringen, tjekker test 4 i session 2.
  - **`modelvalg.test.tsx`** beskriver øverst den grænseflade, testene forudsætter (radioknapperne, `answerModel` i `storage.ts`, knapperne med `aria-pressed`), så filen kan oversættes nu.
  - **`--modelvalg`** kører kun det nye tjek (Indstillinger og "Hvilken model?" fra Indstillinger og fra adressen, på dansk og engelsk ved 320, 390 og 1280 px) og ingen pixelsammenligning; de eksisterende tjek er uændrede.
- **Afvigelser (session 1):** én rettelse i en test, der var skrevet i den røde fase. I accepttest 1, hånd 2, havde testen 2 støttepoint for Nord, men Nords kløver er E 10 8 (tre kort), så kun doubleton ♠ tæller, som specen siger (15 + 1 = 16). Testen er rettet til specens tal.
- **Til session 2 (bemærkninger, ikke ændret):**
  - `node scripts/tjek-bred-layout.mjs` uden flag sammenligner `heIndstillinger`, `heOpvarmning` og `håndevaluering` pixel for pixel med `v47-foer-udspil-skaerme`. Med kortet Model og den normale model som standard bliver de forskellige; session 3 kører kun `--modelvalg`.
  - I `src/app/tracks.ts` er det ikke kun kortteksten ("Håndvurdering med P-modellen"), der kun nævner P-modellen. Det gør også sporets ⓘ-tekst (`help` i `TRACK_ITEMS`, som kortet henter med `helpOf`) og gruppen Vurderings ⓘ i `GROUPS`. Afgrænsningen giver kun lov til kortteksten.
  - Eksisterende tests, der forudsætter P (fx forsidens "Stik ≈ P/3" og sessionens 3 kort i `HaandevalueringScreen.test.tsx`), skal have P sat, når standardvalget bliver den normale model.
  - `../SYSTEM.md` opdateres i Afslutningen (specens tabel), også med `normal_model.py --app`.
- **Tokenforbrug** (session 1, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit): nye input 114, skrevet til cachen 146 998, læst fra cachen 19 344 554, output 91 333. Med gennemlæsningen af version 2 er tallene 148, 570 837, 21 501 674 og 121 202.
- **Version 4 (27. nov., rådgiverens svar på session 1's to bemærkninger):** sporets ⓘ og Vurderings ⓘ i `tracks.ts` må rettes, så de nævner begge modeller; teksterne er Franks og står i "Tekster til gennemgang". `tjek-bred-layout.mjs` uden flag sammenligner Håndevaluering med `v47` med P-modellen valgt, så den sammenligning ikke bliver rød af, at den normale model er standard; de nye skærme dækkes af `--modelvalg`.
- **Session 2 (27. nov., Claude Code, Opus 5.5, efter version 4):**
  - **Først:** specens version 4 er committet (`076491a`), før noget andet blev ændret.
  - **Franks to ja undervejs (27. nov.), uden for afgrænsningen:** (1) `src/app/App.tsx`: i `screenOf` vælger delen før "/" sporet, så adressen `#haandevaluering/hvilken-model` åbner Håndevaluering, der selv viser skærmen; ingen andre ruter er ændret. (2) `src/app/status.ts`: én linje giver Håndevalueringens `settings.model` til `warmupQueue`, så forsidens emner til repetition tæller den valgte models bunke (uden feltet den normale). Uden den talte forsiden P's kort og ikke `normal:`-emnerne.
  - **Lagringen** (`storage.ts`): `settings.model?: 'normal' | 'p'` og `model?` i svarloggen. `modelOf(saved)` giver standardvalget uden feltet, og `answerModel(entry)` giver `'p'` for et svar uden feltet. Et ukendt modelnavn er ugyldigt: importen afvises, og indlæsningen giver standardvalget og gemmer en kopi som ved andre ugyldige felter. Alle nye svar får feltet, også P's (`'p'`), så statistikken kan deles op uden at gætte; gamle svar røres ikke. Skiftet i Indstillinger ændrer kun `settings.model`.
  - **Sessionen** (`training/session.ts`): `HeSession.model` læses ved starten og bruges til opvarmningens kø, lynrunden og niveaufasen. Skiftes modellen på skærmen "Hvilken model?" åbnet fra facit, gælder det fra næste session; skærmen siger det ("Det nye valg gælder fra næste session.").
  - **Facit** (`training/scoring.ts`): `facitOf` giver `NormalFacit` med `model: 'normal'` for opgave 1, 2, 4 og 5 (hp, dine point med `normalPoints`, 25 − dine point og niveaubeslutningen med `normalRightDecisions` og `normalChance`). Opgave 3, 6 og 8 har P's facit; opgave 3 har den normale models ordlyd ("Kun hp", "hp + støttepoint", "Sansmodellen"). P's facit hedder nu `PFacit` og er uændret (accepttest 6).
  - **Brugerfladen:** talpanelet har ½ og ¼ slået fra med den normale model, fordi svarene er heltal (Claude Codes valg; tasterne står der stadig, så panelet ser ens ud). Regnskabet med den normale model (`NormalRegnskab`) har hp, trumf, støttepoint (kun bordet; "–" ved den lange hånd) og point, og i opgave 4 parrets point og hvem der er bordet. Opvarmningen viser `normal:`-kortene og de fælles kort med den normale models ordlyd ("Støttepoint for en singleton?"), og `normal:regel` har de fire valg som knapper. Forsiden, Indstillinger og status har den normale models husketeknikker, plan, niveaunavne og ⓘ. Facit i opgave 4 har knappen "Hvilken model?" med begge modeller.
  - **Skærmen "Hvilken model?"** (`ui/HvilkenModel.tsx`): kortene for de to modeller med grænserne, eksemplet (accepttest 1's tredje hånd, ♠ trumf: 27 point mod P = 33, begge udgang), tabellen, linjen om nøglekortreglen, kilden (antal fordelinger og datoen fra `normal-model.json`), hvad tallene betyder, forbeholdene og knapperne med `aria-pressed`. "4½ procentpoint" regnes af tallene (87,5 − 83,0, rundet til nærmeste halve), så ingen tal er tastet i teksten. Skærmen bruger `settings-grid` som Indstillinger (to spalter fra 1000 px).
  - **Adressen:** skærmen sætter `#haandevaluering/hvilken-model` med `replaceState` og sætter `#haandevaluering` igen, når den lukkes; der kommer ingen ny post i historikken (som Indstillinger), så appens Tilbage til forsiden virker som før. Skærmen følger `popstate` og `hashchange`, så en ny adresse åbner eller lukker den. Åbnet fra facit er sessionen skjult (`hidden`) og fortsætter ved samme facit bagefter.
  - **Engelsk:** knapperne hedder "HCP and support points" og "The P model" som i specen; de nye engelske tekster skriver derfor "the P model", mens de gamle stadig skriver "P-model".
  - **`tjek-bred-layout.mjs`:** `heMedP` lægger Håndevalueringens standarddata med `model: 'p'` i localStorage, før `håndevalueringStart`, `heIndstillinger` og `heOpvarmning` (og dermed `håndevaluering`) åbnes, i begge apps. Kortet Model er nyt, så `heIndstillinger` er stadig forskellig fra v47, og forsiden har den nye korttekst; vejledningens afsnit er foldet sammen i billedet og ændres ikke. En kørsel uden flag giver derfor forskelle i `heIndstillinger` og `forside`; session 3 kører kun `--modelvalg`. Scriptet er kun syntakstjekket (`node --check`), ikke kørt.
  - **Tests, der er rettet (afgrænsningens række "Eksisterende tests"):** `training/training.test.ts`: sessionstesten får `model: 'p'` (den forventer P's bunke), og testen af opgave 4 indsnævrer facit til P's (`'model' in facit`), fordi typen nu også har den normale models facit. `ui/HaandevalueringScreen.test.tsx`: forsidetesten lægger data med `model: 'p'` i localStorage og tjekker, at et kig lader dem være uændrede (før: at intet blev skrevet).
  - **Nye tests:** `ui/modelvalg-skaerme.test.tsx` (forsiden med begge modeller, adressen gennem App, tilbage fra Indstillinger og fra adressen, sessionen efter skærmen åbnet fra facit, og forsidens emner til repetition i `status.ts`) og `model/normalmodel-md.test.ts` (tabellerne og grænserne i `docs/MODEL.md` afsnit 10 er lig med `normal-model.json`).
  - **Dokumenterne:** `SPEC-haandevaluering.md` har afsnittet Modelvalg og en linje om den normale model ved opgave 2–5, 7 og 9, ankrene og Husketeknikker. `docs/MODEL.md` har det nye afsnit 10 sidst (regnereglen, grænserne, tabellerne pr. værdi mellem markører og henvisningen til `bridge-model`); de eksisterende afsnit er uændrede. `CLAUDE.md` har kun den udvidede undtagelse. Vejledningens afsnit om Håndevaluering har et nyt første punkt om modelvalget, og indledningen nævner begge modeller. `tracks.ts`: kortteksten, sporets ⓘ og Vurderings ⓘ (teksterne står i tabellen nedenfor).
  - **Afvigelser:** ingen fra specens indhold. De to ændringer uden for afgrænsningen er Franks ja ovenfor.
  - **Afbrudt og afsluttet fra rådgiverchatten (27. nov. kl. 10):** Claude Code-sessionen stoppede kl. 7.43, før testene var kørt, og uden commit og tokenforbrug (sandsynligvis 5-timers grænsen). Rådgiveren kørte testene i en kopi af repoet i Linux-miljøet (egen `npm install`, Franks mappe og `node_modules` urørt) uden at ændre koden: `tsc --noEmit` er grøn, og `vitest run src/haandevaluering src/sprog` giver 19 filer og 149 tests bestået, heriblandt `modelvalg.test.tsx` 10 af 10 (test 4, 7 og 8), `modelvalg-skaerme.test.tsx` 7 af 7 og `normalmodel.test.ts` 21 af 21. Hele `npm test`, sprogtjekket, `--modelvalg` og skærmbillederne venter til session 3. Session 2 er ikke committet; det gør session 3 som det første. Tokenforbruget for session 2 kendes ikke.
- **Session 3 (27. nov., Claude Code, Sonnet 5.5):**
  - **Først:** session 2 er committet (`e4471c0`).
  - **`npm test`:** `tsc` er grøn, 1448 tests består, 2 springes over, og **2 er røde og venter på Franks ja**, fordi afgrænsningen ikke giver lov til at rette dem. Begge er vagter mod ældre tags, som rammes af ændringer, specen selv kræver:
    - `src/modspil/ui/forside.test.tsx` ("de andre grupper, menupunkter og kort er som i tagget", mod `v43`): Vurderings ⓘ, sporets ⓘ og kortteksten i `tracks.ts` er ændret (version 4). Forslag: de tre felter holdes uden for sammenligningen, resten sammenlignes som før.
    - `src/modspil/udspil/raadanalyse.test.ts` ("afsnit 1–7 og 8–9 er uændrede", mod `v50`): testen regner det nye afsnit 10 i `docs/MODEL.md` med til afsnit 9. Forslag: afsnit 9 slutter før "---" og "## 10.". Afprøvet uden at rette filen: så er afsnit 1–8 ens, og afsnit 9 har præcis den ene nye linje.
  - **Sprogtjek:** ét ukendt ord, `settings`, fordi klassen `settings-grid` var flyttet fra `className` til en konstant. Den står nu i `className` igen. Ingen ukendte ord.
  - **`--modelvalg`:** først 2 fejl ("Hvilken model?" på dansk ved 320 px: 19 px vandret scroll). Rækken "Rigtige udgangsbeslutninger (4M)" har fået en blød bindestreg (udgangs|beslutninger), og tabellen fylder nu præcis kortets bredde. Alt er grønt.
  - **Uden flag:** 6 skærmbilleder afviger fra `v47`, alt andet er grønt. `forside` (den nye korttekst) og `heIndstillinger` (kortet Model) er ventede. `guide` er Analyses guide: `guide-analyse.md` er ændret på `main` efter `v47`, og grenen rører den ikke. Kørslen (over 10 min) er lavet før rettelserne af radioknapperne og tabellens celler, som kun rammer kortet Model og "Hvilken model?".
  - **Fundet på skærmbillederne og rettet:** (1) radioknapperne i kortet Model fyldte det meste af bredden (appens `input { width: 100% }`), så navnene blev brudt ("P- / modellen"); (2) i tabellen blev "66,0 %" brudt mellem tallet og %, og cellerne brydes nu kun foran "ved", "at" og parentesen. Teksterne er uændrede.
  - **Skærmbilleder:** 64 i `..\skaermbilleder\modelvalg\`: forsiden, Håndevalueringens forside, Indstillinger, "Hvilken model?", opvarmningen (kortet og svaret) og facit i opgave 2 og 4 ved 390 og 1280 px, begge modeller og begge sprog. Ingen har vandret scroll.
  - **Set, men ikke ændret:** facit viser ikke hænderne, så venstre spalte er tom ved 1280 px. Sådan var det også før grenen (`v52-foer-modelvalg`).
  - **Tokenforbrug** (session 3, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit): nye input 86, skrevet til cachen 140 401, læst fra cachen 7 521 879, output 40 063.

- **Afslutning (27. nov., rådgiverchatten, Opus 5.5, efter Franks svar):**
  - **Franks ja:** de to vagttests er rettet som foreslået i session 3. `forside.test.tsx` holder Vurderings ⓘ, sporets ⓘ og kortteksten for Håndevaluering uden for sammenligningen med `v43`. `raadanalyse.test.ts` lader afsnit 9 slutte før "---" og "## 10.". Kortteksten er "Hp og støttepoint eller P-modellen" / "HCP and support points or the P model". De øvrige tekster i "Tekster til gennemgang" er godkendt.
  - **Testene** (kopi af repoet i Linux-miljøet med egen `npm install`): `tsc --noEmit` er grøn, og hele Vitest er kørt i 8 bidder (`--shard`). Alt består, også de to rettede vagttests, på nær `src/modspil/udspil/varianter.test.ts` (S1-1nt-3nt). Den starter `tools/udspil/.venv/Scripts/python.exe`, som er Windows-Python og ikke kan køre i Linux. Grenen rører ikke generatoren, og testen var grøn i session 3 på Franks pc.
  - **Godkendt af Frank 27. nov.** ("er alt grønt, er F godkendt"). Grenen er flettet ind på `main` fra rådgiverchatten. Push, live-tjek og sletning af grenen laver Frank, fordi der ikke kan pushes til GitHub herfra.
  - **Tokenforbrug:** kan ikke læses i rådgiverchatten.

### Tekster til gennemgang

De nye og ændrede tekster fra session 2, skrevet ud af appens egen kode (`texts.ts`, `tracks.ts`, vejledningen i `GuideScreen.tsx` og facit regnet på opgaver med den normale model, seed 1–3). Frank godkender dem før fletning. Tal i teksterne kommer fra `normal-model.json` (grænserne og støttepoint). Rækkerne med "Facit …" viser meldingernes linje og facits sætninger adskilt af ·.

| Sted | Dansk | Engelsk |
| --- | --- | --- |
| tracks.ts: kortets tekst | Hp og støttepoint eller P-modellen (rettet efter Franks svar 27. nov.; før "Håndvurdering med hp og støttepoint eller P-modellen") | HCP and support points or the P model |
| tracks.ts: sporets ⓘ | Et selvstændigt spor om at vurdere hånden med hp og støttepoint (standard) eller Franks P-model: hvordan hånden regnes, hvornår fordelingen må lægges til, og niveaubeslutningen ud fra parrets samlede point. Med egen daglig session, streak og XP. | A separate track about valuing your hand with HCP and support points (the default) or Frank's P model: how the hand is counted, when distribution may be added, and the level decision from the pair's total points. With its own daily session, streak and XP. |
| tracks.ts: Vurderings ⓘ | Træner vurdering af egen og makkers hånd i Håndevaluering med hp og støttepoint eller Franks P-model: hvordan hånden regnes, hvornår fordelingen må lægges til, og niveaubeslutningen ud fra parrets samlede point. | Trains evaluating your own and your partner's hand in Hand evaluation with HCP and support points or Frank's P model: how the hand is counted, when distribution may be added, and the level decision from the pair's total points. |
| Vejledningen: indledningen | Håndevaluering er et selvstændigt spor i gruppen Vurdering. Det træner at regne din hånd med hp og støttepoint eller Franks P-model og at vælge niveau ud fra parrets samlede styrke. Det har sin egen daglige session, streak og XP. | Hand evaluation is a separate track with its own group on the front page. It trains valuing your hand with HCP and support points or Frank's P model and choosing the level from the pair's total strength. It has its own daily session, streak and XP. |
| Vejledningen: nyt første punkt | Modellen vælges under Håndevaluering → Indstillinger: hp og støttepoint (standard) eller P-modellen. Med hp og støttepoint tæller begge hænder hp, og kun bordet (hånden med færrest trumf) lægger støttepoint til, når det har mindst 3 trumf: renonce 5, singleton 3 og doubleton 1. Grænserne er 25 – 31 – 35 for udgang, lilleslem og storeslem. Spildte værdier og Turneringsform er kun med P-modellen. Skærmen "Hvilken model?" viser de to modeller side om side med tallene fra Franks simuleringer. Punkterne nedenfor gælder P-modellen. | The model is chosen under Hand evaluation → Settings: HCP and support points (the default) or the P model. With HCP and support points both hands count HCP, and only dummy (the hand with fewer trumps) adds support points when it has at least 3 trumps: void 5, singleton 3 and doubleton 1. The limits are 25 – 31 – 35 for game, small slam and grand slam. Wasted values and Form of scoring are only with the P model. The screen "Which model?" shows the two models side by side with the figures from Frank’s simulations. The points below apply to the P model. |
| Indstillinger: kortet | Model | Model |
| Indstillinger: valg 1 | hp og støttepoint (standard) | HCP and support points (default) |
| Indstillinger: valg 2 og knap | P-modellen | The P model |
| Knap og overskrift | Hvilken model? | Which model? |
| ⓘ Indstillinger | Modellen, dit niveau og Håndevalueringens egen eksport og import. | The model, your level and the separate export and import of your Hand evaluation data. |
| ⓘ Model | Modellen, opgaverne regnes med. Hp og støttepoint er standard: hp for begge hænder og støttepoint for bordet. Franks P-model regner med honnørpoint, trumflængde og korthed i begge hænder og giver flere rigtige udgangsbeslutninger. Niveau, XP, streak og træfsikkerhed er fælles for de to modeller. | The model the tasks are counted with. HCP and support points is the default: HCP for both hands and support points for dummy. Frank's P model counts honour points, trump length and shortness in both hands and gives more right game decisions. Level, XP, streak and accuracy are shared by the two models. |
| Tilbage (fra home) | Tilbage til Håndevaluering | Back to Hand evaluation |
| Tilbage (fra settings) | Tilbage til Indstillinger | Back to Settings |
| Tilbage (fra session) | Tilbage til sessionen | Back to the session |
| Hvilken model?: åbnet fra en session | Det nye valg gælder fra næste session. | The new choice applies from the next session. |
| ⓘ Hvilken model? | De to modeller side om side: hvordan point regnes, grænserne og tallene fra Franks simuleringer. Knapperne vælger modellen i opgaverne; det samme valg står under Indstillinger. | The two models side by side: how points are counted, the limits and the figures from Frank's simulations. The buttons choose the model in the tasks; the same choice is under Settings. |
| Hvilken model?: indledning | Håndevaluering kan regne med to modeller. Begge vurderer parrets samlede point, når fittet er fundet, og vælger niveau efter faste grænser. | Hand evaluation can count with two models. Both value the pair's total points once the fit is found and choose the level by fixed limits. |
| Hvilken model?: hp og støttepoint | Hp for begge hænder. Bordet, hånden med færrest trumf, lægger støttepoint til, når det har mindst 3 trumf: renonce 5, singleton 3 og doubleton 1 i sidefarverne. Den lange hånd tæller kun hp, og der er ingen længdepoint. | HCP for both hands. Dummy, the hand with fewer trumps, adds support points when it has at least 3 trumps: void 5, singleton 3 and doubleton 1 in the side suits. The long hand counts only HCP, and there are no length points. |
| Hvilken model?: P-modellen | Honnørpoint (E 5, K 3, D 1½, B ½ og 10 ¼) for begge hænder, og når fittet er fundet, lægger begge trumflængde (1½ pr. trumf ud over 4) og korthed 5-3-1 i sidefarverne til. Parrets P er de to p lagt sammen. | Honour points (A 5, K 3, Q 1½, J ½ and 10 ¼) for both hands, and once the fit is found, both add trump length (1½ per trump beyond 4) and shortness 5-3-1 in the side suits. The pair's P is the two p added together. |
| Hvilken model?: grænser (hp og støttepoint) | Udgang, lilleslem og storeslem: 25 – 31 – 35. | Game, small slam and grand slam: 25 – 31 – 35. |
| Hvilken model?: eksemplet | Eksemplet: De samme to hænder med fit i ♠, regnet med hver model: | The example: The same two hands with a fit in ♠, counted with each model: |
| Hvilken model?: tabellens titel | Tallene fra Franks simuleringer | The figures from Frank's simulations |
| Hvilken model?: række game | Rigtige udgangsbeslutninger (4M) | Right game decisions (4M) |
| Hvilken model?: række slamPrecision | Lilleslem: holder, når modellen melder den | Small slam: makes when the model bids it |
| Hvilken model?: række slamCoverage | Lilleslem: andel af de slemmer, der holder, som modellen finder | Small slam: share of the making slams that the model finds |
| Hvilken model?: række grand | Storeslem over grænsen | Grand slam above the limit |
| ⓘ tabellen | Rigtige udgangsbeslutninger er de fordelinger, hvor modellen melder 4M, og 4M holder, eller ikke melder den, og 4M går ned. Ved lilleslem er første række andelen af de meldte slemmer, der holder, og anden række andelen af de slemmer, der holder, som modellen finder. | Right game decisions are the deals where the model bids 4M and 4M makes, or does not bid it and 4M fails. For small slam the first row is the share of the bid slams that make, and the second row the share of the making slams that the model finds. |
| Hvilken model?: under tabellen | Alle tal i tabellen er regnet uden nøglekortreglen: dataene har ingen nøglekort, så alle modeller, også P, er regnet uden den. I opgaverne er nøglekortreglen en regneregel, som ved bordet. Ved storeslem er tallene fordelinger over grænsen, ikke en chance. | All figures in the table are counted without the key card rule: the data has no key cards, so all models, P included, are counted without it. In the tasks the key card rule is a counting rule, as at the table. For grand slam the figures are deals above the limit, not a chance. |
| Hvilken model?: kilden | Kilde: Franks simuleringer (bridge-model, resultater-normal-model.md, 26. november 2026) med 11.168 dobbeltdummy-fordelinger med majorfit. | Source: Frank's simulations (bridge-model, resultater-normal-model.md, 26 November 2026) with 11,168 double-dummy deals with a major fit. |
| Hvilken model?: hvad tallene betyder | Hvad tallene betyder: P giver ca. 4½ procentpoint flere rigtige udgangsbeslutninger og finder næsten dobbelt så mange lilleslemmer med samme præcision. Den normale model er lettere at regne ved bordet og er den, de fleste makkere bruger. | What the figures mean: P gives about 4½ percentage points more right game decisions and finds almost twice as many small slams with the same precision. The normal model is easier to count at the table and is the one most partners use. |
| Hvilken model?: forbehold | Forbehold: Tallene er dobbeltdummy (perfekt spil med alle kort synlige), dataene har kun majorfit, nøglekortene er ikke med i dataene, og ved storeslem er der få fordelinger. | Caveats: The figures are double dummy (perfect play with all cards visible), the data has only major fits, the key cards are not in the data, and for grand slam there are few deals. |
| Niveau 1 | hp og makkers krav | HCP and what partner needs |
| Niveau 2 | støttepoint, og hvornår de må lægges til | support points, and when they may be added |
| Niveau 3 | niveaubeslutningen | the level decision |
| Niveau 4 | farve eller sans og sammenlign metoder | suit or notrump and compare methods |
| Niveau 5 | blandede opgaver | mixed tasks |
| Forsiden: dagens plan | 3 kort til opvarmning · lynrunde med hp · niveau 1 | 3 cards in the warm-up · lightning round with HCP · level 1 |
| Husketeknik 1 | Ankre: Udgang, lilleslem og storeslem ved 25 – 31 – 35 point. | Anchors: Game, small slam and grand slam at 25 – 31 – 35 points. |
| Husketeknik 2 | Kun bordet: Kun bordet tæller støttepoint, og kun med mindst 3 trumf. Bordet er hånden med færrest trumf; den lange hånd tæller kun hp. | Only dummy: Only dummy counts support points, and only with at least 3 trumps. Dummy is the hand with fewer trumps; the long hand counts only HCP. |
| Husketeknik 3 | Støttepoint 5-3-1: Renonce 5, singleton 3 og doubleton 1, kun i sidefarverne. | Support points 5-3-1: Void 5, singleton 3 and doubleton 1, only in the side suits. |
| Husketeknik 4 | To huskeregler: "Fit først" og "Sans tæller stoppere, ikke længde". | Two rules: "Fit first" and "Notrump counts stoppers, not length". |
| Husketeknik 5 | Kortfarvepoint pr. mønster: Koblingen til fordelingssporet: 4-4-3-2 giver 1, 5-4-3-1 giver 3 og 6-4-3-0 giver 5. | Shortness points per pattern: The link to the distribution track: 4-4-3-2 gives 1, 5-4-3-1 gives 3 and 6-4-3-0 gives 5. |
| ⓘ sporet | Håndevaluering træner at regne din hånd og at vælge niveau ud fra parrets point. Modellen er hp og støttepoint: hp for begge hænder, og bordet tæller støttepoint, når det har mindst 3 trumf. Under Indstillinger kan Franks P-model vælges i stedet. Niveauet stiger, når over 90 % af de seneste 20 svar er rigtige, og falder under 80 %. | Hand evaluation trains valuing your hand and choosing the level from the pair's points. The model is HCP and support points: HCP for both hands, and dummy counts support points when it has at least 3 trumps. Frank's P model can be chosen under Settings instead. Your level rises when more than 90% of your last 20 answers are right, and falls below 80%. |
| ⓘ I dag | Dagens plan: opvarmning med nøgletal og kortfarvepoint pr. mønster (de kort, Leitner-systemet har sat til i dag, og op til 3 nye), en lynrunde med hp og opgaver på dit niveau. | Today's plan: a warm-up with key numbers and shortness points per pattern (the cards the Leitner system has scheduled for today, and up to 3 new ones), a lightning round with HCP and tasks at your level. |
| ⓘ husketeknikker | Nøgletallene og huskereglerne med hp og støttepoint. Ankrene, reglen for støttepoint, korthed, kortfarvepoint pr. mønster og hvad makker skal have øves i opvarmningen. | The key numbers and rules with HCP and support points. The anchors, the rule for support points, shortness, shortness points per pattern and what partner needs are practised in the warm-up. |
| ⓘ niveau | Niveau 1: hp og hvad makker skal have. 2: støttepoint, og hvornår de må lægges til. 3: niveaubeslutningen. 4: farve eller sans og sammenlign metoder. 5: blandede opgaver. Spildte værdier og Turneringsform er kun med P-modellen. | Level 1: HCP and what partner needs. 2: support points, and when they may be added. 3: the level decision. 4: suit or notrump and compare methods. 5: mixed tasks. Wasted values and Form of scoring are only with the P model. |
| ⓘ opgave honors | Hp er E 4, K 3, D 2 og B 1. Inden for 8 s giver 10 XP, ellers 5. | HCP are A 4, K 3, Q 2 and J 1. Within 8 s gives 10 XP, otherwise 5. |
| ⓘ opgave distribution | Fittet er bekræftet. Bordet er hånden med færrest trumf; har du færrest trumf og mindst 3, er du bordet og lægger støttepoint til dine hp: renonce 5, singleton 3 og doubleton 1 i sidefarverne. Ellers er svaret dine hp. Inden for 20 s giver 10 XP. | The fit is confirmed. Dummy is the hand with fewer trumps; if you have fewer trumps and at least 3, you are dummy and add support points to your HCP: void 5, singleton 3 and doubleton 1 in the side suits. Otherwise the answer is your HCP. Within 20 s gives 10 XP. |
| ⓘ opgave add | Støttepoint må først lægges til, når fittet er bekræftet, og kun af bordet med mindst 3 trumf. Uden fit tæller kun hp, og i sans gælder sansmodellen: hp + ¼ pr. tier og stoppere i stedet for længde. | Support points may be added only once the fit is confirmed, and only by dummy with at least 3 trumps. Without a fit only HCP count, and in notrump the notrump model applies: HCP + ¼ per ten and stoppers instead of length. |
| ⓘ opgave decision | Parrets point er begge hænders hp plus bordets støttepoint. Under 25 er delkontrakt, fra 25 udgang, fra 31 lilleslem (højst ét nøglekort må mangle: de fire es og trumfkongen) og fra 35 storeslem (alle fem nøglekort). Lige under en grænse (24 og 30) er begge nabovalg rigtige. | The pair's points are both hands' HCP plus dummy's support points. Below 25 is partscore, from 25 game, from 31 small slam (at most one key card missing: the four aces and the trump king) and from 35 grand slam (all five key cards). Just below a limit (24 and 30) both neighbouring choices are right. |
| ⓘ opgave partner | Udgang kræver 25 point, så makker skal have 25 minus dine point. Dine point er dine hp, plus støttepoint, når du er bordet med mindst 3 trumf. | Game needs 25 points, so partner needs 25 minus your points. Your points are your HCP, plus support points when you are dummy with at least 3 trumps. |
| ⓘ regnskab | Regnskabet med hp og støttepoint: hp for dig og makker, antal trumf og støttepoint. Bordet er hånden med færrest trumf (ved lige mange den, der giver flest støttepoint); det tæller støttepoint i sidefarverne, når det har mindst 3 trumf. Den lange hånd tæller kun hp. Parrets point er summen. | The count with HCP and support points: HCP for you and partner, the number of trumps and support points. Dummy is the hand with fewer trumps (with equal numbers the one giving more support points); it counts support points in the side suits when it has at least 3 trumps. The long hand counts only HCP. The pair's points are the sum. |
| ⓘ facit | Facit regnes med hp og støttepoint: hp, bordets støttepoint og parrets point mod grænserne 25 – 31 – 35. Chancen er dobbeltdummy fra Franks simuleringer og vises som naturlig frekvens, fx 3 ud af 5 gange. | The answer is worked out with HCP and support points: HCP, dummy's support points and the pair's points against the limits 25 – 31 – 35. The chance is double dummy from Frank's simulations and is shown as a natural frequency, e.g. 3 times in 5. |
| ⓘ kort anker | Ankre: Ankrene for niveaubeslutningen med hp og støttepoint: udgang ved 25 point, lilleslem ved 31 og storeslem ved 35. | Anchors: The anchors of the level decision with HCP and support points: game at 25 points, small slam at 31 and grand slam at 35. |
| ⓘ kort korthed | Støttepoint 5-3-1: Støttepoint: renonce 5, singleton 3 og doubleton 1. Kun bordet tæller dem, kun med mindst 3 trumf og kun i sidefarverne. | Support points 5-3-1: Support points: void 5, singleton 3 and doubleton 1. Only dummy counts them, only with at least 3 trumps and only in the side suits. |
| ⓘ kort regel | Reglen for støttepoint: Bordet er hånden med færrest trumf. Kun bordet tæller støttepoint, og kun med mindst 3 trumf; den lange hånd tæller kun hp. | The rule for support points: Dummy is the hand with fewer trumps. Only dummy counts support points, and only with at least 3 trumps; the long hand counts only HCP. |
| ⓘ kort moenster | Kortfarvepoint pr. mønster: Kortfarvepoint pr. mønster er summen over farverne: 5 for en renonce, 3 for en singleton og 1 for en doubleton. | Shortness points per pattern: Shortness points per pattern are the sum over the suits: 5 for a void, 3 for a singleton and 1 for a doubleton. |
| ⓘ kort makker | Hvad makker skal have: Udgang kræver 25 point, så makker skal have 25 minus dine point. | What partner needs: Game needs 25 points, so partner needs 25 minus your points. |
| Opgave 1 | Hvor mange hp har du? | How many HCP do you have? |
| Opgave 2: linjen og spørgsmålet | Fit fundet i ♠: du har 3, makker 5 · Hvad er dine point nu? | Fit found in ♠: you have 3, partner 5 · What are your points now? |
| Opgave 3: valgene | Kun hp · hp + støttepoint · Sansmodellen | HCP only · HCP + support points · The notrump model |
| Opgave 5 | Du har 16 point. Hvad skal makker have til udgang? | You have 16 points. What does partner need for game? |
| Facit opgave 3 (honors) | Fittet er ikke bekræftet, så kun hp tæller. Støttepoint lægges først til, når fittet er fundet. | The fit is not confirmed, so only HCP count. Support points are added only once the fit is found. |
| Facit opgave 3 (distribution) | Makker har mindst 5 kort i farven, og du har 3–4, så fittet er bekræftet, og du er bordet med mindst 3 trumf: hp + støttepoint. | Partner has at least 5 cards in the suit and you have 3–4, so the fit is confirmed and you are dummy with at least 3 trumps: HCP + support points. |
| Regnskab | Hp · Trumf · Støttepoint · Point · Parrets point = 27 · bordet: dig | HCP · Trumps · Support points · Points · The pair's points = 27 · dummy: you |
| Kort: ankre | Grænsen for udgang: point ≥ ? · Grænsen for lilleslem: point ≥ ? · Grænsen for storeslem: point ≥ ? | The limit for game: points ≥ ? · The limit for small slam: points ≥ ? · The limit for grand slam: points ≥ ? |
| Kort: støttepoint | Støttepoint for en singleton? | Support points for a singleton? |
| Kort: reglen | Hvem tæller støttepoint? Begge hænder · Kun bordet · Kun bordet med mindst 3 trumf · Ingen | Who counts support points? Both hands · Only dummy · Only dummy with at least 3 trumps · Neither |
| Facit storeslem | Storeslem: for få fordelinger til en chance. Storeslem kræver alle fem nøglekort. | Grand slam: too few deals for a chance. Grand slam needs all five key cards. |
| Facit honors, seed 1 | 1 es (4) + 2 konger (6) + 1 knægt (1) = 11 hp. | 1 ace (4) + 2 kings (6) + 1 jack (1) = 11 HCP. |
| Facit honors, seed 2 | 2 es (8) + 1 dame (2) + 1 knægt (1) = 11 hp. | 2 aces (8) + 1 queen (2) + 1 jack (1) = 11 HCP. |
| Facit honors, seed 3 | 1 es (4) + 1 konge (3) + 3 damer (6) = 13 hp. | 1 ace (4) + 1 king (3) + 3 queens (6) = 13 HCP. |
| Facit distribution, seed 1 | Fit fundet i ♠: du har 5, makker 4 · Du har 5 trumf og makker 4, så makker er bordet, og du tæller kun hp: 12 point. | Fit found in ♠: you have 5, partner 4 · You have 5 trumps and partner 4, so partner is dummy, and you count only HCP: 12 points. |
| Facit distribution, seed 2 | Fit fundet i ♥: du har 5, makker 3 · Du har 5 trumf og makker 3, så makker er bordet, og du tæller kun hp: 10 point. | Fit found in ♥: you have 5, partner 3 · You have 5 trumps and partner 3, so partner is dummy, and you count only HCP: 10 points. |
| Facit distribution, seed 3 | Fit fundet i ♠: du har 4, makker 5 · Du har 4 trumf og makker 5, så du er bordet, men har ingen korthed i sidefarverne: 2 point. | Fit found in ♠: you have 4, partner 5 · You have 4 trumps and partner 5, so you are dummy, but you have no shortness in the side suits: 2 points. |
| Facit partner, seed 1 | Fit fundet i ♠ · 25 − 12 = 13: makker skal have 13. | Fit found in ♠ · 25 − 12 = 13: partner needs 13. |
| Facit partner, seed 2 | Fit fundet i ♥ · 25 − 11 = 14: makker skal have 14. | Fit found in ♥ · 25 − 11 = 14: partner needs 14. |
| Facit partner, seed 3 | Fit fundet i ♠ · 25 − 13 = 12: makker skal have 12. | Fit found in ♠ · 25 − 13 = 12: partner needs 12. |
| Facit decision, seed 1 | Fit fundet i ♠ · Dig 13 hp; makker 15 hp; du er bordet med 4 trumf og tæller støttepoint 3 (singleton i ♣): 31 point. Kontrakten er lilleslem. · 6♠ holder ca. 2 ud af 3 gange. · Tallene er dobbeltdummy (perfekt spil med alle kort synlige) og typisk 0,2–0,3 stik for optimistiske. | Fit found in ♠ · You 13 HCP; partner 15 HCP; you are dummy with 4 trumps and count support points 3 (singleton in ♣): 31 points. The contract is small slam. · 6♠ makes about 2 times in 3. · The figures are double dummy (perfect play with all cards visible) and typically 0.2–0.3 tricks too optimistic. |
| Facit decision, seed 2 | Fit fundet i ♠ · Dig 11 hp; makker 17 hp; du er bordet med 4 trumf og tæller støttepoint 3 (singleton i ♦): 31 point. Kontrakten er lilleslem. · 6♠ holder ca. 2 ud af 3 gange. · Tallene er dobbeltdummy (perfekt spil med alle kort synlige) og typisk 0,2–0,3 stik for optimistiske. | Fit found in ♠ · You 11 HCP; partner 17 HCP; you are dummy with 4 trumps and count support points 3 (singleton in ♦): 31 points. The contract is small slam. · 6♠ makes about 2 times in 3. · The figures are double dummy (perfect play with all cards visible) and typically 0.2–0.3 tricks too optimistic. |
| Facit decision, seed 3 | Fit fundet i ♥ · Dig 7 hp; makker 14 hp; makker er bordet med 4 trumf og tæller støttepoint 3 (singleton i ♣): 24 point. Kontrakten er delkontrakt. · 4♥ holder ca. 1 ud af 2 gange. · 24 point ligger lige under grænsen 25, så både delkontrakt og udgang er rigtige. · Tallene er dobbeltdummy (perfekt spil med alle kort synlige) og typisk 0,2–0,3 stik for optimistiske. | Fit found in ♥ · You 7 HCP; partner 14 HCP; partner is dummy with 4 trumps and counts support points 3 (singleton in ♣): 24 points. The contract is partscore. · 4♥ makes about 1 times in 2. · 24 points is just below the limit 25, so both partscore and game are right. · The figures are double dummy (perfect play with all cards visible) and typically 0.2–0.3 tricks too optimistic. |
| Hvilken model?: eksemplet, normal | Dig 10 hp; makker 17 hp; du er bordet, men har kun 2 trumf, så der er ingen støttepoint: 27 point. Kontrakten er udgang. | You 10 HCP; partner 17 HCP; you are dummy, but have only 2 trumps, so there are no support points: 27 points. The contract is game. |
| Hvilken model?: eksemplet, p | P = 10 + 23 = 33: udgang. | P = 10 + 23 = 33: game. |
