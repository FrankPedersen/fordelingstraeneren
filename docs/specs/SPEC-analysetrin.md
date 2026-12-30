# Spec: analysetrin i BridgeMentor

30. december 2026. Version 2, rettet efter uafhængig evaluering. Franks valg 30. december: A1 (alle Syds kort tælles). Bygget samme dag.

## 1. Mål

Før spilleplanen vælges, analyseres situationen i tre faste trin. Det træner beslutningen, ikke kun kortvalget, og bygger på BridgeMentor (`fordelingstraeneren`, `#spilplan/bridgementor`, 8 spil). Ønsket stammer fra Franks modulbeskrivelse (30. december): analyse før handling, fuld score for det svar, de synlige oplysninger bærer, og træning af enkeltfærdigheder.

## 2. Forløbet

I dag: meldinger og plan (4 valg) → spil → facit. Nyt:

| Trin | Spørgsmål | Svar |
| --- | --- | --- |
| 1. Udspil og meldinger | Tre udsagn om modpartens kort | Ja · Nej · Kan ikke vides |
| 2. Point | "Hvor mange hp har modparten?" | tal |
| 3. Regnskab | Sans: "Hvor mange sikre stik, når forbindelserne holder?" Farve: "Hvor mange tabere har Syd, før der gøres noget?" | tal |
| 4. Plan | som i dag | 4 valg |

- Ét trin ad gangen. Et besvaret trin klapper sammen til én linje med ✓ eller ✗ og en forklaring på én til to linjer.
- Trin 1-3 bedømmes straks, fordi planen bygger på dem. Planen bedømmes først i facit (uændret).
- "Spring til planen" står under alle tre trin.
- Hintknappen vises først efter trin 3 eller "Spring til planen", fordi hint 1 nævner modpartens hp.
- Så længe analysen står på, nævner meldingsteksten kun meldingerne, ikke farvelængder eller formodede honnører: b01 "Øst har meldt 2♠ ind.", b07 "Vest har meldt 2♣ ind.", b08 "Øst har meldt 2♦ ind (naturligt).", b03 og b04 "Syd har vist 15–17 hp." De længere tekster står i facit.
- Med og uden hjælp, stop, hint, XP, "løst" og gentagelse er uændrede. Analysen giver ikke XP og gemmes ikke (ingen ændring i `spilplan:v1`).
- Facit får en linje: "Analysen: N af 5 rigtige" (tre udsagn, hp, regnskab). Ved "Spring til planen" udelades linjen.

## 3. Bedømmelsen af udsagn

Facit bygger på det, der kan ses ved trin 1: Syds og bordets hænder, meldingerne og udspillet. Den faktiske fordeling afgør intet.

- **Ja:** sandt i alle fordelinger, der er mulige ud fra det synlige. En farvemelding (indmelding) tæller som mindst fem kort.
- **Nej:** falsk i dem alle.
- **Kan ikke vides:** begge dele er mulige, også når det ene er sandsynligt. Forklaringen siger da, hvad der er sandsynligst og hvorfor.

Udsagnene bygger ikke på udspilsaftaler, fordi en honnør også kan være spillet ud fra en doubleton.

| Spil | Udsagn | Facit |
| --- | --- | --- |
| b01 | Øst har mindst fem spar / Modparten har seks trumfer / Vest har ♣E | Ja / Nej (fem) / Kan ikke vides |
| b02 | Modparten har fem trumfer / Trumferne sidder 3-2 / Øst har ♣E | Ja / Kan ikke vides / Kan ikke vides |
| b03 | Modparten har otte spar / Vest har fem spar / Øst har ♦K | Ja / Kan ikke vides / Kan ikke vides |
| b04 | Øst har mindst 13 hp / Modparten har ni hjerter / Øst har ♣K | Nej (12 i alt) / Nej (otte) / Kan ikke vides |
| b05 | Modparten har seks hjerter / Øst har mindst 14 hp / Hjerterne sidder 3-3 | Ja / Nej (højst 13) / Kan ikke vides |
| b06 | Modparten har seks ruder / Modparten har syv spar / Ruderne sidder 3-3 | Ja / Ja / Kan ikke vides |
| b07 | Vest har mindst fem klør / Modparten har fem trumfer / Øst har mindst 11 hp | Ja / Nej (fire) / Nej (højst 10) |
| b08 | Øst har mindst fem ruder / Øst har ♦E / Vest har ♣D | Ja / Kan ikke vides (sandsynligt) / Kan ikke vides |

