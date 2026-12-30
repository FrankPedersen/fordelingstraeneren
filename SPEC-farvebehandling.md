# SPEC-farvebehandling

3. oktober 2026 · Frank

Farvebehandling bygges som et nyt, selvstændigt spor i fordelingstræneren. Den eksisterende app og dens SPEC.md forbliver uændrede. Version 3.1: version 3 med Claude Codes rettelser fra trin 1, godkendt af Frank (kendt sidning, modspillets viden, kildens fejl og antal brugbare cases). Version 3.2: startbanken er alle brugbare cases fra siderne 0–9, ikke kun de 100 hyppigste (Franks valg, 4. oktober 2026).

## Afgrænsning

Fordelingssporets adfærd, data og udseende må ikke ændres. Den eksisterende kode må kun berøres de steder, tabellen nedenfor nævner.

Før arbejdet starter:

1. Commit og tag den nuværende app som `v1-fordeling`.
2. Arbejd på grenen `farvebehandling`, og flet først ind efter godkendelse.
3. Kør alle eksisterende tests før og efter. De skal bestå uændret.

| Sted | Må ske | Må ikke ske |
| --- | --- | --- |
| Navigation | ét nyt menupunkt: Farvebehandling | ændre eksisterende menupunkter eller ruter |
| Motor (`engine/`) | bruges som bibliotek uden ændringer: Leitner, streak, XP, datoer, PRNG og kombinatorik | ændre noget i src/engine/ eller src/app/session.ts |
| Lagring | ny nøgle `farvebehandling:v1` | ændre `fordelingstraener:v1` eller dens skema |
| Daglig session | farvebehandling har sin egen daglige session (Franks valg, 4. oktober 2026) | indgå i fordelingssporets session eller erstatte 13-sudokuen |
| Designtokens | gælder de nye komponenter | ombygge eksisterende komponenter |

Farvebehandling har egen lagring, egen sessionsstyring og egen eksport/import i src/farvebehandling/. Kræver noget alligevel en ændring i eksisterende kode, skal Claude Code stoppe og spørge.

Besked til Claude Code:

> Byg farvebehandling som et nyt, selvstændigt spor efter SPEC-farvebehandling.md. Fordelingssporets adfærd, data og udseende må ikke ændres, og SPEC.md røres ikke. Kør de eksisterende tests før og efter; de skal alle bestå uændret.

## Formål og moduler

Brugeren lærer at vælge den linje i én farve, der giver størst chance for det nødvendige antal stik, og at forstå hvorfor. Sporet genbruger motor og kombinatorik fra fordelingssporet uden at ændre dem.

| Modul | Hvem vælger opgaven | Hvornår vises facit | Repetition |
| --- | --- | --- | --- |
| Træning | motoren (Leitner) | efter valg af linje og procentgæt | ja |
| Selvvalgt | brugeren: teknik, antal kort, manglende honnører, mål | efter valg af linje | logges, men ændrer ikke dagsplanen |
| Analyse | brugeren vælger en kombination | straks | nej |

- **Daglig session:** farvebehandling har sin egen 5-minutterssession. Fordelingssporets session er uændret.
- **Facitskærm:** i Træning og Selvvalgt er facitskærmen analysevinduet.
- **Gamification:** XP og combo kun i Træning. Analyse og facitskærm er neutrale.
- **Analyse i to faser:** fase 1 viser opgavebankens kombinationer med løserens forudberegnede resultater. Fase 2 lader løseren regne vilkårlige kombinationer direkte i appen.

Opgavetyper i Træning og Selvvalgt:

1. **Vælg linjen** blandt 2–4 linjer.
2. **Hvor stor er chancen?** Gæt i intervaller.
3. **Linje mod linje:** tryk på den bedste.
4. **Samme farve, nyt mål:** indgangen til sikkerhedsspil.
5. **Hvad nu?** Et kort er faldet i første runde; begrænset valg. Taget ud af Træning og Selvvalgt 25. november 2026 (SPEC-hvad-nu-ud.md, Franks valg): opgaverne starter med en uåbnet farve, så motoren vælger aldrig typen. Koden og gemte svar bliver.
6. **Find hullet:** vis sidningen, hvor en given linje taber.
7. **Spil den selv:** interaktivt, stik for stik.
8. **Med optælling:** en ny 13-sudoku fra generatoren giver kun Vests og Østs længder i de tre andre farver. Vest har så 13 minus sine kendte kort som ledige pladser, Øst tilsvarende, og chancerne regnes om. Dagens sudoku og fordelingssporets data røres ikke.
9. **Hold eller par:** to linjer til samme mål: målets bedste linje (holdkamp) og linjen med flest stik i gennemsnit (parturnering). Brugeren vælger linjen til holdkamp og linjen til parturnering. Facit viser begge linjers chance for målet og stik i gennemsnit, og hvad sikkerhedsspillet koster i stik (Franks ønske, 5. oktober 2026).

## Matematik

Alle chancer regnes i koden ved at gennemgå hver konkret sidning af de manglende kort. Intet procenttal tastes ind; kilder som SuitPlay og bridgehands.com bruges kun som facitkontrol.

**1. Én konkret sidning.** Farven mangler n kort, og Vest har k bestemte af dem.

```latex
P = \frac{\binom{U-n}{v_V-k}}{\binom{U}{v_V}}, \qquad U = v_V + v_\O
```

Her er v_V og v_Ø de ledige pladser hos Vest og Øst. Uden anden viden er v_V = v_Ø = 13. Med en optælling indsættes de kendte tal. Chancen for en samlet sidning, fx 3-2, fås ved at gange med C(n, k).

**2. En linje er en strategi.** En linje er en plan med nummererede trin og hvis/så-grene. Appen gennemregner alle 2ⁿ sidninger (typisk højst 128) og giver en fordeling over antal stik. Den bedste linje findes af løseren (se afsnittet Løser).

**3. Resultat.** For hvert mål vises P(stik ≥ mål). Bedst i parturnering er linjen med flest stik i gennemsnit.

**4. Begrænset valg.** Har en modspiller flere lige store kort, vælger han tilfældigt, så sidningen vægtes med 1/antal valg. Lægger Øst damen, står singleton dame (6,22 %) mod DB, hvor damen kun vælges halvdelen af gangene (6,78 % × ½ = 3,39 %). Knibningen vinder derfor ca. 65 %.

**5. Eksempel: ni kort uden damen.** E K B x x over for x x x x.

| Sidning | Chance pr. konkret sidning |
| --- | --- |
| 2-2 | 6,78 % |
| 3-1 | 6,22 % |
| 4-0 | 4,78 % |

At toppe farven vinder i 53,1 %, esset først og så knibning i 51,4 %. At toppe vinder på Dx hos Øst (3 × 6,78 %), knibningen på Dxx hos Vest (3 × 6,22 %).

Forudsætninger, som skal stå synligt ved hvert resultat:

- Chancerne er a priori, medmindre der er ledige pladser fra en optælling.
- Forbindelser er ubegrænsede, medmindre opgaven siger andet.
- Løseren regner med optimalt modspil (se Løser): modspillet kender alle kort og blander sine valg; spilføreren ser kun de spillede kort. Normalt modspil bruges kun til Spil den selv og til forklaringer: 2. hånd lægger det laveste kort; har den kun honnører, vælges tilfældigt blandt de ligeværdige. Spilles T eller højere, dækker 2. hånd med det billigste kort, der slår det udspillede, hvis den kan. 4. hånd vinder stikket så billigt som muligt, hvis makkers kort ikke allerede vinder, og lægger ellers det laveste; den holder aldrig tilbage. Kort er ligeværdige, når intet ikke-spillet kort ligger imellem dem. "Drilsk modspil" med falske kort er et senere niveau.
- Data angiver alle små kort præcist; visningen må samle ligeværdige små kort som x. Står der x i en kilde, er spilførerens x'er de laveste kort (2, 3, 4 …), så modparten har de højere små kort.

