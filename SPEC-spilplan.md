# SPEC – Spilplan v1: tæl stik, tæl tabere, find kilden

2. december 2026 · rådgiveren · version 3 (svarene på session 1a's tre spørgsmål er indarbejdet, se Afklaret)

Opgave H i `PLAN-aabne-opgaver.md` (bølge 4, Fordelingstræneren). Et nyt spor **Spilplan** i gruppen Spilføring, ved siden af Farvebehandling. Sporet træner andet skridt i Franks bog *Planen der vinder* (kapitel 2, Regnskabet):

- **Sans:** sikre stik tælles, "kun de stik, du kan tage lige nu, uden at afgive stikket".
- **Farve:** tabere tælles "set fra spilførerens hånd, korthold for korthold, med bordets kort som dækning".
- **Underskuddet:** "Mangler du to stik, skal du sige højt for dig selv, hvor de to skal komme fra": etablering af en lang farve, trumfning i den korte hånd, kipning og andre positionelle chancer.

Tempoet ("hvem har travlt"), forbindelserne (kapitel 4) og rækkefølgen af chancerne (kapitel 5) er ikke med i v1. Spilplan v2 (opgave Q) får dobbeltdummy i browseren og spil kort for kort.

Bridgeværdi: middel–høj (planens tabel). Størrelse S: tre leverancetrin som Modspil v2, hvert med egen gren og eget tag, og hvert flettes efter Franks godkendelse.

## Bogens regel som facit

Facit regnes i koden; intet tal tastes ind. Definitionerne:

1. **Sikre stik i en farve (sans):** det antal stik, parret kan tage i træk fra toppen af farven uden at afgive stikket, i den værste sidning af modpartens kort. Forbindelserne regnes ubegrænsede (som i Farvebehandlings bank). Fx E K D x x / x x x = 3, E D 5 / K 4 3 = 3, E K x x x x x / x x x x (de to manglende kort er små) = 7.
2. **Tabere i en farve (farvekontrakt):** set fra **trumfhånden** (den hånd i parret, der har flest trumf; ved lige mange Syd). I hver farve ses kun på trumfhåndens første tre kort: tabere = min(L, 3) − min(min(L, 3), G), hvor L er trumfhåndens længde i farven og G er farvens **garanterede stik**: det højeste antal stik, en linje giver i alle sidninger (100 %-målet i Farvebehandlings løser, med den anden hånds kort som dækning). Kipninger regnes derfor som mislykkede. Kort ud over det tredje er ikke tabere (bogens regel; trumfning og længde behandles som kilder). Inden for de tre første runder kan en skæv sidning (fx 5-0) ikke koste et stik, som en normal sidning ikke også koster, så G regnes i den værste sidning uden undtagelser: E K B 9 5 / D 8 3 = 0 tabere, og E K x x x / x x x = 1 taber (damen).
3. **Underskuddet:** sans: stikkene, kontrakten kræver, minus de sikre stik. Farve: tabere minus det antal, kontrakten har råd til (13 − stik, kontrakten kræver).
4. **Kilderne** til det manglende stik. En farve er en kilde, når den kan give mindst ét stik mere end regnskabet med en chance på mindst **20 %**. En kilde har chancen pr. antal ekstra stik (+1, +2 …), fx E K D x x / x x i sans: +1 og +2 med hver sin chance fra løseren. Facit viser kilderne sorteret efter chancen for +1, de sikre først, og forklaringen siger, at den sikreste kilde vælges ved bordet. For hver kilde viser facit typen og chancerne:
   - **Etablering af en lang farve** (sans: farven giver stik nr. sikre + 1; farve: bordets farve giver vindere, der kan bruges til afkast af tabere): chancen regnes med Farvebehandlings løser; typen er etablering, når de sidninger, linjen vinder i, er de samme med Vest og Øst byttet om (fordelingen afgør).
   - **Kipning og andre positionelle chancer:** samme regning; typen er kipning, når de vindende sidninger ikke er de samme med Vest og Øst byttet om (honnørernes plads afgør).
   - **Trumfning i den korte trumfhånd** (kun farve): en sidefarve, hvor trumfhånden har tabere blandt de første tre kort, og hvor den korte trumfhånd (den med færrest trumf) har færre kort i farven og mindst én trumf. Antal trumfninger i farven = min(tabere i farven over den korte trumfhånds længde, den korte trumfhånds trumf), og summen over alle sidefarver er højst den korte trumfhånds trumf. Trumfhånden og den korte trumfhånd bestemmes af trumfen, ikke af, hvem der er spilfører: Nord kan være trumfhånden, og teksten siger kun "på bordet", når den korte trumfhånd er Nord. Afkast regnes på samme måde relativt til trumfhånden. Trumfningen regnes som sikker; overtrumfning og trumfudtræk regnes ikke med i v1 (forbehold i facit).

   Chancerne regnes a priori med Farvebehandlings løser (`solve` i `src/farvebehandling/solver/solve.ts`) som bibliotek; løseren ændres ikke. Hver farve regnes for sig.

**Bogens spil som accepttest** (fra `planen-der-vinder.html`, kapitel 1, 2 og 5):

| Spil | Kontrakt | Regnskab | Kilder |
| --- | --- | --- | --- |
| 1 (♠E D 5 ♥8 7 4 ♦K 9 8 ♣E D 6 5 / ♠K 4 3 ♥E 5 2 ♦E D 7 6 ♣10 8 2) | 3NT af Syd | 8 sikre stik: ♠3 ♥1 ♦3 ♣1 | ♦ etablering (3-3), ♣ kipning |
| 2 (♠D 8 3 ♥K 8 5 4 ♦K D 7 3 ♣6 4 / ♠E K B 9 5 ♥7 3 ♦E 6 4 ♣E 8 2) | 4♠ af Syd | 4 tabere: ♠0 ♥2 ♦0 ♣2; råd til 3 | ♣ trumfning på bordet (sikker), ♥ spil mod kongen (50 %), ♦ afkast på bordets fjerde ruder ved 3-3 (ca. 36 %) |
| 5 (♠K 7 3 ♥6 5 4 2 ♦K 9 2 ♣E B 3 / ♠E 6 4 ♥E K 7 ♦E D 8 3 ♣D 10 5) | 3NT af Syd | 8 sikre stik: ♠2 ♥2 ♦3 ♣1 | ♣ kipning (ca. 50 %), ♦ etablering (ca. 36 %), ♥ etablering (ca. 36 %) |

Bordet (Nord) står først. Chancerne i testen er løserens eksakte tal; "ca." er bogens.

## Opgaverne

Syd er spilfører, Nord er bordet. Opgaven viser Nords og Syds hænder og kontrakten; Øst og Vest vises først i facit. Udspil vises ikke i v1.

| # | Navn (bydeform er tilladt i opgavenavne) | Spørgsmål | Svar |
| --- | --- | --- | --- |
| 1 | Tæl stikkene | 3NT: "Hvor mange sikre stik har du?" | et tal (talpanelet) |
| 2 | Tæl taberne | 4♥/4♠: "Hvor mange tabere har trumfhånden?" | et tal |
| 3 | Find kilden | "Du har 8 sikre stik og skal bruge 9" (eller "4 tabere, råd til 3"). "Hvilke farver kan give det manglende stik?" | flervalg blandt de fire farver |
| 0 | Én farve (opvarmning) | én farve fra datasættet: "Sikre stik i farven?" eller "Tabere i farven?" | et tal |

**Facit** viser regnskabet farve for farve (som bogens "Taberregnskabet"), underskuddet, kilderne med type og chance, alle fire hænder og dobbeltdummy-tallene fra datasættet (se Trin 1) med forbeholdet om dobbeltdummy.

**Dommen:** opgave 0–2: rigtigt ved det rigtige tal, ellers forkert. Opgave 3: rigtigt, når valget er præcis kilderne; halvt, når valget er en del af kilderne og intet forkert; ellers forkert (også når intet er valgt).

**Niveauerne:**

| Niveau | Opgaver |
| --- | --- |
| 1 | 0 (én farve, sikre stik og tabere) |
| 2 | 1 (3NT) |
| 3 | 2 (4M) |
| 4 | 3 i 3NT |
| 5 | 3 i 4M og blandet 1–3 |

Sessionen, Leitner, streak, XP, niveauskift, lagring, eksport og import følger Modspil v1 (`src/modspil/training/` og `storage.ts`) som mønster, men koden ligger i sporets egen mappe.

---

# Trin 1: datasættet (uden brugerflade)

Gren `spilplan-data`, tag `v53-foer-spilplan-data`.

## Generatoren (`tools/spilplan/`, Python)

- Bruger `tools/udspil/rng.py`, `dealer.py` og `dds.py` (importeres; filerne ændres ikke) og samme venv (`tools/udspil/.venv`, endplay 0.5.12).
- **Opgaverne** er Nord–Syd-hænder fra `deal` med seeds, valgt efter krav:
  - **3NT:** ingen 8-korts majorfit, 24–28 hp tilsammen, ingen hånd med singleton eller renonce, sikre stik 6–9.
  - **4M:** 8+ korts fit i ♥ eller ♠ (den længste major er trumf; ved lige ♠), 22–28 hp, trumfhånden har 3–6 tabere. Trumfhånden kan være Nord eller Syd; mindst en fjerdedel af opgaverne har Nord som trumfhånd.
  - Til opgave 3 kun hænder med underskud 1 (3NT: 8 sikre stik; 4M: 4 tabere; underskud 2 kommer senere) og mindst én kilde efter Generatorens egen regning (kun filter; facit regnes i trin 2).
  - **Antal:** 300 opgaver i 3NT og 300 i 4M (4♥ og 4♠ tilsammen), heraf mindst 150 af hver til opgave 3.
- **Dobbeltdummy:** for hver opgave (a) den faktiske fordeling: Syds stik i kontrakten; (b) 50 fordelinger af Øst–Vests 26 kort (seedet): Syds stik i hver. Tallene bruges kun i facit ("kontrakten holder i ca. 7 af 10 fordelinger (dobbeltdummy)", rundet til hele tiendedele), ikke til at vælge opgaverne.
- **Kørslen** følger `tools/udspil/README.md`: Frank kører den i PowerShell, den kan afbrydes og fortsætter, og den skriver fremdrift og forventet tid. Rådata i `tools/spilplan/raa/`, appens data i `src/spilplan/content/<kontrakt>.json` (hænder som PBN, seeds og dobbeltdummy-tallene; ingen facit).
- **Undtagelsen fra "intet tal tastes ind"** gælder datasættet som `src/modspil/content/udspil/`: det skrives af generatoren, står i git og rettes aldrig i hånden. `CLAUDE.md` får linjen.

## Kontrollen (uafhængig af generatoren)

- TS genskaber hver hånd med appens `deal` og `shuffle` og tjekker kravene med egen kode.
- `tools/spilplan/kontrol.py` regner dobbeltdummy for 5 % af opgaverne igen med en anden indgang i DDS (`calc_dd_table`) og sammenligner.

## Accepttest for trin 1 (skrives først og skal være røde)

1. Datasættet har 300 opgaver i 3NT og 300 i 4M, og hver opgave kan genskabes fra sit seed i TS.
2. Hver opgave opfylder sin kontrakts krav (TS' egen kode).
3. Dobbeltdummy-tallene stemmer for alle opgaver i stikprøven (`kontrol.py`).
4. Bogens spil 1, 2 og 5 ligger som faste opgaver i datasættet (ikke fra seed), med dobbeltdummy regnet af generatoren.
5. `npm test` er grøn; `git diff v53-foer-spilplan-data --stat` viser kun filer i `tools/spilplan/`, `src/spilplan/` (data og tests), specen og `CLAUDE.md`.

---

# Trin 2: modellen (uden brugerflade)

Gren `spilplan-model`, tag `v54-foer-spilplan-model`.

- `src/spilplan/model/`: sikre stik, tabere, underskud, kilderne med type og chance, opgavegeneratoren til opgave 0–3, niveauerne, dommen og forklaringerne (al tekst som `{ da, en }`, beskrivende form, husets ord).
- **Chancerne regnes ikke i browseren:** `node scripts/spilplan-facit.ts` regner hver farve i datasættet med Farvebehandlings løser (dubletter én gang) og skriver `src/spilplan/content/farver.json` (genereres, rettes aldrig i hånden). Appen slår op.
- **Uafhængig gennemregning** (kun til testene, som `bruteforce.ts` i Modspil): sikre stik og tabere regnes igen ved at gennemløbe alle sidninger af modpartens kort i farven, uden løseren.
- **Python og TS skal være enige:** generatorens sikre stik og tabere er lig med modellens for alle opgaver.

## Accepttest for trin 2 (skrives først og skal være røde)

1. Bogens spil 1, 2 og 5 giver tallene og kilderne i tabellen ovenfor.
2. Faste farver: E K D x x / x x x = 3 sikre; E D 5 / K 4 3 = 3; E K x x x x x / x x x x = 7; 7 3 / K 8 5 4 = 2 tabere; E 8 2 / 6 4 = 2 tabere; E K B 9 5 / D 8 3 = 0 tabere; E K x x x / x x x = 1 taber; K D x / x x = 2 tabere (esset kan tage en honnør, og det tredje kort taber til knægten); E D x / x x = 2 tabere. Kilder: E K D x x / x x i 3NT har +1 og +2 med løserens chancer; en 4M-hånd med Nord som trumfhånd har trumfningen i Syd; to sidefarver med plads til i alt tre trumfninger og to trumf i den korte trumfhånd giver højst to.
3. Modellen og den uafhængige gennemregning giver samme sikre stik og tabere for alle farver i datasættet, og `spilplan-facit.ts` finder samme G med Farvebehandlings spiltræ for de farver, det regner (kørslen stopper ved en uenighed).
4. Python og TS er enige om sikre stik og tabere for alle opgaver.
5. Hver kildes chancer er løserens; typen (etablering eller kipning) følger reglen med Vest og Øst byttet om; ingen kilde under 20 % for +1; kilderne står sorteret efter chancen.
6. **Realitetstjek (rapport, ikke krav):** i hvor stor en del af de 50 fordelinger pr. 3NT-opgave dobbeltdummy giver mindst de sikre stik; afvigelserne listes i "Tekster og tal til gennemgang" med årsag (fx blokering eller kast).
7. Niveauerne trækker kun deres opgaver (1000 seeds); dommen i opgave 3 giver rigtigt, halvt og forkert som beskrevet.
8. Fagordstesten, bydeformstesten og sprogtjekket er grønne; "Tekster og tal til gennemgang" står under Afklaret.

Mock-up af skærmene laves i rådgiverchatten efter trin 2 (som Modspil v2).

---

# Trin 3: sporet på skærmen

Gren `spilplan-skaerme`, tag `v55-foer-spilplan-skaerme`.

- `src/spilplan/ui/`: sporets forside, sessionen, opgaven og facit i samme HTML ved alle bredder, to spalter fra 1000 px (bordet til venstre), Indstillinger (niveau, eksport og import) og ⓘ på begge sprog. Bordet er klassisk med Nord øverst og Syd nederst.
- Lagring i `spilplan:v1` (nyt skema, godkendes af Frank i 3a).
- Appen: én linje i `src/app/tracks.ts` (kortet i Spilføring efter Analyse, `TRACK_ITEMS` med ⓘ), ruten i `App.tsx` (indlæses dovent), `status.ts` (læser `spilplan:v1` uden at skrive) og afsnittet i `GuideScreen.tsx`. Forsiden får seks spor, og Spilplan tæller med i I dag.
- `SPEC.md` får ikke sporet (som de andre spor); `CLAUDE.md` får afsnittet Spilplan.

## Accepttest for trin 3 (skrives først og skal være røde)

1. Spilplan står på forsiden i Spilføring med streak, niveau og ⓘ, og tæller med i I dag.
2. En session kører fra start til status i jsdom på dansk og engelsk; svarene gemmes i `spilplan:v1`, og eksport og import bevarer dem.
3. Facit viser regnskabet farve for farve, kilderne og alle fire hænder.
4. Ingen dansk tekst på de engelske skærme; fagord og bydeform er grønne.
5. `node scripts/tjek-bred-layout.mjs --spilplan` finder ingen vandret scroll ved 320, 390 og 1280 px, og de eksisterende sammenligninger er uændrede.
6. `npm test` er grøn, og de andre spor er uændrede (vagttest som `intet-andet.test.ts`).

---

## Afgrænsning (gælder alle trin)

| Sted | Må ske | Må ikke ske |
| --- | --- | --- |
| `src/spilplan/`, `tools/spilplan/` | alt nyt | – |
| `scripts/spilplan-facit.ts` | ny | – |
| `src/farvebehandling/`, `src/modspil/`, `tools/udspil/` | bruges som bibliotek | ændres |
| `src/app/tracks.ts`, `App.tsx`, `status.ts`, `screens/GuideScreen.tsx` | trin 3: sporet som beskrevet | andre spor |
| `scripts/tjek-bred-layout.mjs` | trin 3: flaget `--spilplan` | de eksisterende tjek |
| `CLAUDE.md` | undtagelsen for datasættet og afsnittet Spilplan | andet |
| Eksisterende tests | kun tests, der tæller sporene på forsiden (fem → seks) | andre |
| `../SYSTEM.md` | en linje pr. flettet trin og datoen | hemmeligheder |

Kræver noget andet en ændring, stopper Claude Code og spørger.

## Sessioner

| Session | Model | Indhold |
| --- | --- | --- |
| 1a | Opus, high | tag og gren; accepttest 1–5 (røde); generatoren og kontrollen; prøvekørsel med 2 opgaver |
| (Frank) | – | kørslen af generatoren i PowerShell |
| 1b | Sonnet, medium | `kontrol.py`, hele `npm test`, Afklaret; stop til godkendelse |
| 2a | Opus, high | tag og gren; accepttest 1–8 (røde) |
| 2b | Opus, high | modellen, `spilplan-facit.ts`, "Tekster og tal til gennemgang" |
| (rådgiveren) | – | mock-up |
| 3a | Opus, high | tag og gren; accepttest 1–6 (røde); skemaet til Franks godkendelse |
| 3b | Opus, high | skærmene og appens linjer |
| 3c | Sonnet, medium | hele suiten, sprogtjek, `--spilplan`, skærmbilleder i `skaermbilleder\spilplan\` |
| Afslutning | Sonnet, medium | efter hvert "godkendt": flet, push, live-tjek (trin 3), arkivér specen efter trin 3, slet grenen, `../SYSTEM.md` |

Claude Code stopper efter hver session og skriver under Afklaret: valg, afvigelser og tokenforbruget i fire tal (nye input, skrevet til cachen, læst fra cachen og output). Frank sender `/usage` før og efter.

## Besked til Claude Code (session 1a)

> Læs `SPEC-spilplan.md`, `CLAUDE.md`, `../CLAUDE.md`, `tools/udspil/README.md` og kapitel 2 i `../planen-der-vinder.html`. Tag `main` som `v53-foer-spilplan-data`, og opret grenen `spilplan-data`. Lav session 1a: accepttest 1–5 for trin 1 (de skal være røde), generatoren og kontrollen i `tools/spilplan/` og en prøvekørsel med 2 opgaver pr. kontrakt i en midlertidig mappe. Kør testene i forgrunden. Skriv under Afklaret, og stop.

## Afklaret

- **Franks svar (2. dec., via den kritiske rådgiver):** de ti spørgsmål i version 1 er besvaret som anbefalet:
  1. taberreglen: trumfhåndens tre første kort pr. farve, kipninger regnet som mislykkede;
  2. intet udspil i v1;
  3. kun 3NT, 4♥ og 4♠ af Syd;
  4. ubegrænsede forbindelser;
  5. en kilde kræver mindst 20 %;
  6. alle kilder vises, sorteret efter chancen med de sikre først, og forklaringen siger, at den sikreste vælges;
  7. Find kilden: rigtigt, halvt eller forkert (forkert ved en forkert kilde eller intet valg);
  8. 300 opgaver pr. kontrakt; færre end 100 fordelinger til dobbeltdummy er tilladt, når de ikke bruges til at vælge opgaverne;
  9. eget spor Spilplan i Spilføring;
  10. tempo er ikke med i v1 og er første kandidat til v2.
- **Rådgiverens valg efter svarene:** 4♥ og 4♠ regnes som én kontrakttype, så datasættet er 300 + 300 = 600 opgaver (den kritiske rådgiver skrev 900; ret det, hvis 4♥ og 4♠ skal have 300 hver). Dobbeltdummy regnes på 50 fordelinger pr. opgave, fordi tallene kun bruges i facit.
- **De fire tekniske præciseringer:**
  - **Ekstreme trumfsidninger:** ikke taget med som foreslået. Tabere tælles kun i de tre første runder, og dér koster 5-0 ikke mere end 3-2; E K B 9 5 / D 8 3 giver allerede 0. Eksemplet E K x x x / x x x giver 1 taber (damen) under enhver regel, ikke 0. At se bort fra sidninger under 5 % ville kun ændre kort ud over det tredje, og dem tæller reglen ikke. Begge farver står nu i definitionen og i accepttest 2 i trin 2.
  - **Trumfhånden og den korte trumfhånd:** taget med. Trumfning og afkast regnes relativt til trumfen, Nord kan være trumfhånden, og generatoren skal give mindst en fjerdedel af den slags opgaver.
  - **Kilder med flere stik:** taget med. Kilden har chancen pr. ekstra stik; i v1 stiller Find kilden kun opgaver med underskud 1, men facit viser +2.
  - **Trumfningskilder:** taget med. Farven kræver en reel taber blandt de tre første kort, og summen af trumfninger er højst den korte trumfhånds trumf.

### Session 1a (2. december 2026, Claude Code)

Tagget `v53-foer-spilplan-data` står på `main` (`c42cda3`), og grenen `spilplan-data` er oprettet. Accepttest 1–5 står i `src/spilplan/data/` og er røde: 1–4 fejler, fordi datasættet ikke findes endnu (11 tests), og vagttesten i 5 er grøn, men `npm test` er rød, indtil generatoren har kørt. Generatoren og kontrollen står i `tools/spilplan/` med `README.md`, og `CLAUDE.md` har linjen om datasættet under Ufravigelige regler.

**Prøvekørslen:** 2 opgaver pr. kontrakttype i en midlertidig mappe tog 8 s, og `kontrol.py` tog 53 s med 0 afvigelser. Accepttestene mod prøven (`SPILPLAN_PROEVE` og `SPILPLAN_ANTAL=2`) er grønne, på nær kravet om Nord som trumfhånd i en fjerdedel af 4M-opgaverne, som 2 opgaver ikke kan opfylde (0 af 2). En prøve med 20 opgaver pr. kontrakttype tog 54 s, og kontrollen tog 66 s med 0 afvigelser. Alle 22 tests var grønne mod den, og Nord var trumfhånd i 5 af 20. Den fulde kørsel ventes at tage 15–30 minutter og kontrollen ca. 10 minutter.

**Claude Codes valg:**

1. **Sikre stik:** generatoren gennemløber alle sidninger og tager stikkene fra toppen, mens modparten lægger sine laveste kort. TS-kontrollen bruger en lukket regel: den værste sidning er, at én modspiller har alle modpartens kort. Begge giver specens tal i bogens spil og i definitionens eksempler, og de var enige om 4001 tilfældige farver.
2. **Garanterede stik (G):** generatoren regner et spil, hvor modparten først afgør, hvem af dem der har et kort, når det spilles (eller når en af dem ikke kan bekende). Det giver den bedste linjes garanti mod alle sidninger. TS-kontrollen har sit eget spil (spilførerens kort og antallet af modpartskort i hvert hul) og er tjekket mod Farvebehandlings spiltræ (`buildGame` med 100 %-målet) i bogens spil 2 og specens faste farver. Løserens CFR (`solve`) er for langsom til 300 opgaver i `npm test`: 138 s for 7 3 / K 8 5 4, når målet ikke er sikret, og spiltræet har op til 3 mio. knuder (10 s) for en 8-korts trumffarve.
3. **Kilderne (kun filtret):** en farve giver mindst ét stik mere end regnskabet med dobbeltdummy i mindst 20 % af sidningerne (farven for sig, sidningerne a priori), eller den korte trumfhånd kan trumfe en taber. Et stik mere i farvekontrakt er mindst (L − farvens tabere) + 1 stik, altså en taber mindre eller et afkast. Trumfningerne i en farve er min(farvens tabere, runderne efter den korte trumfhånds længde blandt de tre første, den korte trumfhånds trumf). Kilderne regnes kun ved underskud 1. Dobbeltdummy er gavmildt: E B 3 / D 10 5 giver 100 % for 2 stik, fordi kipningen altid tages den rigtige vej. Trin 2 kan derfor finde enkelte opgave 3-hænder uden en kilde på mindst 20 %.
4. **Udvalget:** en hånd til opgave 3 tages altid, en anden kun, mens der er færre end 150 af dem. Nord som trumfhånd har ingen kvote: i en simulering var Nord trumfhånd i 106 af 300 hænder (35 %). Generatoren skriver tallet, og accepttest 2 kræver mindst en fjerdedel. Kun 16 % af 3NT-hænderne har 8 sikre stik, så generatoren ser ca. 36.000 seeds i 3NT og ca. 3.000 i 4M.
5. **Filerne:** `src/spilplan/content/3NT.json` og `4M.json`. Hver opgave har `seed`, `kontrakt` (3NT, 4H eller 4S), `pbn` (én PBN-linje med Nord først og alle fire hænder) og `dd` (`faktisk` og 50 `fordelinger`: Syds stik). Bogens spil står under `faste` med `bog`; deres seed (1, 2 og 5) bruges kun til fordelingerne, og de skal ikke opfylde kravene (spil 5 har 30 hp). Rådata i `tools/spilplan/raa/` har også regnskabet, kilderne, `opgave3`, seedets plads i rækken (`nr`) og fordelingernes seeds. De skal i git som Find udspillets rådata, fordi testene læser dem.
6. **Fordelingerne:** de 26 kort, Nord og Syd ikke har, blandes i stigende orden med `shuffle` fra fordelingens seed; de første 13 gives til Øst og resten til Vest. Fordelingernes seeds er de første 50 tal fra `mulberry32(opgavens seed)` som i Find udspillet. Kontrakttypernes seeds er 2026120203 (3NT) og 2026120204 (4M).
7. **Dobbeltdummy:** generatoren bruger `solve_all_boards` med `OptimalOne` (Vest i udspil, og Syds stik er 13 minus Vests bedste udspil). Kontrollen bruger DDS-tabellen gennem `syds_stik` i `tools/udspil/dds.py`. Stikprøven er hver tyvende opgave (opgave 1, 21, …, 281: 15 pr. kontrakttype) og bogens spil.
8. **Testene:** accepttest 2 sammenligner også generatorens tal pr. farve (sikre stik, trumfhånd og tabere) med TS' egne, så en uenighed ses allerede i trin 1. Vagttesten i accepttest 5 tæller også nye filer, som git ikke ignorerer.
9. **Pythons sti:** `tools/udspil/` står bagest, fordi mappen også har et `generer.py` og et `kontrol.py`.

**Spørgsmål til Frank og rådgiveren:**

1. **K D x / x x (før kørslen):** definitionen giver 2 tabere. G er 1, fordi esset kan sidde efter K D (løseren giver 50 % for 2 stik). Accepttest 2 i trin 2 forventer 1. Generatoren følger definitionen. Anbefaling: tallet i accepttesten rettes til 2. Skal definitionen i stedet ændres, ændrer det generatorens filter, og så skal det ske før kørslen.
2. **Bogens kilder (trin 2):** definition 4 giver en kilde mere end specens tabel i to af bogens spil: ♦ K D 7 3 / E 6 4 i spil 2 (det fjerde ♦ til afkast ved 3-3, ca. 36 %) og ♥ 6 5 4 2 / E K 7 i spil 5 (det fjerde ♥ ved 3-3, ca. 36 %). Enten får tabellen de to kilder med, eller definitionen afgrænses. Generatoren påvirkes ikke.
3. **Margen til opgave 3 (før kørslen):** dobbeltdummy-filtret er gavmildt, så trin 2 kan finde færre end 150 opgaver med en rigtig kilde. Tallet `opgave3` i `opsaetning.json` kan hæves (fx til 165) før kørslen. Prisen er, at endnu flere 3NT-opgaver har 8 sikre stik (allerede halvdelen). Anbefaling: 150 som i specen.

**Tokenforbrug** (session 1a, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit): nye input 154, skrevet til cachen 296 750, læst fra cachen 17 399 443, output 168 639.

**Næste:** Frank kører generatoren (`tools/spilplan/README.md`); session 1b kører `kontrol.py` og hele `npm test` og skriver under Afklaret. Der er ikke flettet eller pushet.

### Rådgiverens svar på session 1a (2. december 2026)

Numrene følger Claude Codes spørgsmål. Frank afgør; rådgiveren anbefaler.

1. **K D x / x x:** Claude Code har ret, og definitionen står. Esset tager den ene honnør, og det tredje kort taber til modpartens knægt, så der er 2 tabere; en trumfning af tredje runde i den korte trumfhånd er en kilde, ikke en dækning. Fejlen lå i specens eksempel, og accepttest 2 i trin 2 er rettet til 2.
2. **Bogens kilder:** definitionen står, og tabellen er rettet. Spil 2 får ♦ (bordets fjerde ruder til afkast ved 3-3), og spil 5 får ♥ (det fjerde hjerter ved 3-3). Begge er rigtige kilder; bogen nævner dem ikke, fordi kapitlet viser én pointe pr. spil. Tabellen står i facits rækkefølge: de sikre først, så efter chancen.
3. **Margen til opgave 3:** 150 som anbefalet. Finder trin 2 færre end 150 med en kilde på mindst 20 %, rapporterer trin 2 tallet, og der laves en supplerende kørsel; datasættet laves ikke om.
4. **Afvigelsen (eget spil til G i stedet for `solve`):** rådgiveren anbefaler at godtage den, fordi løserens CFR er for langsom i `npm test`, og de to uafhængige metoder er enige om 4001 farver. Trin 2 skal stadig regne kildernes chancer med Farvebehandlings løser i `scripts/spilplan-facit.ts`. Session 2a måler tiden pr. farve og foreslår, hvordan chancerne regnes i rimelig tid (fx spiltræet `buildGame` i stedet for CFR, eller dubletter og x-kort slået sammen). Samme script kontrollerer G mod spiltræet for de farver, det regner, og stopper ved en uenighed.

### Session 1b (2. december 2026, Claude Code)

**Kontrollen:** `kontrol.py` gav **0 afvigelser** (33 opgaver: hver tyvende i begge kontrakttyper, 15 + 15, og bogens spil 1, 2 og 5; ca. 6 minutter). Hele `npm test` er grøn: 185 testfiler, 1472 tests bestået og 2 sprunget over (ca. 10 minutter).

**Datasættet:** 300 opgaver i 3NT og 300 i 4M, hertil bogens tre spil.

- **Opgave 3-hænder:** 150 i 3NT og 150 i 4M, i alt **300** (bogens spil ikke talt med; generatoren mærker også alle tre som opgave 3). Tallet bygger på generatorens filter; trin 2 regner kilderne med løseren.
- **4M-opgaver med Nord som trumfhånd:** **118 af 300** (39 %; kravet er mindst en fjerdedel). 57 af dem er opgave 3-hænder.

**Afvigelser:** `tools/spilplan/generer.py` havde en ucommittet rettelse fra kørslen, som er committet med: `skriv` prøver igen i op til 10 s, hvis Windows nægter at erstatte filen (`PermissionError`). `npm test` blev startet i forgrunden, men tog over værktøjets grænse på 10 minutter og kørte færdig i baggrunden.

**Tokenforbrug** (session 1b, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit): nye input 18, skrevet til cachen 85 156, læst fra cachen 666 662, output 2 953.

**Næste:** Franks godkendelse; derefter fletning (Afslutning). Der er ikke flettet eller pushet.

### Trin 1 flettet (2. december 2026)

Frank har godkendt trin 1. `spilplan-data` er flettet ind på `main` uden fast-forward i `37caad4` (før: `v53-foer-spilplan-data`), og grenen er slettet. Specen bliver i roden indtil trin 3.
