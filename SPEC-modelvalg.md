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