## Hyppighed og udvælgelse

Kombinationerne trænes i rækkefølge efter, hvor tit de opstår ved bordet. Startbanken er alle brugbare kombinationer på bridgehands.com's sider 0–9 (side N: modparten har N honnørpoint i farven), rangordnet efter hyppighed på tværs af siderne. Første levering var siden "damen mangler" (modparten har 2 hp).

**Definition.** Hyppighed er chancen pr. spil for, at du og makker har kombinationen i en af de fire farver, uanset om kortene sidder i hånden eller på bordet.

```latex
P = \frac{\binom{39}{13-a}\binom{26+a}{13-b}}{\binom{52}{13}\binom{39}{13}} \cdot w \cdot 4 \cdot s
```

- a og b er antal kort i hånden og på bordet, og w er antal måder at vælge x'erne på. 4 er farverne, og s = 2, når hånd og bord er forskellige, ellers 1.
- x er et vilkårligt kort under det laveste navngivne kort. Højere kort, der ikke er nævnt, sidder hos modparten.
- Der regnes med heltal (BigInt), og der divideres til sidst.

**Visning.** Hyppigheden vises som naturlig frekvens i analysevinduet og på facitskærmen, fx "ca. hver 5. klubaften" eller "ca. 3 gange pr. klubaften". En klubaften er 25 spil.

**Sprog og hjælp** (Franks ønske, 5. oktober 2026). Farvebehandling følger appens sprog (SPEC.md): al ordlyd står på dansk og engelsk i `ui/texts.ts`, teknikkerne har engelsk navn, huskeregel og billede i `techniques.json`, og løserens linjer, der står på dansk i data, oversættes skabelon for skabelon i appen (`lineText.ts`). Et ⓘ ved fanerne, Trænings knapper, hver opgavetype, facit, analysens afsnit, Selvvalgt, Spil den selv og undersiderne forklarer elementet.

**Klubaften.** Trænings forside har en knap til klubaftenen som i fordelingstræneren (Franks ønske, 4. oktober 2026):

- Bankens 100 hyppigste kombinationer står som 10 × 10 felter i rangorden med rangnummeret.
- Et tryk på et felt viser kombinationen, hyppigheden, fx "ca. hver 2. klubaften (1 ud af 40 spil)", og teknikken med en knap, der åbner kombinationen i Analyse.
- En knap pr. teknik viser, hvor mange af de 100 der har teknikken, fx "Sikkerhedsspil × 41", og fremhæver deres felter. Knapperne står efter antal.
- En linje viser antal kombinationer pr. antal kort i farven.
- Nederst står de 100 med hyppighed pr. klubaften og en søjle i forhold til den hyppigste. Listen følger den valgte teknik, og et tryk åbner kombinationen i Analyse.

**Situation frem for kombination.** Hver enkelt kombination er sjælden, men situationen bag er almindelig. Appen viser begge tal. Eksempel, es og konge men ikke damen:

| Kort i farven | Pr. spil | Pr. klubaften |
| --- | --- | --- |
| 7 | 14,0 % | 3,5 gange |
| 8 | 10,6 % | 2,6 gange |
| 9 | 4,9 % | 1,2 gange |

**Udvælgelse.**

1. Hver case på bridgehands-siderne 0–9 får sin hyppighed beregnet.
2. Cases med fejl i kilden (forkert kortantal, uklare "…", dubletter) sorteres fra; usikre cases markeres.
3. Alle brugbare cases udgør startbanken, og nye emner introduceres i hyppighedsorden på tværs af siderne.

**Første levering: damen mangler.** Siden har 100 cases, hvoraf 85 er brugbare. Beregningen ligger i `src/farvebehandling/content/damen-mangler-hyppighed.csv`. De 10 hyppigste dækker 59 % af sidens samlede hyppighed, de 30 hyppigste 83 %. Sorteret fra er cases med "…", kortantal, der ikke passer med fordelingen, forskelligt antal mål og procenter samt dubletter.

| Rang | Case | Hånd / bordet | Kort | Ca. én gang pr. |
| --- | --- | --- | --- | --- |
| 1 | 40 | E K x x / B x x | 7 | 134 spil |
| 2 | 44 | E B x x / K x x | 7 | 134 spil |
| 3 | 13 | E K x / B x x | 6 | 201 spil |
| 4 | 33 | E K B x / x x x | 7 | 201 spil |
| 5 | 48 | B x x x / E K x | 7 | 201 spil |
| 6 | 28 | E B x x x / K x | 7 | 246 spil |
| 7 | 34 | E K T x / x x x | 7 | 362 spil |
| 8 | 20 | E K B x x x / x | 7 | 368 spil |
| 9 | 90 | B x x x x / E K x x | 9 | 413 spil |
| 10 | 46 | B T x x / E K x | 7 | 603 spil |

## Løser

Løseren finder selv den bedste linje for en kombination og et mål. Den er kernen i farvebehandling og bygges først; linjer skrives ikke længere i hånden.

Opgaven er et spil under usikkerhed: spilføreren må kun beslutte ud fra de kort, han har set, ikke ud fra den faktiske sidning. Dobbeltdummy må derfor ikke bruges, fordi den vælger den heldige spillemåde i hver sidning.

**Metode**

1. **Tilstand:** kortene i Nord og Syd, de kort modparten har vist, hvem der spiller ud, og vundne stik.
2. **Sidninger:** alle 2ⁿ fordelinger af de n manglende kort med a priori-vægte, eller med ledige pladser fra en optælling.
3. **Modspil: optimalt.** Modspillerne vælger og blander deres kort, så spilførerens chance bliver mindst mulig. En fast regelmodel må ikke bruges, fordi løseren så lærer at udnytte faste vaner; fx giver E T 8 x / K B 9 x ellers 100 % i stedet for ca. 53 %.
4. **Søgning:** spilføreren maksimerer og modspillerne minimerer. Spilføreren beslutter kun ud fra de kort, han har set; modspillet kender alle kort. Det er et tospersonersspil med skjult information, der løses eksakt i Node, fx med lineær programmering i sekvensform eller CFR. Begrænset valg følger automatisk af modspillernes blandede valg.
5. **Beskæring:** ligeværdige kort behandles som ét, og mellemresultater gemmes pr. tilstand.
6. **Mål:** for hvert mål maksimeres P(stik ≥ mål). Desuden findes linjen med flest stik i gennemsnit (parturnering). Linjer inden for 0,5 procentpoint af den bedste vises alle. Til Hold eller par: når parturneringens linje når målet mere end 0,5 procentpoint sjældnere end målets bedste linje, regnes målets bedste linje også som parturnering (dens trin, derefter flest stik). Målet kommer med, når linjen stadig når målet lige så tit (inden for 0,5 procentpoint) og giver mindst 0,005 stik færre i gennemsnit.
7. **Kapacitet:** løseren skal klare op til 8 manglende kort.
8. **Forbindelser:** banken er og bliver regnet med ubegrænsede forbindelser. Med en situation kan løseren regne med begrænsede forbindelser (SPEC-forbindelser.md; leverancetrin 1 er model og spil, trin 2 panelet i Analyse og trin 3 linjerne, egne linjer og Spil den selv).
   - Situationen har indgange til Nord og Syd i de andre farver (0–5 eller ubegrænset) og hånden, der er inde (standard Syd).
   - Et udspil fra hånden, der er inde, er gratis; fra den anden hånd bruger det en indgang til den. Udspil kan kun komme fra en hånd, der kan nås.
   - Vinder spilføreren stikket, er hånden med det vindende kort inde. Vinder modspillet, er ingen hånd inde, og næste udspil bruger en indgang.
   - En hånd med mindst lige så mange indgange, som den har kort, er ubegrænset. Er begge hænder ubegrænsede, er spillet og svaret præcis som uden forbindelser. Genvejen "modparten har ingen højere kort" gælder kun uden begrænsning.
