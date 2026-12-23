# Hvem har travlt? (udspil og tempo i Spilplan)

Bygget på grenen `hvem-har-travlt` og godkendt af Frank 23. december 2026. Appen før er tagget `v-foer-hvem-har-travlt`.

## Hvad det er

Et kort på Spilplans forside og skærmen `#spilplan/travlt`. Udspillet ligger på bordet i 3NT (farvekontrakter er ikke med), og brugeren svarer på ét spørgsmål pr. spil. Facit viser de fire hænder, forklaringen, hvem der har esset, to (eller tre) navngivne planer og "Spil planen". Dagens session røres ikke.

| Slags | Spørgsmål | Svar |
|---|---|---|
| Tempo | Vest har fem (fire) i udspilsfarven. Hvor mange gange kan modparten få stikket uden fare? | Ingen, én, to gange |
| Hold-up | Vest har fem (fire) i udspilsfarven. Hvornår tages esset? | Første, anden, tredje gang |
| Farlig hånd | Hvilken modspiller må ikke komme ind? | Vest, Øst, det er lige meget |

18 spil, 6 af hver slags, mindst 2 modeksempler af hver. En runde er 4 spil: uløste først, højst 2 af samme slags. Et spil giver 10 XP, første gang det besvares rigtigt; de løste spil står i det valgfrie felt `travlt` i `spilplan:v1`.

## Spillene og tallene

- `tools/spilplan/travlt.py` bygger spillene af skabeloner (farverne byttes med et seed) og skriver `src/spilplan/content/travlt.json`, som aldrig rettes i hånden. `--tjek` genregner og sammenligner.
- Meldeforløbet er altid Syd 1NT, Nord 3NT, så Syd har 15–17 hp. Udspillet følger reglen, skærmen nævner: 4. højeste, eller toppen af en sekvens.
- Hver plan er et fast forløb, som spilføreren følger uden at se modhænderne. Den prøves mod 1.000 fordelinger, der passer til udspillet og de viste stik. Modspillet spiller med dobbeltdummy og fortsætter udspilsfarven blandt lige gode kort, så tallene er forsigtige.
- Forudsætter et spørgsmål en længde, står den i opgaven.
- Regel 11 nævnes kun ved lavt udspil og placerer ikke esset alene; det gør Østs højeste kort.

## Spil planen

Genbruger "Spil spillet selv" (`Spil.tsx`) fra stillingen efter de viste stik: udspillet ligger fast, brugeren spiller Nord og Syd, DDS modspiller. Ingen XP.

## Kilder (læst 23. december 2026)

[Avoidance play](https://en.wikipedia.org/wiki/Avoidance_play), [Bridge World, lektion 8](https://bridgeworld.com/pages/learn/elementary/lesson8.html), [Hold up](https://en.wikipedia.org/wiki/Hold_up_(bridge)), [Larry Cohen om syv-reglen](https://www.larryco.com/bridge-articles/rule-of-7), [Opening lead](https://en.wikipedia.org/wiki/Opening_lead).

## Bagefter

Rækkefølgen af chancer er en egen opgave.
