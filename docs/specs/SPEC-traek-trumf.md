# SPEC: Træk trumf eller vent? (kort i Spilplan)

23. december 2026. Godkendt af Frank 23. december 2026 ("Ja, byg som vist") og bygget. Repo `fordelingstraeneren`, Spilplan.

## Hvad du får
Et nyt kort på Spilplans forside. Du får en farvekontrakt (4♥/4♠), din hånd, bordet og udspillet og svarer på "Hvad gør du først?":

1. Træk trumf nu.
2. Trumf tabere på bordet først.
3. Hent et afkast først.
4. Rejs en sidefarve først.

Facit viser, hvad der sker med det rigtige valg og med dit valg, ved de almindelige trumfsidninger (fx 3-2 og 4-1), og hvorfor. Derefter "Spil spillet selv" (findes i forvejen i Spilplan).

## Huskereglen i facit
Trumf trækkes, medmindre der er en grund til at vente: (a) bordets trumfer skal bruges til at trumfe tabere, (b) en taber skal kastes af, før modparten kommer ind, (c) bordets trumfer er indkomsten til en sidefarve, der skal rejses.

## Kritisk gennemgang
1. **Valgene udelukker ikke altid hinanden.** Ofte er det rigtige "en eller to runder trumf og så trumfe". Hvert spil konstrueres derfor, så netop ét af de viste valg holder, og facit siger, hvor mange runder der kan trækkes undervejs.
2. **"Træk trumf" skal tit være rigtigt.** Ellers lærer man altid at vente. Mindst hvert tredje spil har "Træk trumf nu" som facit, også hænder, der ligner trumfningshænder.
3. **Dobbeltdummy alene duer ikke som facit.** Med åbne kort kan spilføreren gætte rigtigt i hver sidning (advarslen i SPEC-hele-spil.md). Hvert spil kontrolleres i stedet sådan: valget bindes (fx "der spilles kun trumf, til modparten er tom"), modparten får bedste modspil, og det prøves over mange tilfældige fordelinger af modpartens kort. Kun resten af spillet løses med åbne kort. Tallet er derfor lidt i spilførerens favør og vises ikke som en eksakt procent.
4. **Sætningen om trumfning i Spilplan** ("Trumfning regnes som sikker ...") står i forbeholdet til opgave 0-3. Den bliver stående og får tilføjet, at spørgsmålet øves i "Træk trumf eller vent?".
5. **Trumfkontrol** (dukke trumf, lade modpartens høje trumf sidde, krydstrumfning) er ikke med i første version.

## Indgange og sidefarve (Franks input 23. december)
"Vent med trumf" skyldes ikke kun trumfning. Bordets trumfer eller sideindkomster kan være vejen til en lang sidefarve. Det er valg 4 og grund (c). Svarknappen "Rejs en sidefarve først" findes i alle spil, også hvor den er forkert.

## Udspillet
Udspillet vises midt på det grønne bord som "4♠ · Udspil ♣K", som i forslaget til udspil og tempo, så de to dele ser ens ud. Røde farvetegn på den grønne flade skal have en lys baggrund eller hvid skrift; det tjekkes ved byg.

## Omfang, første version
- 12 faste spil: 3 pr. svar (4 svar). 10 XP første gang et spil løses, fremgang i et valgfrit felt i `spilplan:v1`, ingen Dagens session og ingen Leitner.
- Data i `src/spilplan/content/trumf.json` (dansk og engelsk), kontrolscript i `tools/spilplan/`, skærm efter mønstret fra Avancerede teknikker.
- Accepttest: valget i facit holder i de viste sidninger, de tre andre går ned i mindst én; `npm test` grøn; ingen vandret rulning ved 320, 390 og 1280 px.

## Eksempler regnet efter (DDS, endplay, 23. december)
| Spil | Nord | Syd | Udspil | Facit | Kontrol |
|---|---|---|---|---|---|
| A, 4♠ | ♠643 ♥4 ♦8752 ♣A6543 | ♠EKDB2 ♥E75 ♦E43 ♣72 | ♣K | Trumf tabere først | 6 fordelinger (3-2 og 4-1): 10 stik med trumfning, 8 ved at trække trumf |
| B, 4♠ | ♠B52 ♥KDB3 ♦E74 ♣653 | ♠EKD64 ♥E5 ♦K83 ♣742 | ♣K | Træk trumf nu | 200 fordelinger: kontrakten holder i 177; tages hjerterne først, kun i 64 |
| C, 4♠ | ♠543 ♥EKD ♦75 ♣E7654 | ♠KDBT92 ♥64 ♦E3 ♣832 | ♦K | Hent et afkast først | 6 fordelinger (2-2 og 3-1): afkast holder i alle 6, trumf først kun i 2 |

Der er ikke regnet et færdigt eksempel på "Rejs en sidefarve først" endnu.

Et foreslået eksempel er afvist (Nord ♠K83 ♥74 ♦962 ♣EK653, Syd ♠EDB75 ♥E85 ♦E43 ♣72, udspil ♦K): der er to rudertabere, og trumfning af en hjerter på bordet virker oftere (14 af 17 prøvede fordelinger) end at rejse klørene (11 af 17).

