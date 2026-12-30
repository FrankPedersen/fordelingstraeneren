# SPEC: De 10 hyppigste – et læringsunivers i Farvebehandling

Franks ønske og valg 29. december 2026 (regel, liste, skitse og "Byg og sæt live"). Sporets spec er SPEC-farvebehandling.md, som henviser hertil.

## Hvad der bygges

- **Boksen:** fanen Træning får kortet "De 10 hyppigste". Fra 1000 px står det til højre for det nuværende indhold, under 1000 px lige efter "I dag". Selvvalgt, Analyse og resten af Træning er uændret.
- **Universet** (`#farvebehandling/hyppigste`) har sin egen forside uden faner, dage i træk og XP: fremgang, listen med de 10 situationer og hyppigheden, Spørg mig og et kort for hver af de næste pakker (nr. 11 til 15, 16 til 20 og 21 til 25).
- **Gennemgangen** (`#farvebehandling/situation-1` … `-25`) er hovedsagen: planen i én sætning, målet og chancen, bordet med animation, 3–5 sits, en diskret henvisning til fordelingen, Hvorfor, Gælder også og Spørg mig.
- **Spil selv** står på gennemgangens bord ved siden af Vis mig (Franks valg 29. december 2026; se nedenfor).
- **Spørg mig** (`#farvebehandling/spoerg-mig`): runder på 5 spørgsmål med et resultat til sidst (se "Korte runder"). Hvert spørgsmål har én farve, ét mål og tre planer. Efter svaret vises chancen for alle tre, og stikket spilles med animation.
- Senere pakker (+5 eller +10, op til 100) lægges ind som data; skærmene ændres ikke.

## Reglen for, hvad der er én situation

Samme mål og samme plan er én situation, også når et kort eller to er anderledes; de andre udgaver står under "Gælder også". Skifter den bedste plan (fx fra knibning til at toppe damen med 9 kort), er det en ny situation. Situationer uden et reelt valg (kun småkort, kun høje kort der tages ovenfra) tæller ikke med.

## Hyppigheden

`node scripts/univers.ts` regner alle klasser af farver med 7–9 kort og mindst 2 i hver hånd: hvor E, K, D, B og 10 sidder, og hvor mange små kort hver hånd har. Løseren regner den bedste linje til flest stik, og en klasse tæller med i en situation, når situationens plan ligger højst 0,03 stik under den bedste. Procenten er det forventede antal af sådanne farver pr. spil (summen over de fire farver, som `model/frequency.ts`). Intet tal er tastet ind; det hele står i `src/farvebehandling/univers/tal.json`.

| Nr. | Situation | I har | Pr. spil |
| --- | --- | --- | --- |
| 1 | Knibning mod kongen | E D (B) | 14,7 % |
| 2 | Læg småt først | K, D eller B alene | 14,1 % |
| 3 | Spil to gange op mod dem | D og B | 12,1 % |
| 4 | Knibning mod damen | E K B, 7-8 kort | 9,1 % |
| 5 | Spil op mod kongen og damen | K D (B) | 8,9 % |
| 6 | Esset først, så mod damen | E over for D (B) | 5,8 % |
| 7 | Spil op mod knægten først | K B | 5,6 % |
| 8 | Esset først, så mod knægten | E over for B | 5,5 % |
| 9 | Giv et stik først | K over for D | 4,9 % |
| 10 | To knibninger | E B (10) | 4,9 % |
| 11 | Knibning mod knægten | E K 10 | 4,6 % |
| 12 | Spil op mod dem hver for sig | K over for B | 4,2 % |
| 13 | Top farven med 9 kort | E K B, 9 kort | 3,4 % |
| 14 | Damen og 10'eren bliver sammen | E K D 10, to i hver hånd | 3,2 % |
| 15 | Lad damen løbe | D B 10 over for E | 2,7 % |
| 16 | Småt mod 10'eren først | 10 over for D eller B | 2,5 % |
| 17 | 10'eren før damen | D 10 | 2,1 % |
| 18 | 10'eren før kongen | K 10 | 2,0 % |
| 19 | Knibning med 10'eren | K 10 over for B | 2,0 % |
| 20 | Esset først, så mod 10'eren | E over for D 10 | 1,9 % |
| 21 | 10'eren før esset | E 10 over for B | 1,3 % |
| 22 | 10'eren først, så damen | E D 10 | 1,2 % |
| 23 | Småt til 10'eren, så esset | E B over for 10 | 1,0 % |
| 24 | Esset, så småt til knægten | E K over for B | 1,0 % |
| 25 | Småt til 10'eren før knibningen | E D over for 10 | 0,7 % |