9. **Situation** (SPEC-analyse-situation.md): Analyse kan regne en kombination med en situation.
   - Kendte kort i andre farver giver ledige pladser.
   - En grænse for honnørpoint i farven giver vægt 0 til sidninger, hvor en modspiller har for mange.
   - Binder en grænse, deles hullerne efter honnørpoint, så vægtene er eksakte.
   - Chancerne er betingede af situationen. Bankens tal er og bliver a priori.

**Resultat.** Løseren giver et strategitræ. Det gemmes i linjeformatet fra afsnittet Opgavebank og oversættes til dansk med faste sætningsskabeloner: en kort hovedlinje, fx "Esset slås, derefter knibning mod damen", og grene, hvor de er nødvendige, fx "Lægger Øst en honnør, …". Frank godkender teksterne for startbanken.

**Alternative linjer.** Opgavetype 1 og 3 skal have 2–4 linjer at vælge imellem. Alternativerne er løserens bedste linje for hvert andet første udspil, højst tre, som hver ligger mere end 0,5 procentpoint under den bedste. For B432 / ET65 og 3 stik er det fx "esset først" og "B'en fra bordet" ved siden af "lille mod T'en"; tallene fastlægges af løseren.

**Drift.** Et Node-script, `scripts/solve.ts`, forudberegner alle kombinationer i banken til `src/farvebehandling/content/solutions.json`, så telefonen ikke selv skal regne i fase 1. I fase 2 regner løseren i browseren på forespørgsel: kombinationer uden for banken og egne linjer (se Afklaret). "Normalt modspil" bruges kun til Spil den selv og til forklaringer.

**Validering.** Løseren regner alle brugbare cases fra bridgehands.com's side "damen mangler", som Claude Code læser direkte. Rapporten viser pr. case og mål løserens og kildens procent, beregnet med begge fortolkninger af x: spilførerens x'er som de laveste kort og x som uden betydning. Afvigelser over 0,5 procentpoint gennemgås, fordi kilden kun har hele procenter. Kendte fejl i kilden: kortantallet passer ikke med fordelingen i case 5, 6, 14, 15 og 85; case 30 og 41 har ét mål, men to procenter; case 74–78 og 92 har "…"; case 42 og 53 er dubletter af 40 og 52. Case 13 (E K x / B x x, 3 stik, 10 %) er rigtig: spiller man mod knægten, lægger Øst damen.

**Fejl i kilden** (Franks ønske, 5. oktober 2026). Hver afvigelse over 0,5 procentpoint får en årsag i valideringsrapporten:

- passer med fortolkningen "høj";
- lille afvigelse (højst 1,5 procentpoint fra den nærmeste fortolkning);
- kilden modsiger sig selv (et højere mål har en større procent end et lavere);
- samme mål og procenter som en anden case på siden, der passer (kopieret);
- målet er sikkert eller umuligt med begge fortolkninger;
- ellers passer kilden ikke med nogen fortolkning.

Et mål fjernes fra appen, når kildens procent afviger mere end 1,5 procentpoint med begge fortolkninger (og ikke passer med "høj"), og alle linjer giver det samme, så opgaven ingen beslutning har. Så er målet næppe det, kilden mente; fx K D 10 9 / x, hvor kilden giver 2 stik 11 %, men 2 stik er sikre. En case uden mål tilbage sorteres fra. Det giver 14 fjernede mål og 3 cases færre: banken har 657 kombinationer. Listen står i `content/kildefejl.json`; de øvrige afvigende mål bliver, og appen bruger løserens tal.

## Opgavebank og linjeformat

Opgavebanken ligger i `src/farvebehandling/content/suit-combinations.json` og teknikkerne i `src/farvebehandling/content/techniques.json`. Alle kort står præcist i data, fx E K B 3 2 / 7 6 5 4; visningen samler ligeværdige små kort som x. Internt bruges A K Q J T, i visningen E K D B 10. Tieren vises som "10" i hele appen, som fordelingssporet allerede gør; "T" bruges kun i data og spec.

```ts
type Combination = {
  id: string;                  // "J432-AT65"
  technique: string;           // id fra techniques.json
  north: string;               // bordet, alle kort: "J432"
  south: string;               // hånden, alle kort: "AT65"
  goals: number[];             // [3, 2]
  entries: "unlimited" | { north: number; south: number };
  lines: Line[];
  source?: { name: string; values: Record<string, number> }; // kildens % pr. mål
  verified: boolean;
};
type Line = { id: string; text: string; steps: Step[] };
type Step = {
  leadFrom: "N" | "S";
  card: string;                // konkret kort, "low" eller "high"
  third?: { ifSecondPlays: "low" | string; play: string; else: string };
  thirdIf?: { if: { fallen?: string[]; showsOut?: "V" | "Ø" }; third: { ifSecondPlays: "low" | string; play: string; else: string } }[];
  branches?: { if: { fallen?: string[]; showsOut?: "V" | "Ø" }; goto: number }[];
};
```

Semantik:

- **`low` og `high`:** det laveste eller højeste kort i den hånd, der spiller.
- **3. hånd uden `third`:** lægger det laveste kort.
- **`ifSecondPlays: "low"`:** sand, når 2. hånd lægger et kort under B. Kan 2. hånd ikke bekende, er betingelsen ikke opfyldt. `else` gælder enhver honnør fra 2. hånd, også en under udspillet (fx damen fra Øst under bordets konge).
- **3. hånds kort pr. gren (`thirdIf`, SPEC-esset-slaas.md):** den første regel, hvis betingelse holder for de kort, der er faldet i de tidligere stik, gælder i stedet for `third`. Løseren skriver betingelsen med de enkeltkort, modspillet har lagt (kort, der er alene i deres hul), så den læses ens i løseren og i Spil den selv. Eksempel, B 3 2 / E K 5 4: `{ leadFrom: "S", card: "low", third: { ifSecondPlays: "low", play: "J", else: "low" }, thirdIf: [{ if: { fallen: ["Q"] }, third: { ifSecondPlays: "low", play: "low", else: "low" } }] }` er lille mod knægten, men lille fra begge hænder, hvis damen er faldet. Gamle linjer uden feltet læses og spilles uændret, og Linjeeditoren viser feltet, men skriver det ikke.
- **Grene:** `goto` peger altid på et andet trin end det næste.
- **Umulige trin:** et trin, der kræver et kort, som allerede er spillet, er en fejl i opgaven. Valideringen afviser den.
- **Efter sidste trin:** løseren spiller resten optimalt ud fra de kort, der er set. En linje behøver derfor kun at beskrive de første, afgørende runder.
- **Kendt sidning:** kan en modspiller ikke bekende, er sidningen kendt, og linjen slutter med det samme; løseren spiller resten optimalt. Uden reglen giver linje B i B432 / ET65 kun 89,6 % for 2 stik.

Eksemplet B432 / ET65 har to linjer:

- **Linje A:** lille fra bordet mod T'en, derefter esset.
- **Linje B:** esset, derefter lille fra bordet mod T'en.

