# Spec: BridgeMentor. Spil. Tænk. Lær.

29. december 2026. Version 4 (8 teknikker, valgt af Frank), rettet efter uafhængig evaluering. Hold 1 (4 par, 8 spil) er bygget efter Franks "byg" samme dag; hold 2 (4 par, 8 spil) er bygget 31. december 2026 efter Franks "godkendt".

## 1. Ligger det for tæt op ad Spilplan?

Ja. Det meste findes allerede i Spilplan:

| Dit ønske | Findes i dag | Nyt |
|---|---|---|
| 13 stik med skjulte modspillere | Hele spil (6 spil), med dobbeltdummy-modspil | Nej |
| Sige, hvor spillet tabes | Hele spil finder "vendepunktet" kort for kort | Desuden stop med forklaring i 1-2 kritiske stillinger |
| Plan før første kort | Delvist (Hvem har travlt?, Træk trumf eller vent?) | Ja, som fast trin i hele spil |
| Meldeforløb | Nej, Hele spil har kun udspillet | Ja |
| 3 trins hint | Nej | Ja |
| Læringspunkter og værktøjskasse | Nej | Ja |
| Gentage fejl | Repetition i Dagens session og i Konventionstræneren | Kobles på |

**Valgt af Frank 29. december 2026:** BridgeMentor bliver et selvstændigt modul med egne spil og eget kort. Hele spil ændres ikke. Under motorhjelmen genbruges bord, modspil og kortgrafik.

## 2. Hvor det bor

- Under opbygning: et felt under **Viden** (`/konventionstraener/viden/`) mærket "Under opbygning". Intet kort på Spilplans forside og intet i menuen. Viden er offentlig, så siden kan findes af andre.
- Feltet åbner `/fordelingstraeneren/#spilplan/bridgementor`.
- Færdigt: får sit eget kort i Spilplan ved siden af Hele spil.

## 3. Første udgave

**16 spil i 8 par.** Hvert par øver samme teknik med forskellige hænder, så gentagelsen viser tvillingen og ikke samme spil igen (din note D).

| Par | Teknik | Niveau | Hold |
|---|---|---|---|
| 1 | Trumfning på bordet før trumf | Begynder | 1 |
| 2 | Hold-up | Øvet | 1 |
| 3 | Indgange og forbindelser | Øvet | 1 |
| 4 | Undgå den farlige modspiller | Rutineret | 1 |
| 5 | Etablering af en sidefarve | Begynder | 2 |
| 6 | Knibning, og hvilken vej | Begynder | 2 |
| 7 | Trumfkontrol | Rutineret | 2 |
| 8 | Eliminering og indspil | Rutineret | 2 |

Hold 1 bygges og prøves først; hold 2 kommer bagefter.

Alle 16 hænder er nye. Ingen hentes fra Hele spil eller Spilplans andre grupper.

1. **Plan** før første kort: hvordan taberne klares eller stikkene skaffes, og i hvilken rækkefølge (3-4 valg).
2. **Spil** alle 13 stik. **Med hjælp:** stop i de kritiske stillinger og hint. **Uden hjælp:** ingen stop, analyse bagefter. Det er din note E for spilfører; meldinger og modspil mod robotter er ikke med.
3. **Stop** kun i 1-2 kritiske stillinger pr. spil, hver med en skrevet forklaring. En stilling beskrives ved det, der er sket (fx "bordet har to trumfer, hjerteren er ikke trumfet"), ikke ved stiknummeret. Taber et andet kort kontrakten, spilles der videre, og facit viser vendepunktet. Efter to stop tælles spillet som ikke løst.
4. **Hint** i tre trin: Point, Fordeling, Teknik. Teksten følger stillingen. Spiller point ingen rolle, siger trin 1 det.
5. **Facit:** alle fire hænder; din plan, det du faktisk gjorde (fx runder trumf og trumfninger) og planen, der holder; 1-3 læringspunkter.
6. **Min værktøjskasse:** læringspunkterne. Ved stop eller tabt kontrakt kommer tvillingen efter appens sædvanlige intervaller (1, 2, 4, 8 og 16 dage).
7. **XP:** 10, første gang et spil løses uden stop, uden trin 3 og uden at have set facit.

