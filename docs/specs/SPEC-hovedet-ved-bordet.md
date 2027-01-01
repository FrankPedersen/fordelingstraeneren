# Med hovedet ved bordet

Frank valgte navnet og bad om byggeriet 30. december 2026: en blandet runde oven på Spilplans øvelser, placeret under Viden.

## Hvad appen gør

- Adressen er `#spilplan/hovedet`. Indgangen er feltet under "Under opbygning" på Viden (konventionstraeneren); Spilplans forside har intet kort.
- En runde er fem spil fra "Træk trumf eller vent?", "Indgange og blokader", "Hvem har travlt?" og de ekstra spil (se "De ekstra spil"). Intet viser, hvilken øvelse et spil kommer fra. Intet ur.
- Trin 1: "Hvad er faren her?" med de samme fem svar i hvert spil (`FARE_TEKST` i `src/spilplan/hovedet/hovedet.ts`).
- Trin 2: spillets eget spørgsmål. Begge domme vises samlet bagefter, så trin 1 ikke afslører svaret. Derefter spillets forklaring og "Spil spillet selv".
- 5 XP, første gang faren på et spil findes. Spillene gemmes i det valgfrie felt `hovedet` i `spilplan:v1`. Øvelserne markeres ikke som løste, og planen giver ingen XP her.

## Valg

1. Faren er sat i hånden pr. spil ud fra spillets forklaring. Fra øvelserne er 54 spil med: 3 trumf, 15 farlig modspiller, 20 forbindelse, 9 modparten når sine stik først og 7 ingen fare. Spil, hvor mere end én fare kan forsvares (krydstrumfning, omvendt trumfning, trumfkontrol, rækkefølge af chancer, sikkerhedsspil, Morton's Fork og tempo med tid), er ikke med.
2. Hver plads i runden trækker først faren med lige stor chance og derefter et spil. Så kan faren ikke regnes ud af de foregående spil. En lille bunke går derfor hurtigere igen end en stor. Har faren både spil fra øvelserne og ekstra spil, vælges der lige tit mellem de to grupper, så de ekstra spil fylder ca. 30 % af pladserne og ikke 54 % (1. januar 2027, efter en gennemlæsning).
3. Skitsens nedtonede sydhånd er udeladt: hånden skal kunne læses, når faren vurderes, og der er intet at spille endnu.
4. Specens fjerde svar "Modparten får rejst sin farve først" hedder "Modparten får sine stik, før du har dine", så det også dækker spillene, hvor taberen skal kastes, før modparten kommer ind.

5. Meldeforløbet, som "Hvem har travlt?" viser i 3NT, er udeladt, så bordet ikke røber øvelsen. Helt ens er spillene ikke: teksten om første stik står kun i de spil, hvor stikket er spillet.

6. Efter evalueringen (30. december 2026): i hold-up-spillene og h5-h6 er "Modparten får sine stik, før du har dine" også rigtigt, og i d04 er "Ingen" også rigtigt. Udvalget tager helst spil, der hverken er fundet her eller løst i deres egen øvelse.

## De ekstra spil

Frank bad 31. december 2026 om betydeligt flere situationer. 161 nye spil i 4♠ og 4♥ er lavet af `tools/spilplan/hovedet_gen.py` og står i `src/spilplan/content/hovedet.json`, som ikke rettes i hånden: 55 med "bordet mangler trumf", 50 med "modparten når sine stik først" og 56 uden fare.

- Hver af de tre slags bygger på én opskrift (trumfning på bordet, afkast før trumfesset, ti topstik). Kort, farver og honnører varierer, idéen gør ikke. Forklaringen er en skabelon.
- Et spil er kun med, hvis den rigtige plan vinder mindst 75 % af fordelingerne og den fristende plan taber mindst dobbelt så ofte. Spillene blev valgt i 40 fordelinger og kontrolleret igen i 100 nye; tallene i filen er fra de 100 nye.
- "Farlig modspiller" og "forbindelse" har ingen opskrift og får ingen ekstra spil.

```
python3 tools/spilplan/hovedet_gen.py --antal-pr-type 60
python3 tools/spilplan/hovedet_gen.py --efterproev
```

## Test

`src/spilplan/hovedet/hovedet.test.tsx`: mappingen mod øvelsernes data, udvalget, skærmens to trin, XP og lagring. Målene tjekkes med tilstandene "Med hovedet ved bordet" i `tools/maal-sider.json`.