"Afkast" betyder stik, der allerede står. "Rejs en sidefarve" betyder, at der først skal afgives et stik.

Ved byg: svarknapperne føjes til listen i `src/sprog/bydeform.ts`.

## Kildetjek (læst 23. december)
- [Olicana BC, Declarer play in suit contracts](https://monthly.bridgewebs.com/olicana/Declarer%20play%20suit%20contracts.pdf): trumf trækkes normalt tidligt; ventes, når bordets trumfer skal trumfe tabere, når trumf afgiver udspillet og modparten kan tage hurtige stik, og når indkomsten skal gemmes til en lang farve.
- [Richmond BA, Trump suit contracts](https://www.bridgewebs.com/richmondba/TrumpSuitContracts.pdf): bordets trumfer til tabere; de kan være eneste indkomst.
- [Wikipedia, Ruff](https://en.wikipedia.org/wiki/Ruff_(cards)): kun trumfning på den korte hånd giver ekstra stik (eller omvendt blindemand); ved krydstrumfning tages sidevindere først.

## Afklaret og bygget (23. december 2026)
- Tolv spil, tre pr. svar, i `content/trumf.json`; alle er nye og kontrolleret af `tools/spilplan/trumf_kontrol.py`. Eksempel A, B og C ovenfor var forarbejdet til mock-up'en.
- **Accepttest ændret:** den rigtige plan holder kontrakten i mindst 75 % af de prøvede fordelinger, og den fristende plan går ned mindst dobbelt så ofte. De to øvrige svar prøves ikke. Kravet om, at de tre andre går ned, kunne ikke kontrolleres for planer, der ikke findes i spillet.
- Facit viser tallene for den rigtige plan og for fristelsen i stedet for en tabel pr. trumfsidning.
- De tre spil med "Rejs en sidefarve først" bygger på samme grundform med forskellige farver.

## Tilføjelse: krydstrumfning (28. december 2026)

Godkendt af Frank 28. december 2026 ud fra mock-up ("Ja, byg som vist").

- Femte svar: "Trumf på begge hænder først". Tre nye spil (k01–k03) sidst i rækken, 15 i alt. Facit har mærket Krydstrumfning.
- Planen i kontrollen (`bind.art = "kryds"`): kun de to sidefarver spilles ud, og hver hånd trumfer sin farve to gange; resten løses med åbne kort.
- Kontrol (40 fordelinger): den rigtige plan holder i 39-40, at trække trumf i 0. At trumfe to gange på bordet og derefter trække trumf holder i 0-2, så svaret "Trumf tabere på bordet først" er forkert i alle tre spil.
- Accepttest: `trumf.test.ts` (tre spil pr. svar, DDS efter udspillet) og `Trumf.test.tsx`.
- Kritisk: de tre spil bygger på samme grundform (kort trumffarve på begge hænder med hver sin lange sidefarve), og modparten prøves uden at kunne skifte plan efter udspillet ud over det, DDS finder.

## Tilføjelse: omvendt trumfning (28. december 2026)

- Sjette svar: "Trumf på den lange trumfhånd først". Tre nye spil (o01–o03), 18 i alt. Planen i kontrollen: tre trumfninger i hånden, derefter trumftræk.
- Kontrol (40 fordelinger): planen holder i 35–36, at trække trumf i 12–17.
- Afvigelse fra mock-up'ens kort "Flere spilteknikker": kun omvendt trumfning kunne konstrueres og kontrolleres med skjulte modhænder, så det står her. Trumfkup står som to stillinger med åbne kort (t16, t17) i Avancerede teknikker. Taber på taber, undgåelsesspil og Morton's Fork mangler; snydespil kan ikke kontrolleres med DDS, fordi modparten ser alle kort.

## Tilføjelse: taber på taber, undgåelsesspil og Morton's Fork (28. december 2026)

- Fem stillinger med åbne kort (t18–t22) i Avancerede teknikker, 22 i alt: to taber på taber, to undgåelsesspil, én Morton's Fork. Fundet ved søgning og kontrolleret med begge DDS-løsere; forklaringerne er holdt mod et dobbeltdummy-forløb.
- Undgåelsesspillene er også en afblokering: nøglekortet holder den farlige hånd ude.
- Snydespil er ikke bygget: dobbeltdummy ser alle kort og kan ikke snydes. Frank afgør, om det skal udgå.

## Tilføjelse: trumfkontrol og mere krydstrumfning (29. december 2026)

Syvende svar, "Kast en taber i stedet for at trumfe", med spillene t01–t04 (t04 er et modeksempel) og k04–k05, 24 i alt. Se [SPEC-hold-1-og-dyk.md](SPEC-hold-1-og-dyk.md).

## Tilføjelse: taber på taber og nye spil om omvendt trumfning (29. december 2026)

Taber på taber (t05–t07, hvor t07 er et modeksempel) og omvendt trumfning (o04–o09), 30 i alt. o01–o03 er taget ud, fordi trumfning på bordet var næsten lige så god som facit. Se [SPEC-hold-2-spil.md](SPEC-hold-2-spil.md).