Numrene i afsnittene om de tidligere pakker nedenfor er fra dengang; nr. 14 og 16 kom ind den 30. december 2026 og flyttede de næste.

Ændringer i forhold til udkastet, Frank så 29. december: "E over for D", "E over for B" og "K over for D" er hyppigere end tre af udkastets situationer. 9 kort nævnes i nr. 4 som undtagelsen.

## Den næste pakke, nr. 11 til 15 (Franks "godkendt byg gerne de næste" 29. december 2026)

- Alle 1.631 klasser er grupperet efter mål og plan. Uden for listen er K D B delt på to hænder (4,3 %), fordi 84 % af kortene ikke har noget valg, og E 10 (2,1 %), fordi planerne ligger højst 0,05 stik fra hinanden.
- E K over for B med 10'eren har samme plan som nr. 4, og K 10 over for B ligner nr. 7. De ændrer ikke rækkefølgen.
- Pakken er åben fra begyndelsen. Låsen fra første version er fjernet, så indholdet kan ses. Fremgangskortet går først videre til nr. 11, når de 10 er lært, og Spørg mig spørger kun i de situationer, der er set (ellers i de 10 første).
- Nr. 15 har 4 3 2 over for D 10 7 6 5 med målet 3 stik som eksempel. Med D 10 6 5 og målet 1 stik er det i én sidning (Vest har esset og kongen alene) bedre at lade et stik gå, før der spilles mod damen, så den enkle plan er ikke helt den bedste dér.
- Planerne har to nye tegn: `N>T*` (en honnør fra Øst tages med det billigste kort, der slår den; ellers småt) og `S=Q!` (damen løber, og dækker Vest, tages den med det højeste kort). `ThirdRule.else` i løseren kan derfor være `cover`; bankens linjer bruger det ikke, og `LINES_VERSION` er uændret.

## Nr. 16 til 20 (Franks "ja tak" 30. december 2026)

- Pakken er fem farver med 10'eren. Alle klasser er grupperet igen efter mål og plan, og rækkefølgen er regnet med samme regel.
- **Udeladt:** K 10 over for D og D 10 over for K (tilsammen 1,5 %), fordi planen skifter med målet. Med 8 kort og 2 stik som mål er småt til kongen først bedst (78,3 mod 75,4 %), med 3 stik småt til damen (40,1 mod 33,9 %), og flest stik i snit giver småt til 10'eren. Med 8 kort og 2 stik er det desuden nr. 9. E 10 alene og K D B delt er udeladt af samme grund som i pakken før.
- **Nuancer i samme familie:** K 10 over for B med 7 kort og målet 2 stik er 1 procentpoint bedre med småt mod kongen først (69,0 mod 67,8 %); det står i Hvorfor. E D 10 6 5 over for 4 3 2 med målet 4 stik er lidt bedre med damen først (65,6 mod 62,7 %), altså nr. 1's plan, så eksemplet og Gælder også bruger kun kort, hvor 10'eren først er bedst. E 10 over for B med målet 2 stik og 8 kort er esset først (100 %).
- En situation vælges derfor ud fra målet og ikke kun ud fra flest stik i snit.
- **Afspilningen** (`spilPlanen`): har damen eller kongen i planens andet trin taget Østs honnør i stikket før, overtager 10'eren dens plads. Så når planen målet i præcis de samme sits som løserens linje (`selv.test.ts`).
- Listerne på forsiden hedder "Nr. 11 til 15" og "Nr. 16 til 20". Fra 1000 px står nr. 11–15 i højre spalte og de senere pakker under listen i hele bredden, to ved siden af hinanden, når der er to. Indledningen "De næste på listen" står kun over den første.

## Nr. 21 til 25 og de to, der var overset (Franks "ja tak og det skal på en eller anden måde være tydeligt at de kommer sjældent" 30. december 2026)