Linjerne genereres af løseren og gemmes i formatet ovenfor. Håndskrevne linjer bruges kun til brugerens egne tilføjelser og til at sammenligne en bestemt linje med løserens. Accepttesten låser tallene for eksemplet: A 37,3 % og 94,3 %, B 6,8 % og 100 % for 3 og 2 stik.

Startbank: alle brugbare kombinationer på bridgehands.com's sider 0–9 (se Hyppighed og udvælgelse). Kildens procent pr. mål står i `source`. En test sætter `verified: true`, når appens tal stemmer med kilden inden for 0,5 procentpoint (kilden har kun hele procenter); afviger de, gennemgås kombinationen, fordi fejlen også kan ligge i kilden. Analyse fase 1 viser kun kombinationer fra banken; brugeren kan tilføje egne linjer i samme format.

## Session, scoring og progression

Ét emne i Leitner-systemet er en kombination × et mål. Motoren vælger opgavetypen.

5-minutterssessionen:

1. **Repetition, 60 s:** forfaldne emner.
2. **Niveau, 150 s:** 2–3 opgaver på det aktuelle niveau.
3. **Lynrunde, 60 s:** linje mod linje.
4. **Status, 30 s:** streak, XP og hvad der kommer igen i morgen.

| Linje | Gæt | Resultat | XP | Leitner |
| --- | --- | --- | --- | --- |
| rigtig | rigtigt interval | rigtigt | 10 | én kasse op, hvis svaret er hurtigt |
| rigtig | forkert interval | halvt | 5 | bliver stående |
| forkert | – | forkert | 0 | kasse 1 |

- **Rigtig linje:** den bedste linje eller enhver linje inden for 0,5 procentpoint af den.
- **Hurtigt:** under 20 s for hele opgaven.
- **Gætteintervaller:** 0–<25, 25–<50, 50–<75 og 75–100 %. Grænsen hører til intervallet over: 25,0 → 25–50, 50,0 → 50–75, 75,0 → 75–100.
- **Nye emner:** højst så mange nye kombinationer pr. dag, som indstillingen "Nye kombinationer om dagen" under Farvebehandlings indstillinger (tandhjulet) siger (1–10, standard 2).
- **Variation i starten** (Franks valg, 28. oktober 2026): er der introduceret færre end 4 kombinationer i alt, introducerer niveauet den næste samme dag, når dagens nye er øvet i alle mål, i stedet for at gentage dem. Den første session får derfor op til 4 kombinationer, og en ny session samme dag fortsætter, til der er 4. Derefter gælder den daglige grænse, og de ekstra tæller ikke med i den næste dags.
- **Oplåsning:** i hyppighedsorden, så de kombinationer, der opstår oftest ved bordet, kommer først, uanset teknik. En tekniks rum i paladset åbner, når dens første kombination dukker op.
- **Streak og XP** er adskilt fra fordelingssporet. En dag med kun farvebehandling holder ikke fordelingssporets streak i live. Det er et bevidst valg.
- **Selvvalgt:** hvert filtervalg viser antallet af kombinationer, og valg med 0 er grået ud. Et filter kan derfor aldrig ramme ingenting.
- **Hold eller par:** svaret er rigtigt, når begge valg er rigtige, ellers forkert. Samme linje begge steder er forkert, for pointen er, at turneringsformen afgør linjen.
- **Statistik** (Franks ønske, 5. oktober 2026): Trænings forside har en knap til statistikken. Den viser træfsikkerheden pr. teknik og pr. opgavetype, alle svar og de seneste 30 dage, svageste først. Svar i Træning (repetition og niveau, ikke lynrunden) og Selvvalgt tæller med, og et halvt rigtigt svar tæller som et halvt. Det svageste punkt er tekniken med lavest træfsikkerhed blandt dem med mindst 5 svar og under 100 %. Statistikken og Selvvalgt foreslår at øve det, og et tryk åbner Selvvalgt med tekniken valgt.

## Data og lagring

Al farvebehandlingens tilstand ligger i ét JSON-objekt under nøglen `farvebehandling:v1`. `fordelingstraener:v1` læses og skrives ikke.

- **Indhold:** version, indstillinger, emner (kasse, forfaldsdato, støtteniveau og de seneste 20 svar), XP, streak, sessioner, palads (rum, stationer, egne billeder og huskeregler) og egne linjer. Valgfrie felter: Træningens svar til statistikken (de seneste 2000, samme form som Selvvalgts log) og dagen for den seneste eksport.
- **Skema:** Claude Code skriver det som en TypeScript-type i samme stil som fordelingssporets `Saved`. Typen godkendes, før brugerfladen bygges.
- **Eksport og import:** eksport og import er fælles for sitets trænere på siden Dine data (SPEC.md, "Indstillinger og Dine data"). Ældre filer med kun farvebehandlings data kan stadig importeres.
- **Versioner:** ved en ny skemaversion migreres data, og ukendte felter bevares.
- **Fast lagring** (Franks ønske, 5. oktober 2026): første gang brugeren gemmer noget, beder appen browseren om fast lagring (`navigator.storage.persist()`), så dataene ikke ryddes, fx når telefonen mangler plads. Det gælder hele appen, også fordelingssporets data, men ændrer ikke dem. "Dine data" viser, om lagringen er fast, og hvornår der sidst blev eksporteret.
- **Nye kombinationer om dagen** (Franks valg, 28. oktober 2026): Farvebehandlings indstillinger har − og + fra 1 til 10, standard 2. Den gemmes i `settings.newPerDay`, som skemaet allerede har; indlæsningen godtager stadig 0–10, så gemte data ikke bliver ugyldige.
- **Påmindelse om eksport:** er den seneste eksport, eller den første session eller det første svar i Selvvalgt, mindst 30 dage gammel, viser Trænings forside en påmindelse med en knap, der eksporterer.

## Huskepalads og huskeregler

Farvebehandling har sit eget palads, adskilt fra fordelingssporets. Hvert rum er en teknik, og stationerne i rummet er teknikkens kombinationer. Ordet "teknik" bruges om farvebehandlingens grupper; "familie" er forbeholdt mønsterfamilierne 4, 5, 6 og 7+.

`techniques.json` angiver for hver teknik: id, navn, rækkefølge, huskeregel og standardbillede. Brugeren kan erstatte både billede og huskeregel.

Godkendt. Standardbillederne er udgangspunktet, og brugeren kan erstatte dem:

| Teknik | Huskeregel | Standardbillede |
| --- | --- | --- |
| Enkelt knibning | Spil mod honnøren, ikke fra den. | Indbrudstyven, der lister ind bag vagten |
| Toppe eller knibning | Med 8 kort tages knibningen, med 9 toppes farven. | Vægten: 8 vipper mod knibningen, 9 mod at toppe farven |
| Spil mod honnør | Spil mod det kort, du vil gøre til stik. | Stigen op mod honnøren |
| Dobbelt knibning | Den første knibning går mod det laveste hul. | To låger, hvor den nederste åbnes først |
| Sikkerhedsspil | Sikr målet, ikke maksimum. | Sikkerhedsselen |
| Begrænset valg | Lagde de en honnør, havde de nok ikke valget – så tages knibningen. | Gæsten, der kun havde én stol at vælge |

## Layout og brugerflade

Alle skærme følger én læseretning: problem → linjer → forskel → detaljer. Wireframes og regler nedenfor er det godkendte designgrundlag, og brugerfladen bygges efter dem. Designet kan ændres senere i Claude Design (se næste afsnit).

**Analysevindue (desktop) og facitskærm**