**Senere:** personlig profil i procent, niveau der tilpasser sig, fem niveauer, meldinger og modspil mod robotter.

## 4. Rettelser til dit udkast

| Udkastet siger | Problemet | Forslag |
|---|---|---|
| Råstof fra `resultat.json` | Filen findes ikke, og målingen af 1.000 spil blev droppet, fordi priserne vildledte | 16 nye spil efter samme kontrol som de live spil |
| Ingen dobbeltdummy i browseren; modspil efter manuskript | Manuskript kan ikke dække alle brugerens kortvalg | Genbrug Hele spils modspil, som allerede regner i browseren |
| Tilladte kort pr. kritisk stik | Holder. Bundet til stiknummer passer det dog ikke til frit spil | Bind til stillingen |
| "Brugeren må prøve et nyt kort" | Man kan klikke sig frem | Ikke løst efter to stop; ingen XP efter et stop |
| Autobridge, men med skjulte modstanderkort | Autobridge skjulte også de andre hænder | ⓘ: "inspireret af det gamle øvelsesbræt" |
| Plan før første kort (note A) | Mangler i udkastets spec | Taget med, og sammenlignes med forløbet |

I første udkast af denne spec foreslog jeg, at appen automatisk bremsede alle tabende kort. Det er droppet: dobbeltdummy ser alle kort, godkender dårligere spil, har ingen forklaring og kan i spil med to fordelinger låse spillet.

## 5. Kontrol af hvert spil (script)

1. Over mindst 400 fordelinger, der passer med meldinger og udspil: planen i facit holder mindst 75 %, og den fristende plan går ned mindst dobbelt så ofte.
2. I spillets ene faste fordeling vinder facits linje mod modspillet.
3. I hver kritisk stilling er de stoppede kort mindst 10 procentpoint dårligere end de tilladte over fordelingerne, og mindst ét kort er tilladt.
4. Meldinger og hint passer til hænderne efter ét navngivet meldesystem, og tabertal og point regnes efter.
5. Hvert spil gennemspilles med appens egen DDS.

## 6. Data

`content/bridgementor.json`, pr. spil: id, par, niveau, giver, zone, kontrakt, fordeling (PBN), udspil, meldinger med forklaring, planvalg og rigtig plan, kritiske stillinger (betingelse, stoppede kort, forklaring), hints (betingelse, da/en), læringspunkter (id, titel, tekst). Lagring som valgfrit felt i `spilplan:v1` (løste spil, punkter, kasse og forfaldsdag) med validering i `storage.ts`.

## 6a. Vifte og zone (godkendt af Frank 29. december 2026 efter skitse)

- Nords og Syds hænder står som spillekort (samme kortflader og billedkort som Dagens spil) i én bue pr. hånd, sorteret ♠♥♦♣ og højt til lavt.
- Kortene ligger tæt (ca. 15-30 px synlig strimmel), så første tryk løfter kortet, og andet tryk spiller det. Det gælder også mus og tastatur.
- Med finger og pen afgør berøringens eget punkt, hvilket kort der trykkes på, fordi browseren ellers kan flytte trykket til et nabokort.
- Kort, der ikke må spilles, er kun dæmpet i den hånd, der har turen.
- Hvert spil har en zonestilling (`meld.zone`: ingen, ns, oev eller alle), vist over bordet og ved meldingerne. Rød kant betyder, at mindst ét par er i zonen. Zonen ændrer ikke spilføringen, og meldeforløbene er uændrede.

## 7. Kritisk gennemgang

| Indvending | Svar |
|---|---|
| Ved bordet bliver man ikke stoppet | Derfor "Uden hjælp" som den anden måde |
| Modspillet er regnet, ikke menneskeligt | Det udnytter enhver fejl. ⓘ siger det |
| 16 spil er hurtigt brugt | Nok til at prøve formen. Flere par kræver data, men ingen ny kode |
| To næsten ens øvelser (BridgeMentor og Hele spil) | Dit valg. BridgeMentors felt siger, hvad der er anderledes |
| Mock-up'en er en skitse | Bygningen bruger Hele spils bord og følger `docs/DESIGN.md`. Eksemplets meldinger er ikke kontrolleret (Vest ville i mange systemer vise to farver) |
| Navnet | Der findes en iPhone-app, Bridge Mentor (spil mod computer, Standard American). Varemærket er ikke undersøgt |