Fordelingen mellem de tre svar skifter fra spil til spil, så det sidste svar ikke følger af de to første. Rækkefølgen på skærmen blandes pr. spil og står fast i data. Alle 24 facit er prøvet på 20.000 tilfældige fordelinger pr. spil (30. december).

## 4. Point og regnskab

| Spil | Kontrakt | Modpartens hp | Regnskab | Behov |
| --- | --- | --- | --- | --- |
| b01 | 4♥ | 16 | 5 tabere (♠3, ♣2) | 2 skal væk |
| b02 | 4♠ | 17 | 5 tabere (♦3, ♣2) | 2 skal væk |
| b03 | 3NT | 15 | 6 sikre stik | 3 mangler |
| b04 | 3NT | 12 | 7 sikre stik | 2 mangler |
| b05 | 3NT | 15 | 9 sikre stik | nok, hvis de kan nås |
| b06 | 3NT | 15 | 9 sikre stik | nok, hvis de kan nås |
| b07 | 4♥ | 12 | 4 tabere (♦1, ♣3) | 1 skal væk |
| b08 | 4♠ | 12 | 4 tabere (♦3, ♣1) | 1 skal væk |

**Sikre stik** tælles som i Spilplan (de stik, der kan tages nu uden at afgive stikket; forbindelser ubegrænsede).

**Tabere, før der gøres noget** (anbefalet, se valg A): farve for farve i Syds hånd (den lange trumfhånd):

- Modpartens kort i farven sidder så lige som muligt (5 kort: 3-2; 8 kort: 4-4).
- Honnørerne sidder værst.
- Farven spilles fra toppen med bordets kort i samme runde som dækning, uden knibning, trumfning eller afkast.
- Taberne er de runder, modparten vinder, blandt lige så mange runder, som Syd har kort.

ⓘ forklarer reglen. Definitionen er vores egen: kilderne siger "farve for farve i den lange trumfhånd", men fastsætter ikke sidning eller honnørernes plads.

### Valg A. Hvordan tælles tabere? (Frank valgte A1)

| | b01 | b02 | b07 | b08 |
| --- | --- | --- | --- | --- |
| A1: som ovenfor (anbefalet) | 5 | 5 | 4 | 4 |
| A2: Spilplans regel (højst de tre første kort pr. farve, `SPEC-spilplan.md`) | 4 | 3 | 3 | 3 |
| Kontrakten tåler | 3 | 3 | 3 | 3 |

- **A1 (anbefalet):** tallene passer til planen i alle fire farvespil. Ulempen: tallet kan være et andet end i "Tæl taberne", og det siger ⓘ.
- **A2:** samme tal som i Spilplan, men b02, b07 og b08 ser ud til at være hjemme, selv om facit kræver en plan, og b01 ser ud til kun at mangle ét stik.

## 5. Skærmen

- Analysen står i højre spalte (pc) og under bordet (telefon), hvor planen står i dag. Meldingerne bliver stående over den.
- Svarknapper og taltastatur som i Spilplan (48 px, ingen vandret rulning ved 320, 390 og 1280 px, kun ♥ og ♦ røde, `docs/DESIGN.md`).
- Dansk og engelsk. Beskrivende form.

## 6. Data og kontrol

Pr. spil i `content/bridgementor.json`: `analyse: { meldtekst, udsagn: [{ tekst, svar: ja|nej|ukendt, hvorfor, betingelse }], hp, regnskab: { art: sikre|tabere, farver: {S,H,D,C} } }`. `betingelse` er udsagnet i maskinform (spiller eller modparten, og antal kort i en farve, et bestemt kort eller hp), så kontrollen kan prøve det.

