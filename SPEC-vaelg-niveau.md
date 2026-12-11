# SPEC – Vælg niveau i trænerne (opgave AB)

11. december 2026 · version 1 · intet er bygget; venter på Franks svar på de fem spørgsmål nederst.

## Hvad er undersøgt (kode læst 11. dec., `main` i hvert repo)

| Træner | Har niveauer? | Kan man vælge selv i dag? |
| --- | --- | --- |
| Fordelingstræneren · **Pointregnskab** | ja, 1–5, tilpasses efter de seneste 20 svar (over 90 % op, under 80 % ned) | nej |
| Fordelingstræneren · **Modspil** | ja, 1–5, samme regel | nej |
| Fordelingstræneren · **Håndevaluering** | ja, 1–5, samme regel; med den normale model er niveau 3 kun opgave 4 og niveau 5 kun blandede opgaver | nej |
| Fordelingstræneren · Farvebehandling | fire niveauer kun i Ledige pladser | **ja**, kortet "Vælg niveau" (forbilledet) |
| Fordelingstræneren · Spilplan | ingen niveauer, men fire opgavetyper | ja, kortet "Vælg selv" (typer) |
| Fordelingstræneren · Fordeling | grader efter mønstrenes hyppighed, ikke niveauer | nej, men har Lynrunde/Huskepalads efter eget valg |
| Konventionstræner (alle trænere, Bridgelove, Meldebord) | **nej**: ordet "niveau" står kun om kontraktniveau og systemets trin | – |
| Postmortem | **nej** (samme) | – |

**Kritisk konklusion:** opgaven er i virkeligheden tre små ændringer i ét repo (Fordelingstræneren): Pointregnskab, Modspil og Håndevaluering. Konventionstræner og Postmortem har intet niveau at vælge og røres ikke; en kunstig niveaudeling af konventionerne ville være en ny opgave og kræver en egen spec. Kilder til bridge er ikke i spil (ren brugerflade), så der er intet at kildetjekke.

## Mønsteret (som Ledige pladser)

Et kort **"Vælg niveau"** på sporets forside, under I dag (fra 1000 px i højre spalte sammen med de øvrige kort, som Spilplans Vælg selv):

- Overskrift "Vælg niveau" med én ⓘ; undertekst "En session med fire opgaver af ét niveau."
- Fem knapper, "Niveau 1" … "Niveau 5", hver med niveauets navn i en lille linje (de eksisterende `levelNames`). Dit tilpassede niveau har mærket "Dit niveau".
- En session har fire opgaver af præcis det valgte niveau; samme opgaveskærm og facit som dagens session. Ingen repetition, opvarmning eller lynrunde.
- Efter fjerde opgave: kort status (rigtige af fire) og knapperne "Samme niveau igen" og "Færdig".
- **Regler for det valgte niveau (som Ledige pladser):** svarene logges i statistikken (svarloggen), men der gives ingen XP, ingen streak, ingen Leitner-ændring, og det tilpassede niveau og dets 20-svar-vindue flyttes ikke. Alle fem niveauer kan vælges, også over eget niveau.
- Navnet er "Vælg niveau"/"Choose level" (ikke "Vælg selv", som Spilplan og Farvebehandling bruger til typer og filtre).
- Tekst på dansk og engelsk; "Vælg niveau" på undtagelseslisten i `bydeform.ts` er der allerede. Fagords-, bydeforms- og i18n-testene skal være grønne.

## Afgrænsning

Kun `src/pointregnskab/`, `src/modspil/` og `src/haandevaluering/` (session, tekster, skærm, tests), vejledningens afsnit og SPEC/CLAUDE.md. Lagringen får ingen ny skemaversion (intet nyt gemmes; evt. sessionsmærket `valgt` er valgfrit). Ledige pladser, Spilplan, Farvebehandling og Fordeling røres ikke. Vagttesterne `intet-andet` afgrænses ikke på ny; en ny lille vagttest pr. træner er ikke nødvendig, da ændringen kun tilføjer.

## Teknisk plan

- Én fælles komponent `src/ui/VaelgNiveau.tsx` (kort med fem knapper, props: niveauer, navne, aktuelt niveau, `onStart(niveau)`), brugt af de tre spor, så mønsteret kun findes ét sted.
- Hvert spors session får en fase `valgt` med fast niveau; `answer…Task` springer `nextLevel`, XP, Leitner og streak over i den fase (i dag styres niveauflytningen af `fase === 'niveau'`, så ændringen er lille og kan testes).
- Opgaverne bruger sporets egen generator med det valgte niveau (`makeTask(øvelse, niveau, seed)`; Modspils `lavNiveauOpgave(niveau, …)` og øvelse 8 `trakUdspil`; Håndevaluering vælger øvelser, der findes på niveauet, med den valgte model).

## Accepttest (skrives først, røde)

1. En valgt-session har præcis fire opgaver, alle af det valgte niveau (alle fem niveauer, begge modeller i Håndevaluering, alle tre profiler i Modspil).
2. Efter sessionen er `level`, `levelLog`, `xp`, `streak`, `items` (Leitner) og `sessions` uændrede; svarloggen har fire nye poster.
3. Kortet findes på sporets forside på dansk og engelsk, har én ⓘ i overskriften, og "Dit niveau" står på det tilpassede niveau; knapperne er mindst 44 px høje.
4. Dagens session er uændret (eksisterende tests består; `npm test` grøn).
5. Layout 320/390/1280 px uden vandret scroll (`tjek-bred-layout.mjs` kører hos Frank).

## Rækkefølge og model

Én lille PR pr. spor, i denne rækkefølge: **1. Pointregnskab** (enklest, indfører den fælles komponent), **2. Modspil**, **3. Håndevaluering**. Sonnet bygger alle tre; Frank godkender hver PR med "godkendt" før fletning. Mock-up: `mockup/vaelg-niveau-mockup.html` (390 og 1280 px, Pointregnskab som eksempel).

## Spørgsmål til Frank (anbefaling først)

1. **Omfang:** kun de tre spor med niveauer (Pointregnskab, Modspil, Håndevaluering); Konventionstræner og Postmortem har ingen niveauer og røres ikke. *Anbefalet: ja.*
2. **Ingen XP/streak og uændret tilpasset niveau** i en valgt session, som i Ledige pladser. *Anbefalet: ja.* (Alternativ: XP som normalt. Så kan man "farme" niveau 1.)
3. **Alle fem niveauer kan vælges**, også over eget niveau. *Anbefalet: ja.*
4. **Ingen knap "Blandet"** (dagens session blander allerede). *Anbefalet: ingen.*
5. **Fordeling** (grader, ikke niveauer) tages ikke med nu. *Anbefalet: udenfor; kan blive en egen opgave.*