- **To af de fem nye er ikke sjældne.** Gennemgangen af alle klasser til denne pakke viste to situationer, som de tidligere pakker havde overset. Listen er i præcis rækkefølge, så de står på deres rette plads og flytter de næste:
  - **E K D 10, to i hver hånd (3,2 %, nr. 14).** De tidligere pakker lagde den under "kun høje kort, der tages ovenfra". Rækkefølgen er et reelt valg: 86,7 mod 73,5 % for fire stik med 8 kort. Med tre af honnørerne i samme hånd og med E K D B er rækkefølgen ligegyldig, så de er ikke med, og heller ikke en hånd med kun to kort.
  - **10 over for D eller B (2,5 %, nr. 16).** Småt til 10'eren først giver 68,5 mod 54,4 % for ét stik med B x x x over for 10 x x. Med fire kort til 10'eren og tre til honnøren er det omvendt: småt mod honnøren er bedst.
- **De sjældne er nr. 21 til 25.** En situation under 1,5 % af spillene har mærket "Sjælden" (`erSjaelden`). På forsiden står "Sjældne" ved pakkens titel med sætningen "Hver af dem kommer kun i omkring 1 ud af 100 spil". I gennemgangen står "Sjælden · 1 ud af 140 spil" ved nummeret. Tallene regnes af `tal.json` og afrundes til nærmeste ti. Mærket står ved hyppigheden og ikke ved chancen.
- **Udeladt:** E K over for 10 (0,7 %, næsten altid toppe), E 10 over for D (0,5 %, mest nr. 6) og E 10 over for K og E K 10 over for B (samme plan som nr. 11 og nr. 4).
- **Nuancer:** E K over for B med to kort på bordet spilles småt til knægten med det samme (59,8 mod 35,5 % for fire stik), og med fire kort på bordet og tre i hånden toppes begge (77,0 mod 69,0 %). E D over for 10 med tre kort på bordet og fire stik som mål er knibningen med det samme (50,3 mod 33,9 %). Eksemplerne bruger kun kort, hvor situationens plan er bedst.
- Planerne har tegnet `S>T?`: trinet spilles kun, når modspilleren efter 3. hånd har vist renonce (nr. 14).
- Nr. 16's plan og løserens linje når målet i hver sine tre sits med fem kort hos Øst. Chancen er den samme (testet i `selv.test.ts`).

## Hver situation

- Ét typisk eksempel med mål. Planen skal være den bedste til målet efter løseren (højst 0,5 procentpoint under den bedste chance).
- Sitsene er skrevet i hånden, stik for stik, og testes: lovlige kort, normalt modspil (`model/normalDefense.ts`), spilføreren vælger ens i sits, der ser ens ud indtil da, og ✓/✗ passer med antallet af stik.
- Sitsene viser hvert antal stik, der kommer mindst hver tiende gang, når planen følges (testet i `selv.test.ts`). Frank savnede "Vest har damen fjerde" i nr. 4; kontrollen af alle ti gav syv nye sits: Vest med honnørerne fjerde i nr. 1, 3, 4 og 10, Øst med esset tredje i nr. 5, Øst med kongen tredje i nr. 6 og delte honnører med 4-2 i nr. 7. Nr. 2, 8 og 9 manglede ingen.
- "Gælder også" har mål og chance fra løseren.
- Svarmulighederne i Spørg mig er planer i linjeformatet. Den rigtige er den bedste, og de forkerte er mindst 2,5 procentpoint dårligere.
- Fordelingen: hvor tit farven fordeler sig som på bordet (samme tal som i Fordelingstræneren), og hvor tit modpartens kort sidder sådan, når I har jeres.

## Animationen

Et kort flyver fra hånden til feltet (0,35 s), stikket samles mod vinderen (0,8 s), og feltet med jeres stik fyldes. Det spillede kort bliver stående i hånden i svag farve, så hånden stadig har alle sine kort. Forrige, Næste, Helt stik og Afspil; Afspil stopper ved tryk. Uden tilladelse til bevægelse står kortene der med det samme. Intet kører i ring (docs/DESIGN.md, "Bevægelse").

## Spil selv