```text
┌──────────────────────────────────────────────────────────┐
│ Fordelingstræneren Træning · Selvvalgt · [Analyse]        │
├──────────────────────────────────────────────────────────┤
│ PROBLEMET                                                │
│        ♠ B 4 3 2   (bordet)                              │
│   Vest  ?         ↓ pil mod 10       Øst  ?              │
│        ♠ E 10 6 5  (dig)        Mål: [3 stik] [2 stik]    │
├──────────────────────────────────────────────────────────┤
│ LINJERNE                                                 │
│ ┌ Linje A – 37,3 % ✓ bedst ──┐ ┌ Linje B – 6,8 % ────────┐ │
│ │ 1. Lille mod 10 (knibning) │ │ 1. Esset slås          │ │
│ │ 2. Esset slås             │ │ 2. Lille mod 10        │ │
│ └───────────────────────────┘ └────────────────────────┘ │
│ a priori · ubegrænsede forbindelser · optimalt modspil    │
├──────────────────────────────────────────────────────────┤
│ FORSKELLEN – sandsynlighedsbånd                          │
│ A ████▓▓░░████░░▓▓████░░  (samme rækkefølge for A og B)  │
│ B ████░░░░░░░░░░▓▓░░░░░░                                 │
│ Linjerne er uenige i 3 sidninger: Kxx–Dx, Dxx–Kx, xx–KDx. │
│ [Gruppér: fordeling | honnører]      [Vis alle sidninger] │
├──────────────────────────────────────────────────────────┤
│ HUSKEREGEL · billede fra paladset · [Spil den selv ▶]    │
└──────────────────────────────────────────────────────────┘
```

**Træning (mobil, 390 px)**

```text
 1 · OPGAVE            2 · FACIT               3 · HVORFOR
┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐
│   ♠ B 4 3 2      │ │ Du valgte A ✓    │ │ Huskeregel       │
│ V ?   ↓   Ø ?    │ │ Bedst: A 37,3 %  │ │ "Udspillet går   │
│   ♠ E 10 6 5     │ │ Dit gæt: 25–50 ✓ │ │  mod honnøren …" │
│ Mål: 3 stik      │ │ A ███▓░░██░░     │ │ [billede: rum 2] │
│ Vælg linje:      │ │ B ██░░░░░░░░     │ │                  │
│ (A) (B) (C)      │ │ Uenige i 3 sidn. │ │ [Vis alle        │
│ Chance:          │ │ [Spil den selv]  │ │  sidninger]      │
│ <25 25–50 50–75  │ │                  │ │                  │
│ [Svar]           │ │ [Hvorfor →]      │ │ [Næste opgave]   │
└──────────────────┘ └──────────────────┘ └──────────────────┘
```

Regler for brugerfladen:

- **Bridgebordet:** klassisk diagram som på det godkendte artboard "Analysevindue v2" (SPEC-tema.md): Nord (bordet) øverst og Syd (dig) nederst, skrevet som i systemnotatet ("♠ B432" over "♠ E1065") med E K D B 10, Vest og Øst ved siderne og i midten et kompas i `table` med N, V, Ø, S og de manglende kort i `table-text`. ♥ og ♦ i appens eksisterende røde farvetoken, i både lys og mørk tilstand. En pil foran billedteksten viser spilleretningen i det aktuelle trin.
- **Linjer:** kort med nummererede trin og hvis/så-grene. Den bedste linje markeres først efter svaret: kant i `ok`, flade `ok-bg`, mærket "✓ Bedste linje" og procenten i `ok`. Under trinene står gennemsnittet: "Flest stik i gennemsnit: 2,32 stik" med ⓘ, regnet ud fra linjens stik pr. sidning (SPEC-analysevindue-layout.md).
- **Sandsynlighedsbånd:** én vandret søjle pr. linje på 100 %, delt i sidninger efter deres chance. Felterne står i samme rækkefølge for alle linjer, og et tryk åbner sidningen.
- **Detaljer:** sidningerne står i en tabel med Vest, Øst, chancen, én kolonne pr. linje (✓ eller ✕ og antal stik) og mærket "afgør" (ⓘ: "Linjerne giver forskelligt resultat i denne sidning."). De afgørende sidninger står først og er markeret, og ved mærket over tabellen står deres samlede antal og chance, fx "4 sidninger · 25,00 %". "Vis alle sidninger" folder resten ud, grupperet efter fordeling eller honnørplacering som mellemoverskrifter med gruppens samlede chance og antal sidninger, fx "2–2 · 40,70 % · 6 sidninger" eller "K · 50,00 % · 8 sidninger". Knappen i rækkens første celle vælger sidningen. På en smal skærm ruller tabellen vandret i sin boks.
- **Notationen** (SPEC-notation-sidninger.md): en række samler de sidninger, der kun adskiller sig i små kort (x). Samler den flere, står antallet i Øst-cellen ("x x (3)") og chancen for hver af dem under den samlede chance ("3 × 6,78 %"); ⓘ ved Chance forklarer det. Den korte form har antallet i parentes, fx "Kx–xx(3)", og sætningen under båndet tæller sidningerne: "Linjerne er uenige i 6 sidninger: Kx–xx(3), x–Kxx(3)." I den korte form hedder en renonce "renonce" og på engelsk "void", fx "Kxxx–void".
- **Nås / nås ikke:** `fb-hit` (lys blå) med fuld kant i `fb-hit-line` og ✓, og `fb-miss` (lys orange) med stiplet kant i `fb-miss-line` og ✕, også til mærket "afgør" (SPEC-tema.md). Farven står aldrig alene uden symbol; i båndets felter under 5 % er der ikke plads til tegnet, så det står der kun for skærmlæsere, og kanten viser forskellen. Farverne bruges kun i farvebehandling.
- **Øvrige farver:** sandsynlighedsbjælker er neutralt grå. Primærknapper og valgte elementer bruger appens `accent` og `accent-soft` (SPEC-tema.md); der indføres ingen ny brandfarve.
- **Mørk tilstand:** alle farver har både lyse og mørke tokens og følger telefonens indstilling som resten af appen.
- **Skrift:** systemskrift som resten af appen. Ingen eksterne skrifter, fordi appen er en offline-PWA.
- **Bredde:** Træning og Selvvalgt ligger i appens 480 px-kolonne. Kun Analyse må gå bredere, op til 1280 px.
- **De 10 hyppigste** (docs/specs/SPEC-de-10-hyppigste.md): Trænings forside har en boks, der fører ind i et læringsunivers for sig (`#farvebehandling/hyppigste`) uden faner, streak og XP. Fra 1000 px står den til højre for det øvrige, og ellers lige efter I dag. Fremgangen står i det valgfrie felt `univers`.
- **Fanerne:** Træning, Selvvalgt og Analyse står i én samlet bjælke i `surface-2`; den aktive fane har `accent-soft` og kant i `accent` (SPEC-analysevindue-layout.md).
- **Navn:** appen hedder Fordelingstræneren.
- **Input:** kortvælger med tryk på kort i stedet for tekstfelt.
- **Afspilning:** en selvstændig tilstand. Den aktuelle sidning lyser op i båndet.
- **Situationen** (SPEC-analyse-situation.md): Analyse har panelet Situationen under Problemet med kendte kort i andre farver og maks. hp i farven hos Vest og Øst.
  - Med en situation regner løseren i appen med ventevisning, forløbet tid og Stop.
  - Chancerne er betingede, og udelukkede sidninger står ikke i båndet og tabellen.
  - Spil den selv giver kortene efter situationen.
  - Blokken Forbindelser (SPEC-forbindelser.md) har indgange til Nord og Syd (0–5, "ubegrænset" over 5) og feltet Inde (Nord eller Syd, standard Syd), der kun vises, når en hånd har begrænsede indgange. Chips under bordet, fx "Syd inde · Syd 2 indgange" og "Nord 0 indgange", og forudsætningslinjen, fx "a priori · Syd inde, Nord ubegrænset og Syd 2 indgange · optimalt modspil". Har begge hænder mindst lige så mange indgange, som de har kort, bruges bankens tal.
  - Med begrænsede forbindelser begynder et udspil, der bruger en indgang, med "Hånden (Bordet) nås med en sideindgang, og der spilles …" (engelsk "Hand (Dummy) is reached with a side entry, and … is led"); trinene står i beskrivende form (SPEC-sprog-kipning-toppe). En egen linje, der spiller ud fra en hånd, som ikke kan nås, afvises med trinnets nummer. Spil den selv åbnet fra Analyse grår udspil fra en hånd uden indgang ud, tæller indgangene ned og viser fx "Nord inde · Syd 0 indgange".