Kontrol (test eller script, før fletning):

1. hp regnes ud af hænderne og skal passe.
2. Sikre stik regnes med `sikreStik` og skal passe.
3. Tabere regnes af en ny funktion efter A1 og skal passe. Faste prøver (Syd / bordet): ♣73 / ♣D86542 = 2; ♦K104 / ♦EB72 = 1; ♥EKDB5 / ♥862 = 0; ♠EKDB8 / ♠954 = 0; ♠E643 / ♠7 = 3.
4. Hvert udsagn prøves over mindst 2.000 tilfældige fordelinger, der kun opfylder det synlige (udspilskortet og, hvor der er meldt ind, mindst fem kort i den meldte farve), ikke spillets øvrige modelantagelser (`krav`, `vest`). Ja: altid sandt. Nej: altid falsk. Ukendt: begge forekommer.
5. Ingen skjult hånd vises før facit, heller ikke via forklaringerne.

## 7. Accepttest

1. Trinnene kommer i rækkefølge, og planen kan først vælges efter trin 3 eller "Spring til planen", som virker på alle tre trin. Hintknappen og den lange meldingstekst vises ikke før.
2. Et forkert svar viser facit og forklaring og går videre; der spærres ikke.
3. "Prøv igen" nulstiller analysen.
4. Kontrollen i afsnit 6 består for alle 8 spil.
5. `npm test` er grøn; `tjek_maal.mjs` består; Playwright som iPhone med rigtige tryk gennemspiller b01 og b05 og trykker også "Kan ikke vides" og taster et forkert tal; `/code-review` før fletning.

## 8. Uden for opgaven

- Ren analyse-træning uden spil (enkeltfærdighed), pointskala 100/75/50, gemt statistik over analysefejl og "hvilket kort har udspilleren sandsynligvis" med aftaler.
- Hint 1 ("Point") gentager trin 2. Hintteksterne ændres ikke i denne omgang.
- Hold 2 (8 spil) får analysetrin, når det bygges. Det venter fortsat på Franks prøve af hold 1.

## 9. Kendte svagheder

- Fem svar mere pr. spil (tre udsagn, hp, regnskab) gør forløbet længere. "Spring til planen" er modvægten.
- b05 og b06 har nok sikre stik; regnskabet kan få kontrakten til at se let ud. Forklaringen skal sige, at forbindelserne er problemet.

## 10. Fund uden for opgaven

Spilplans taberregel (`tabere` i `src/spilplan/model/farve.ts`) giver 1 taber i ♣73 over for ♣D86542. Syds to små klør taber i praksis til es og konge; det ene "sikre stik" er bordets sjette klør. Årsagen ligger i definitionen: `SPEC-spilplan.md` punkt 2 tæller garanterede stik i hele farven, så stik fra bordets lange kort trækkes fra Syds to første. En rettelse kan være kun at tælle stik i de første min(L, 3) runder. Regnet 30. december med funktionen selv. Hvor mange af opgaverne i "Tæl taberne", der rammes, er ikke undersøgt. Det er sin egen opgave.

## 11. Kilder (læst 30. december 2026)

- [University of Toronto, begynderlektion](https://sites.utoronto.ca/bridge/lessons/fbp%201-5.pdf): plan ved stik 1; tabere tælles farve for farve i den lange trumfhånd.
- [ACBL: Better Bridge](https://rebrandedacbl.acbl.org/?p=8457): vurdér vindere eller tabere, se muligheder, tænk rækkefølge; udspillet er et fingerpeg.
- [Dummies: genkend tabere](https://www.dummies.com/article/how-to-recognize-bridge-losers-187835/): hurtige og langsomme tabere i trumfhånden.
- [Georgia Tech Bridge Club](https://bridgeclub.gtorg.gatech.edu/Class/Lessons/DeclarerPlay.html): "Stop and plan" i sans og farve.
