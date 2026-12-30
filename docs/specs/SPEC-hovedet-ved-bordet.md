# Med hovedet ved bordet

Frank valgte navnet og bad om byggeriet 30. december 2026: en blandet runde oven på Spilplans øvelser, placeret under Viden.

## Hvad appen gør

- Adressen er `#spilplan/hovedet`. Indgangen er feltet under "Under opbygning" på Viden (konventionstraeneren); Spilplans forside har intet kort.
- En runde er fem spil fra "Træk trumf eller vent?", "Indgange og blokader" og "Hvem har travlt?". Intet viser, hvilken øvelse et spil kommer fra. Intet ur.
- Trin 1: "Hvad er faren her?" med de samme fem svar i hvert spil (`FARE_TEKST` i `src/spilplan/hovedet/hovedet.ts`).
- Trin 2: spillets eget spørgsmål. Begge domme vises samlet bagefter, så trin 1 ikke afslører svaret. Derefter spillets forklaring og "Spil spillet selv".
- 5 XP, første gang faren på et spil findes. Spillene gemmes i det valgfrie felt `hovedet` i `spilplan:v1`. Øvelserne markeres ikke som løste, og planen giver ingen XP her.

## Valg

1. Faren er sat i hånden pr. spil ud fra spillets forklaring. 54 spil er med: 3 trumf, 15 farlig modspiller, 20 forbindelse, 9 modparten når sine stik først og 7 ingen fare. Spil, hvor mere end én fare kan forsvares (krydstrumfning, omvendt trumfning, trumfkontrol, rækkefølge af chancer, sikkerhedsspil, Morton's Fork og tempo med tid), er ikke med.
2. Hver plads i runden trækker først faren med lige stor chance og derefter et spil. Så kan faren ikke regnes ud af de foregående spil. De små bunker (3 trumfspil) går derfor hurtigere igen.
3. Skitsens nedtonede sydhånd er udeladt: hånden skal kunne læses, når faren vurderes, og der er intet at spille endnu.
4. Specens fjerde svar "Modparten får rejst sin farve først" hedder "Modparten får sine stik, før du har dine", så det også dækker spillene, hvor taberen skal kastes, før modparten kommer ind.

5. Meldeforløbet, som "Hvem har travlt?" viser i 3NT, er udeladt, så bordet ikke røber øvelsen. Helt ens er spillene ikke: teksten om første stik står kun i de spil, hvor stikket er spillet.

6. Efter evalueringen (30. december 2026): i hold-up-spillene og h5-h6 er "Modparten får sine stik, før du har dine" også rigtigt, og i d04 er "Ingen" også rigtigt. Udvalget tager helst spil, der hverken er fundet her eller løst i deres egen øvelse.

## Test

`src/spilplan/hovedet/hovedet.test.tsx`: mappingen mod øvelsernes data, udvalget, skærmens to trin, XP og lagring. Målene tjekkes med tilstandene "Med hovedet ved bordet" i `tools/maal-sider.json`.