- **Valg af linjer** (SPEC-analyse-situation.md): under linjerne viser "Vis alle udspil" alle første udspil i løserens resultat. Med "Sammenlign" på præcis to linjer viser båndet og tabellen kun dem, og over tabellen står, hvor tit hver vinder alene (antallet er de konkrete sidninger, SPEC-notation-sidninger.md).
- **Analyse som modul** (SPEC-analyse-modul.md): adressen `#analyse` og kortet "Analyse" i forsidens gruppe Spilføring (efter Farvebehandling, uden streak og uden plads i I dag) åbner Analyse alene med overskriften "Farvebehandling – Analyse" og uden fanerne Træning og Selvvalgt. Det er samme skærm, bank og lagring som fanen Analyse, som er uændret. Knappen Guide står til højre i sidens titellinje, i modulet og i fanen Analyse, og viser guiden til analysen på appens sprog med indholdsfortegnelse og Tilbage til analysen.
- **Valg af kombination** (Franks ønske 23. december 2026): når en kombination er valgt i banken, lukker Vælg kombination og viser kun den valgte kombination og knappen Skift; åbent har kortet knappen Luk. Kortvælgeren lukker ikke af sig selv (undtagen efter en beregnet kombination), og åbnet fra klubaftenen er kortet lukket fra starten.
- **Import** (SPEC-analyse-situation.md): over kortvælgeren kan en kombination indsættes som tekst (EK65-B43 eller AK65-J43), som LIN eller som BBO-handviewerens adresse. Et spil giver et valg mellem 8 kombinationer. Appen læser kun teksten og henter intet fra nettet.
- **Træning:** linjer og forskel er skjult, indtil brugeren har valgt linje og gættet en chance.
- **Tone:** kollegial og adskiller beslutning fra resultat, fx "God beslutning – sidningen var imod dig".
- **Tilgængelighed:** trykflader mindst 44 px og kontrast mindst 4,5:1. Undtagelse: klubaftenens 10 × 10 felter er mindre på smalle skærme; listen under dem har trykflader i fuld størrelse.
- **Bredt layout** (SPEC-bred-layout.md, bud A, Franks valg 31. oktober 2026): fra 1000 px er rammen højst 1120 px bred, og en opgave står i to spalter: bordet i en venstre spalte på 420 px, der står fast, og målet, linjerne, chancen og facit til højre. Bordet er lidt større dér (kompasset 210 px, hænderne 1.6rem). Analyse har Vælg kombination over hele bredden, statistikken står i et gitter, og guiden har indholdsfortegnelsen til venstre. Under 1000 px er alt som før.

## Designarbejde i Claude Design

Wireframes og regler i afsnittet Layout er det godkendte designgrundlag, så brugerfladen kan bygges nu. Claude Design bruges bagefter, når designet skal ændres.

