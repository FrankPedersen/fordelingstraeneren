# SPEC – Skvisskolen (23. december 2026)

Godkendt af Frank 23. december 2026 efter en klikbar mock-up: kort i Spilplan, lektion 1–5.

## Mål
En skvis-træner, hvor man forstår **hvorfor** skvisen virker. Man oplever den som offer (vælger modspillerens afkast) og piller derefter én betingelse ud ad gangen.

## Forløbet
| Lektion | Indhold | Trin |
| --- | --- | --- |
| 1 Den første skvis | 3 kort pr. hånd: tæl stik, find truslerne, find den der holder, spil ♣E, vælg Vests afkast | 1 |
| 2 Fire betingelser | Samme stilling; holdet deles, en ekstra taber, forkert rækkefølge, ingen indgang | 1 |
| 3 Giv et stik væk først | Ret tællingen: ♦ væk, derefter skvis | 1 |
| 4 Automatisk skvis | Truslerne fordelt, så begge modspillere kan skvises | 1 |
| 5 Find den selv | De skvis-stillinger, der allerede findes i Avancerede teknikker | 1 |
| 6 Senere | Wiener Coup, dobbeltskvis, kast-ind-skvis, trumfskvis, længere hænder | 2 |

Fire spørgsmål går igen hele vejen: **Hvem holder? Hvor mange tabere? Hvem kaster først? Kan man komme over?** (svarer til den engelske huskeregel BLUE).

## Egen træner eller del af Avancerede teknikker
Forslag: eget kort, "Skvisskolen", på Spilplans forside ved siden af Avancerede teknikker. Avancerede teknikker er enkeltopgaver med et facit; skolen er et forløb. Der genbruges: DDS i browseren (`src/spilplan/dds`), bordet og hånden, `Stilling` fra `teknikker.ts` og de eksisterende stillinger i lektion 5. Spillet (`spil/spil.ts`) udvides kun, så brugeren kan spille modspillerens kort. Lagring: et valgfrit felt i `spilplan:v1`. CSP og datasæt røres ikke.

## Kritisk gennemgang
1. **Gentagelse.** `teknikker.json` har allerede simpel skvis (t01–t03, t07) og automatisk skvis (t08–t09). Lektion 1 og 2 bruger samme grundstilling som t01; skolen må ikke blive en kopi, så lektion 5 henviser til dem i stedet for at lave nye.
2. **"Kun én taber" er en forenkling.** Der findes skvis uden rettet tælling (fx kast-ind-skvis). Lektion 2 siger derfor "grundskvisen kræver".
3. **Åbne kort.** Skolen lærer mekanikken. At se skvisen ved bordet uden modpartens kort (tælle afkast) er en senere opgave.
4. **Huskeregel.** BLUE er engelsk; fire danske spørgsmål er lettere at bruge. BLUE nævnes ikke i appen (fjernet 1. januar 2027, fordi bogstaverne ikke blev forklaret).
5. **Omfang.** Trin 1 er lektion 1–5. Resten bygges først, når trin 1 er prøvet.

## Stillinger (NT, Syd inde; hænder som N, Ø, S, V med ♠.♥.♦.♣)
Alle kontrolleret med dobbeltdummy (endplay, 23. dec.). Tallet er Nord–Syds højeste antal stik.

| Stilling | PBN | Stik |
| --- | --- | --- |
| Grundskvis | `N:AJ.K.. ..987. 4.2..A KQ.A..` | 3 |
| Holdet delt | `N:AJ.K.. .A.87. 4.2..A KQ..9.` | 2 |
| Ekstra taber, ♣E først | `N:AJ.K.2. ..A.432 4.2.3.A KQ.A.5.` | 2 |
| Ekstra taber, ♦ væk først | samme | 3 |
| Forkert rækkefølge | `N:AJ.K.. KQ.A.. 4.2..A .5.98.` | 2 |
| Ingen indgang | `N:J3.K.. ..987. A4...A KQ.A..` | 2 |
| Automatisk (begge sider) | `N:AJ..2. KQ.A.. 4.K..A ..987.` og spejlet | 3 |

Ved bygning får hver stilling en test mod wasm-DDS som i `teknikker.test.ts`.

## Kilder (læst 23. dec. 2026)
- [Wikipedia: Squeeze play](https://en.wikipedia.org/wiki/Squeeze_play_(bridge)): begreber, betingelser, positionel og automatisk skvis, BLUE (Clyde Love), rettet tælling.
- [Wikipedia: Simple squeeze](https://en.wikipedia.org/wiki/Simple_squeeze): positionel og automatisk (diagrammerne kunne ikke læses maskinelt; stillingerne er derfor egne og DD-kontrollerede).
- [Bridge Squeezes (bridgewebs, Ocala)](https://www.bridgewebs.com/ocala/BridgeSqueezes.pdf): rækkefølge i undervisningen og typiske fejl.
- [Wikipedia: Vienna coup](https://en.wikipedia.org/wiki/Vienna_coup) (til trin 2).

Kilderne er enige om fællesgrundlaget; ingen uenige grænser.

## Afklaret
- Placering: kort i Spilplan. Omfang: lektion 1–5 (Franks valg 23. dec. 2026).
- Gennemførte lektioner 1–4 står i det valgfrie felt `skvis` i `spilplan:v1`; lektion 5 udledes af de løste teknikstillinger. Ingen XP.
- Stikkene spilles med wasm-DDS; mellem lige gode kort vælges det laveste.
- Lektion 5 bruger t01–t03 og t07–t09. `spil/spil.ts` er uændret.
- Appen før er tagget `v-foer-skvisskolen`.

## Accepttest (`src/spilplan/skvis/`)
Hver stillings stiktal passer med DDS; hvert afkast i lektion 1 og 2 giver det viste udfald; dansk og engelsk; bydeform- og fagordstest grønne; 320/390/1280 px uden vandret rulning, trykflader mindst 44 px; `npm test` grøn.
