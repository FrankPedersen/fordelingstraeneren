# Hvem har travlt? (udspil og tempo i Spilplan)

Bygget på grenen `hvem-har-travlt` og godkendt af Frank 23. december 2026. Appen før er tagget `v-foer-hvem-har-travlt`.

## Hvad det er

Et kort på Spilplans forside og skærmen `#spilplan/travlt`. Udspillet ligger på bordet i 3NT, og brugeren svarer på ét spørgsmål pr. spil. Facit viser de fire hænder, forklaringen, hvem der har esset, to (eller tre) navngivne planer og "Spil planen". Dagens session røres ikke.

| Slags | Spørgsmål | Svar |
|---|---|---|
| Tempo | Vest har fem (fire) i udspilsfarven. Hvor mange gange kan modparten få stikket uden fare? | Ingen, én, to gange |
| Hold-up | Vest har fem (fire) i udspilsfarven. Hvornår tages esset? | Første, anden, tredje gang |
| Farlig hånd | Hvilken modspiller må ikke komme ind? | Vest, Øst, det er lige meget |
| Rækkefølge af chancer | Du mangler ét stik. Hvordan fortsættes der? | Tre navngivne planer |

24 spil, 6 af hver slags, mindst 2 modeksempler af hver. En runde er 4 spil, ét af hver slags, de uløste først. Et spil giver 10 XP, første gang det besvares rigtigt; de løste spil står i det valgfrie felt `travlt` i `spilplan:v1`.

## Farvekontrakt (29. december 2026)

Ni spil i 4♥ og 4♠ kommer oveni, så der er 33: fem om hold-up (h7-h11, to modeksempler) og fire om den farlige hånd (f7-f10). De vises uden meldeforløb og kun med udspillet, og esset eller længden er oplyst i spørgsmålet. En runde er stadig ét spil af hver slags. Spillene, tallene og begrundelserne står i SPEC-hold-1-og-dyk.md, afsnit 2.3, 2.4 og 9; `tools/spilplan/travlt_farve.py` skriver `content/travlt-farve.json`.

Samme dag kom seks mere, så der er 39: tre om tempo (t7-t9, ét modeksempel) og tre om rækkefølgen af chancer (r7-r9, ét modeksempel). Ved rækkefølge af chancer vises Vests tre stik og skiftet til trumf. Se SPEC-chancer-og-tempo-i-farve.md.

## Spillene og tallene

- `tools/spilplan/travlt.py` bygger spillene af skabeloner (farverne byttes med et seed) og skriver `src/spilplan/content/travlt.json`, som aldrig rettes i hånden. `--tjek` genregner og sammenligner.
- I 3NT er meldeforløbet altid Syd 1NT, Nord 3NT, så Syd har 15–17 hp. Udspillet følger reglen, skærmen nævner: 4. højeste, eller toppen af en sekvens.
- Hver plan er et fast forløb, som spilføreren følger uden at se modhænderne. Den prøves mod 1.000 fordelinger, der passer til udspillet og de viste stik. Modspillet spiller med dobbeltdummy og fortsætter udspilsfarven blandt lige gode kort, så tallene er forsigtige.
- Forudsætter et spørgsmål en længde, står den i opgaven.
- Regel 11 nævnes kun ved lavt udspil og placerer ikke esset alene; det gør Østs højeste kort.

## Rækkefølge af chancer (23. december 2026)

Fire spil, hvor vinderne i en eller to farver indkasseres, før der knibes, og to modeksempler, hvor det lange kort kun kan rejses ved at give et stik fra, så knibningen tages straks. Vest har fem i udspilsfarven, og Syd tager tredje gang.

- Planerne ser aldrig modhænderne. En vinder er et kort, der er højere end alle de kort, modparten har tilbage.
- Så snart de ni stik kan indkasseres sikkert, gøres det, i alle planer. Uden den regel skyldtes en del af forskellene klodset spil og ikke rækkefølgen.
- Farveordenen for de sidste vindere vælges pr. plan som den, der holder kontrakten oftest (samme orden i alle fordelinger).
- Den anbefalede plan er mindst 8 procentpoint bedre end de to andre (de andre slags: 15).

Fravalgt: et modeksempel, hvor selve toppningen bruger den forbindelse, knibningen skal bruge. Med 8 sikre stik og 15–17 hp i Syd kunne der ikke findes et ægte eksempel; de to modeksempler er derfor begge af typen "farven kræver et afgivet stik".

Kilder (læst 23. december 2026): [ACBL, Take all your chances](https://acbl.org/take-all-your-chances-6/), [Play the odds](https://www.bridgewebs.com/duplicatelite/PlayTheOddsHandout.pdf), [Unit 539](https://unit539.bridgeresults.net/pdf/nws1255.pdf).

## Spil planen

Genbruger "Spil spillet selv" (`Spil.tsx`) fra stillingen efter de viste stik: udspillet ligger fast, brugeren spiller Nord og Syd, DDS modspiller. Ingen XP.

## Kilder (læst 23. december 2026)

[Avoidance play](https://en.wikipedia.org/wiki/Avoidance_play), [Bridge World, lektion 8](https://bridgeworld.com/pages/learn/elementary/lesson8.html), [Hold up](https://en.wikipedia.org/wiki/Hold_up_(bridge)), [Larry Cohen om syv-reglen](https://www.larryco.com/bridge-articles/rule-of-7), [Opening lead](https://en.wikipedia.org/wiki/Opening_lead).
