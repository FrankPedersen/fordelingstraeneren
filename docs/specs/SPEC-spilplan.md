# SPEC – Spilplan v1: tæl stik, tæl tabere, find kilden

2. december 2026 · rådgiveren · version 5 (4. december: trin 3 rettet efter mock-up'en og Franks valg, se Afklaret; version 4 indarbejdede Franks svar på session 2a)

Opgave H i `PLAN-aabne-opgaver.md` (bølge 4, Fordelingstræneren). Et nyt spor **Spilplan** i gruppen Spilføring, ved siden af Farvebehandling. Sporet træner andet skridt i Franks bog *Planen der vinder* (kapitel 2, Regnskabet):

- **Sans:** sikre stik tælles, "kun de stik, du kan tage lige nu, uden at afgive stikket".
- **Farve:** tabere tælles "set fra spilførerens hånd, korthold for korthold, med bordets kort som dækning".
- **Underskuddet:** "Mangler du to stik, skal du sige højt for dig selv, hvor de to skal komme fra": etablering af en lang farve, trumfning i den korte hånd, kipning og andre positionelle chancer.

Tempoet ("hvem har travlt"), forbindelserne (kapitel 4) og rækkefølgen af chancerne (kapitel 5) er ikke med i v1. Spilplan v2 (opgave Q) får dobbeltdummy i browseren og spil kort for kort.

Bridgeværdi: middel–høj (planens tabel). Størrelse S: tre leverancetrin som Modspil v2, hvert med egen gren og eget tag, og hvert flettes efter Franks godkendelse.

## Bogens regel som facit

Facit regnes i koden; intet tal tastes ind. Definitionerne:

1. **Sikre stik i en farve (sans):** det antal stik, parret kan tage i træk fra toppen af farven uden at afgive stikket, i den værste sidning af modpartens kort. Forbindelserne regnes ubegrænsede (som i Farvebehandlings bank). Fx E K D x x / x x x = 3, E D 5 / K 4 3 = 3, E K x x x x x / x x x x (de to manglende kort er små) = 7.
2. **Tabere i en farve (farvekontrakt):** set fra **trumfhånden** (den hånd i parret, der har flest trumf; ved lige mange Syd). I hver farve ses kun på trumfhåndens første tre kort: tabere = m − G_m, hvor m = min(L, 3), L er trumfhåndens længde i farven og G_m er farvens **garanterede stik i de første m runder**: det højeste antal af de stik, en linje giver i alle sidninger (med den anden hånds kort som dækning). Stik senere i farven (den anden hånds længde) dækker ikke en taber, så ♣73 over for ♣D86542 er 2 tabere. Farvens garanterede stik i alt (G, 100 %-målet i Farvebehandlings løser) bruges til kildernes chancer. Kipninger regnes derfor som mislykkede. Kort ud over det tredje er ikke tabere (bogens regel; trumfning og længde behandles som kilder). Inden for de tre første runder kan en skæv sidning (fx 5-0) ikke koste et stik, som en normal sidning ikke også koster, så G_m regnes i den værste sidning uden undtagelser: E K B 9 5 / D 8 3 = 0 tabere, og E K x x x / x x x = 1 taber (damen).
3. **Underskuddet:** sans: stikkene, kontrakten kræver, minus de sikre stik. Farve: tabere minus det antal, kontrakten har råd til (13 − stik, kontrakten kræver).
4. **Kilderne** til det manglende stik. En farve er en kilde, når den kan give mindst ét stik mere end regnskabet med en chance på mindst **20 %**. En kilde har chancen pr. antal ekstra stik (+1, +2 …), fx E K D x x / x x i sans: +1 og +2 med hver sin chance fra løseren. Facit viser kilderne sorteret efter chancen for +1, de sikre først, og forklaringen siger, at den sikreste kilde vælges ved bordet. For hver kilde viser facit typen og chancerne:
   - **Etablering af en lang farve** (sans: farven giver stik nr. sikre + 1; farve: bordets farve giver vindere, der kan bruges til afkast af tabere): chancen regnes med Farvebehandlings løser; typen er etablering, når mindst halvdelen af løserens chance kommer fra sidninger, linjen vinder i, også med Vest og Øst byttet om (fordelingen afgør). Er +1 sikkert (højst G), er typen etablering.
   - **Kipning og andre positionelle chancer:** samme regning; typen er kipning, når mindre end halvdelen af chancen kommer fra sidninger, linjen vinder i begge veje (honnørernes plads afgør).
   - **Trumfning i den korte trumfhånd** (kun farve): en sidefarve, hvor trumfhånden har tabere blandt de første tre kort, og hvor den korte trumfhånd (den med færrest trumf) har færre kort i farven og mindst én trumf. Antal trumfninger i farven = min(tabere i farven over den korte trumfhånds længde, den korte trumfhånds trumf), og summen over alle sidefarver er højst den korte trumfhånds trumf. Trumfhånden og den korte trumfhånd bestemmes af trumfen, ikke af, hvem der er spilfører: Nord kan være trumfhånden, og teksten siger kun "på bordet", når den korte trumfhånd er Nord. Afkast regnes på samme måde relativt til trumfhånden. Trumfningen regnes som sikker; overtrumfning og trumfudtræk regnes ikke med i v1 (forbehold i facit).

   Chancerne regnes a priori med Farvebehandlings løser (`solve` i `src/farvebehandling/solver/solve.ts`) som bibliotek; løseren ændres ikke. Hver farve regnes for sig.

**Bogens spil som accepttest** (fra `planen-der-vinder-opdateret.html`, kapitel 1, 2 og 5):

| Spil | Kontrakt | Regnskab | Kilder |
| --- | --- | --- | --- |
| 1 (♠E D 5 ♥8 7 4 ♦K 9 8 ♣E D 6 5 / ♠K 4 3 ♥E 5 2 ♦E D 7 6 ♣10 8 2) | 3NT af Syd | 8 sikre stik: ♠3 ♥1 ♦3 ♣1 | ♣ etablering, ♦ etablering (3-3) |
| 2 (♠D 8 3 ♥K 8 5 4 ♦K D 7 3 ♣6 4 / ♠E K B 9 5 ♥7 3 ♦E 6 4 ♣E 8 2) | 4♠ af Syd | 4 tabere: ♠0 ♥2 ♦0 ♣2; råd til 3 | ♣ trumfning på bordet (sikker), ♥ spil mod kongen (50 %), ♦ afkast på bordets fjerde ruder ved 3-3 (ca. 36 %) |
| 5 (♠K 7 3 ♥6 5 4 2 ♦K 9 2 ♣E B 3 / ♠E 6 4 ♥E K 7 ♦E D 8 3 ♣D 10 5) | 3NT af Syd | 8 sikre stik: ♠2 ♥2 ♦3 ♣1 | ♣ sikker, når kongen drives ud (etablering); +2 ved kipning (50 %), ♦ etablering (ca. 36 %), ♥ etablering (ca. 36 %) |

Bordet (Nord) står først. Chancerne i testen er løserens eksakte tal; "ca." er bogens. Tabellen viser kilderne, ikke rækkefølgen: facit sorterer efter definition 4 (de sikre først, så efter chancen for +1). I spil 1 og 5 nævner forklaringen, at bogens spil viser, hvorfor kipningen i ♣ vælges, når modparten har tempoet (tempo er v2).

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

Niveauerne findes i modellen (trin 2), men brugerfladen har ingen niveauer: forsiden har Dagens session og Vælg selv (Franks valg 4. december 2026, se Trin 3).

Sessionen, Leitner, streak, XP, niveauskift, lagring, eksport og import følger Modspil v1 (`src/modspil/training/` og `storage.ts`) som mønster, men koden ligger i sporets egen mappe.

---

# Trin 1: datasættet (uden brugerflade)

Gren `spilplan-data`, tag `v53-foer-spilplan-data`.

## Generatoren (`tools/spilplan/`, Python)

- Bruger `tools/udspil/rng.py`, `dealer.py` og `dds.py` (importeres; filerne ændres ikke) og samme venv (`tools/udspil/.venv`, endplay 0.5.12).
- **Opgaverne** er Nord–Syd-hænder fra `deal` med seeds, valgt efter krav:
  - **3NT:** ingen 8-korts majorfit, 24–28 hp tilsammen, ingen hånd med singleton eller renonce, sikre stik 6–9.
  - **4M:** 8+ korts fit i ♥ eller ♠ (den længste major er trumf; ved lige ♠), 22–28 hp, trumfhånden har 3–6 tabere (se Rettelse af taberreglen nederst). Trumfhånden kan være Nord eller Syd; mindst en fjerdedel af opgaverne har Nord som trumfhånd.
  - Til opgave 3 kun hænder med underskud 1 (3NT: 8 sikre stik; 4M: 4 tabere; underskud 2 kommer senere) og mindst én kilde efter Generatorens egen regning (kun filter; facit regnes i trin 2).
  - **Antal:** 300 opgaver i 3NT og 300 i 4M (4♥ og 4♠ tilsammen), heraf mindst 150 af hver til opgave 3 (4M: 104 efter rettelsen af taberreglen).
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
- **Chancerne regnes ikke i browseren:** `node scripts/spilplan-facit.ts` regner hver farve i datasættet med Farvebehandlings løser (dubletter én gang) og skriver `src/spilplan/content/farver.json` (genereres, rettes aldrig i hånden). Appen slår op. Dobbeltdummy i spiltræet er en øvre grænse: er den under 20 % for +1, kaldes løseren ikke, og farven er ikke en kilde (Franks svar på session 2a, punkt 4). Frank kører scriptet i PowerShell med `--shard` (`tools/spilplan/README.md`), og `--saml` skriver farver.json.
- **Uafhængig gennemregning** (kun til testene, som `bruteforce.ts` i Modspil): sikre stik og tabere regnes igen ved at gennemløbe alle sidninger af modpartens kort i farven, uden løseren.
- **Python og TS skal være enige:** generatorens sikre stik og tabere er lig med modellens for alle opgaver.

## Accepttest for trin 2 (skrives først og skal være røde)

1. Bogens spil 1, 2 og 5 giver tallene og kilderne i tabellen ovenfor.
2. Faste farver: E K D x x / x x x = 3 sikre; E D 5 / K 4 3 = 3; E K x x x x x / x x x x = 7; 7 3 / K 8 5 4 = 2 tabere; E 8 2 / 6 4 = 2 tabere; E K B 9 5 / D 8 3 = 0 tabere; E K x x x / x x x = 1 taber; K D x / x x = 2 tabere (esset kan tage en honnør, og det tredje kort taber til knægten); E D x / x x = 2 tabere; 7 3 / D 8 6 5 4 2 = 2 tabere. Kilder: E K D x x / x x i 3NT har +1 og +2 med løserens chancer; en 4M-hånd med Nord som trumfhånd har trumfningen i Syd; to sidefarver med plads til i alt tre trumfninger og to trumf i den korte trumfhånd giver højst to.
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

**Forbilledet** er mock-up'en "Spilplan – mockup" (Claude-artefakt, https://claude.ai/artifact/HTu7Av1kW7cDSyfCapJWqQ; kopi i `docs/specs/design/spilplan/`, lagt af rådgiveren 4. december og committet i 3a). Board 11C er facit; 11A og 11B er fravalgte varianter, og de andre facit-boards er tegnet med B's tabel, men skal bygges som 11C. Streak, XP og tider i mock-up'en er pynt. Er mock-up'en og specen uenige, gælder specen.

## Skærmene

- **Fælles:** `src/spilplan/ui/` med forsiden, sessionen, opgaven, facit og Indstillinger i samme HTML ved alle bredder. Under 1000 px én kolonne; fra 1000 px to spalter som de andre spor (bordet i venstre spalte på `board-column`, spørgsmålet og facit til højre). Bordet er klassisk med Nord · bordet øverst og Syd · dig nederst; i opgaven står Vest og Øst som "?", i facit med deres kort. ⓘ på begge sprog. Kun ♥ og ♦ er røde. Ingen hp ved hænderne i v1.
- **Ingen niveauer i brugerfladen** (Franks valg). Modellens niveauer (`src/spilplan/model/`) bliver liggende og bruges ikke af skærmene.
- **Forsiden** (board 1 og 13): overskriften Spilplan med ⓘ og en indledning; streak, XP og antallet af opgaver til repetition; kortet **I dag** med Start dagens session: fire opgaver blandet fra alle fire typer, med repetition (Leitner) som i Modspil; kortet **Vælg selv** med fire knapper (Én farve, Tæl stikkene, Tæl taberne, Find kilden), der hver starter en session med fire opgaver af den type, hvor Find kilden blander 3NT og 4♥/4♠; kortet **Bogens regel** med tre linjer (sans, farve, underskuddet; teksten i mock-up'en er rådgiverens forslag) og knappen Indstillinger. Begge slags sessioner giver XP og tæller i streak og i appens I dag, når status vises.
- **Opgavens hoved:** "Dagens session · opgave 2 af 4" eller "Vælg selv · opgave 1 af 4", og opgavetypen som mærke.
- **Bogens spil:** første gang Tæl stikkene, Tæl taberne og Find kilden trænes (i Dagens session eller Vælg selv), er første opgave af typen bogens spil 5, 2 og 1, med "bogens spil N" ved kontrakten. `spilplan:v1` husker, at spillet er vist, og det kommer ikke igen af sig selv.
- **Svarene:** opgave 0–2 med talpanelet (som Håndevalueringens `Talpanel`: display, 1–9, ⌫, 0 og Svar). Opgave 3 med fire farveknapper (flervalg, `aria-pressed`) og Svar. Svar er aktiv, også uden valg, og intet valg giver forkert (Franks valg).
- **Dommen:** rigtigt med ✓ i ok-farverne; forkert med ✕ på `fb-miss`-fladen som Modspil v2; halvt rigtigt med ½ på `fb-hit`-fladen (Franks valg, selv om `fb-hit` ellers kun bruges i Farvebehandling). Under dommen står "Dit svar: N" (opgave 0–2) eller "Dit valg: ♣" (opgave 3). I opgave 3 viser de fire farver efter svaret "✓ kilde" (valgt kilde, ok-kant), "kilde · mangler" (ikke valgt kilde, stiplet ok-kant), "ikke kilde" (ikke valgt) eller "ikke kilde · valgt" (stiplet grå kant på `bad-bg`).
- **Facit i opgave 1–3** (board 11C), i denne rækkefølge ved 390 px:
  1. dommen;
  2. **Regnskabet:** modellens intro-linje, en tabel med farve, Nord, Syd og sikre stik eller tabere ("(trumf)" ved trumffarven), rækken I alt og modellens sumlinje;
  3. **Kilderne, den sikreste først:** en tabel med farve, type, "+1 stik" og "+2 stik" med to decimaler eller "sikker" ("–", når der ikke er en chance), og i opgave 3 markeringen af de valgte farver. "(modparten kan få et stik i farven)" står som undertekst ved typen. En linje under tabellen forklarer kolonnerne. Derefter **I ord** med modellens sætninger, "Ved flere kilder vælges den sikreste." og i farve linjen om afkast;
  4. boksen **Tempoet** (rettelse 2) eller **Bogens pointe** (noterne i spil 1 og 5);
  5. **Alle fire hænder** med dobbeltdummy-linjerne;
  6. **Om tallene** foldet sammen (`<details>`) med forbeholdene;
  7. Næste opgave.

  Fra 1000 px står Alle fire hænder i venstre spalte og resten til højre i samme rækkefølge.
- **Facit i opgave 0** (board 4): dommen, reglen (modellens intro-linje) og en ny linje, der forklarer farven (Franks valg). Tabere: "Syd har 2 kort i ♥, og farven giver 0 garanterede stik med bordets ♥ 9654 som dækning. Af Syds 2 første kort er 2 tabere." (trumfhånden og den anden hånd navngives efter, hvem der er trumfhånd). Sikre stik: "♦ D986 / E52: 1 stik kan tages fra toppen uden at afgive stikket, også i den værste sidning." Engelsk tilsvarende.
- **Indstillinger** (board 2): kun Dine data med eksport og import (resumé før erstatning, seneste eksport) som Modspil. Intet niveauvalg.
- **Lagring** i `spilplan:v1` (nyt skema, godkendes af Frank i 3a): bunken til repetition, streak, XP, sessionerne, hvilke af bogens spil der er vist, og seneste eksport.
- **Appen:** én linje i `src/app/tracks.ts` (kortet i Spilføring efter Analyse, `TRACK_ITEMS` med ⓘ), ruten i `App.tsx` (indlæses dovent), `status.ts` (læser `spilplan:v1` uden at skrive) og afsnittet i `GuideScreen.tsx`. Forsiden får seks spor, og Spilplan tæller med i I dag.
- `SPEC.md` får ikke sporet (som de andre spor); `CLAUDE.md` får afsnittet Spilplan.
- **Tekster til gennemgang:** alle nye tekster (forsiden, Vælg selv, Bogens regel, kolonnerne, I ord, Tempoet, Bogens pointe, Om tallene, farvernes tilstande, opgave 0-linjerne og ⓘ) står på dansk og engelsk under Afklaret i 3b, og Frank godkender dem før fletning. ⓘ-teksterne er Franks.

Fire rettelser fra gennemgangen af session 2c (Franks svar 4. december 2026) laves i 3b, og 3a skriver tests for dem:

1. Noten i spil 1 (`BOG_NOTER` i `forklaring.ts`) bliver: "Bogens spil 1 viser, hvorfor ♣ alligevel spilles som kipning mod bordet: taber den, får Øst stikket, og Vest med hjerterne må ikke komme ind. Den farlige hånd er ikke med her." / "Deal 1 in the book shows why ♣ is still played as a finesse towards dummy: if it loses, East wins the trick, and West with the hearts must not get in. The danger hand is not included here." Den står i boksen Bogens pointe.
2. Holder dobbeltdummy i under 5 af 10 fordelinger (under 25 af 50), får facit boksen Tempoet med linjen: "Kontrakten går ned i de fleste fordelinger (dobbeltdummy). En typisk årsag er tempoet: modparten kommer først til og tager sine stik." / "The contract fails in most deals (double dummy). A typical cause is tempo: the opponents get in first and take their tricks."
3. "sikker for ét stik mere …, sikker for to stik mere" skrives sammen til "sikker for ét og to stik mere" (engelsk tilsvarende), med "(modparten kan få et stik i farven)" efter, når den gælder. I tabellen står "sikker" i begge kolonner.
4. Ved underskud over 2 i opgave 1 og 2 får facit linjen: "Chancerne er regnet for op til to stik mere pr. farve; et større underskud kræver flere farver." / "The odds are computed for up to two more tricks per suit; a larger deficit needs several suits." Den står under tabellen over kilderne.

## Accepttest for trin 3 (skrives først og skal være røde)

1. Spilplan står på appens forside i Spilføring med streak og ⓘ og tæller med i I dag.
2. Dagens session kører fra start til status i jsdom på dansk og engelsk og trækker fra alle fire typer (1000 seeds); Vælg selv trækker kun den valgte type, og Find kilden både 3NT og 4♥/4♠. Svarene gemmes i `spilplan:v1`, og eksport og import bevarer dem.
3. Forsiden og Indstillinger viser intet niveau, og svarene ændrer ikke, hvilke typer der trækkes.
4. Første gang Tæl stikkene, Tæl taberne og Find kilden trænes, er første opgave bogens spil 5, 2 og 1 med "bogens spil N"; anden gang kommer spillet ikke af sig selv.
5. Facit for bogens spil 1, 2 og 5 viser regnskabet farve for farve, kilderne i tabellen med to decimaler (fx 95,16 % og 26,48 % i spil 1), I ord, alle fire hænder og dobbeltdummy, i rækkefølgen ovenfor; Om tallene er foldet sammen.
6. De fire rettelser: spil 1's nye note; Tempoet ved under 5 af 10 (3NT-opgave 10 og 3NT-opgave 2, 4M-opgave 2) og ikke ved 5 af 10 eller mere (spil 1); "sikker for ét og to stik mere" (3NT-opgave 1 og 3NT-opgave 10); linjen ved underskud over 2 (3NT-opgave 1) og ikke ved 1–2.
7. Find kilden: rigtigt, halvt og forkert med farvernes fire tilstande; Svar uden valg giver forkert.
8. Facit i opgave 0 har den nye linje (♦ D986 / E52 og ♥ 9654 / 87 som ovenfor).
9. Ingen dansk tekst på de engelske skærme; fagordstesten, bydeformstesten og sprogtjekket er grønne.
10. `node scripts/tjek-bred-layout.mjs --spilplan` finder ingen vandret scroll ved 320, 390 og 1280 px, og de eksisterende sammenligninger er uændrede.
11. `npm test` er grøn, og de andre spor er uændrede (vagttest som `intet-andet.test.ts`).

---

## Afgrænsning (gælder alle trin)

| Sted | Må ske | Må ikke ske |
| --- | --- | --- |
| `src/spilplan/`, `tools/spilplan/` | alt nyt | – |
| `scripts/spilplan-facit.ts` | ny | – |
| `src/farvebehandling/`, `src/modspil/`, `tools/udspil/` | bruges som bibliotek | ændres |
| `src/app/tracks.ts`, `App.tsx`, `status.ts`, `screens/GuideScreen.tsx` | trin 3: sporet som beskrevet | andre spor |
| `scripts/tjek-bred-layout.mjs` | trin 3: flaget `--spilplan` | de eksisterende tjek |
| `docs/specs/design/spilplan/` | trin 3: mock-up'ens kopi (committes i 3a) | – |
| `src/spilplan/model/` (trin 2's tests) | trin 3: de fire rettelser, opgave 0-linjen og bogens spil i sessionen; trin 2's tests rettes kun for dem | andre ændringer af regnskab, kilder og chancer |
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
| 2b | Opus, high | modellen, `spilplan-facit.ts` med prøvekørsel, realitetstjekket (accepttest 6) |
| (Frank) | – | kørslen af `spilplan-facit.ts` i PowerShell |
| 2c | Sonnet, medium | `--saml`, kontrollen, hele `npm test` og "Tekster og tal til gennemgang" med chancerne; stop til godkendelse |
| (rådgiveren) | – | mock-up |
| 3a | Opus, high | tag og gren; accepttest 1–6 (røde); skemaet til Franks godkendelse |
| 3b | Opus, high | skærmene og appens linjer |
| 3c | Sonnet, medium | hele suiten, sprogtjek, `--spilplan`, skærmbilleder i `skaermbilleder\spilplan\` |
| Afslutning | Sonnet, medium | efter hvert "godkendt": flet, push, live-tjek (trin 3), arkivér specen efter trin 3, slet grenen, `../SYSTEM.md` |

Claude Code stopper efter hver session og skriver under Afklaret: valg, afvigelser og tokenforbruget i fire tal (nye input, skrevet til cachen, læst fra cachen og output). Frank sender `/usage` før og efter.

## Besked til Claude Code (session 1a)

> Læs `SPEC-spilplan.md`, `CLAUDE.md`, `../CLAUDE.md`, `tools/udspil/README.md` og kapitel 2 i `../planen-der-vinder-opdateret.html`. Tag `main` som `v53-foer-spilplan-data`, og opret grenen `spilplan-data`. Lav session 1a: accepttest 1–5 for trin 1 (de skal være røde), generatoren og kontrollen i `tools/spilplan/` og en prøvekørsel med 2 opgaver pr. kontrakt i en midlertidig mappe. Kør testene i forgrunden. Skriv under Afklaret, og stop.

## Besked til Claude Code (session 3a)

> Læs `SPEC-spilplan.md` (Trin 3 og "Franks svar på mock-up'en" under Afklaret), `CLAUDE.md`, `../CLAUDE.md` og mock-up'en i `docs/specs/design/spilplan/` (board 11C er facit; 11A og 11B er fravalgt). Tag `main` som `v55-foer-spilplan-skaerme`, og opret grenen `spilplan-skaerme`. Commit specen og mock-up'ens kopi på grenen. Lav session 3a: accepttest 1–11 for trin 3 (de skal være røde) og forslaget til skemaet `spilplan:v1` til Franks godkendelse. Kør testene i forgrunden. Skriv under Afklaret (valg, afvigelser og tokenforbruget i fire tal), og stop.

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

### Session 2a (2. december 2026, Claude Code)

Tagget `v54-foer-spilplan-model` står på `main` (`9445f76`), og grenen `spilplan-model` er oprettet. Måleskripterne ligger i `../_lab/spilplan-tid/` uden for repoet (`kombinationer.ts`, `stikproeve.ts`, `maal.ts` med `et-kald.ts`, `byg.ts`, `dd.py` og `rapport.ts`; resultaterne i `kombinationer.txt` og `rapport.txt`).

#### Del 1: løserens tid

**Kombinationerne.** Datasættet har 2412 farver (603 opgaver × 4, bogens spil med). Med nøgle (a), de præcise kort, er det **2403** kombinationer; med nøgle (b), hvor Nord–Syds kort under modpartens laveste kort er x, er det **2402**. 1110 kombinationer har x-kort, men kun to falder sammen: modparten har næsten altid et af de laveste kort, og x-kortene fordeler sig sjældent ens på Nord og Syd.

| Farvens længde (N + S) | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nøgle (a) | 3 | 32 | 152 | 414 | 635 | 584 | 365 | 162 | 47 | 9 |
| Nøgle (b) | 3 | 32 | 152 | 413 | 635 | 584 | 365 | 162 | 47 | 9 |

**Målene** (nøgle (a); +1 og +2 fra 3NT og 4M, hvert mål én gang pr. kombination): 4806 par (kombination, mål). **1439** mål er over den længste hånd (chancen 0, løseren kaldes ikke), og **505** kombinationer har derfor intet mål tilbage. 551 mål er højst G (chancen 1; G er nok), og i 157 kombinationer er G nok til alle mål. Tilbage er **2816 mål i 1741 kombinationer**, der kræver CFR (nøgle (b): 2814 i 1740):

| Længde | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10–11 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Kombinationer / mål med CFR | 3 / 4 | 31 / 49 | 142 / 243 | 374 / 674 | 550 / 908 | 459 / 703 | 175 / 228 | 7 / 7 | 0 / 0 |

**Tiden.** Stikprøven er 30 kombinationer: 1–5 pr. længde fra 2 til 9 kort, de to med flest sidninger blandt 8- og 9-korts farverne og 7 3 / K 8 5 4 (målene 1, 2 og 3 stik). Det gav 44 CFR-kald og 30 G-kald, hvert i sin egen proces med et loft på 60 s og tre processer ad gangen.

- **CFR** (`solve` med målene i punkt 2, `buildGame` medregnet) pr. kombination: **median 13,9 s, 90 %-fraktil over 60 s, største over 60 s**; 8 af 30 kombinationer gik over 60 s. Pr. kald: median 12,9 s, og 10 af 44 gik over 60 s. Farver med 2–5 kort tog højst 18 s, 6–7 kort 13 s til over 60 s, og 4 af 5 farver med 8 kort gik over 60 s.
- **G** (`buildGame` med 100 %-målet for G og G + 1 og et rent sikret-tjek i træet) pr. kombination: **median 0,6 s, 90 %-fraktil 3,7 s, største 11,5 s** (8 6 4 / E K B 9 2). G fra trin 1's kontrol var enig med spiltræet i alle 60 G-kald.
- **Kaldene over 60 s:** træerne har 0,4–2,6 mio. items (bygget uden CFR). De færdige kald med over 100.000 items brugte 66–195 µs pr. item (median 125), så et tungt kald skønnes til ½–8 minutter.
- **Nøgle (b) mod (a):** de 10 kombinationer med x-kort i begge hænder er regnet igen med den anden fordeling af x-valørerne. 26 kald gav præcis de samme tal (tæller, nævner, certificering og de vindende sidninger), og 4 gik over 60 s i begge.

**Forventet samlet tid for `spilplan-facit.ts`** (middel pr. længde i stikprøven gange antallet; et kald over 60 s regnet som 60 s til den nedre grænse og som items × tid pr. item til skønnet): de 2816 CFR-kald tager **mindst 18 procestimer, skønnet 35** (49 med 90 %-tiden pr. item), og ca. 570 kald ventes over 60 s. G mod spiltræet for alle 2403 kombinationer tager ca. 0,7 procestimer.

**Bogens farver** (tiden for ét kald med CFR; "over" betyder over den længste hånd):

| Spil | Farve (Nord / Syd) | +1 | +2 |
| --- | --- | --- | --- |
| 1 | ♠ E D 5 / K 4 3 | over | over |
| 1 | ♥ 8 7 4 / E 5 2 | 0 % (6,2 s) | 0 % (0,3 s) |
| 1 | ♦ K 9 8 / E D 7 6 | 47,74 % (4,7 s) | over |
| 1 | ♣ E D 6 5 / 10 8 2 | over 60 s | over 60 s |
| 2 | ♠ D 8 3 / E K B 9 5 | over | over |
| 2 | ♥ K 8 5 4 / 7 3 | 50,48 % (43,3 s) | 0 % (48,6 s) |
| 2 | ♦ K D 7 3 / E 6 4 | 35,53 % (23,5 s) | over |
| 2 | ♣ 6 4 / E 8 2 | 0 % (16,1 s); trumfningen er kilden | 0 % (0,9 s) |
| 5 | ♠ K 7 3 / E 6 4 | 0 % (6,5 s) | over |
| 5 | ♥ 6 5 4 2 / E K 7 | 35,53 % (2,0 s) | 0 % (0,4 s) |
| 5 | ♦ K 9 2 / E D 8 3 | 47,74 % (23,5 s) | over |
| 5 | ♣ E B 3 / D 10 5 | 100 % (G = 2) | 50,00 % (17,4 s) |

Specens faste farver: E K D x x / x x (som E K D 5 4 / 3 2) +1 83,98 % og +2 35,53 % på 0,1 s; 7 3 / K 8 5 4 med 1 stik 50,48 % (38,2 s), 2 stik 0 % (43,0 s) og 3 stik 0 % (2,8 s); G for de seks taberfarver på højst 0,8 s.

**Direkte i en test** (højst 30 s pr. testfil; målt med tre processer ad gangen, så under hele `npm test` kan det tage dobbelt så lang tid, og grænsen er derfor 5 s pr. kald): ♦ K 9 8 / E D 7 6 i spil 1 (4,7 s), ♥ 6 5 4 2 / E K 7 i spil 5 (2,4 s), E K D x x / x x (0,1 s) og G for alle bogens og specens faste farver (højst 2,3 s). Fra farver.json: ♣ i spil 1, ♥ og ♦ i spil 2, ♦ og ♣'s +2 i spil 5, 7 3 / K 8 5 4 som kilde og målene med chancen 0.

#### Forslaget

1. **Nøgle (a).** Nøgle (b) giver de samme tal, men sparer kun én kombination, så farver.json bruger de præcise kort.
2. **`buildGame`, hvor det er nok:** et mål over den længste hånd har chancen 0, og et mål højst G har chancen 1. G kontrolleres med spiltræet (100 %-målet for G og G + 1) for hver kombination, og kørslen stopper ved en uenighed (accepttest 3).
3. **Dobbeltdummy i spiltræet som øvre grænse** (`buildGame`, sidning for sidning med åbne kort, uden CFR): løserens chance er højst dobbeltdummy-chancen. Er den for +1 under 20 %, er farven ikke en kilde, og løseren kaldes ikke; +2 regnes kun for kilder, og er dobbeltdummy-chancen 0, er chancen 0. Alle kilders chancer er stadig løserens, og farver.json skriver grænsen som `kilde: 'dobbeltdummy'`. Det halverer kaldene til **1377 mål i 1079 kombinationer** (regnet med generatorens dobbeltdummy i `farve.py`) og giver **mindst 12 procestimer, skønnet 25** (36), med ca. 440 kald over 60 s. Prisen: farver.json har kun løserens chance for +1 i de farver, der kan være kilder.
4. **Kørslen hos Frank i PowerShell** som generatoren og `scripts/solve.ts`: `node scripts/spilplan-facit.ts --shard i/n` i fx 10 processer med et mellemlager (én fil pr. kombination), så den kan afbrydes og fortsætter, med fremdrift og forventet tid; `--saml` skriver farver.json. Med 10 processer ventes **ca. 2½ time** (1¼–3½) med punkt 3 og ca. 3½ time (2–5) uden. Sessionsplanen får så "(Frank) kørslen af `spilplan-facit.ts`" efter 2b og en session 2c med kontrollen, hele `npm test` og Afklaret, som i trin 1.
5. **`npm test`** kører ikke CFR på hele datasættet: testene læser farver.json, regner tælleren igen ud fra sidningerne og regner kun en stikprøve med løseren (25 mål med højst 3000 knuder) og de tre farver ovenfor.

Chancerne regnes dermed med Farvebehandlings løser inden for specen, og sessionen er fortsat med del 2. Punkt 3 og 4 venter på Franks ja; testene virker med og uden punkt 3 (farver.json skriver valget i `valg`).

#### Del 2: accepttest 1–8 (røde)

Testene ligger i `src/spilplan/model/`: `bog.test.ts` (1), `faste.test.ts` (2), `gennemregning.test.ts` (3), `python.test.ts` (4), `kilder.test.ts` (5), `realitet.test.ts` (6, rapport), `niveauer.test.ts` (7) og `sprog.test.ts` (8). Scriptets test er `spilplan-facit.test.ts`, og `intet-andet.test.ts` er vagttesten for trin 2. Testhjælpen er `hjaelp.ts`, og den uafhængige gennemregning er `bruteforce.ts`.

**Claude Codes valg:**

1. **Scriptets test** står ved siden af modellens tests, fordi Afgrænsningen kun tillader `scripts/spilplan-facit.ts` i `scripts/`.
2. **Modulerne** er stubbe med færdige typer, der kaster "ikke bygget": `farve.ts` (sikre stik, G og tabere), `regnskab.ts` (regnskabet med `basis`, regnskabets stik pr. farve, og trumfningerne pr. farve og i alt), `farver.ts` (farver.json's format), `chancer.ts` (regningen bag farver.json; kun til scriptet og testene, fordi den bruger løseren), `kilder.ts`, `datasaet.ts`, `opgaver.ts` (niveauerne, puljen og opgaven), `dom.ts` og `forklaring.ts`. `ikkeBygget.ts` slettes i 2b.
3. **farver.json:** nøglen er de præcise kort (AKQJT…, "/" imellem og "-" for en renonce). Hvert mål har `kilde` (umulig, G, dobbeltdummy eller loeser), chancen, løserens tæller og nævner, certificeringen, de vindende sidninger som "1"/"0" i spiltræets orden og træets antal knuder. `dele` gør det muligt at opregne sidningerne og deres vægte uden løseren, og scriptets test regner tælleren igen med binomialkoefficienter.
4. **Den uafhængige gennemregning:** sikre stik i hver sidning, hvor modspillerne lægger deres laveste kort først, og et stik er sikkert, når parret slår modspillernes højeste kort, der stadig er ude; G som et spil, hvor mængden af sidninger, der stemmer med de spillede kort, føres med. Den er enig med trin 1's kontrol om sikre stik, hele G og tabere for alle 2403 kombinationer (ca. 9 s; den del af accepttest 3 er grøn).
5. **Opgave 0** spørger om sikre stik i en farve fra en 3NT-opgave og om tabere i en farve fra en 4M-opgave, hvor trumfhånden kendes. **Niveau 5** bruger alle fire arter: opgave 1 (3NT), opgave 2 (4M) og opgave 3 i begge.
6. **Kilderne:** én pr. farve; kan en farve både trumfes og etableres, står den som trumfning (sikker). Sorteringen er de sikre først, så chancen for +1, og ved lige chance ♠ ♥ ♦ ♣. +2 står kun med, når chancen er over 0.
7. **Trumfningstestene** bruger en konstrueret hånd med Nord og med Syd som trumfhånd (trumfhånden ♠ E K D B 3 2 ♥ E 6 5 ♦ E 6 ♣ E K; den korte ♠ 5 4 ♥ – ♦ 2 ♣ D B 10 9 8 7 6 5 4 3): ♥ har plads til 2 trumfninger og ♦ til 1, men den korte trumfhånd har kun 2 trumf. Farverne er små, så scriptets regning bruges direkte.
8. **Accepttest 6** skriver rapporten i testens udskrift; session 2b sætter afvigelserne ind under Afklaret.

**Afvigelser:**

- Målingen kørte tre processer ad gangen (fire i én bid), så tiderne kan være op til ca. 20 % længere end alene: A 8 4 / D 6 5 3 2 med 4 stik tog 49,6 s i den ene fordeling af x-kortene og over 60 s i den anden, med samme træ.
- Til skønnet byggede `byg.ts` træerne bag kaldene over 60 s uden CFR (i forgrunden). Dobbeltdummy-tallene i forslagets punkt 3 er regnet med generatorens `farve.py`, ikke med spiltræet.
- Session 1a målte 7 3 / K 8 5 4 til 138 s; her tog de tre mål 38 s, 43 s og 3 s.
- Accepttest 1 følger tabellen, selv om typereglen og definitionerne giver noget andet i tre farver (spørgsmål 1 og 2 nedenfor), så den bliver rød for dem, indtil det er afgjort.

**Testenes status** (`npx vitest run src/spilplan`): 13 testfiler, 9 røde og 4 grønne; **40 røde tests** og 28 grønne. 23 er røde, fordi modellen ikke er bygget ("ikke bygget"), 16, fordi farver.json mangler ("farver.json mangler – kør spilplan-facit.ts"), og 1, fordi "Tekster og tal til gennemgang" endnu ikke står under Afklaret. Grønne er trin 1's tests, de to vagttests, selvkontrollen af gennemregningen og testen af fejlbeskeden. Fagordstesten og bydeformstesten (`npx vitest run src/sprog`) er grønne, `node scripts/sprogtjek.ts` finder ingen ukendte ord, og `tsc` er ren. Hele `npm test` er ikke kørt.

**Spørgsmål til Frank og rådgiveren (før 2b):**

1. **Typen af ♦ i spil 1 og 5.** Specens regel (etablering, når sidningerne, linjen vinder i, er de samme med Vest og Øst byttet om) giver kipning for ♦ K 9 8 / E D 7 6 og ♦ K 9 2 / E D 8 3: løserens linje til 4 stik (47,74 %) vinder også i nogle 4-2-sidninger i kun én retning, og de symmetriske sidninger giver 24,55 af de 47,74 procentpoint (51 %). Tabellen siger etablering. Reglen er streng: E K 8 7 4 / D 9 5 3 med 5 stik (95,22 %) er også kipning, fordi linjen tager kipningen mod knægten ved 4-0, selv om 95 % af chancen er symmetrisk. Mulighederne: (a) reglen står, og tabellen får kipning; (b) reglen bliver "etablering, når mindst halvdelen af chancen kommer fra sidninger, linjen vinder i begge veje". (b) giver etablering for ♦ i spil 1 og 5, mens K 8 5 4 / 7 3 (2 % symmetrisk) og kipningen til +2 i ♣ E B 3 / D 10 5 (0 %) stadig er kipning; men ♦ ligger lige over grænsen. Anbefaling: (b).
2. **♣ E B 3 / D 10 5 i spil 5.** Efter definitionerne giver ♣ +1 sikkert: G = 2, fordi kongen kan drives ud (sikre stik 1). +2 er kipningen med 50,00 %. Tabellen siger "♣ kipning (ca. 50 %)"; bogens pointe er tempoet (stikket må ikke afgives), som ikke er med i v1. Mulighederne: (a) tabellen får "♣ sikker (kongen drives ud), +2 kipning 50 %", og typen er etablering; (b) en kilde i sans må ikke afgive stikket, hvilket er tempo og hører til v2. Anbefaling: (a).
3. **Rækkefølgen i spil 1.** Chancen for +1 i ♣ E D 6 5 / 10 8 2 kendes først fra farver.json. Er den over 47,74 % (♦'s), står ♣ før ♦ i facit, modsat tabellen. Accepttest 1 tjekker derfor kun kilderne i spil 1, og rækkefølgen tjekkes generelt i accepttest 5.
4. **Forslagets punkt 3 og 4:** dobbeltdummy som øvre grænse og kørslen hos Frank med en session 2c.

**Tokenforbrug** (session 2a, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit): nye input 142, skrevet til cachen 381 031, læst fra cachen 17 953 581, output 201 296.

**Næste:** Frank og rådgiveren afgør spørgsmål 1–4; session 2b bygger modellen og `spilplan-facit.ts`. Der er ikke flettet eller pushet.

### Franks svar på session 2a (2. december 2026)

1. **Typen:** etablering, når mindst halvdelen af løserens chance kommer fra sidninger, linjen vinder i, også med Vest og Øst byttet om; ellers kipning. Definition 4 er rettet.
2. **♣ E B 3 / D 10 5 i spil 5:** tabellen får "♣ sikker, når kongen drives ud (etablering); +2 ved kipning (50 %)". Forklaringen nævner, at bogens spil viser, hvorfor kipningen vælges, når modparten har tempoet (tempo er v2).
3. **Rækkefølgen i spil 1:** tabellen viser kilderne, ikke rækkefølgen (noten under tabellen); facit sorterer efter specens regel.
4. **Forslagets punkt 3 og 4** er godkendt: dobbeltdummy som øvre grænse, regnet med spiltræet i scriptet (ikke `farve.py`), og kørslen hos Frank i PowerShell med `--shard`, mellemlager, fremdrift, forventet tid og hukommelsen pr. proces; `--saml` skriver farver.json. Sessionsplanen har fået "(Frank) kørslen af `spilplan-facit.ts`" og session 2c (Sonnet, medium): `--saml`, kontrollen, hele `npm test` og "Tekster og tal til gennemgang" med chancerne.

### Session 2b (2. december 2026, Claude Code)

Modellen står i `src/spilplan/model/` (stubbene er erstattet, og `ikkeBygget.ts` er slettet), `scripts/spilplan-facit.ts` er skrevet, og `tools/spilplan/README.md` har afsnittet "Kildernes chancer (trin 2)" om kørslen. Specen er rettet efter Franks svar (definition 4, tabellen med noten under, Trin 2 og sessionsplanen), og linjen om datasættet i `CLAUDE.md` nævner farver.json. Lab-scripts til målingerne ligger uden for repoet i `../_lab/spilplan-2b/` og `../_lab/spilplan-realitet/`.

#### Modellen og scriptet

- `farve.ts`: sikre stik (den værste sidning er, at én modspiller har alle modpartens kort; en lille tabel fordeler vinderne og de små kort på runderne), G (et spil, hvor modparten først afgør, hvem af dem der har et kort, når det spilles) og tabere. Modulet bruger hverken løseren eller spiltræet, så appen kan regne regnskabet i browseren.
- `regnskab.ts`: regnskabet i 3NT og 4♥/4♠ med `basis` og trumfningerne, som `regnskab.py`.
- `kilder.ts`: kilderne med typen efter Franks svar 1 (sidningernes vægt a priori med BigInt; den byttede sidning har samme vægt) og sorteringen.
- `chancer.ts` (kun scriptet og testene): spiltræet, G-kontrollen, dobbeltdummy pr. sidning i træet, løseren (`solveGame`) og reglen for målene (`regnMaalene`), som scriptet og `regnFarve` deler, så de giver de samme tal.
- `farver.ts`, `datasaet.ts` (PBN og den dovne hentning; farver.json hentes med `import.meta.glob`, så appen kan bygges, før filen findes), `opgaver.ts`, `dom.ts` og `forklaring.ts` (al tekst som `{ da, en }`).
- `scripts/spilplan-facit.ts`: del 1 regner grænserne (sikre stik, G kontrolleret mod spiltræet, delene og dobbeltdummy for hvert mål, der kan blive brug for), del 2 løseren for de mål, der kan være kilder, de tungeste først. Mellemlageret har én fil pr. farvekombination og skrives efter hvert mål. `--saml` regner reglen igen ud fra mellemlageret og skriver farver.json med én linje pr. farvekombination; mangler noget, skrives filen ikke. Flere valg: `--kun-graenser`, `--uden-dobbeltdummy`, `--kun`, `--farve` og `--ud`.

#### Claude Codes valg

1. **Grænsen for +2:** +2 regnes kun, når +1 er en kilde (G eller løserens chance på mindst 20 %), og løseren springes over, når dobbeltdummy for +2 er 0. Er det samme mål +1 for én basis og +2 for en anden, gælder den strengeste regel (løseren kaldes, når dobbeltdummy er over 0). Målene regnes stigende, så +1 altid er afgjort, før +2 vurderes.
2. **G i en farve, hvor trumfhånden er renonce:** `garanti` er 0 som i `regnskab.py`, fordi farven ikke har tabere; accepttest 4 sammenligner feltet.
3. **Trumfning:** chancerne er +1 … +n med chancen 1, hvor n er trumfningerne i farven, og `stik` er antallet af trumfninger. En farve, der både kan trumfes og etableres, står som trumfning.
4. **Puljerne:** de 300 opgaver pr. kontrakttype; bogens spil står ikke i dem, fordi de ikke skal opfylde kravene (spil 5 har 30 hp). Opgave 0 spørger kun om en farve, hvor parret har kort (3NT), eller hvor trumfhånden har kort (4♥/4♠). Facit og puljer regnes én gang pr. datasæt.
5. **Teksterne:** dobbeltdummy siger "i alle 50 fordelinger", "over 9 af 10" og "under 1 af 10" i stedet for "ca. 10 af 10" og "ca. 0 af 10". En sikker kilde i sans har "(modparten kan få et stik i farven)", fordi sikre stik tages uden at afgive stikket. Facit i 3NT har forbeholdet om tempoet, og spil 5 har noten fra Franks svar 2. "Ved bordet" (spil i praksis) er undgået, fordi bordet er Nord; forklaringen siger "Ved flere kilder vælges den sikreste."
6. **Sprogtjekket:** hunspell kender ikke "overtrumfning", "trumfninger" og "Trumfningerne", og `scripts/ordliste.txt` ligger uden for specens afgrænsning, så teksterne er skrevet om ("trumfning giver højst to stik i alt", "at modparten trumfer over").
7. **Testene:** `typeEfterReglen` i `hjaelp.ts` følger Franks svar 1 med testens egne vægte; `bog.test.ts` følger den rettede tabel (♣ i spil 5 er sikker etablering, og +2 er kipning efter reglen); `SPILPLAN_FARVER` lader testene læse en prøve, og så tjekker accepttest 5 kun de opgaver, hvis fire farver står i prøven.
8. **Rækkefølgen i scriptet:** farvekombinationerne fordeles på processerne efter længde og antal sidninger, så de tunge spredes, og hver proces regner løseren for de tungeste først, så hukommelsen og tiden ses tidligt.
9. **Vitest** køres fra PowerShell: fra Git Bash fejler hver testfil med "Cannot read properties of undefined (reading 'config')", også trin 1's tests.

#### Prøvekørslen

I en midlertidig mappe: bogens farver (11 af 12; ♣ E D 6 5 / 10 8 2 i spil 1 tog over 60 s i 2a) og specens faste farver uden for datasættet (`--farve AKQ32/654:3`, `AK97654/QJT8:7`, `732/AK654:4`, `43/KQ2:1`, `43/AQ2:1` og `AKQ54/32:3`): 17 farvekombinationer og 27 mål (6 umulige, 1 G, 8 dobbeltdummy og 12 til løseren) på 89 s, højst 0,8 GB. Alle løserens kald var under 60 s (højst 25,8 s, K 8 5 4 / 7 3), og chancerne er 2a's (fx 50,48 %, 47,74 %, 35,53 % og 50,00 %).

Bagefter blev ♣ E D 6 5 / 10 8 2 regnet for sig som måling af et tungt kald: +1 (2 stik) 95,16 % på 539 s med 1,67 mio. items og +2 (3 stik) 26,48 % på 702 s med 2,42 mio. items, højst 1,3 GB, mens 8 andre processer regnede grænserne.

Mod prøven (`$env:SPILPLAN_FARVER`, 18 farvekombinationer):

- **Accepttest 1:** grøn for spil 2 og 5 (regnskabet, kilderne, typerne, løserens tæller og nævner, rækkefølgen og "på bordet"). Spil 1's regnskab er grønt, men kilderne er røde, fordi ♣ er etablering efter reglen (spørgsmål 1 nedenfor).
- **Accepttest 2:** grøn (alle 13 tests; den regner selv med løseren og bruger ikke farver.json).
- **Accepttest 5:** grøn for de 3 opgaver, prøven dækker (bogens spil 1, 2 og 5).

#### Grænserne for hele datasættet

Del 1 af kørslen (`--kun-graenser`, 8 processer, i en midlertidig mappe) tog 18 minutter og højst 3,0 GB i én proces:

- **G mod spiltræet:** ingen uenighed i de 2403 farvekombinationer (anden halvdel af accepttest 3; den endelige kontrol er farver.json i 2c).
- **Dobbeltdummy:** spiltræets dobbeltdummy er lig med `farve.py`'s i alle 2405 mål med en grænse (uafhængig kontrol).
- **Løseren mangler højst 1377 mål** (som skønnet i 2a) med 862,9 mio. items: 40 mål under 10.000 items, 249 op til 100.000, 344 op til 300.000, 462 op til 1 mio., 247 op til 3 mio. og 35 over 3 mio. Det største er K 7 4 / B 9 6 3 med 2 stik (7,6 mio. items); træet tager 2,5 GB at bygge.
- **Opgave 3-hænder med en kilde på mindst 20 % efter dobbeltdummy-grænsen:** 150 af 150 i 3NT og 150 af 150 i 4M; generatorens filter er det samme. Løserens chance er højst grænsen, så det endelige tal (2c) kan blive lavere.
- **Attrappen:** med grænsen som chance (en farver.json kun til prøven, ikke appdata) trak niveauerne kun deres opgaver, og dommene og teksterne var grønne (accepttest 7 og 8 mod attrappen).

#### Afvigelser

- **Tiden:** 2a skønnede ca. 2½ time med 10 processer. Målt nu regner en proces ca. 290–320 µs pr. item, når 9–10 processer regner samtidig, mod ca. 110 µs alene, fordi maskinen (i7-1355U) har 2 ydelseskerner og 8 effektivitetskerner. Med 863 mio. items bliver kørslen ca. 8 timer (5–10) med 8 processer. Tallet er "højst", fordi +2 springes over, når løserens +1 er under 20 %.
- **Grænserne** tog 18 minutter med 8 processer (2,4 procestimer for G og dobbeltdummy) mod 0,7 procestimer for G alene i 2a.
- **Realitetstjekket** har flere afvigelser end ventet (73 af 302 3NT-opgaver), men næsten alle skyldes tempoet (nedenfor).
- **Rækkefølgen i spil 1** (2a's spørgsmål 3): ♣ står før ♦ (95,16 % mod 47,74 %), som noten under tabellen tillader.

#### Testenes status

`npx vitest run src/spilplan` uden farver.json: 13 testfiler, **48 grønne og 20 røde tests**. Alle 20 er røde, fordi farver.json mangler ("farver.json mangler – kør spilplan-facit.ts"). Grønne er trin 1's tests, vagttesten for trin 2, accepttest 2 (specens faste farver), accepttest 4 (Python og TS er enige om alle 603 opgaver), accepttest 6 (realitetstjekket), modellen mod den uafhængige gennemregning for alle 2403 farvekombinationer (første halvdel af accepttest 3), kontrollen af G, der stopper ved en uenighed, og overskriften "Tekster og tal til gennemgang". Mod prøven og attrappen: se ovenfor.

Venter på kørslen: accepttest 1 (spil 1 også på spørgsmål 1), anden halvdel af accepttest 3 (farver.json's G), accepttest 5 (alle 603 opgaver), accepttest 7 og 8 (opgaverne trækkes fra farver.json) og scriptets test (`spilplan-facit.test.ts`). Fagordstesten og bydeformstesten (`npx vitest run src/sprog`) er grønne, `node scripts/sprogtjek.ts` finder ingen ukendte ord, og `tsc` er ren. Hele `npm test` er ikke kørt (2c).

#### Franks kørsel

```powershell
cd C:\Users\frank\Kontraktbridge\Fordelingstræneren
0..7 | ForEach-Object { Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd C:\Users\frank\Kontraktbridge\Fordelingstræneren; node scripts/spilplan-facit.ts --shard $_/8" }
```

**8 processer** anbefales: en proces bruger højst ca. 3 GB, så 8 bruger højst ca. 24 GB af 32, og flere processer giver næsten ikke mere fart på 2 ydelseskerner og 8 effektivitetskerner. Grænserne tager ca. 20 minutter og løseren ca. 8 timer (5–10), så kørslen kan med fordel startes om aftenen; den kan afbrydes og startes igen med samme kommando. Når alle 8 vinduer har skrevet "færdig", samles filen med `node scripts/spilplan-facit.ts --saml`. Detaljerne står i `tools/spilplan/README.md`.

#### Tekster og tal til gennemgang (del 1: teksterne og realitetstjekket)

Chancerne for hele datasættet kommer i 2c (del 2). Teksterne er regnet fra prøven.

**Bogens spil 2, facit**

| Dansk | Engelsk |
| --- | --- |
| Taberne tælles fra trumfhånden (Syd) i de tre første kort i hver farve, med bordets kort som dækning. | Losers are counted from the trump hand (South) in the first three cards of each suit, with dummy’s cards as cover. |
| ♠ 0 tabere (trumf) | ♠ 0 losers (trumps) |
| ♥ 2 tabere | ♥ 2 losers |
| ♦ 0 tabere | ♦ 0 losers |
| ♣ 2 tabere | ♣ 2 losers |
| 4 tabere i alt, og kontrakten har råd til 3: én taber for meget. | 4 losers in total, and the contract can afford 3: one loser too many. |
| Kilderne, den sikreste først: | The sources, safest first: |
| ♣ trumfning på bordet: sikker for ét stik mere. | ♣ ruff in dummy: sure for one more trick. |
| ♥ kipning: 50,48 % for ét stik mere. | ♥ finesse: 50.48% for one more trick. |
| ♦ etablering: 35,53 % for ét stik mere. | ♦ establishment: 35.53% for one more trick. |
| Ved flere kilder vælges den sikreste. | With several sources, the safest one is chosen. |
| I en farvekontrakt er et stik mere i en farve en taber mindre eller et afkast. | In a suit contract, one more trick in a suit is one loser fewer or a discard. |
| Dobbeltdummy: kontrakten holder i over 9 af 10 fordelinger af Øst–Vests kort. | Double dummy: the contract makes in over 9 of 10 deals of the East–West cards. |
| Med de viste hænder giver dobbeltdummy 10 stik. | With the hands shown, double dummy gives 10 tricks. |
| Chancerne gælder farven for sig, a priori og med ubegrænsede forbindelser. | The odds apply to the suit on its own, a priori and with unlimited entries. |
| Trumfning regnes som sikker: det er ikke regnet med, at modparten trumfer over, eller at trumfen skal trækkes først. | Ruffs count as sure: overruffs and drawing trumps first are not taken into account. |
| Dobbeltdummy ser alle fire hænder, så tallene viser det bedst mulige spil, ikke hvad spilføreren kan regne med. | Double dummy sees all four hands, so the numbers show the best possible play, not what declarer can count on. |
| 4♠: Trumfhånden har 4 tabere, og kontrakten har råd til 3. Hvilke farver kan give det manglende stik? | 4♠: The trump hand has 4 losers, and the contract can afford 3. Which suits can provide the missing trick? |
| Rigtigt: kilderne er ♥, ♦ og ♣. | Correct: the sources are ♥, ♦ and ♣. |
| Halvt rigtigt: ♦ og ♣ er kilder, men ♥ mangler. | Half right: ♦ and ♣ are sources, but ♥ is missing. |
| Forkert: ♠ er ikke en kilde. Kilderne er ♥, ♦ og ♣. | Wrong: ♠ is not a source. The sources are ♥, ♦ and ♣. |
| Forkert: ingen farve er valgt. Kilderne er ♥, ♦ og ♣. | Wrong: no suit is chosen. The sources are ♥, ♦ and ♣. |

**Bogens spil 5, facit**

| Dansk | Engelsk |
| --- | --- |
| Sikre stik er de stik, der kan tages fra toppen uden at afgive stikket, også i den værste sidning. | Sure tricks are the tricks that can be cashed from the top without losing the lead, even in the worst split. |
| ♠ 2 sikre stik | ♠ 2 sure tricks |
| ♥ 2 sikre stik | ♥ 2 sure tricks |
| ♦ 3 sikre stik | ♦ 3 sure tricks |
| ♣ 1 sikkert stik | ♣ 1 sure trick |
| 8 sikre stik i alt, og kontrakten kræver 9: der mangler ét stik. | 8 sure tricks in total, and the contract needs 9: one trick is missing. |
| Kilderne, den sikreste først: | The sources, safest first: |
| ♣ etablering: sikker for ét stik mere (modparten kan få et stik i farven), 50,00 % for to stik mere. | ♣ establishment: sure for one more trick (the opponents may win a trick in the suit), 50.00% for two more tricks. |
| ♦ etablering: 47,74 % for ét stik mere. | ♦ establishment: 47.74% for one more trick. |
| ♥ etablering: 35,53 % for ét stik mere. | ♥ establishment: 35.53% for one more trick. |
| Ved flere kilder vælges den sikreste. | With several sources, the safest one is chosen. |
| Bogens spil 5 viser, hvorfor kipningen i ♣ vælges alligevel: modparten har tempoet, så stikket må ikke afgives. Tempoet er ikke med her. | Deal 5 in the book shows why the ♣ finesse is chosen anyway: the opponents have the tempo, so the lead must not be given up. Tempo is not included here. |
| Dobbeltdummy: kontrakten holder i alle 50 fordelinger af Øst–Vests kort. | Double dummy: the contract makes in all 50 deals of the East–West cards. |
| Med de viste hænder giver dobbeltdummy 9 stik. | With the hands shown, double dummy gives 9 tricks. |
| Chancerne gælder farven for sig, a priori og med ubegrænsede forbindelser. | The odds apply to the suit on its own, a priori and with unlimited entries. |
| Tempoet er ikke med: kilderne regnes, som om der er tid til at afgive et stik. | Tempo is not included: the sources count as if there is time to lose a trick. |
| Dobbeltdummy ser alle fire hænder, så tallene viser det bedst mulige spil, ikke hvad spilføreren kan regne med. | Double dummy sees all four hands, so the numbers show the best possible play, not what declarer can count on. |
| 3NT: Du har 8 sikre stik og skal bruge 9. Hvilke farver kan give det manglende stik? | 3NT: You have 8 sure tricks and need 9. Which suits can provide the missing trick? |
| Rigtigt: kilderne er ♥, ♦ og ♣. | Correct: the sources are ♥, ♦ and ♣. |
| Halvt rigtigt: ♦ og ♣ er kilder, men ♥ mangler. | Half right: ♦ and ♣ are sources, but ♥ is missing. |
| Forkert: ♠ er ikke en kilde. Kilderne er ♥, ♦ og ♣. | Wrong: ♠ is not a source. The sources are ♥, ♦ and ♣. |
| Forkert: ingen farve er valgt. Kilderne er ♥, ♦ og ♣. | Wrong: no suit is chosen. The sources are ♥, ♦ and ♣. |

**Opgave 0–2 (4M-opgave 1, 4S)**

| Dansk | Engelsk |
| --- | --- |
| 4♠ med Syd som trumfhånd: Hvor mange tabere har trumfhånden i ♥? | 4♠ with South as the trump hand: How many losers does the trump hand have in ♥? |
| Forkert: trumfhånden har 2 tabere i ♥, ikke 3. | Wrong: the trump hand has 2 losers in ♥, not 3. |
| 4♠: Hvor mange tabere har trumfhånden? | 4♠: How many losers does the trump hand have? |
| Rigtigt: trumfhånden har 4 tabere. | Correct: the trump hand has 4 losers. |
| Hvor mange sikre stik giver ♦ i sans? | How many sure tricks does ♦ give in notrump? |
| Rigtigt: ♦ giver 1 sikkert stik. | Correct: ♦ gives 1 sure trick. |
| 3NT: Hvor mange sikre stik har du? | 3NT: How many sure tricks do you have? |
| Forkert: der er 6 sikre stik, ikke 5. | Wrong: there are 6 sure tricks, not 5. |

Bogens spil 1 har kilderne "♣ etablering: 95,16 % for ét stik mere, 26,48 % for to stik mere." og "♦ etablering: 47,74 % for ét stik mere." (♣ først, se spørgsmål 1), og dobbeltdummy holder i over 9 af 10 fordelinger.

**Realitetstjekket (accepttest 6).** For hver af de 302 3NT-opgaver (300 og bogens spil 1 og 5) er det talt, i hvor mange af de 50 fordelinger dobbeltdummy (Vest i udspil) giver Syd mindst de sikre stik. 229 opgaver har 50 af 50, og 73 har afvigelser i i alt 1037 fordelinger (6,9 % af 15.100). Årsagen er fundet ved at regne DDS-tabellen igen med Nord–Syd i udspil (`../_lab/spilplan-realitet/aarsag.py`):

| Årsag | Fordelinger | Opgaver |
| --- | --- | --- |
| **Tempo:** modparten kommer først til og tager sine stik i en farve, hvor Nord–Syd ikke har hold, så spilføreren må kaste vindere eller ikke når sine stik. Med Nord–Syd i udspil når parret de sikre stik. | 1027 | 72, og 20 af afvigelserne i opgave 294 |
| **Blokering:** heller ikke med Nord–Syd i udspil. Opgave 294 (♥ E D / K B 9 7 6 og ♦ E K D / B 7 5 4) har ingen indgang til Syd uden for farverne, og regnskabet regner med ubegrænsede forbindelser. | 10 | 1 (opgave 294) |

30 opgaver har 1–5 afvigende fordelinger, 29 har 6–25 og 14 over 25. De 5 værste (opgave 125, 197, 264, 269 og 291 med 0 eller 1 af 50) har en lang, stærk farve hos modparten uden hold hos Nord–Syd, fx ♠ 8 4 / 9 2 mod ni spar i opgave 291. Regnskabets sikre stik holder altså med dobbeltdummy i 93 % af fordelingerne, og resten er næsten kun tempo, som er v2's emne.

#### Spørgsmål til Frank og rådgiveren

1. **♣ E D 6 5 / 10 8 2 i spil 1.** +1 (2 stik) er 95,16 %, og 94,9 % af chancen kommer fra sidninger, linjen vinder i begge veje, så typen er etablering efter Franks svar 1: linjen må gerne afgive et stik og får længden, og kun 4,8 procentpoint kommer fra sidninger i én retning. Tabellen siger "♣ kipning"; bogens pointe er kipningen mod kongen, der ikke afgiver stikket, altså tempoet som i spil 5. Mulighederne: (a) tabellen får "♣ etablering (95 %); kipningen vælges, når modparten har tempoet", og forklaringen får en note som i spil 5; (b) en anden typeregel. Anbefaling: (a), samme løsning som Franks svar 2. Accepttest 1 følger tabellen, så spil 1 er rød, indtil det er afgjort. Ved (a) retter 2c tabellen, `bog.test.ts` og noterne i `forklaring.ts` (`BOG_NOTER`).

**Tokenforbrug** (session 2b, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit): nye input 246, skrevet til cachen 419 215, læst fra cachen 37 724 078, output 211 296.

**Næste:** Frank svarer på spørgsmål 1 og kører `spilplan-facit.ts`; session 2c samler farver.json og kører kontrollen, hele `npm test` og del 2 af "Tekster og tal til gennemgang". Der er ikke flettet eller pushet.

### Session 2c (4. december 2026, Claude Code)

#### Franks svar på session 2b

1. **♣ E D 6 5 / 10 8 2 i spil 1** er etablering (95,16 %). Tabellen siger "♣ etablering", og forklaringen har samme note om tempoet som ♣ i spil 5 (`BOG_NOTER` i `forklaring.ts`). Kilderne står efter chancen, så ♣ står før ♦; `bog.test.ts` tjekker nu også rækkefølgen i spil 1.

#### farver.json

Franks kørsel (8 processer, mellemlageret `../_lab/spilplan-mellemlager`, 3. december kl. ca. 16 til 4. december kl. 00.12; ca. 61 procestimer i løseren) er samlet med `--saml`: **2403 farvekombinationer og 3651 mål, ingen mangler.**

| Kilde | Mål |
| --- | --- |
| umulig | 701 |
| G | 551 |
| dobbeltdummy | 1022 |
| loeser | 1377 |

Af løserens 1377 mål har 1200 en chance på mindst 20 %, og 11 er ikke certificerede (værdien er midten af løserens grænser, se CLAUDE.md, Blandet spil). Ingen af løserens chancer er over dobbeltdummy-grænsen.

#### Opgave 3-hænderne efter løseren

| Kontrakttype | Underskud 1 | Med en kilde på mindst 20 % | 1 kilde | 2 kilder | 3 kilder | 4 kilder |
| --- | --- | --- | --- | --- | --- | --- |
| 3NT | 150 | **150** | 19 | 81 | 47 | 3 |
| 4M | 152 | **150** | 27 | 62 | 58 | 3 |

Begge kontrakttyper har 150, så der er ikke brug for en supplerende kørsel. Kilderne efter type: i 3NT 248 etableringer og 86 kipninger; i 4M 150 etableringer, 108 trumfninger og 79 kipninger.

#### Testenes status

- `npx vitest run src/spilplan src/sprog` (accepttest 1–8, fagord og bydeform): 15 testfiler, 82 tests, alle grønne.
- `tsc` er ren, og `node scripts/sprogtjek.ts` finder ingen ukendte ord.
- Hele suiten i forgrunden med `--shard=1/4` … `4/4`: 195 testfiler og 1520 tests; 1518 grønne og 2 sprunget over. I første kørsel af bid 3 fejlede "stopper ved en uenighed med spiltræet" på 5068 ms mod standardens 5 s; den bestod alene og i en ny kørsel af bidden. Testen har nu filens grænse på 30 s.

#### Afvigelser

- Sessionen blev stoppet to gange, før kørslen var lavet: mellemlageret havde ingen resultater fra løseren. Mellemlageret med 2b's grænser blev kopieret fra sessionens midlertidige mappe til `../_lab/spilplan-mellemlager`.
- Kørslen er regnet til ca. 61 procestimer i løseren; session 2a skønnede 25 (36).
- Tidsgrænsen i `spilplan-facit.test.ts` (ovenfor) er den eneste ændring ud over Franks svar og `farver.json` (ca. 630 kB).

#### Tekster og tal til gennemgang (del 2: chancerne)

Teksterne er regnet fra den endelige `farver.json`.

**Bogens spil 1, 3NT**

Nord ♠ E D 5 ♥ 8 7 4 ♦ K 9 8 ♣ E D 6 5; Syd ♠ K 4 3 ♥ E 5 2 ♦ E D 7 6 ♣ 10 8 2. Øst ♠ 8 7 6 2 ♥ D 10 ♦ B 4 2 ♣ K B 7 3; Vest ♠ B 10 9 ♥ K B 9 6 3 ♦ 10 5 3 ♣ 9 4.

| Dansk | Engelsk |
| --- | --- |
| Sikre stik er de stik, der kan tages fra toppen uden at afgive stikket, også i den værste sidning. | Sure tricks are the tricks that can be cashed from the top without losing the lead, even in the worst split. |
| ♠ 3 sikre stik | ♠ 3 sure tricks |
| ♥ 1 sikkert stik | ♥ 1 sure trick |
| ♦ 3 sikre stik | ♦ 3 sure tricks |
| ♣ 1 sikkert stik | ♣ 1 sure trick |
| 8 sikre stik i alt, og kontrakten kræver 9: der mangler ét stik. | 8 sure tricks in total, and the contract needs 9: one trick is missing. |
| Kilderne, den sikreste først: | The sources, safest first: |
| ♣ etablering: 95,16 % for ét stik mere, 26,48 % for to stik mere. | ♣ establishment: 95.16% for one more trick, 26.48% for two more tricks. |
| ♦ etablering: 47,74 % for ét stik mere. | ♦ establishment: 47.74% for one more trick. |
| Ved flere kilder vælges den sikreste. | With several sources, the safest one is chosen. |
| Bogens spil 1 viser, hvorfor kipningen i ♣ vælges alligevel: modparten har tempoet, så stikket må ikke afgives. Tempoet er ikke med her. | Deal 1 in the book shows why the ♣ finesse is chosen anyway: the opponents have the tempo, so the lead must not be given up. Tempo is not included here. |
| Dobbeltdummy: kontrakten holder i over 9 af 10 fordelinger af Øst–Vests kort. | Double dummy: the contract makes in over 9 of 10 deals of the East–West cards. |
| Med de viste hænder giver dobbeltdummy 10 stik. | With the hands shown, double dummy gives 10 tricks. |
| Chancerne gælder farven for sig, a priori og med ubegrænsede forbindelser. | The odds apply to the suit on its own, a priori and with unlimited entries. |
| Tempoet er ikke med: kilderne regnes, som om der er tid til at afgive et stik. | Tempo is not included: the sources count as if there is time to lose a trick. |
| Dobbeltdummy ser alle fire hænder, så tallene viser det bedst mulige spil, ikke hvad spilføreren kan regne med. | Double dummy sees all four hands, so the numbers show the best possible play, not what declarer can count on. |

**Bogens spil 2, 4♠**

Nord ♠ D 8 3 ♥ K 8 5 4 ♦ K D 7 3 ♣ 6 4; Syd ♠ E K B 9 5 ♥ 7 3 ♦ E 6 4 ♣ E 8 2. Øst ♠ 7 6 2 ♥ E 9 6 2 ♦ 5 2 ♣ K B 10 3; Vest ♠ 10 4 ♥ D B 10 ♦ B 10 9 8 ♣ D 9 7 5.

| Dansk | Engelsk |
| --- | --- |
| Taberne tælles fra trumfhånden (Syd) i de tre første kort i hver farve, med bordets kort som dækning. | Losers are counted from the trump hand (South) in the first three cards of each suit, with dummy’s cards as cover. |
| ♠ 0 tabere (trumf) | ♠ 0 losers (trumps) |
| ♥ 2 tabere | ♥ 2 losers |
| ♦ 0 tabere | ♦ 0 losers |
| ♣ 2 tabere | ♣ 2 losers |
| 4 tabere i alt, og kontrakten har råd til 3: én taber for meget. | 4 losers in total, and the contract can afford 3: one loser too many. |
| Kilderne, den sikreste først: | The sources, safest first: |
| ♣ trumfning på bordet: sikker for ét stik mere. | ♣ ruff in dummy: sure for one more trick. |
| ♥ kipning: 50,48 % for ét stik mere. | ♥ finesse: 50.48% for one more trick. |
| ♦ etablering: 35,53 % for ét stik mere. | ♦ establishment: 35.53% for one more trick. |
| Ved flere kilder vælges den sikreste. | With several sources, the safest one is chosen. |
| I en farvekontrakt er et stik mere i en farve en taber mindre eller et afkast. | In a suit contract, one more trick in a suit is one loser fewer or a discard. |
| Dobbeltdummy: kontrakten holder i over 9 af 10 fordelinger af Øst–Vests kort. | Double dummy: the contract makes in over 9 of 10 deals of the East–West cards. |
| Med de viste hænder giver dobbeltdummy 10 stik. | With the hands shown, double dummy gives 10 tricks. |
| Chancerne gælder farven for sig, a priori og med ubegrænsede forbindelser. | The odds apply to the suit on its own, a priori and with unlimited entries. |
| Trumfning regnes som sikker: det er ikke regnet med, at modparten trumfer over, eller at trumfen skal trækkes først. | Ruffs count as sure: overruffs and drawing trumps first are not taken into account. |
| Dobbeltdummy ser alle fire hænder, så tallene viser det bedst mulige spil, ikke hvad spilføreren kan regne med. | Double dummy sees all four hands, so the numbers show the best possible play, not what declarer can count on. |

**Bogens spil 5, 3NT**

Nord ♠ K 7 3 ♥ 6 5 4 2 ♦ K 9 2 ♣ E B 3; Syd ♠ E 6 4 ♥ E K 7 ♦ E D 8 3 ♣ D 10 5. Øst ♠ D 5 2 ♥ D B 10 8 ♦ B 4 ♣ K 9 6 4; Vest ♠ B 10 9 8 ♥ 9 3 ♦ 10 7 6 5 ♣ 8 7 2.

| Dansk | Engelsk |
| --- | --- |
| Sikre stik er de stik, der kan tages fra toppen uden at afgive stikket, også i den værste sidning. | Sure tricks are the tricks that can be cashed from the top without losing the lead, even in the worst split. |
| ♠ 2 sikre stik | ♠ 2 sure tricks |
| ♥ 2 sikre stik | ♥ 2 sure tricks |
| ♦ 3 sikre stik | ♦ 3 sure tricks |
| ♣ 1 sikkert stik | ♣ 1 sure trick |
| 8 sikre stik i alt, og kontrakten kræver 9: der mangler ét stik. | 8 sure tricks in total, and the contract needs 9: one trick is missing. |
| Kilderne, den sikreste først: | The sources, safest first: |
| ♣ etablering: sikker for ét stik mere (modparten kan få et stik i farven), 50,00 % for to stik mere. | ♣ establishment: sure for one more trick (the opponents may win a trick in the suit), 50.00% for two more tricks. |
| ♦ etablering: 47,74 % for ét stik mere. | ♦ establishment: 47.74% for one more trick. |
| ♥ etablering: 35,53 % for ét stik mere. | ♥ establishment: 35.53% for one more trick. |
| Ved flere kilder vælges den sikreste. | With several sources, the safest one is chosen. |
| Bogens spil 5 viser, hvorfor kipningen i ♣ vælges alligevel: modparten har tempoet, så stikket må ikke afgives. Tempoet er ikke med her. | Deal 5 in the book shows why the ♣ finesse is chosen anyway: the opponents have the tempo, so the lead must not be given up. Tempo is not included here. |
| Dobbeltdummy: kontrakten holder i alle 50 fordelinger af Øst–Vests kort. | Double dummy: the contract makes in all 50 deals of the East–West cards. |
| Med de viste hænder giver dobbeltdummy 9 stik. | With the hands shown, double dummy gives 9 tricks. |
| Chancerne gælder farven for sig, a priori og med ubegrænsede forbindelser. | The odds apply to the suit on its own, a priori and with unlimited entries. |
| Tempoet er ikke med: kilderne regnes, som om der er tid til at afgive et stik. | Tempo is not included: the sources count as if there is time to lose a trick. |
| Dobbeltdummy ser alle fire hænder, så tallene viser det bedst mulige spil, ikke hvad spilføreren kan regne med. | Double dummy sees all four hands, so the numbers show the best possible play, not what declarer can count on. |

**Opgave 1: 3NT-opgave 1, 3NT**

Nord ♠ D 6 ♥ 4 3 2 ♦ D 9 8 6 ♣ E K 9 2; Syd ♠ K B 8 ♥ E B 8 6 ♦ E 5 2 ♣ D B 10. Øst ♠ E 10 7 4 ♥ K 7 ♦ K B 10 7 4 ♣ 7 6; Vest ♠ 9 5 3 2 ♥ D 10 9 5 ♦ 3 ♣ 8 5 4 3.

| Dansk | Engelsk |
| --- | --- |
| 3NT: Hvor mange sikre stik har du? | 3NT: How many sure tricks do you have? |
| Rigtigt: der er 6 sikre stik. | Correct: there are 6 sure tricks. |
| Sikre stik er de stik, der kan tages fra toppen uden at afgive stikket, også i den værste sidning. | Sure tricks are the tricks that can be cashed from the top without losing the lead, even in the worst split. |
| ♠ 0 sikre stik | ♠ 0 sure tricks |
| ♥ 1 sikkert stik | ♥ 1 sure trick |
| ♦ 1 sikkert stik | ♦ 1 sure trick |
| ♣ 4 sikre stik | ♣ 4 sure tricks |
| 6 sikre stik i alt, og kontrakten kræver 9: der mangler tre stik. | 6 sure tricks in total, and the contract needs 9: three tricks are missing. |
| Kilderne, den sikreste først: | The sources, safest first: |
| ♠ etablering: sikker for ét stik mere (modparten kan få et stik i farven), sikker for to stik mere. | ♠ establishment: sure for one more trick (the opponents may win a trick in the suit), sure for two more tricks. |
| ♦ etablering: 90,78 % for ét stik mere, 22,20 % for to stik mere. | ♦ establishment: 90.78% for one more trick, 22.20% for two more tricks. |
| ♥ etablering: 61,30 % for ét stik mere, 7,11 % for to stik mere. | ♥ establishment: 61.30% for one more trick, 7.11% for two more tricks. |
| Ved flere kilder vælges den sikreste. | With several sources, the safest one is chosen. |
| Dobbeltdummy: kontrakten holder i over 9 af 10 fordelinger af Øst–Vests kort. | Double dummy: the contract makes in over 9 of 10 deals of the East–West cards. |
| Med de viste hænder giver dobbeltdummy 8 stik. | With the hands shown, double dummy gives 8 tricks. |
| Chancerne gælder farven for sig, a priori og med ubegrænsede forbindelser. | The odds apply to the suit on its own, a priori and with unlimited entries. |
| Tempoet er ikke med: kilderne regnes, som om der er tid til at afgive et stik. | Tempo is not included: the sources count as if there is time to lose a trick. |
| Dobbeltdummy ser alle fire hænder, så tallene viser det bedst mulige spil, ikke hvad spilføreren kan regne med. | Double dummy sees all four hands, so the numbers show the best possible play, not what declarer can count on. |

**Opgave 1: 3NT-opgave 2, 3NT**

Nord ♠ D 5 3 2 ♥ K D ♦ D 8 6 3 ♣ B 8 2; Syd ♠ E 9 ♥ E 6 3 2 ♦ 10 9 5 ♣ E K 6 5. Øst ♠ 10 8 6 ♥ B 9 8 7 4 ♦ E K 2 ♣ 9 3; Vest ♠ K B 7 4 ♥ 10 5 ♦ B 7 4 ♣ D 10 7 4.

| Dansk | Engelsk |
| --- | --- |
| 3NT: Hvor mange sikre stik har du? | 3NT: How many sure tricks do you have? |
| Rigtigt: der er 6 sikre stik. | Correct: there are 6 sure tricks. |
| Sikre stik er de stik, der kan tages fra toppen uden at afgive stikket, også i den værste sidning. | Sure tricks are the tricks that can be cashed from the top without losing the lead, even in the worst split. |
| ♠ 1 sikkert stik | ♠ 1 sure trick |
| ♥ 3 sikre stik | ♥ 3 sure tricks |
| ♦ 0 sikre stik | ♦ 0 sure tricks |
| ♣ 2 sikre stik | ♣ 2 sure tricks |
| 6 sikre stik i alt, og kontrakten kræver 9: der mangler tre stik. | 6 sure tricks in total, and the contract needs 9: three tricks are missing. |
| Kilderne, den sikreste først: | The sources, safest first: |
| ♦ etablering: sikker for ét stik mere (modparten kan få et stik i farven), 36,27 % for to stik mere. | ♦ establishment: sure for one more trick (the opponents may win a trick in the suit), 36.27% for two more tricks. |
| ♣ etablering: 73,66 % for ét stik mere. | ♣ establishment: 73.66% for one more trick. |
| ♠ kipning: 50,48 % for ét stik mere. | ♠ finesse: 50.48% for one more trick. |
| Ved flere kilder vælges den sikreste. | With several sources, the safest one is chosen. |
| Dobbeltdummy: kontrakten holder i ca. 3 af 10 fordelinger af Øst–Vests kort. | Double dummy: the contract makes in about 3 of 10 deals of the East–West cards. |
| Med de viste hænder giver dobbeltdummy 8 stik. | With the hands shown, double dummy gives 8 tricks. |
| Chancerne gælder farven for sig, a priori og med ubegrænsede forbindelser. | The odds apply to the suit on its own, a priori and with unlimited entries. |
| Tempoet er ikke med: kilderne regnes, som om der er tid til at afgive et stik. | Tempo is not included: the sources count as if there is time to lose a trick. |
| Dobbeltdummy ser alle fire hænder, så tallene viser det bedst mulige spil, ikke hvad spilføreren kan regne med. | Double dummy sees all four hands, so the numbers show the best possible play, not what declarer can count on. |

**Opgave 2: 4M-opgave 1, 4♠**

Nord ♠ K D 6 2 ♥ 9 6 5 4 ♦ D 9 2 ♣ B 3; Syd ♠ E B 5 4 ♥ 8 7 ♦ E 5 ♣ E K 8 7 5. Øst ♠ 3 ♥ E K B 2 ♦ 10 8 7 6 4 ♣ 9 6 2; Vest ♠ 10 9 8 7 ♥ D 10 3 ♦ K B 3 ♣ D 10 4.

| Dansk | Engelsk |
| --- | --- |
| 4♠: Hvor mange tabere har trumfhånden? | 4♠: How many losers does the trump hand have? |
| Rigtigt: trumfhånden har 4 tabere. | Correct: the trump hand has 4 losers. |
| Taberne tælles fra trumfhånden (Syd) i de tre første kort i hver farve, med bordets kort som dækning. | Losers are counted from the trump hand (South) in the first three cards of each suit, with dummy’s cards as cover. |
| ♠ 0 tabere (trumf) | ♠ 0 losers (trumps) |
| ♥ 2 tabere | ♥ 2 losers |
| ♦ 1 taber | ♦ 1 loser |
| ♣ 1 taber | ♣ 1 loser |
| 4 tabere i alt, og kontrakten har råd til 3: én taber for meget. | 4 losers in total, and the contract can afford 3: one loser too many. |
| Kilderne, den sikreste først: | The sources, safest first: |
| ♣ trumfning på bordet: sikker for ét stik mere. | ♣ ruff in dummy: sure for one more trick. |
| ♦ kipning: 50,48 % for ét stik mere. | ♦ finesse: 50.48% for one more trick. |
| Ved flere kilder vælges den sikreste. | With several sources, the safest one is chosen. |
| I en farvekontrakt er et stik mere i en farve en taber mindre eller et afkast. | In a suit contract, one more trick in a suit is one loser fewer or a discard. |
| Dobbeltdummy: kontrakten holder i ca. 7 af 10 fordelinger af Øst–Vests kort. | Double dummy: the contract makes in about 7 of 10 deals of the East–West cards. |
| Med de viste hænder giver dobbeltdummy 10 stik. | With the hands shown, double dummy gives 10 tricks. |
| Chancerne gælder farven for sig, a priori og med ubegrænsede forbindelser. | The odds apply to the suit on its own, a priori and with unlimited entries. |
| Trumfning regnes som sikker: det er ikke regnet med, at modparten trumfer over, eller at trumfen skal trækkes først. | Ruffs count as sure: overruffs and drawing trumps first are not taken into account. |
| Dobbeltdummy ser alle fire hænder, så tallene viser det bedst mulige spil, ikke hvad spilføreren kan regne med. | Double dummy sees all four hands, so the numbers show the best possible play, not what declarer can count on. |

**Opgave 2: 4M-opgave 2, 4♠**

Nord ♠ 10 8 4 2 ♥ B 9 5 4 ♦ D B 8 2 ♣ 8; Syd ♠ E D 6 3 ♥ E K D 2 ♦ 9 4 ♣ K D 6. Øst ♠ B 9 5 ♥ 10 7 3 ♦ 7 5 3 ♣ E B 9 3; Vest ♠ K 7 ♥ 8 6 ♦ E K 10 6 ♣ 10 7 5 4 2.

| Dansk | Engelsk |
| --- | --- |
| 4♠: Hvor mange tabere har trumfhånden? | 4♠: How many losers does the trump hand have? |
| Rigtigt: trumfhånden har 4 tabere. | Correct: the trump hand has 4 losers. |
| Taberne tælles fra trumfhånden (Syd) i de tre første kort i hver farve, med bordets kort som dækning. | Losers are counted from the trump hand (South) in the first three cards of each suit, with dummy’s cards as cover. |
| ♠ 1 taber (trumf) | ♠ 1 loser (trumps) |
| ♥ 0 tabere | ♥ 0 losers |
| ♦ 1 taber | ♦ 1 loser |
| ♣ 2 tabere | ♣ 2 losers |
| 4 tabere i alt, og kontrakten har råd til 3: én taber for meget. | 4 losers in total, and the contract can afford 3: one loser too many. |
| Kilderne, den sikreste først: | The sources, safest first: |
| ♣ trumfning på bordet: sikker for to stik mere. | ♣ ruff in dummy: sure for two more tricks. |
| ♦ kipning: 20,77 % for ét stik mere. | ♦ finesse: 20.77% for one more trick. |
| Ved flere kilder vælges den sikreste. | With several sources, the safest one is chosen. |
| I en farvekontrakt er et stik mere i en farve en taber mindre eller et afkast. | In a suit contract, one more trick in a suit is one loser fewer or a discard. |
| Dobbeltdummy: kontrakten holder i under 1 af 10 fordelinger af Øst–Vests kort. | Double dummy: the contract makes in under 1 of 10 deals of the East–West cards. |
| Med de viste hænder giver dobbeltdummy 9 stik. | With the hands shown, double dummy gives 9 tricks. |
| Chancerne gælder farven for sig, a priori og med ubegrænsede forbindelser. | The odds apply to the suit on its own, a priori and with unlimited entries. |
| Trumfning regnes som sikker: det er ikke regnet med, at modparten trumfer over, eller at trumfen skal trækkes først. | Ruffs count as sure: overruffs and drawing trumps first are not taken into account. |
| Dobbeltdummy ser alle fire hænder, så tallene viser det bedst mulige spil, ikke hvad spilføreren kan regne med. | Double dummy sees all four hands, so the numbers show the best possible play, not what declarer can count on. |

**Opgave 3: 3NT-opgave 10, 3NT**

Nord ♠ 7 2 ♥ D 8 2 ♦ E D B 9 8 4 ♣ E 2; Syd ♠ 8 3 ♥ E K B 4 ♦ 3 2 ♣ K D 8 6 3. Øst ♠ E D B 6 5 ♥ 10 9 7 6 ♦ K 5 ♣ B 9; Vest ♠ K 10 9 4 ♥ 5 3 ♦ 10 7 6 ♣ 10 7 5 4.

| Dansk | Engelsk |
| --- | --- |
| 3NT: Du har 8 sikre stik og skal bruge 9. Hvilke farver kan give det manglende stik? | 3NT: You have 8 sure tricks and need 9. Which suits can provide the missing trick? |
| Rigtigt: kilderne er ♦ og ♣. | Correct: the sources are ♦ and ♣. |
| Sikre stik er de stik, der kan tages fra toppen uden at afgive stikket, også i den værste sidning. | Sure tricks are the tricks that can be cashed from the top without losing the lead, even in the worst split. |
| ♠ 0 sikre stik | ♠ 0 sure tricks |
| ♥ 4 sikre stik | ♥ 4 sure tricks |
| ♦ 1 sikkert stik | ♦ 1 sure trick |
| ♣ 3 sikre stik | ♣ 3 sure tricks |
| 8 sikre stik i alt, og kontrakten kræver 9: der mangler ét stik. | 8 sure tricks in total, and the contract needs 9: one trick is missing. |
| Kilderne, den sikreste først: | The sources, safest first: |
| ♦ etablering: sikker for ét stik mere (modparten kan få et stik i farven), sikker for to stik mere. | ♦ establishment: sure for one more trick (the opponents may win a trick in the suit), sure for two more tricks. |
| ♣ etablering: 83,98 % for ét stik mere, 35,53 % for to stik mere. | ♣ establishment: 83.98% for one more trick, 35.53% for two more tricks. |
| Ved flere kilder vælges den sikreste. | With several sources, the safest one is chosen. |
| Dobbeltdummy: kontrakten holder ikke i nogen af de 50 fordelinger af Øst–Vests kort. | Double dummy: the contract makes in none of the 50 deals of the East–West cards. |
| Med de viste hænder giver dobbeltdummy 8 stik. | With the hands shown, double dummy gives 8 tricks. |
| Chancerne gælder farven for sig, a priori og med ubegrænsede forbindelser. | The odds apply to the suit on its own, a priori and with unlimited entries. |
| Tempoet er ikke med: kilderne regnes, som om der er tid til at afgive et stik. | Tempo is not included: the sources count as if there is time to lose a trick. |
| Dobbeltdummy ser alle fire hænder, så tallene viser det bedst mulige spil, ikke hvad spilføreren kan regne med. | Double dummy sees all four hands, so the numbers show the best possible play, not what declarer can count on. |

**Opgave 3: 4M-opgave 3, 4♥**

Nord ♠ K 9 7 5 4 ♥ 8 ♦ E K B 5 2 ♣ K 9; Syd ♠ 2 ♥ E K B 6 5 4 2 ♦ 10 8 ♣ B 5 2. Øst ♠ E B 10 3 ♥ 7 ♦ D 6 4 ♣ D 10 7 4 3; Vest ♠ D 8 6 ♥ D 10 9 3 ♦ 9 7 3 ♣ E 8 6.

| Dansk | Engelsk |
| --- | --- |
| 4♥: Trumfhånden har 4 tabere, og kontrakten har råd til 3. Hvilke farver kan give det manglende stik? | 4♥: The trump hand has 4 losers, and the contract can afford 3. Which suits can provide the missing trick? |
| Rigtigt: kilderne er ♠, ♦ og ♣. | Correct: the sources are ♠, ♦ and ♣. |
| Taberne tælles fra trumfhånden (Syd) i de tre første kort i hver farve, med bordets kort som dækning. | Losers are counted from the trump hand (South) in the first three cards of each suit, with dummy’s cards as cover. |
| ♠ 1 taber | ♠ 1 loser |
| ♥ 0 tabere (trumf) | ♥ 0 losers (trumps) |
| ♦ 0 tabere | ♦ 0 losers |
| ♣ 3 tabere | ♣ 3 losers |
| 4 tabere i alt, og kontrakten har råd til 3: én taber for meget. | 4 losers in total, and the contract can afford 3: one loser too many. |
| Kilderne, den sikreste først: | The sources, safest first: |
| ♦ etablering: sikker for ét stik mere, 87,61 % for to stik mere. | ♦ establishment: sure for one more trick, 87.61% for two more tricks. |
| ♣ trumfning på bordet: sikker for ét stik mere. | ♣ ruff in dummy: sure for one more trick. |
| ♠ etablering: 81,81 % for ét stik mere, 31,98 % for to stik mere. | ♠ establishment: 81.81% for one more trick, 31.98% for two more tricks. |
| Ved flere kilder vælges den sikreste. | With several sources, the safest one is chosen. |
| I en farvekontrakt er et stik mere i en farve en taber mindre eller et afkast. | In a suit contract, one more trick in a suit is one loser fewer or a discard. |
| Dobbeltdummy: kontrakten holder i ca. 6 af 10 fordelinger af Øst–Vests kort. | Double dummy: the contract makes in about 6 of 10 deals of the East–West cards. |
| Med de viste hænder giver dobbeltdummy 8 stik. | With the hands shown, double dummy gives 8 tricks. |
| Chancerne gælder farven for sig, a priori og med ubegrænsede forbindelser. | The odds apply to the suit on its own, a priori and with unlimited entries. |
| Trumfning regnes som sikker: det er ikke regnet med, at modparten trumfer over, eller at trumfen skal trækkes først. | Ruffs count as sure: overruffs and drawing trumps first are not taken into account. |
| Dobbeltdummy ser alle fire hænder, så tallene viser det bedst mulige spil, ikke hvad spilføreren kan regne med. | Double dummy sees all four hands, so the numbers show the best possible play, not what declarer can count on. |

**Realitetstjekket (accepttest 6)** er uændret fra del 1, fordi det ikke bruger farver.json (kørt igen: 229 opgaver har 50 af 50, og 73 har afvigelser):

| Årsag | Fordelinger | Opgaver |
| --- | --- | --- |
| Tempo: modparten kommer først til og tager sine stik i en farve, hvor Nord–Syd ikke har hold | 1027 | 72, og 20 af afvigelserne i opgave 294 |
| Blokering: Syd har ingen indgang, og regnskabet regner med ubegrænsede forbindelser | 10 | 1 (opgave 294) |

#### Til gennemgang

1. **Noten i spil 1** er den samme som i spil 5 ("så stikket må ikke afgives"). I bogens spil 1 må kipningen gerne tabes til Øst, som ikke har flere hjerter; det er Vest, der ikke må komme ind. Anbefaling til spil 1: "Bogens spil 1 viser, hvorfor ♣ alligevel spilles som kipning: Vest må ikke få stikket. Tempoet er ikke med her." Teksten er ikke ændret.
2. **Sikker kilde og dobbeltdummy 0 af 50:** i opgave 3 (3NT-opgave 10) er ♦ sikker, men kontrakten holder ikke i nogen fordeling. Det er tempoet; forbeholdet står i facit, men mock-up'en kan overveje, hvor tydeligt.
3. **Gentaget "sikker":** "sikker for ét stik mere (…), sikker for to stik mere" læses tungt. Det kan skrives sammen i trin 3.
4. **Opgave 1 og 2** trækkes også blandt hænder med større underskud end 1 (opgave 1a og 1b mangler tre stik), og facit viser alligevel kilderne til ét og to stik mere.

**Tokenforbrug** (session 2c med de to stoppede forsøg, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit): nye input 60, skrevet til cachen 469 145, læst fra cachen 4 369 295, output 25 449.

**Næste:** Franks godkendelse; derefter fletning (Afslutning) og mock-up. Der er ikke flettet eller pushet.

### Franks svar på session 2c (4. december 2026)

Trin 2 er godkendt, når testene er grønne. De fire punkter under "Til gennemgang" rettes i trin 3 (3b), og 3a skriver tests for dem; ordlyden står i trin 3's beskrivelse.

1. **Noten i spil 1** (`BOG_NOTER`): ny tekst om, at Vest med hjerterne ikke må komme ind, og at den farlige hånd ikke er med.
2. **Dobbeltdummy under 5 af 10 fordelinger:** facit får en linje om, at kontrakten går ned i de fleste fordelinger på grund af tempoet.
3. **"sikker for ét og to stik mere"** erstatter gentagelsen, på begge sprog.
4. **Underskud over 2 i opgave 1 og 2:** facit får en linje om, at chancerne er regnet for op til to stik mere pr. farve.

### Trin 2 flettet (4. december 2026)

Godkendt af Frank. `npx vitest run src/spilplan src/sprog` (15 filer, 82 tests) og `tsc` var grønne. `spilplan-model` er flettet ind på `main` uden fast-forward i `27efc7f`; `main` og tagget `v54-foer-spilplan-model` er pushet, og grenen er slettet. Specen bliver i roden til trin 3.

### Franks svar på mock-up'en (4. december 2026)

Mock-up'en "Spilplan – mockup" blev lavet i rådgiverchatten 4. december med 16 boards (forsiden, Indstillinger, opgave 0–3 med facit og tre boards ved 1280 px) og to varianter af facit. Franks svar:

1. **Facit:** begge varianter, altså tabellen og modellens sætninger (board 11C). Om tallene er foldet sammen (rådgiverens valg; Frank kan rette det).
2. **Procenterne** med to decimaler, også i tabellen.
3. **Bogens spil** 5, 2 og 1 er første opgave første gang typen trænes (først formuleret som "når niveau 2–4 nås"; med punkt 8 bliver det første gang typen trænes).
4. **Tempoet** i en fremhævet boks lige efter kilderne; noterne til bogens spil i samme form med overskriften Bogens pointe.
5. **Rækkefølgen i facit** som i mock-up'en.
6. **Halvt rigtigt** med ½ på blå flade og farvernes tilstande.
7. **Svar i Find kilden** er aktiv, også uden valg; intet valg giver forkert.
8. **Ingen niveauer:** Dagens session (blandet) og Vælg selv (én type) på forsiden; Indstillinger har kun eksport og import.
9. **Kortet Bogens regel** er med på forsiden.
10. **Den ekstra linje** i facit for opgave 0 er med.
11. **Ingen hp** ved hænderne i v1.

### Session 3a (4. december 2026, Claude Code)

Tagget `v55-foer-spilplan-skaerme` står på `main` (`84f82d2`), og grenen `spilplan-skaerme` er oprettet. Commits på grenen: `d2b3476` (specen i version 5 og mock-up'ens kopi i `docs/specs/design/spilplan/`) og `e574a52` (testene, stubbene, skemaforslaget og `--spilplan`).

#### Accepttest 1–11 (røde)

Testene ligger i den nye mappe `src/spilplan/skaerme/`, så trin 2's tests i `model/` er urørte: `forside.test.tsx` (1 og 3: kortet, I dag, ruten, vejledningen, de seks spor og intet niveau), `session.test.tsx` (2 og 3), `bogens-spil.test.tsx` (4), `facit.test.tsx` (5 og 8), `rettelser.test.tsx` (6, med specens ordlyd), `find-kilden.test.tsx` (7), `sprog.test.tsx` (9) og `intet-andet.test.ts` (11, vagttesten siden tagget). Accepttest 10 er flaget `--spilplan` i `scripts/tjek-bred-layout.mjs`. Øverst i testhjælpen `hjaelp.tsx` står den grænseflade, 3b skal bygge: skærmenes rødder og `data-`-attributter, etiketterne, knapnavnene og tabellernes celler.

Stubbe med færdige typer, der kaster "ikke bygget" (`src/spilplan/ikkeBygget.ts`, slettes i 3b): `storage.ts` (læsning, gem og import), `training/session.ts` (`sessionensTyper`), `ui/SpilplanScreen.tsx`, `ui/Opgave.tsx` og de to nye funktioner `lavTypeOpgave` og `bogensOpgave` i `model/opgaver.ts`. De eksisterende funktioner i `model/` er uændrede.

#### Forslaget til skemaet `spilplan:v1` (til Franks godkendelse)

Typerne og standardværdierne står i `src/spilplan/storage.ts`.

| Felt | Indhold |
| --- | --- |
| `version` | 1 |
| `settings` | `{ dayStartsAtHour: 4 }`: dagen skifter kl. 04 som i resten af appen |
| `items` | bunken til repetition (motorens Leitner, kasse 1–5 med 1, 2, 4, 8 og 16 dage): én post pr. opgave med nøglen "type:kontrakttype:indeks", i opgave 0 også farven, fx "1:3NT:41" og "0:4M:0:1" |
| `xp` | 10 pr. rigtigt svar og 5 pr. halvt rigtigt |
| `streak` | motorens streak med joker |
| `sessions` | dag, tid, art (Dagens session eller Vælg selv), typen i Vælg selv, rigtige, halve, antal og XP |
| `answers` | de seneste 2000 svar: dag, type, kontrakt, bogens spil eller postens nøgle, score (1, ½ eller 0) og svartid |
| `bogensSpil` | bogens spil, der er besvaret (5, 2 og 1) |
| `lastExport` | valgfrit: dagen for den seneste eksport |

- En post oprettes, når en opgave fra datasættet besvares forkert eller halvt rigtigt (kasse 1, forfalden i morgen). Bogens spil får ingen post.
- Et svar flytter posten med motorens `review`: forkert og halvt rigtigt til kasse 1, rigtigt inden for 60 s én kasse op, når posten er forfalden. En post i kasse 5, der besvares rigtigt, mens den er forfalden, fjernes, så bunken ikke vokser uden ende.
- En plads af typen T i en session tager bogens spil første gang typen trænes, ellers den ældste forfaldne post af typen T og ellers en ny opgave fra seedet. Forsiden viser antallet af forfaldne poster.
- Læsning med kopi af ulæselige data under `spilplan:v1:kopi`, gem, eksport (`spilplan-2026-12-04.json`) og import med resumé før erstatning som Modspil; ukendte felter bevares. Andre nøgler skrives ikke.

#### Claude Codes valg

1. **Én post pr. opgave, ikke pr. type** (Modspil har én pr. øvelse): Dagens session har altid de fire typer, og svarene må ikke ændre typerne (accepttest 3), så en post pr. type ville ikke ændre noget. Med en post pr. opgave kommer netop de hænder igen, der gik galt.
2. **Dagens session** har hver type præcis én gang i en rækkefølge fra seedet; Vælg selv har fire af den valgte type, og forfaldne poster af typen kommer også dér. Seedet er `randomSeed()` som i Modspil.
3. **Halvt rigtigt** sender posten i kasse 1 (en kilde er overset) og giver 5 XP. Det er strengere end Fordelings Fuldfør, hvor halv score lader emnet blive stående.
4. **Bogens spil** markeres, når det er besvaret, ikke når det er vist, så et spil i en afbrudt session kommer igen.
5. **`answers` er påkrævet**, fordi skemaet er nyt og ikke har gamle data at læse.
6. **De fire rettelser** står i `haandFacit(ref, data).forklaring` som noterne til bogens spil i trin 2, og rettelse 3 i `kildeTekst`; skærmen viser dem som bokse og linjer.
7. **Tabellerne** er rigtige `<table>` af hensyn til skærmlæsere, og testene finder etiketterne på deres egen tekst.
8. **Accepttest 10** tjekker ud over vandret scroll også to spalter fra 1000 px, at bordets spalte intet dækker, rødt kun på ♥ og ♦ og samme HTML ved 390 og 1280 px, som `--modspil`. Vælg selvs knapper får `data-vaelg` (0–3), så scriptet finder dem på engelsk, før de engelske navne er skrevet. Alle fire hænder måles mod venstre spalte i stedet for at skulle ligge i `.wide-left`, fordi HTML'en følger rækkefølgen ved 390 px.
9. **Referencen** i `tjek-bred-layout.mjs` er nu `v55-foer-spilplan-skaerme` (main før trin 3; før `v47-foer-udspil-skaerme`). Spilplans kort og afsnit skjules i billedet i begge apps, og "seks spor" skrives om til fire som de fem. Uden flag kører Spilplans tjek også.
10. **Sprogtesten på engelsk** søger efter danske ord og efter danske honnører efter et farvesymbol (♠ ED5) uden i-flaget, så "♠ Establishment" i en tabelrække ikke tæller. "chance" er ikke på ordlisten, fordi ordet også er engelsk.

#### Spørgsmål til Frank (før 3b)

Trin 3 kræver ændringer, som Afgrænsningen ikke nævner. Vagttesten tillader dem allerede; siger Frank nej, fjerner 3b dem fra listen.

1. **`src/app/screens/HomeScreen.tsx`:** velkomsten siger "Appen har fem spor", og "Alle fem spor er trænet i dag." bliver til "Alle 6 spor …", fordi teksten kun skriver tallet med bogstaver ved 5. Forslag: begge tekster siger seks på dansk og engelsk, som ved Modspil 18. november.
2. **`src/sprog/bydeform.ts`:** "Tæl stikkene", "Tæl taberne" og "Find kilden" er opgavenavne i bydeform og skal på undtagelseslisten som "Find hullet" og "Find udspillet", ellers fejler `src/sprog/bydeform.test.ts`. Forslag: ja.
3. **`scripts/ordliste.txt`:** nye ord, stavekontrollen ikke kender (fx "Spilplan"). Forslag: ja, kun nye ord.
4. **Sidefoden** (`src/ui/Footer.tsx`): kolonnen Trænere har ikke Spilplan, og specen siger intet. Modspil kom med efter dit svar 11 i SPEC-modspil-v2.md, og forsidens sidefod i `../Forside` er et andet repo. Forslag: ikke i trin 3, men i en lille spec bagefter for begge sidefødder.
5. **Eksisterende tests, der tæller sporene:** `src/app/status.test.ts` (rækkefølgen og "5 af 5"), `src/app/forside.test.tsx` ("Alle fem spor er trænet i dag."), `src/app/analyse-modul.test.tsx` (alle fem spor trænet) og `src/modspil/ui/forside.test.tsx`. Den sidste ligger i `src/modspil/`, som ikke må ændres, og den tjekker også, at alle kort uden for Modspil er som i `v43-foer-modspil-skaerme`, og at `GuideScreen.tsx` kun har nye linjer bortset fra "fem spor". Begge dele fejler, når Spilplans kort kommer i Spilføring, og vejledningen siger seks spor. Forslag: de fire filer rettes kun for antallet af spor og Spilplans kort og linjer, og ingen test slettes.
6. **Tidsgrænsen i trin 2's `spilplan-facit.test.ts`:** i hele suiten (9,7 min) blev to tests røde ("små mål i farver.json er løserens tal" og "regnFarve giver farver.json for små farver"). Alene tager de 16,5 og 17,6 s mod en grænse på 30 s, så de rammer sandsynligvis grænsen, når alt kører parallelt; fejlbeskeden er ikke gemt. Afgrænsningen tillader kun ændringer i trin 2's tests for de fire rettelser. Forslag: grænsen bliver 300 s for de to tests, som Modspils kontroltests.

#### Afvigelser

- Sessionstabellen nævner accepttest 1–6 for 3a; beskeden siger 1–11, og alle 11 er skrevet.
- `lavTypeOpgave` og `bogensOpgave` er nye funktioner i `model/opgaver.ts` (bogens spil i sessionen og opgaver uden niveau, fordi skærmene ikke bruger modellens niveauer). Regnskab, kilder og chancer er uændrede.
- Ud over flaget har `tjek-bred-layout.mjs` fået en ny reference og skjuler Spilplan i pixelsammenligningen (valg 9); de eksisterende tjek er ellers uændrede.

#### Testenes status

- `npx tsc --noEmit` er ren.
- `src/spilplan/skaerme` (i hele kørslen nedenfor): 8 testfiler, 50 røde og 3 grønne. De grønne er vagttestens to tests og sprogtestens "testen kan se forskel". De røde fejler, fordi skærmene og stubbene ikke er bygget, og rettelsernes modeltests, fordi rettelserne mangler i `forklaring.ts`.
- `npx vitest run src/spilplan src/sprog` uden `skaerme/`: 15 testfiler og 82 tests, alle grønne.
- Hele `npx vitest run` (9,7 min): 203 testfiler, 1519 grønne, 52 røde og 2 sprunget over. De 50 er accepttestene ovenfor, og de 2 er tidsgrænsen i spørgsmål 6.
- `node scripts/tjek-bred-layout.mjs --spilplan` (7,2 min): 31 fejl, alle Spilplans, fordi `#spilplan` ikke findes endnu. Forsiden og vejledningen er som tagget ved 999 og 390 px.

**Tokenforbrug** (session 3a, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit): nye input 172, skrevet til cachen 539 325, læst fra cachen 17 427 603, output 157 302.

**Næste:** Frank godkender skemaet `spilplan:v1` og svarer på spørgsmål 1–6. Derefter bygger session 3b skærmene og appens linjer. Der er ikke flettet eller pushet.

### Franks svar på session 3a (4. december 2026)

Skemaet `spilplan:v1` er godkendt som foreslået i 3a. Svarene på spørgsmål 1–6:

1. **`src/app/screens/HomeScreen.tsx`:** ja, velkomsten og "Alle seks spor er trænet i dag." siger seks på begge sprog.
2. **`src/sprog/bydeform.ts`:** ja, "Tæl stikkene", "Tæl taberne" og "Find kilden" kommer på undtagelseslisten.
3. **`scripts/ordliste.txt`:** ja, kun nye ord.
4. **Sidefoden** kommer ikke i trin 3, men i en senere spec.
5. **De fire eksisterende tests** (`src/app/status.test.ts`, `src/app/forside.test.tsx`, `src/app/analyse-modul.test.tsx` og `src/modspil/ui/forside.test.tsx`) rettes kun for antallet af spor og Spilplans kort og linjer, og ingen test slettes.
6. **Tidsgrænsen** er 300 s for de to tests i `spilplan-facit.test.ts`.

`CLAUDE.md` får i afsnittet Spilplan, at bunkens nøgler bygger på opgavernes indeks i datasættet, så et nyt datasæt kræver `spilplan:v2`.

### Session 3b (4. december 2026, Claude Code)

Bygget på grenen `spilplan-skaerme` efter Franks svar på session 3a. Commit på grenen: `cb27a9f` (skærmene, appens linjer, de fire rettelser, testrettelserne og afsnittet Spilplan i `CLAUDE.md`); dette afsnit står i den næste commit.

#### Det byggede

- **`src/spilplan/storage.ts`:** skemaet `spilplan:v1` som godkendt, med læsning, kopi af ulæselige data under `spilplan:v1:kopi`, gem, eksport, import med resumé og påmindelsen om eksport efter 30 dage.
- **`src/spilplan/training/session.ts`:** Dagens session og Vælg selv med fire opgaver, bogens spil, repetitionen, XP og status, der registrerer sessionen og streaken.
- **`src/spilplan/model/`:** de fire rettelser (`BOG_NOTER`, `TEMPO_LINJE`, `kildeTekst` og `UNDERSKUD_LINJE` i `forklaring.ts`), opgave 0-linjen (`farveForklaring`) og i `opgaver.ts` `lavTypeOpgave`, `bogensOpgave` og `opgavePaaHaand`. `ikkeBygget.ts` er slettet. Regnskab, kilder og chancer er uændrede.
- **`src/spilplan/ui/`:** `SpilplanScreen.tsx` (sporets forside, sessionen, status og Indstillinger), `Opgave.tsx` (opgaven og facit i samme HTML ved alle bredder), al ordlyd i `tekster.ts` og `spilplan.css` med appens tokens (ingen nye).
- **Appen:** kortet og menupunktet i `tracks.ts`, ruten i `App.tsx` (indlæses dovent), `status.ts` (læser `spilplan:v1` med `readSpSaved` uden at skrive), afsnittet i `GuideScreen.tsx`, seks spor i `HomeScreen.tsx` og de tre opgavenavne i `bydeform.ts` (Franks svar 1 og 2).
- **`CLAUDE.md`:** afsnittet Spilplan med kortet over koden, bunkens nøgler (et nyt datasæt kræver `spilplan:v2` med en migrering) og testene.
- **Testene:** de fire eksisterende tests er rettet for seks spor og Spilplans kort og linjer, og de to tests med løseren i `spilplan-facit.test.ts` har 300 s (Franks svar 5 og 6). Ingen test er slettet.
- **`scripts/ordliste.txt`** er uændret: `node scripts/sprogtjek.ts` kender alle de nye ord.

#### Claude Codes valg

1. **Det engelske navn er "Game plan"** på kortet, i overskriften, i vejledningen og i Indstillinger. Bogens titel står på dansk på begge sprog ("after chapter 2 of Planen der vinder").
2. **Spilføringens ⓘ** nævner nu Spilplan, og vejledningens afsnit om forsidens grupper siger "Spilføring (Farvebehandling og Spilplan)", på samme måde som Vurderings ⓘ blev skrevet færdig med Håndevaluering.
3. **Menupunktet** står i `TRACK_ITEMS` efter Farvebehandling, og kortet står i `TRACK_CARDS` efter Analyse (specen).
4. **Bogens spil** bruger seed 0 og markeres som vist, når det er besvaret (3a, valg 4). I samme session kommer det ikke to gange.
5. **En ny opgave fra seedet:** Én farve og Find kilden vælger 3NT eller 4♥/4♠ med lige stor chance og derefter hånden med lige stor chance (i Én farve også farven blandt de farver, opgaven kan stilles i). Tæl stikkene er altid 3NT, og Tæl taberne er altid 4♥/4♠.
6. **Repetitionen** tager den ældste forfaldne post af typen (efter forfaldsdato og derefter nøgle) med `opgavePaaHaand`, en ny funktion i `opgaver.ts`, der bygger opgaven på en bestemt hånd og farve. En post, som datasættet ikke har, springes over.
7. **Talpanelet** tager højst to cifre, og Svar er inaktiv, indtil der er et tal; i Find kilden er Svar altid aktiv (Franks valg). Tastaturet virker også: cifrene, Backspace og Enter.
8. **"Ved flere kilder vælges den sikreste."** står altid under I ord, når der er mindst én kilde (specens facit, punkt 3), også når modellen kun skriver linjen ved flere kilder. Teksten står ét sted, som `VED_FLERE` i `forklaring.ts`.
9. **Linjen om op til to stik mere** (rettelse 4) står lige under tabellen over kilderne og før I ord. Tempoet og Bogens pointe er fremhævede bokse efter kilderne.
10. **Farveknapperne** har ingen aria-label, så en skærmlæser læser symbolet og tilstanden, som de står ("♦ kilde · mangler").
11. **Kompasset i bordet** har bogstaverne før midten i HTML og placeres med grid. Ellers stod kontrakten op ad Østs bogstav i teksten, og "4♠E" lignede et dansk kort på den engelske skærm.
12. **Sporets forside fra 1000 px** er et grid med to spalter som BredForside i mock-up'en: til venstre tallene, I dag, påmindelsen og Indstillinger, til højre Vælg selv og Bogens regel. Under 1000 px følger rækkefølgen board 1, og Indstillinger står sidst.
13. **Tabellernes hjørnecelle** er et tomt `<th>`, fordi appen ikke har en klasse til tekst, som kun skærmlæsere ser.

#### Afvigelser

- **3a's egne tests:** tre tests ventede på overskriften "Spilplan" også på engelsk. Nu venter de på sporets titel på det valgte sprog (`sporNavn()` i `hjaelp.tsx`). Desuden tømmer `forside.test.tsx` lagringen, før vejledningen åbnes på dansk igen, fordi sproget stod i lagringen. Seks tests, der leder efter et seed med trin 2's generator, har fået 30 s, fordi de nåede grænsen på 5 s i en parallel kørsel (repoets `CLAUDE.md`, tunge tests). Fire beskeder i `hjaelp.tsx` er skrevet om, så stavekontrollen ikke læser engelske ord og attributnavne som dansk. Testene kræver det samme som før.
- **`src/app/forside-bred.test.tsx`** tæller kortene på forsiden og fejler med Spilplans kort (7 i stedet for 6). Testen er ikke blandt de fire i Franks svar 5, så den er ikke rettet; se spørgsmålet nedenfor.
- **`opgavePaaHaand`** (valg 6) og **`VED_FLERE`** (valg 8) er nye eksporter i `model/`.

#### Spørgsmål til Frank (før 3c)

1. **`src/app/forside-bred.test.tsx`** (SPEC-forside-bred.md): testen "sporets kort, dets ⓘ og forklaringen står i samme rækkefølge som før" tæller rækkerne med et kort i forsidens grupper og forventer 6 (fem spor og Analyse). Med Spilplan er der 7. Resten af testen er grøn. Testen tæller sporene på forsiden ligesom de fire, men den blev overset i 3a. Forslag: tallet bliver 7, og filen kommer på listen over rettede tests i `src/spilplan/skaerme/intet-andet.test.ts`; ingen anden ændring.

#### Testenes status

- `npx tsc --noEmit -p .` er ren.
- `npx vitest run src/spilplan src/sprog src/app` (PowerShell, 82 s): 36 testfiler, 255 grønne og 1 rød. Den røde er `forside-bred.test.tsx` i spørgsmål 1. Alle accepttest i `src/spilplan/skaerme/` er grønne, også vagttesten.
- `node scripts/sprogtjek.ts`: ingen ukendte ord.
- Hele suiten, `--spilplan` og skærmbillederne venter til 3c (Franks besked).

#### Tekster til gennemgang (trin 3)

Alle nye tekster på dansk og engelsk, som de står i koden (`src/spilplan/ui/tekster.ts`, `src/spilplan/model/forklaring.ts`, `src/app/tracks.ts`, `src/app/screens/GuideScreen.tsx` og `HomeScreen.tsx`). N står for et tal. Teksterne til ⓘ er Claude Codes forslag; ifølge specen er ⓘ-teksterne Franks, så de skrives om efter Franks ordlyd.

**Appens forside og vejledningen**

| Sted | Dansk | Engelsk |
| --- | --- | --- |
| Kortets titel | Spilplan | Game plan |
| Kortets tekst | Sikre stik, tabere og kilden til det manglende stik | Sure tricks, losers and the source of the missing trick |
| Kortets ⓘ | Et selvstændigt spor om regnskabet før første stik efter kapitel 2 i Planen der vinder: de sikre stik i sans, trumfhåndens tabere i farve og kilden til det manglende stik. Med egen daglig session, streak og XP. | A separate track about the count before the first trick, after chapter 2 of Planen der vinder: the sure tricks in notrump, the trump hand’s losers in a suit contract and the source of the missing trick. With its own daily session, streak and XP. |
| Spilførings ⓘ | Træner spilføring: hvilken linje i én farve, der giver størst chance for de stik, du skal bruge, og i Spilplan regnskabet før første stik med de sikre stik, taberne og kilden til det manglende stik. | Trains declarer play: which line in one suit gives the best chance of the tricks you need, and in Game plan the count before the first trick with the sure tricks, the losers and the source of the missing trick. |
| Velkomsten | Bridgetræning fem minutter om dagen. Appen har seks spor, og hvert spor har sin egen daglige session, streak og XP. | Bridge practice five minutes a day. The app has six tracks, and each track has its own daily session, streak and XP. |
| I dag | Alle seks spor er trænet i dag. | All six tracks are trained today. |
| Vejledningen, forsidens grupper | … Spilføring (Farvebehandling og Spilplan) … | … Declarer play (Suit combinations and Game plan) … |
| Vejledningen, I dag | I dag øverst viser, hvor mange af de seks spor du har trænet i dag, … | Today at the top shows how many of the six tracks you have trained today … |
| Vejledningen, Spilplan | Spilplan er et selvstændigt spor i gruppen Spilføring efter kapitel 2 i Planen der vinder. Det træner regnskabet før første stik: de sikre stik i sans, trumfhåndens tabere i farve og kilden til det manglende stik. Det har sin egen daglige session, streak og XP. | Game plan is a separate track in the group Declarer play, after chapter 2 of Planen der vinder. It trains the count before the first trick: the sure tricks in notrump, the trump hand’s losers in a suit contract and the source of the missing trick. It has its own daily session, streak and XP. |
| – punkt 1 | Opgavetyperne: Én farve (sikre stik eller tabere i én farve), Tæl stikkene (sikre stik i 3NT), Tæl taberne (trumfhåndens tabere i 4♥ og 4♠) og Find kilden (farverne, der kan give det manglende stik, i 3NT og 4♥/4♠). | The task types: One suit (sure tricks or losers in one suit), Count the tricks (sure tricks in 3NT), Count the losers (the trump hand’s losers in 4♥ and 4♠) and Find the source (the suits that can provide the missing trick, in 3NT and 4♥/4♠). |
| – punkt 2 | Dagens session har fire opgaver, én af hver type i tilfældig rækkefølge. Med Vælg selv på sporets forside er alle fire opgaver af samme type. | Today’s session has four tasks, one of each type in random order. With Choose a type on the track’s front page, all four tasks are of the same type. |
| – punkt 3 | Første gang Tæl stikkene, Tæl taberne og Find kilden trænes, er første opgave bogens spil 5, 2 og 1. Bagefter kommer hænderne fra et datasæt med 300 hænder i 3NT og 300 i 4♥/4♠. | The first time Count the tricks, Count the losers and Find the source are trained, the first task is deal 5, 2 and 1 from the book. After that the hands come from a data set with 300 hands in 3NT and 300 in 4♥/4♠. |
| – punkt 4 | Et forkert eller halvt rigtigt svar lægger hånden i bunken til repetition, og den kommer igen efter 1, 2, 4, 8 og 16 dage. Rigtigt giver 10 XP og halvt rigtigt 5 XP; Spilplan har ingen niveauer. | A wrong or half-right answer puts the hand in the review deck, and it comes back after 1, 2, 4, 8 and 16 days. Right gives 10 XP and half right 5 XP; Game plan has no levels. |
| – punkt 5 | Facit viser regnskabet farve for farve, kilderne med chancen for ét og to stik mere fra Farvebehandlings løser, alle fire hænder og dobbeltdummy på 50 fordelinger af Øst–Vests kort. Om tallene forklarer, hvad tallene ikke regner med. | The solution shows the count suit by suit, the sources with the odds of one and two more tricks from the Suit combinations solver, all four hands and double dummy on 50 deals of the East–West cards. About the numbers explains what the numbers do not take into account. |
| – punkt 6 | Eksport og import ligger under Spilplan → Indstillinger. | Export and import are under Game plan → Settings. |

**Sporets forside**

| Sted | Dansk | Engelsk |
| --- | --- | --- |
| Overskrift | Spilplan | Game plan |
| Indledning | Regnskabet før første stik: de sikre stik i sans, trumfhåndens tabere i farve, og hvor det manglende stik kan komme fra. Efter kapitel 2 i *Planen der vinder*. | The count before the first trick: the sure tricks in notrump, the trump hand’s losers in a suit contract, and where the missing trick can come from. After chapter 2 of *Planen der vinder*. |
| Tallene | N dag i træk / N dage i træk · N XP · N til repetition | N day in a row / N days in a row · N XP · N to review |
| I dag | I dag · Dagens session | Today · Today’s session |
| Planen | 4 opgaver blandet fra alle fire typer, heraf én til repetition. (uden repetition slutter sætningen efter "typer") | 4 tasks mixed from all four types, one of them for review. |
| Trænet i dag | Spilplan er trænet i dag; en ekstra session giver mere XP. | Game plan is trained today; an extra session gives more XP. |
| Knappen | Start dagens session | Start today's session |
| Noten | Spilplan har sin egen streak og XP, adskilt fra de andre spor. | Game plan has its own streak and XP, separate from the other tracks. |
| Påmindelsen | Det er over 30 dage siden, Spilplans data sidst blev gemt som en fil. · Eksportér nu | It is more than 30 days since Game plan’s data were last saved as a file. · Export now |
| Fejl | Dine svar kunne ikke gemmes i browseren, så de forsvinder, når siden lukkes. | Your answers could not be saved in the browser, so they are lost when the page is closed. |
| Tilbage | Tilbage til forsiden · Tilbage til Spilplan | Back to the front page · Back to Game plan |

**Vælg selv**

| Sted | Dansk | Engelsk |
| --- | --- | --- |
| Overskrift og tekst | Vælg selv · En session med fire opgaver af én type. | Choose a type · A session with four tasks of one type. |
| Knap 0 | Én farve · sikre stik og tabere i én farve | One suit · sure tricks and losers in one suit |
| Knap 1 | Tæl stikkene · sikre stik i 3NT | Count the tricks · sure tricks in 3NT |
| Knap 2 | Tæl taberne · trumfhåndens tabere i 4♥ og 4♠ | Count the losers · the trump hand’s losers in 4♥ and 4♠ |
| Knap 3 | Find kilden · det manglende stik i 3NT og 4♥/4♠ | Find the source · the missing trick in 3NT and 4♥/4♠ |

**Bogens regel** (teksten fra mock-up'en, rådgiverens forslag)

| Sted | Dansk | Engelsk |
| --- | --- | --- |
| Overskrift | Bogens regel | The book’s rule |
| Sans | **Sans:** de sikre stik er de stik, der kan tages lige nu uden at afgive stikket. | **Notrump:** the sure tricks are the tricks that can be cashed right now without losing the lead. |
| Farve | **Farve:** taberne tælles fra trumfhånden, korthold for korthold i de tre første kort, med bordets kort som dækning. | **Suit contract:** the losers are counted from the trump hand, holding by holding in the first three cards, with dummy’s cards as cover. |
| Underskuddet | **Underskuddet:** mangler der et stik, skal der en kilde til: etablering af en lang farve, trumfning i den korte hånd eller en kipning. | **The deficit:** if a trick is missing, a source is needed: establishing a long suit, a ruff in the short hand or a finesse. |
| Knappen | Indstillinger | Settings |

**Opgaven**

| Sted | Dansk | Engelsk |
| --- | --- | --- |
| Hovedet | Dagens session · opgave 2 af 4 / Vælg selv · opgave 1 af 4 (mærket er typens navn) | Today’s session · task 2 of 4 / Choose a type · task 1 of 4 |
| Kontrakten | 3NT af Syd · bogens spil 5 | 3NT by South · deal 5 in the book |
| Bordet | Nord · bordet / Vest / Øst / Syd · dig; kompasset N V Ø S | North · dummy / West / East / South · you; N W E S |
| Trumfhånden (4♥/4♠) | Syd er trumfhånd (flest trumf). / Nord er trumfhånd (lige mange trumf). | South is the trump hand (most trumps). / North is the trump hand (equal trumps). |
| Opgave 0, overskrift | Farven (sans) / Farven · 4♥, Nord er trumfhånd | The suit / The suit · 4♥, North is the trump hand |
| Opgave 0, midten | K B 7 mangler / ingen kort mangler | K J 7 missing / no cards missing |
| Opgave 0, noten | Sans. Kun ♦ vises; forbindelserne regnes ubegrænsede. (i 4♥/4♠ uden "Sans.") | Notrump. Only ♦ is shown; entries count as unlimited. |
| Talpanelet | Svar · ⌫ (Slet) · display "Dit tal" | Answer · ⌫ (Delete) · "Your number" |
| Find kilden | Én eller flere farver. · knapgruppen "Farverne" · Svar | One or more suits. · "The suits" · Answer |
| Sessionen | Afbryd sessionen (✕) · Opgaverne hentes … · Opgaverne kunne ikke hentes, så sessionen kan ikke starte lige nu. | Stop the session · Loading the tasks … · The tasks could not be loaded, so the session cannot start right now. |

**Facit** (dommene, regellinjen, regnskabets linjer, I ords linjer om kilderne, dobbeltdummy og forbeholdene er trin 2's og uændrede, bortset fra rettelserne)

| Sted | Dansk | Engelsk |
| --- | --- | --- |
| Under dommen | Dit svar: N / Dit valg: ♦ ♣ (uden valg: "Dit valg: ingen farve") | Your answer: N / Your choice: ♦ ♣ (no suit) |
| Farvernes tilstande | ✓ kilde · kilde · mangler · ikke kilde · ikke kilde · valgt | ✓ source · source · missing · not a source · not a source · chosen |
| Regnskabet | Regnskabet; kolonnerne Nord, Syd og Sikre eller Tabere; "(trumf)" ved trumffarven; I alt | The count; North, South, Sure or Losers; "(trumps)"; Total |
| Kilderne | Kilderne, den sikreste først; kolonnerne Type, +1 stik og +2 stik; etablering, kipning, trumfning; "95,16 %", "sikker" eller "–" | The sources, safest first; Type, +1 trick, +2 tricks; establishment, finesse, ruff; "95.16%", "sure" or "–" |
| Undertekster i Type | (modparten kan få et stik i farven) · ✓ valgt · ikke valgt | (the opponents may win a trick in the suit) · ✓ chosen · not chosen |
| Kolonnerne | Chancen for ét og to stik mere end regnskabet, regnet for farven for sig (Farvebehandlings løser). | The odds of one and two more tricks than the count, computed for the suit on its own (the Suit combinations solver). |
| Rettelse 4 (underskud over 2) | Chancerne er regnet for op til to stik mere pr. farve; et større underskud kræver flere farver. | The odds are computed for up to two more tricks per suit; a larger deficit needs several suits. |
| I ord | I ord · Ved flere kilder vælges den sikreste. | In words · With several sources, the safest one is chosen. |
| Rettelse 3 | ♠ etablering: sikker for ét og to stik mere (modparten kan få et stik i farven). | ♠ establishment: sure for one and two more tricks (the opponents may win a trick in the suit). |
| Tempoet (rettelse 2) | **Tempoet:** Kontrakten går ned i de fleste fordelinger, selv om kilden er sikker: modparten kommer typisk først til og tager sine stik (tempoet). | **Tempo:** The contract fails in most deals even though the source is sure: the opponents typically get in first and take their tricks (tempo). |
| Bogens pointe, spil 1 (rettelse 1) | **Bogens pointe:** Bogens spil 1 viser, hvorfor ♣ alligevel spilles som kipning mod bordet: taber den, får Øst stikket, og Vest med hjerterne må ikke komme ind. Den farlige hånd er ikke med her. | **The book’s point:** Deal 1 in the book shows why ♣ is still played as a finesse towards dummy: if it loses, East wins the trick, and West with the hearts must not get in. The danger hand is not included here. |
| Bogens pointe, spil 5 (uændret fra trin 2) | Bogens spil 5 viser, hvorfor kipningen i ♣ vælges alligevel: modparten har tempoet, så stikket må ikke afgives. Tempoet er ikke med her. | Deal 5 in the book shows why the ♣ finesse is chosen anyway: the opponents have the tempo, so the lead must not be given up. Tempo is not included here. |
| Alle fire hænder | Alle fire hænder · 3NT af Syd | All four hands · 3NT by South |
| Om tallene | Om tallene (foldet sammen) | About the numbers |
| Knappen | Næste opgave | Next task |
| Opgave 0, sans | ♦ D986 / E52: 1 stik kan tages fra toppen uden at afgive stikket, også i den værste sidning. | ♦ Q986 / A52: 1 trick can be cashed from the top without losing the lead, even in the worst split. |
| Opgave 0, farve | Syd har 2 kort i ♥, og farven giver 0 garanterede stik med bordets ♥ 9654 som dækning. Af Syds 2 første kort er 2 tabere. | South has 2 cards in ♥, and the suit gives 0 guaranteed tricks with dummy’s ♥ 9654 as cover. Of South’s first 2 cards, 2 are losers. |
| Opgave 0, Nord er trumfhånd | Nord har … med håndens ♥ … som dækning. Af Nords … | North has … with declarer’s ♥ … as cover. Of North’s … |
| Opgave 0, uden dækning eller ét kort | … uden dækning fra bordet (hånden). / Syds ene kort er en taber (ingen taber). | … without cover from dummy (declarer’s hand). / South’s single card is a loser (is not a loser). |

**Status og Indstillinger**

| Sted | Dansk | Engelsk |
| --- | --- | --- |
| Status | Sessionen er gennemført · 3 af 4 rigtige, 1 halvt rigtigt. · Sessionen gav N XP. | The session is complete · 3 of 4 right, 1 half right. · The session gave N XP. |
| Dine data | Dine data · Spilplans data ligger kun i denne browser. En eksport gemmer dem som en fil, og en import erstatter dem. | Your data · Game plan’s data are stored only in this browser. An export saves them as a file, and an import replaces them. |
| Knapperne | Eksportér data · Importér data (filvælgeren: "Vælg en fil med Spilplans data") | Export data · Import data ("Choose a file with Game plan data") |
| Beskederne | Dataene er gemt som en fil. · Dataene er importeret. | The data are saved as a file. · The data are imported. |
| Importfejl | Filen kunne ikke læses som data. · Filen er ikke Spilplans data. · Filen er fra en nyere version af appen. · Filen har ugyldige data, så intet er ændret. | The file could not be read as data. · The file is not Game plan data. · The file is from a newer version of the app. · The file has invalid data, so nothing is changed. |
| Resuméet | Filen har N XP, N hænder i bunken, N sessioner og en streak på N. Dine nuværende data i Spilplan erstattes. · Annullér · Erstat mine data | The file has N XP, N hands in the deck, N sessions and a streak of N. Your current Game plan data are replaced. · Cancel · Replace my data |
| Seneste eksport | Seneste eksport: 4. december 2026. / Der er ikke eksporteret endnu. | Last export: December 4, 2026. / Nothing has been exported yet. |
| Noten | Andre spors data røres ikke. Spilplan har ingen profil eller metoder; facit følger bogens regel. | Other tracks’ data are not touched. Game plan has no profile or methods; the solutions follow the book’s rule. |

**ⓘ** (Claude Codes forslag til Franks tekster)

| Sted | Dansk | Engelsk |
| --- | --- | --- |
| Sporets overskrift | Spilplan træner regnskabet før første stik efter kapitel 2 i Planen der vinder: de sikre stik i sans, trumfhåndens tabere i farve og kilden til det manglende stik. Facit viser regnskabet farve for farve, kilderne med chancer fra Farvebehandlings løser og dobbeltdummy med alle fire hænder. | Game plan trains the count before the first trick, after chapter 2 of Planen der vinder: the sure tricks in notrump, the trump hand’s losers in a suit contract and the source of the missing trick. The solution shows the count suit by suit, the sources with odds from the Suit combinations solver and double dummy with all four hands. |
| I dag | Dagens session har fire opgaver, én af hver type i tilfældig rækkefølge. En hånd, der gik galt, kommer igen til repetition efter 1, 2, 4, 8 og 16 dage. Sessionen tæller i din streak, når status vises. | Today’s session has four tasks, one of each type in random order. A hand that went wrong comes back for review after 1, 2, 4, 8 and 16 days. The session counts in your streak when the status is shown. |
| Vælg selv | Fire opgaver af den type, du trykker på. Første gang Tæl stikkene, Tæl taberne og Find kilden trænes, er første opgave bogens spil. Sessionerne i Vælg selv giver også XP og tæller i streaken. | Four tasks of the type you tap. The first time Count the tricks, Count the losers and Find the source are trained, the first task is a deal from the book. Sessions of one type also give XP and count in the streak. |
| Bogens regel | Reglerne fra kapitel 2, som facit i alle fire opgavetyper følger. Chancerne for kilderne er regnet for farven for sig med Farvebehandlings løser. | The rules from chapter 2, which the solution in all four task types follows. The odds for the sources are computed for the suit on its own with the Suit combinations solver. |
| Dine data | En eksport gemmer Spilplans data som en fil; en import viser først et resumé, før dine data erstattes. | An export saves Game plan’s data as a file; an import first shows a summary before your data are replaced. |
| Status | Resultatet af sessionen. Streak og XP hører til Spilplan, adskilt fra de andre spor. | The result of the session. The streak and XP belong to Game plan, separate from the other tracks. |

**Tokenforbrug** (session 3b, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit, minus 3a's tal): nye input 342, skrevet til cachen 708 386, læst fra cachen 38 870 852, output 211 187.

**Næste:** Frank gennemgår teksterne og svarer på spørgsmål 1. Derefter kører session 3c hele suiten, sprogtjekket, `--spilplan` og skærmbillederne. Der er ikke flettet eller pushet.

### Franks svar på session 3b (4. december 2026)

1. **`src/app/forside-bred.test.tsx`:** ja, testen venter 7 kort og kommer på listen over rettede tests i `src/spilplan/skaerme/intet-andet.test.ts`; ingen anden ændring.
2. **Teksterne er godkendt med to rettelser:**
   - (a) "efter kapitel 2 i Planen der vinder" bliver "bygget på kapitel 2 i Planen der vinder" (engelsk "based on chapter 2 of Planen der vinder") i kortets ⓘ, vejledningen, sporets ⓘ og ⓘ ved Bogens regel. Indledningen på sporets forside er uændret.
   - (b) "(tempoet)" og "(tempo)" fjernes sidst i boksen Tempoet, også i specens rettelse 2 og i testen.
3. **ⓘ-teksterne** er godkendt med rettelse (a).

Tabellerne under "Tekster til gennemgang" i session 3b viser ordlyden før de to rettelser.

### Session 3c (4. december 2026, Claude Code)

#### Rettelserne efter svarene

- `forside-bred.test.tsx` venter 7 kort og står i `RETTEDE_TESTE`.
- (a) er rettet i `tracks.ts`, `GuideScreen.tsx` og `tekster.ts`. **ⓘ ved Bogens regel** havde ikke ordene "efter kapitel 2 i Planen der vinder", men "Reglerne fra kapitel 2". Den begynder nu "Reglerne bygget på kapitel 2 i Planen der vinder, som facit …" (engelsk "The rules based on chapter 2 of Planen der vinder, which …").
- (b) er rettet i `forklaring.ts`, `rettelser.test.tsx` og rettelse 2 ovenfor.

#### Resultaterne

- `npx tsc --noEmit -p .` er ren.
- Hele suiten i forgrunden: shard 1/4: 51 filer, 408 grønne; 2/4: 51 filer, 407 grønne; 3/4: 51 filer, 398 grønne og 1 sprunget over; 4/4: 50 filer, 358 grønne og 1 sprunget over. I alt 1571 grønne, 2 sprunget over og ingen røde.
- `node scripts/sprogtjek.ts`: ingen ukendte ord.
- `node scripts/tjek-bred-layout.mjs --spilplan`: første kørsel **rød med 11 fejl**, alle vandret scroll ved 320 px i facit (6–51 px). Beskeden er gemt i `../skaermbilleder/spilplan/fejl-tjek-bred-layout-foer-rettelse.log`. Efter rettelsen nedenfor er alt grønt (`../skaermbilleder/spilplan/tjek-bred-layout.log`).
- Efter CSS-rettelsen: `npx vitest run src/spilplan src/sprog src/ui src/architecture.test.ts`: 26 filer, 143 grønne. Hele suiten er ikke kørt igen efter den.
- Skærmbilleder i `../skaermbilleder/spilplan/` ved 390 og 1280 px: sporets forside, opgave 0–3 og facit (opgave 1, 2 og 3 er bogens spil 5, 2 og 1) og et facit med boksen Tempoet (3NT, opgaven med indeks 197).

#### Afvigelser

- **CSS-rettelse i `spilplan.css`:** regnskabets og kildernes tabeller var for brede til 320 px. Under 360 px har de nu mindre skrift og 4 px i siderne. Fra 360 px er intet ændret.

#### Til Frank før fletning

1. **Boksen Tempoet siger "selv om kilden er sikker"**, men reglen (rettelse 2) ser kun på dobbeltdummy. Af de 202 hænder i datasættet, hvor boksen vises, har 70 ingen sikker kilde; 4 af dem har slet ingen kilde. For dem passer sætningen ikke. Teksten er ikke ændret. Forslag: "selv om kilden er sikker" udgår, så linjen bliver "Kontrakten går ned i de fleste fordelinger: modparten kommer typisk først til og tager sine stik." Forklaringen om modparten er heller ikke efterprøvet hånd for hånd.

**Tokenforbrug** (session 3c, fra sessionens log, talt én gang pr. svar, til og med optællingen før dette afsnit): nye input 50, skrevet til cachen 122 019, læst fra cachen 2 667 496, output 16 894.

**Næste:** Frank prøver sporet og svarer på punkt 1. Der er ikke flettet eller pushet.

### Franks svar på session 3c (4. december 2026)

1. **Boksen Tempoet** får teksten "Kontrakten går ned i de fleste fordelinger (dobbeltdummy). En typisk årsag er tempoet: modparten kommer først til og tager sine stik." / "The contract fails in most deals (double dummy). A typical cause is tempo: the opponents get in first and take their tricks." Den er også rettet i rettelse 2 og i testene.
2. **ⓘ ved Bogens regel** får sin tekst fra 3b tilbage ("Reglerne fra kapitel 2, som facit …" og den engelske).
3. **Den mørke kant** i venstre side af boksene Tempoet og Bogens pointe fjernes.

Er hele suiten, sprogtjekket og `--spilplan` derefter grønne, er trin 3 godkendt.

### Trin 3 flettet og udgivet (4. december 2026, Claude Code)

- Efter Franks svar på session 3c: `npx tsc --noEmit -p .` ren; suiten i forgrunden: shard 1/4: 408 grønne; 2/4: 407; 3/4: 398 og 1 sprunget over; 4/4: 358 og 1 sprunget over (1571 grønne, 2 sprunget over, ingen røde); `node scripts/sprogtjek.ts`: ingen ukendte ord; `node scripts/tjek-bred-layout.mjs --spilplan`: alt grønt.
- Flettet i `main` uden fast-forward (`f7b0df2`) og pushet sammen med tagget `v55-foer-spilplan-skaerme`. Udgivelsen (Actions #95) lykkedes.
- Live-tjekket på www.kontraktbridge.dk/fordelingstraeneren/ ved 390 og 1280 px: alt grønt (56 punkter): kortet på appens forside, sporets forside og ⓘ, fire opgaver af hver type uden vandret scroll i facit, Tempoets nye tekst og boksene uden kant. Skærmbilleder og log i `../skaermbilleder/spilplan/live/`.
- Specen er arkiveret i `docs/specs/`, grenen `spilplan-skaerme` slettet og `../SYSTEM.md` opdateret. `model/sprog.test.ts` læser nu specen i `docs/specs/`.
- **Til næste ændring:** vagttesten `skaerme/intet-andet.test.ts` sammenligner arbejdsmappen med `v55-foer-spilplan-skaerme`. Den bliver derfor rød lokalt ved næste ændring uden for Spilplan, indtil den afgrænses til et fast commit (`f7b0df2`).

**Tokenforbrug** (fra sessionens log, talt én gang pr. svar, efter optællingen i session 3c og til og med optællingen før dette afsnit, så resten af 3c's afrapportering er med): nye input 34, skrevet til cachen 48 429, læst fra cachen 2 485 882, output 12 679.

## Facit lettere at forstå (23. december 2026)

Franks valg; går forud for facit punkt 3 og 4 og accepttest 5 og 6 ovenfor.

- Kortet "Bogens regel" hedder "Sådan tælles stikkene", og hjælpen og vejledningen siger "en fast øvehånd" i stedet for "bogens spil". Introen, hjælpen og vejledningen nævner heller ikke Planen der vinder.
- Skærmen nævner hverken bog eller spilnummer: "bogens spil N" ved kontrakten er væk, og boksen "Bogens pointe" hedder "Pointen" med en tekst, der forstås alene (`BOG_NOTER`). Pointen i spil 5 følger kapitlets rækkefølge (♦ prøves før knibningen i ♣).
- "Kilderne, den sikreste først" hedder "Farver, der kan give flere stik". Over tabellen står, hvilken farve der er bedst til ét stik mere (`bedsteKilde`). Tabellen har hele procent ("over 99 %" og "under 1 %" for de ikke-sikre yderpunkter), og "✓ dit valg" markerer brugerens svar.
- "I ord" og "Ved flere kilder vælges den sikreste" er væk fra skærmen, fordi tabellen og linjen over den siger det. Linjerne i modellens forklaring (`kildeTekst`) er uændrede.

## Rettelse af taberreglen (30. december 2026)

Indtil 30. december 2026 talte reglen min(min(L, 3), G) med G i hele farven, så den anden hånds lange stik kunne dække trumfhåndens tabere: ♣73 over for ♣D86542 gav 1 taber, ikke 2. Nu tælles kun de garanterede stik i de første m runder. Rettelsen ændrer taberne i 183 af de 300 opgaver i 4♥/4♠.

- Opgavernes hænder, seeds, dobbeltdummy-tal og pladser er uændrede, så `spilplan:v1` gælder stadig. Hænderne blev valgt med den tidligere regel, så en del har nu 7 tabere (kravet ved udvælgelsen var 3–6).
- `tools/spilplan/raa/4M.json` er regnet igen med `generer.py --genregn`, og `farver.json` har fået de nye mål fra `spilplan-facit.ts`.
- Færre opgaver i 4♥/4♠ har underskud 1: 104 kan bruges til Find kilden mod før 150.
- En post i bunken til Find kilden, hvis hånd ikke længere har underskud 1 og en kilde, fjernes, når næste session starter.
- Generatorens version er 2. De gemte rådata er lavet med version 1 og kan ikke fortsættes; en kørsel fra bunden vælger andre hænder og kræver `spilplan:v2`.