- Vest og Øst er skjult ("?"), og kortene gives som ved bordet: 13 af de 26 skjulte kort til hver. Spillede kort vises i svag farve, og hele hænderne vises, når farven er spillet.
- Kortene hos Nord og Syd er knapper på 44 px. Spilføreren spiller ud fra den hånd, han vil, og vælger 3. håndens kort; reglerne og det normale modspil er `play/play.ts` fra Spil den selv.
- **Dommen** bedømmer planen og ikke heldet (`univers/selv.ts`): fulgt med eller uden mål, begyndt men ikke fulgt til ende (planen ville nå målet), eller en anden vej. Ligeværdige kort på samme hånd og småt fra begge hænder fra begge sider er samme plan. Topkortet skal komme fra planens hånd (esset før kongen i nr. 4 og damen før esset i nr. 14 er en anden vej). Planens andet trin (`derefter` i nr. 1 og 10) bedømmes kun på resultatet.
- Der gemmes intet, og Spil selv tæller ikke med i "lært".
- "Alle linjer i Analyse →" åbner fanen Analyse med kortene. 7 af de 10 eksempler er ikke i banken og regnes med det samme i kortvælgeren (under 1 sekund for nr. 5).

## Toppen (rettet 29. december 2026)

Forsidens grønne top brød designskabelonen: den grønne farve er kun til bridgebordet, og titlen skal stå på sidens baggrund. Titlen og overtitlen står nu som på de andre sider, og fremgangen og knappen er et hvidt kort. I gennemgangen står "Nr. 2 →" øverst til højre; "← Nr. 1" vises fra 600 px.

Tilbagelinket ("← De 10 hyppigste") vises kun under 600 px, hvor brødkrummen i topbjælken ikke viser forælderen (Franks spørgsmål samme aften). Fra 600 px står forælderen i brødkrummen som i resten af appen, og naboknapperne står på overtitlens linje.

Svarene i Spørg mig nævner den topper, der spilles først ("Esset toppes først" eller "Kongen toppes først"), efter kortene i spørgsmålet.

### Korte runder i Spørg mig (29. december 2026)

Frank fandt, at 42 spørgsmål på en gang er for mange, og valgte korte runder på 5 på et kort med alternativer.

- En runde har højst 5 blandede spørgsmål (`RUNDE` og `nyRunde` i `fremgang.ts`): først situationerne med et forkert svar i runden før, så dem, der ikke er lært, med færrest rigtige i træk først, og til sidst de lærte som repetition. Hver situation kommer én gang, før en kommer igen, og intet spørgsmål kommer to gange.
- Der spørges kun i de situationer, der er set, ellers i de 10 første. Er kun én set, har runden dens 2–3 spørgsmål. "Spørg mig om den" i en gennemgang giver altid en runde med kun den situation.
- Over spørgsmålet står "Spørgsmål 2 af 5". Efter det sidste vises resultatet: antal rigtige, "Værd at se igen" (mindst ét forkert svar) og "Det sidder" (kun rigtige svar, med "Næsten lært" eller "✓ Lært"). Rækkerne fører til gennemgangen, og "Ny runde" begynder med det forkerte.
- Runden bliver i hukommelsen, så den fortsætter efter "Se gennemgangen", og knappen på forsiden siger da "Fortsæt runden". Den gemmes ikke, når siden lukkes; svarene er gemt som før.
- Boksen på forsiden siger, hvor lang runden er, og hvornår en situation er lært.

## Fremgang

Det valgfrie felt `univers` i `farvebehandling:v1`: pr. situation om gennemgangen er set, og hvor mange rigtige svar i træk. En situation er lært efter 2 rigtige svar i træk. Ingen XP, ingen dage i træk, og dagens session er uændret.

## Kritisk gennemgang