## 8. Accepttest

1. Et stoppet kort spilles ikke, forklaringen vises, og mindst ét andet kort kan spilles.
2. Hint åbner i rækkefølge, og trin 1-2 nævner ikke løsningen (gennemlæses).
3. Værktøjskassen overlever genindlæsning uden dubletter, og gentagelsen viser tvillingen.
4. Ingen skjult hånd vises før facit.
5. `npm test` er grøn; ingen vandret rulning ved 320, 390 og 1280 px, trykflader efter `docs/DESIGN.md`, røde ♥ og ♦.
6. Kontrolscriptet (afsnit 5) består for alle 16 spil.

## 9. Kilder (læst 29. december 2026)

- [ACBL: Autobridge](https://rebrandedacbl.acbl.org/?p=451): øvelsesbræt fra 1930'erne, kun egne kort synlige, forkerte valg rettet.
- [ACBL: Better Bridge](https://rebrandedacbl.acbl.org/?p=8457) og [Georgia Tech Bridge Club](https://bridgeclub.gtorg.gatech.edu/Class/Lessons/DeclarerPlay.html): læg planen, før der spilles til første stik.
- [BBO: Bridge Master](https://doc.bridgebase.com/Help/Bridge_Master_Help.html): beslægtet øvelse i niveauer; modspillet straffer fejl, og løsningen kan vises.
- [Bridge Mentor i App Store](https://apps.apple.com/us/app/bridge-mentor/id1475410652): navnesammenfaldet.

## Afklaret (bygningen af hold 1, Claude Codes valg)

- Kontrol 1 kører med 400 fordelinger i `tools/spilplan/bridgementor_kontrol.py`; "den fristende plan går ned mindst dobbelt så ofte" og "holder højst 75 %" kræves begge.
- Kontrol 3 måles som facits plan mod den fristende plan (som spiller det stoppede kort ved første lejlighed), ikke kort for kort i hver stilling.
- Kontrol 2 og 5 ligger i `src/spilplan/bridgementor/bridgementor.test.ts`: Nord–Syd spiller de bedste ustoppede kort mod appens modspil og vinder, og stoppet kan nås.
- Et trumfudspil stoppes først, når bordet ellers får færre trumfer end de trumfninger, der mangler. En enkelt trumfrunde er derfor tilladt.
- Hintene er tre faste tekster pr. spil. Er det kritiske øjeblik forbi, siger trin 3 det i stedet.
- "Det gjorde du" viser farvernes rækkefølge, antal trumfudspil, bordets trumfninger og stoppene.
- Zonen står som `meld.zone` (afsnit 6a). Ingen forklaring bruger den.
- Lagringen er det valgfrie felt `bridgementor` i `spilplan:v1` (ingen ny skemaversion).
- Spillet har intet kort på Spilplans forside; det nås fra feltet under Viden på `#spilplan/bridgementor`.

## Afklaret (hold 2, 31. december 2026, Claude Codes valg)

- Par 5 (etablering) er to sanskontrakter, hvor farven drives ud, før topstikkene bruges. Etablering ved trumfning gav for få sikre fordelinger til at bestå kontrol 1.
- Par 6 (knibning) afgøres af point og meldinger: modparten har 12 hp, og den ene har meldt, så damens plads er givet. Udsagnene bygger kun på de synlige kort og meldinger; slutningen om damen står i hint og læringspunkter.
- Par 7 (trumfkontrol) kaster en taber i stedet for at trumfe; par 8 (eliminering og indspil) tømmer to farver og sætter modparten ind.
- I `analyse.test.ts` gælder "mindst fem kort" kun meldinger efter, at Nord–Syd har åbnet, så en åbningsmelding hos modparten tæller ikke som indmelding.
- Alle 16 spil: oversigten viser seksten felter, og værktøjskassen og gentagelsen virker uændret.
