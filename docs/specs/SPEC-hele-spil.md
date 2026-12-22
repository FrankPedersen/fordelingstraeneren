# SPEC: Hele spil med avancerede teknikker (X2)

22. december 2026. Godkendt af Frank 22. december 2026 og bygget. Repo `fordelingstraeneren`.

## Hvad du får
Under Spilplans kort "Avancerede teknikker" kommer en ny række, **Hele spil**. Du får kontrakt og udspil, ser din egen hånd og bordet og spiller alle 13 stik. Appen siger ikke, hvilken teknik spillet handler om, og stopper dig ikke undervejs. Bagefter viser den:
- om kontrakten holdt,
- det første stik, hvor du tabte den,
- teknikkens navn og forklaringen,
- "Prøv igen" (forfra).

## Kritisk gennemgang
1. **Med alle fire hænder åbne er der intet at opdage.** Modhænderne skal være skjulte som ved bordet. Appen kan allerede skjule dem (Spil spillet selv).
2. **"Modspillet spiller bedst" er ikke nok til at dømme.** Dobbeltdummy ser alle kort. Ved dyk og hold-up gør det ikke noget, når spillet er konstrueret, så den fejlagtige linje reelt går ned. Ved **eliminering** kan du springe teknikken over, gætte rigtigt og vinde alligevel.
3. **Løsning på gættet:** Spillet har to fordelinger, hvor kun den manglende dame er flyttet. Så længe de spillede kort passer til begge, vælger appen først til sidst, hvor damen sidder, og lægger den, hvor gættet fejler. Gør du elimineringen rigtigt, er det ligegyldigt, hvor den sidder. Appen skriver det i ⓘ og i facit, så det ikke er skjult snyd.
4. **Stikprøver over tilfældige fordelinger duer ikke som facit.** Når hver fordeling løses med åbne kort, kan spilføreren "skifte mening" fra fordeling til fordeling, og gættet ser gratis ud ([Cazenave og Ventos, αμ-artiklen](https://arxiv.org/pdf/1911.07960), "strategy fusion"). Derfor konstrueres og kontrolleres hvert spil enkeltvis.
5. **Modspillet kan se dumt ud.** Når du har dykket rigtigt, er flere modspilskort lige gode, og et tilfældigt valg kan skifte farve uden grund. Hvert spil får derfor en regel for lige gode kort, fx "fortsæt udspilsfarven".
6. **Kun teknikspil afslører sig selv.** Ved du, at hvert spil har en fælde, gætter du på den. Hver teknik får derfor et spil, der ligner, men hvor teknikken er forkert (fx hvor et hold-up giver modparten tid til et farligere skift).
7. **Gamle kandidater bruges ikke ukritisk.** `teknikker.pbn` og `helespil.pbn` i Post Mortem er lavet til at teste mærker, ikke til undervisning (nogle er modspillets hold-up). Spillene konstrueres nye. Ingen spil fra *Planen der vinder*.

## Kildetjek
- **Hold-up:** man afbryder modspillernes forbindelse. Syv-reglen i 3 UT: 7 minus egne og bordets kort i farven giver antal gange, man holder tilbage ([Wikipedia](https://en.wikipedia.org/wiki/Hold_up_(bridge))).
- **Dyk:** man taber bevidst et stik for at rejse en farve og bevare forbindelsen; med es-konge femte uden sideindgang dykkes første eller anden runde ([Wikipedia](https://en.wikipedia.org/wiki/Duck_(bridge))).
- **Eliminering og indspil:** træk trumf, fjern udgangene og sæt en modspiller ind, så han må spille op i en gaffel eller give trumfning og afkast ([Wikipedia](https://en.wikipedia.org/wiki/Endplay)).

## Tre prøvespil (kontrolleret med endplay DDS, 22. december)
Syd er spilfører.

| | 1. Hold-up | 2. Dyk | 3. Eliminering |
| --- | --- | --- | --- |
| Kontrakt, udspil | 3 UT, ♠K | 3 UT, ♥D | 6♠, ♣D |
| Nord | ♠64 ♥753 ♦KQJT5 ♣A63 | ♠853 ♥642 ♦AK432 ♣64 | ♠QJT4 ♥AK5 ♦KJ5 ♣A64 |
| Syd | ♠A52 ♥AK4 ♦962 ♣K542 | ♠AKQ ♥AK3 ♦765 ♣A532 | ♠AK987 ♥84 ♦AT4 ♣K53 |
| Vest | ♠KQJ98 ♥J82 ♦74 ♣QT9 | ♠T74 ♥QJT8 ♦QJ9 ♣T87 | ♠32 ♥QJT9 ♦Q98 ♣QJT9 |
| Øst | ♠T73 ♥QT96 ♦A83 ♣J87 | ♠J962 ♥975 ♦T8 ♣KQJ9 | ♠65 ♥7632 ♦7632 ♣872 |
| Rigtigt | Tag først ♠E i tredje runde | Dyk ruder én gang (første eller anden runde) | Træk trumf, eliminér hjerter, sæt ind i klør |
| Kontrol | Tages esset i første eller anden runde: 8 stik. Ellers 9 | Tages ♦E og ♦K i træk: 8 stik. Med dyk: 10 | 12 stik. Efter indspillet får modspillet intet stik mere i nogen af de 252 mulige fordelinger af resten |

I spil 3 er den anden fordeling: Vest ♦982, Øst ♦D763.

## Indhold i første version
**6 nye spil:** for hver af dyk, hold-up og eliminering ét, hvor teknikken vinder, og ét, der kun ligner. Rækkefølgen blandes, og rækkerne hedder "Spil 1" til "Spil 6". Navnet vises først, når spillet er spillet.

Resten af X2 kommer bagefter som egen lille opgave: tre negative slutstillinger (skvis med indspil, dobbeltskvis, Vienna Coup).

## Bygning
- Data i `src/spilplan/content/helespil.json`: fordeling(er), kontrakt, udspil, regel for lige gode modspilskort og forklaring på dansk og engelsk.
- Genbrug af `Spil.tsx` og `spil.ts`. "Hvad kostede kortet" bruges ikke; dommen er det første kort, hvorefter kontrakten ikke kan holdes.
- Valgfrit felt i `spilplan:v1` til spillede spil, ingen ny skemaversion. 10 XP første gang et spil vindes. Dagens session røres ikke.

## Tilføjet efter Franks bemærkninger 22. december
- **Vendepunktet** vises først, når spillet er slut, med stik og eget kort, fx "Stik 1, dit kort: ♠E", så det ikke forveksles med udspillet.
- **Lige gode kort:** reglen (fx "fortsæt udspilsfarven") vælger kun blandt kort med samme DDS-resultat, så modspillet altid straffer fejl.
- **Ventetid:** tænker modspillet over 0,5 sekund, vises en lille indikator på modspillerens plads. Den er med fra start. Svartiden i stik 1–3 måles på en rigtig telefon.

## Accepttest (skrives før koden)
1. Hvert spil kan vindes efter udspillet (DDS).
2. Teknikspil: den fristende linje går ned, og den rigtige vinder mod 200 seedede udgaver af det bedste modspil.
3. Lignende spil: teknikken går ned, og den rigtige linje vinder.
4. To fordelinger: efter indspillet vinder spilfører i begge; uden indspillet placeres damen, så gættet fejler.
5. Teknikkens navn står ingen steder, før spillet er slut.
6. Sprog- og bydeformtest samt `npm test` er grønne. Ingen vandret rulning ved 320, 390 og 1280 px.

Ikke målt: hvor hurtigt modspillet svarer på din telefon.

## Afklaret (22. december 2026)
Frank valgte "Ja, byg som foreslået". Bygget på grenen `hele-spil` (appen før er tagget `v-foer-hele-spil`).
- **Seks spil** i `content/helespil.json`: h1 hold-up, h2 "dyk, men", h3 eliminering (to fordelinger), h4 "hold-up, men", h5 dyk, h6 "eliminering, men". Model i `helespil/helespil.ts`, skærm i `helespil/ui/HeleSpil.tsx`, adresse `#spilplan/helespil`.
- **Modspillet er deterministisk:** blandt DDS-lige kort først et, der ikke afgør fordelingen, så udspilsfarven (når modspilleren er inde), så det laveste. Det erstatter "en regel pr. spil".
- **Accepttest 2–3:** de afgørende kort i hver linje prøves mod 200 seedede udgaver af det bedste modspil; efter linjen vælger testens spilfører det laveste kort, der holder kontrakten.
- **Vendepunktet** er det første eget kort, hvorefter kontrakten ikke kan holdes i mindst én mulig fordeling. Teknikkens navn og forklaring står i facit, også når spillet er vundet.
- **Målt** i Chrome på computer ved 320, 390 og 1280 px: ingen vandret rulning, længste ventetid efter et kort ca. 0,3 s. Ikke målt på en rigtig telefon og ikke offline.