1. **"Hyppigst" kan misforstås.** Procenten er, hvor tit I får kortene, ikke chancen for at lykkes. De to tal står aldrig i samme linje, og chancen hedder altid "chancen". Procenten er det forventede antal pr. 100 spil, så et spil med to sådanne farver tæller to gange.
2. **Damen og knægten alene hører til nr. 2.** Målet er det samme (ét stik), og honnøren spilles aldrig selv ud. Med damen eller knægten er det ofte bedst at spille mod den med det samme. Det står i gennemgangen.
3. **D B og K B i samme hånd eller delt.** D over for B har samme mål og plan som D B i én hånd og er med i nr. 3. K over for D har et andet mål (to stik) og er for sig.
4. **Grænsen er tæt.** Nr. 9 og 10 ligger 0,2–0,3 procentpoint over nr. 11 (E K 10). Rækkefølgen er regnet med samme regel for alle.
5. **Forbindelserne:** eksemplerne regner med, at man kan komme over til den anden hånd i en anden farve. Det står i linjen under bordet, før kortene spilles.
6. **Optimalt modspil:** chancen er løserens mod det bedste modspil. Sitsene spilles med normalt modspil, og ✓/✗ er ens i begge.
7. **"Lært" efter 2 rigtige** er Claudes valg, nævnt for Frank i skitsen.

8. **Rettelserne 29. december:** Spil selv viser planen over bordet, så øvelsen er at føre den igennem med skjulte kort. Spørg mig er stadig prøven uden hjælp.

## Kilder, der er læst og holdt op mod tallene

- Wikipedia, "Suit combination" og "Finesse": K D 10 over for småt spilles mod kongen og derefter mod damen (nr. 5); E B 10 over for småt spilles med to knibninger og giver ca. 75 % for mindst ét ekstra stik (nr. 10); K alene spilles der op mod (nr. 2).
- La Jolla Bridge, "How to play different card combinations": E x x x over for D x x x spilles med esset og derefter småt mod damen (nr. 6); E K B 10 x med 8 kort: først en topper, så knibning (nr. 4).
- Larry Cohen, "Suit Combinations": E D B 2 over for 10 6 5 spilles småt mod knægten, ikke honnøren ud (nr. 1).
- kwbridge.com, "Odds": 3-2 er 68 %, 3-3 er 36 %, og én af to knibninger er 75 %, som løserens tal bygger på.
- `scripts/encyclopedia-regression.json` (The Official Encyclopedia of Bridge): nr. 78 (E B x x over for K x x) og nr. 100 (E B x x x over for K 9 x, 34 % for fem stik) svarer til nr. 4.

- Nr. 11: Wikipedia, "Finesse": E K 10 over for 7 4 3 spilles småt til 10'eren og lykkes, når Vest har både dame og knægt.
- Nr. 12: Card Combinations (bridge-tips.co.il), SS: K x x x over for B x x spilles først mod den ene honnør og så mod den anden.
- Nr. 13: samme kilde: med 9 kort uden damen toppes farven ("nine never").
- Nr. 15: kwbridge.com, "The Finesse": E 4 3 2 over for D B 10 9: damen spilles ud og løber, og knibningen gentages med knægten.
- Nr. 17: ingen af de læste kilder har D 10 over for småt. Planen bygger kun på løseren.
- Nr. 20: Card Combinations (bridge-tips.co.il): E x x x over for D x x x spilles med esset først og så småt mod damen. 10'eren som det første kort bygger på løseren.
- Nr. 22: Wikipedia, "Finesse": E D 10 over for 7 4 3 spilles først til 10'eren og derefter mod damen.
- Nr. 14, 16, 18, 19, 21, 23, 24 og 25: ingen af de læste kilder har dem. Planerne bygger kun på løseren. Card Combinations (bridge-tips.co.il), EE, har E D x x x x over for 10 x med esset først og så småt mod damen; til målet 4 stik er småt til 10'eren bedre efter løseren (93,3 mod 87,6 %).

## Accepttest

1. `npm test` er grøn med de nye tests i `src/farvebehandling/univers/`.
2. Situationerne står i faldende hyppighed, og ingen beregnet situation uden for listen er hyppigere end nr. 25.
3. Hver plan, hvert sit, hver "Gælder også" og hvert svar er kontrolleret af løseren.
4. Selvvalgt og Analyse er uændret; Trænings eget indhold står i samme rækkefølge.
5. 320, 390, 768 og 1280 px: ingen vandret rulning, trykflader mindst 44 px, kort rører ikke bogstaverne på feltet.
6. Dansk og engelsk; beskrivende form; ingen kildenavne i appen.
