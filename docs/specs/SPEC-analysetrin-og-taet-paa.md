# Spec: analysetrin og "Tæt på" i Find udspillet

1. januar 2027. Godkendt af Frank; "Tæt på" giver ikke point. Bygger på `SPEC-modspil-v2.md`.

"Tæt på" bygges først, analysetrinene bagefter.

## 1. "Tæt på"

Et forkert svar mærkes "Tæt på", når det koster **under 0,2 stik** i snit mod det bedste **og** sætter kontrakten **højst 5 procentpoint** sjældnere. Dommen, XP og repetitionen er uændrede, og skærmen siger, at svaret ikke tæller som rigtigt. Slem er ikke med, før reglen er efterprøvet på nye fordelinger.

0,2 stik er samme grænse, som appen bruger for en klar opgave. Målt 1. januar 2027 på 600 nye fordelinger (127 opgaver fra alle otte forløb uden slem): mærkede svar taber i median 0,11 stik, og 4 % taber over 0,3; øvrige forkerte 0,26 og 44 %. Grænserne er vores egne.

## 2. Analysetrin før udspillet

Tre spørgsmål, ét ad gangen, med "Spring til udspillet" og en kontakt "Analysetrin: til / fra" (ved opgaven og under Indstillinger; standard til; nyt valgfrit felt i `modspil:v1`). Svarene giver ikke XP og gemmes ikke. Facit får "Analysen: N af M rigtige" (udelades ved spring).

1. **Modparten:** ét udsagn om meldingerne (Ja · Nej · Kan ikke vides), valgt med seedet blandt tre pr. forløb. Intet svar må være rigtigt i mere end halvdelen af de 30.

| Forløb | Udsagn og facit |
| --- | --- |
| S1 | Nord har højst tre kort i hver major: Ja · Syd har højst 17 hp: Ja · Nord har en firefarve i major: Nej |
| S2 | Syd har en firefarve i major: Nej · Nord har mindst én firefarve i major: Ja · Spilfører har mindst fire ♣: Kan ikke vides |
| S3 | Nord har fem ♥: Ja · Syd har mindst tre ♥: Nej · Bordet har fire ♠: Nej |
| S4 | Syd har mindst fem ♥: Ja · Bordet har fire ♥: Kan ikke vides · Nord har mindst 10 hp: Nej |
| S5 | Syd har mindst tre ♥: Nej · Parret har mindst otte ♠: Ja · Nord har fire ♠: Nej |
| S6 | Syd har mindst fire ♣: Ja · Parret har mindst syv ♣: Ja · Syd har mindst fire ♠: Nej |
| S7 | Syd har hold i ♥: Ja · Nord har fire ♠: Kan ikke vides · Syd har fire ♠: Kan ikke vides |
| S8 | Bordet har mindst fire ♠: Ja · Parret har højst otte ♠: Nej · Syd har mindst seks ♠: Kan ikke vides |
| S9 | Parret har alle fire esser: Kan ikke vides · Parret har mindst ni ♥: Ja · Nord har mindst fem ♥: Kan ikke vides |
| S10 | Bordet har mindst fem ♥: Ja · Parret har mindst otte ♠: Ja · Bordet har højst to ♠: Nej |

Forklaringen slutter med, hvad det betyder for udspillet.

2. **Makkers point:** "Hvor mange hp kan makker højst have?" med fire knapper i stigende orden. Facit: 40 − egne − Syds mindste − Nords mindste (slem: 40 − egne − parrets mindste, 31 i S9 og 30 i S10). Intervallerne står i spørgsmålet (Syd/Nord: S1–S3 15–17/10–15, S4 17–21/6–9, S5 12–15/12–15, S6 12–16/6–9, S7 15–18/10–15, S8 12–14/10–12). Blandt de forkerte er tallet med de højeste point i stedet for de mindste (slem: 34 og 33), når det kan; ingen tal er negative, og det rigtige står ikke altid på samme plads. Har makker passet, siger forklaringen, hvor sjældent makker så har 12 hp eller mere (S1–S5 3–4 %, S8 10 %); i S6 vises kun regnestykket, fordi modellen ikke tjekker de senere pas. Fremgangsmåden: [Counting on Defense](https://www.bridgewebs.com/portland/Counting%20on%20Defense%20-%20HCP%20lecture.pdf).

3. **Makkers farve:** "Hvilken farve har makker i snit flest kort i?" Makkers gennemsnitlige længder regnes af et script ud fra seeds i `tools/udspil/raa/` og lægges i appens data. Trinnet stilles kun, når den længste farve er mindst 0,5 kort længere end den næste, og ikke i S7 (makker har åbnet 1♥). Udelades det, står grunden efter "N af M": "ingen farve skiller sig ud hos makker" eller "makker har meldt sin farve".

## 3. Kontrol

Hvert udsagn prøves mod mindst 2.000 fordelinger (Ja altid sandt, Nej altid falsk, Kan ikke vides begge dele). hp-svaret er mindst 0 og aldrig under makkers hp i nogen fordeling. Længderne passer med et nyt gennemløb af seeds. Facit, svar og dom for rigtige svar er uændrede.