- **Tokens:** `design/tokens.json` indeholder appens farver i lys og mørk tilstand, inklusive ♥♦-rød og mønsterfamilierne, samt skrift, afstande, radier og størrelser. `src/tokens.test.ts` holder filen i takt med `src/ui/styles.css`. Farvebehandlingens nye tokens (nås, nås ikke, båndets grå og Analyses bredde på 1280 px) tilføjes, når komponenterne bygges.
- **Designsystem:** [Fordelingstræneren](https://claude.ai/artifact/NmcghGRGc1WRhmSMnjwTq3) i Claude Design, bygget på `design/tokens.json`. Det indeholder tokens, en brandbog på dansk og komponenterne Knap, Kort, Svarvalg, Skyline og Spillekort. Nye skærme bygges fra det.
- **Tegnefladen** [Analysevindue – farvebehandling](https://claude.ai/artifact/S5p4ANVzT2BGLpH98nehwn) har to artboards: "Udkast 1" er ikke godkendt, "Analysevindue v2" er godkendt.
- **Godkendte artboards:** "Analysevindue v2" på tegnefladen "Analysevindue – farvebehandling" (5. oktober 2026, SPEC-tema.md). Det gælder for Analysevinduet. Når et artboard godkendes, skrives navnet her, og så gælder det frem for wireframes.

Arbejdsgang ved senere ændringer:

1. Ændringen tegnes i Claude Design, enten med kommentarer på artboardene, egne rettelser eller varianter bestilt hos Claude.
2. Det godkendte artboard skrives ind i listen ovenfor.
3. Claude Code læser tegnefladen og designsystemet direkte; intet skal eksporteres.
4. Rækkefølgen er altid: udseende på tegnefladen, adfærd i specen, tal i accepttestene, og først derefter koden.

Krav til farvebehandlingens komponenter, så designet kan ændres bagefter:

- **Kun tokens:** ingen farveværdier og ingen tal med enhed i komponentfilerne, undtagen 0, 1px-streger og procenter.
- **Navne:** komponenterne hedder Bridgebord, Kortvælger, Linjekort, Resultatkort og Sandsynlighedsbånd, så de kan findes direkte fra tegnefladen.
- **Tekster:** al ordlyd ligger i én dansk tekstfil.
- **Afgrænsning:** kravene gælder kun farvebehandlingens komponenter. Fordelingssporets komponenter ombygges ikke.

## Leverancetrin, accepttest og åbne punkter

Farvebehandling bygges i seks trin. Alle seks er færdige.

1. **Løser og model:** sidningsberegning, løser med optimalt modspil, hyppighed og tests. Startbankens resultater forudberegnes i Node, og valideringsrapporten for siden "damen mangler" laves.
2. **Tokens og designsystem:** færdige, se afsnittet Designarbejde.
3. **Analyse fase 1** efter designgrundlaget i Layout, med startbanken og løserens resultater.
4. **Træning og Selvvalgt** med session, scoring og palads; opgavetype 1–4, derefter 5–8.
5. **Spil den selv** med normalt modspil.
6. **Analyse fase 2:** løseren i appen; den kører i browseren på forespørgsel (se Afklaret).

Accepttest i Vitest:

- [x] Alle eksisterende tests for fordelingssporet består uændret.
- [x] `fordelingstraener:v1` er uændret efter brug af farvebehandling, også efter eksport og import.
- [x] 5 manglende kort, konkret sidning a priori: 5-0 = 1,96 %, 4-1 = 2,83 %, 3-2 = 3,39 %.
- [x] 5 manglende kort, samlet: 3-2 = 67,8 %, 4-1 = 28,3 %, 5-0 = 3,9 %.
- [x] 4 manglende kort, konkret sidning: 2-2 = 6,78 %, 3-1 = 6,22 %, 4-0 = 4,78 %.
- [x] Ledige pladser 13/13 giver præcis de samme tal som a priori.
- [x] B432 / ET65: linje A = 37,3 % for 3 stik og 94,3 % for 2 stik; linje B = 6,8 % for 3 stik og 100 % for 2 stik.
- [x] B432 / ET65, sidningen Kxx–Dx: linje A giver 3 stik, linje B giver 2.
- [x] Bordet E K B 3 2, hånden 7 6 5 4: toppe = 53,1 %, esset først og så knibning = 51,4 %.
- [x] Begrænset valg: knibning efter Østs dame = 64,7 %.
- [x] Validering: en opgave med et umuligt trin eller en `goto` til næste trin afvises.
- [x] Normalt modspil (Spil den selv): 2. hånd lægger lavt, dækker T eller højere med det billigste kort, der slår, og vælger tilfældigt mellem ligeværdige kort; 4. hånd vinder billigst, hvis makkers kort ikke allerede vinder.
- [x] Gætteintervaller: 25,0 → 25–50, 50,0 → 50–75, 75,0 → 75–100.
- [x] Sandsynlighedsbåndets felter summer til 100 % for hver linje.
- [x] Selvvalgt: intet filtervalg med 0 kombinationer kan vælges.
- [x] Komponentfilerne indeholder ingen farveværdier og ingen tal med enhed, undtagen 0, 1px-streger og procenter.
- [x] Hyppighed pr. spil: E K x x / B x x = 0,747 % (1 ud af 134) og E K B x / x x x = 0,498 % (1 ud af 201).
- [x] Es og konge uden damen, 8 kort i farven: 10,56 % pr. spil.
- [x] Hyppighederne i `damen-mangler-hyppighed.csv` kan genberegnes præcist af appen, og rangordenen er den samme.
- [x] Løseren topper farven med bordet E K B 3 2 og hånden 7 6 5 4 (53,1 %) frem for knibningen (51,4 %).
- [x] Løserens bedste linje i B432 / ET65 giver 37,3 % for 3 stik og 100 % for 2 stik.
- [x] Begrænset valg: med bordet E K T 3 2 og hånden 7 6 5 4 tager løseren knibningen mod knægten, når Øst lægger damen under esset eller kongen, og omvendt.
- [x] Løseren bruger ikke kort, spilføreren ikke har set: to sidninger, der ser ens ud for spilføreren, får samme beslutning.
- [x] Valideringsrapporten dækker alle brugbare cases fra siden "damen mangler", med begge fortolkninger af x og også cases med 8 manglende kort.
- [x] Optimalt modspil: accepttallene 37,3 %, 53,1 % og 64,7 % holder også med optimalt modspil.
- [x] Optimalt modspil: med hånden E T 8 2 og bordet K B 9 3 (case 73, 4 stik) giver løseren ikke 100 %. Resultatet sammenlignes med kildens 53 % i valideringsrapporten.

Accepttest for variationen i starten og "Nye kombinationer om dagen" (grenen `farvebehandling-variation`):

- [x] Dine data viser "Nye kombinationer om dagen" med 2. − og + ændrer tallet fra 1 til 10 (− er låst ved 1 og + ved 10), og tallet gemmes i `farvebehandling:v1` som `settings.newPerDay`. Trænings forside viser derefter det nye antal nye kombinationer.
- [x] Med indstillingen på 1, 2 og 3 tilbyder dagen netop så mange nye kombinationer i hyppighedsorden.
- [x] Den første dag (indstillingen 1 eller 2) introducerer niveauet kombination 1–4 i hyppighedsorden; hver ny kommer først, når de foregående er øvet i alle mål, og når der er 4, øver niveauet de 4 uden flere introduktioner.
- [x] En ny session samme dag, når der er 4, introducerer ingen; dagen efter introduceres netop 2 (standard), selv om der kom 4 den første dag.
- [x] Er en af dagens nye ikke øvet i alle mål (fx efter en afbrudt session), venter den ekstra introduktion, til alle dagens emner har et svar.
- [x] I appen giver den første session de 4 første kombinationer i hyppighedsorden, hver øvet i alle mål, før lynrunden.

Accepttest for knibningerne i linjeteksterne (grenen `linjetekst-kip`, se Afklaret):

- [x] E D 6 5 / 4 3 2, 3 stik: "Lille fra bordet mod damen (knibning); lægger Øst en honnør, tages den med esset." Den gemte linje er lille fra bordet og damen, når Øst lægger lille, ellers esset, og den giver løserens 17,8 %, når løseren spiller den.
- [x] E D 6 5 / 4 3 2, 2 stik: "Lille fra bordet til esset. Lille fra begge hænder. Lille fra bordet mod damen (knibning); lægger Øst en honnør, lægges der lille."
- [x] E D 10 / 3 2, 3 stik: "Lille fra bordet mod 10'eren (knibning); lægger Øst en honnør, tages den med esset."
- [x] E K 4 3 2 / D 10, 5 stik: "Lille fra hånden mod 10'eren (knibning); lægger Vest en honnør, tages den med damen."
- [x] K D 8 7 6 5 / 4 3 2, 5 stik: den gemte linje (kongen, når Øst lægger lille) giver løserens 65,6 %, når løseren spiller den.
- [x] Uændret: E K D 9 4 / 3 2, 4 stik: "Lille fra bordet mod 9'eren (knibning); lægger Øst en honnør, tages den med esset. Esset slås."
- [x] Hele banken løst igen (`LINES_VERSION` 2): chancerne er de samme som før, og kun linjetekster, gemte linjer og det, der regnes ud fra dem (stik pr. sidning, Hold eller par og Hvad nu?), ændres.
- [x] Regressionstesten mod bogen (`node scripts/bog-regression.ts`) består.

Åbne punkter:

- **Lukket: "Esset slås." efter en knibning og 3. hånds kort pr. gren** (docs/specs/SPEC-esset-slaas.md; bygget på grenen `esset-slaas`, godkendt af Frank og udgivet 6. november 2026; appen før er tagget `v40-foer-esset-slaas`):
  - **Hovedvejen efter en knibning:** knibningen mislykkes i de sidninger, hvor 4. hånd kan stikke over, og lykkes i resten. Hovedvejen følger den gren, hvor målet endnu ikke er afgjort (afgjort: samme værdi i alle sidninger på grenen, for flest stik samme antal stik); er begge åbne, den mest sandsynlige; ved lige stand stikker 4. hånd over som før. Er målet afgjort på begge grene, stopper teksten. Andre steder er hovedvejen uændret.
  - **Mærket:** teksten, der fortsætter efter en knibning, begynder "Lykkes knibningen, …" eller "Mislykkes knibningen, …" (engelsk "If the finesse succeeds/fails, …") med omvendt ordstilling: "Lykkes knibningen, indkasseres esset." og "Mislykkes knibningen, spilles der lille fra hånden mod knægten (knibning); …". Går to knibninger forud, nævner mærket kortet: "Lykkes knibningen mod knægten, …" (engelsk "If the finesse towards the jack succeeds, …").
  - **Ordene:** et sikkert stik "indkasseres" ("Esset og kongen indkasseres."), og høje kort, der spilles for at fælde en honnør, "toppes" ("Farven toppes med esset og kongen."). Det afgøres i løserens træ for sikre stik i træk under ét: honnøren er et af modpartens kort fra knægten og op, der ikke er spillet og ligger mellem det laveste af kortene og spilførerens næste kort, eller 10'eren, når den er det eneste af modpartens kort dér (skal også mindre kort falde, er det fordelingen, og ordet er "indkasseres"); den er faldet, når modparten efter stikkene intet har over spilførerens højeste kort, og det hedder "toppes", når det bedste resultat uden at den falder er dårligere end med. En honnør uden mere at sige om stikket "spilles" ("Damen spilles fra hånden."). Hvad nu? får kun de nye ord.
  - **Sammenlægning:** lille fra begge hænder i træk bliver "Lille fra begge hænder to gange." (og "tre gange").
  - **3. hånds kort pr. gren:** se `thirdIf` under Opgavebank og linjeformat. Linjer, der før sluttede før et sådant trin, beholder det, når grenene kan skelnes på faldne enkeltkort; ellers slutter de som før.

Afklaret:

- **Linjerne følger løserens plan** (SPEC-linjeplan-23.md, Franks valg 3. og 4. november 2026): en linje slutter før et trin, der ikke følger løserens valg på alle grene, også når linjeformatet kan spille trinet. Det gælder i banken og i browseren. 124 gemte linjer i 65 kombinationer er blevet kortere, heraf 18 bedste, og 34 har ingen trin tilbage. 23 af dem spilledes forkert som helhed, fx 3 2 / B 10 5 4 (1 stik), der gav 4,22 % mod de gemte 24,73 %. Tekster og chancer er uændrede. Reglen er strengere end chancen kræver, så dommen i Spil den selv er mildere på 22 linjer efter sidste trin.
- **Gemte linjer kan spilles som helhed** (SPEC-linjeformat-39.md, godkendt af Frank og udgivet 3. november 2026): 39 af 6.974 gemte linjer (14 bedste) havde et trin, der ikke kunne spilles på en af grenene, fx 2 / E K B 5 4 3 (5 stik), hvor esset tager en honnør fra Øst i trin 1, og trin 2 krævede esset. `describe.ts` skrev et konkret kort fra hovedvejen; nu bliver et sådant kort `high`, og linjen slutter før et trin, der ikke følger løserens plan. Spil den selv gav før "ikke fulgt" til den, der fulgte teksten på den gren, og stik pr. sidning blev regnet på en kortere linje. Ingen tekst og ingen chance er ændret.
- **Startbanken:** alle brugbare cases fra siderne 0–9 (657 kombinationer, når fejlene i kilden er fjernet; se Validering). Blakset-videoerne bruges ikke (Franks valg, 4. oktober 2026).
- **Daglig session:** farvebehandling har sin egen daglige session og indgår ikke i fordelingssporets (Franks valg, 4. oktober 2026).
- **x i kilden:** case 4 tyder på, at kilden ikke altid lader x tabe til modpartens små kort. Appen bruger "lav", og valideringsrapporterne viser begge fortolkninger og hvilken der passer bedst (godkendt af Frank, 4. oktober 2026).
- **Fase 2:** løseren kører i browseren i baggrunden (en Web Worker) på forespørgsel (Franks valg, 4. oktober 2026). En kombination uden for banken regnes fra kortvælgeren: først flest stik i gennemsnit, så målene, der er værd at regne, ét ad gangen. Egne linjer regnes på samme måde og gemmes under `ownLines`.
- **Teknik pr. case:** hver kombination har en teknik efter reglerne i `src/farvebehandling/techniques.ts` (listen står i `content/teknikker.md`); Frank bad om, at forslaget blev færdiggjort (4. oktober 2026).
- **Variation i starten** (Franks valg, 28. oktober 2026): de første sessioner føltes ens, fordi niveauet kun øver de senest introducerede og den første dag kun havde 2. Niveauet introducerer derfor flere samme dag, til der er 4 (`LEVEL_COMBINATIONS`, niveauets antal), og indstillingen "Nye kombinationer om dagen" kommer i Dine data. "Øvet i alle mål" betyder, at hvert emne for dagens nye kombinationer har mindst ét svar i loggen; så virker reglen også efter en afbrudt session.
- **Knibninger i linjeteksterne** (Franks valg, 29. oktober 2026): linjeteksten for E D 6 5 / 4 3 2 (side 4, nr. 1, 3 stik) var "Lille fra bordet til esset.", selv om linjen tager knibningen med damen, når Øst lægger lille ("til esset" betyder, at 3. hånd lægger esset som sikker vinder). Årsagen: modpartens kort i et hul er én gruppe ligeværdige kort, og beskrivelsen regnede kun en gruppe som lav, når dens højeste kort var under B. B 10 9 8 7 blev derfor en honnør, og teksten beskrev kun svaret på kongen. To rettelser i `solver/describe.ts`:
  - **A:** det laveste hul, 2. hånd kan lægge fra, er lavt, når det har et kort under B, også når det går op til B eller højere. De andre huller er som før, så fx B 10 alene stadig er en honnør.
  - **B:** 3. håndens laveste kort hedder kun "lille", når det er under 10. Ellers står kortet med "mod … (knibning)" (eller "til …", når det er en sikker vinder), fx E D 10 / 3 2.
  - Linjeformatet læser "low" i `ifSecondPlays` efter samme regel som A (`solver/lines.ts`), så en gemt linje giver løserens chance, når løseren spiller den; med den gamle læsning ville fx K D 8 7 6 5 / 4 3 2 (5 stik) give 12,4 % i stedet for 65,6 %.
  - Ordlyden og skabelonerne er uændrede (Franks valg). Chancerne ændres ikke. Scanningen af hele banken fandt 194 bedste linjer i 154 kombinationer (71 i 52 E D-kombinationer), hvor knibningen manglede i teksten, og 29 gemte bedste linjer, der bliver rigtige.
  - Banken løst igen 29.–30. oktober 2026 (10 processer, ca. 3 timer): chancerne (værdi, nøjagtig brøk, øvre grænse og sidninger) er de samme for alle 5.577 udspil i målene og for flest stik. 577 trin i målene og 424 for flest stik har ny tekst; 58 gemte linjer er ændret (38 for målene, heraf 24, der var tomme, og 20 for flest stik), og alle 58 giver løserens chance, når løseren spiller dem, ligesom en stikprøve på 226 af de uændrede med en regel for 3. hånd. To bivirkninger af A: 59 trin efter et honnørudspil får ", ellers lad den løbe" (fx K 7 6 5 / 4 3 2: "Kongen fra hånden; dækker Vest, lægges der lille, ellers lad den løbe."), og E 7 6 5 4 3 / D 10 2 (5 stik og flest stik, linjen, der begynder med lille mod 10'eren) får "Esset fra hånden; læg damen." i stedet for "Slå esset.": Vests laveste hul går op til B og er nu lave kort, så teksten viser, hvad bordet lægger efter løserens strategi.
- **Kilden i appen** (SPEC-neutral-kilde.md, 20. oktober 2026): appens synlige tekster og data omtaler banken neutralt som de klassiske farvebehandlinger med inspiration fra Suit Combinations in Bridge (Jethalal M. Shah); udviklerfilerne beholder navnet bridgehands.
- **Bordet i Spil den selv** (SPEC-forside-bred.md, del 3, Franks ønske 30. oktober 2026): Spil den selv bruger Bridgebord som Analyse og facit, med kompasset i `table` og hænderne som i systemnotatet. Kortene er knapper i hånden (mindst 44 px, uden synlig kant); hånden i turen har `accent-soft` og kant i `accent`. Stikkets kort står som små hvide kort ved sidens bogstav i kompasset, og det seneste stik står til næste udspil; Vest og Øst står ved siderne af kompasset ved alle bredder med antallet af kort under "♠ ?" (grenen `forside-bred-2`). Spillet, modspillet og bedømmelsen er uændrede.
