# SPEC: Kortføring i modspil

28. december 2026. Bestilt af Frank samme dag. Hold 1 (29 opgaver i seks temaer) er bygget 28. december 2026; hold 2 og 3, ordbogen, Post Mortem og bogen følger. Se Afklaret nederst.

## 1. Kort fortalt

Modspil træner i dag udspil, aflæsning og markeringer, men ikke selve kortføringen. Der kommer et nyt kort, **Kortføring**, på Modspils forside med 15 temaer og 72 opgaver, bygget i tre hold. Post Mortem får seks nye mærker for modspillet, ordbogen får seks opslag, og Planen der vinder får tre nye afsnit.

Den vigtigste afklaring: **de fleste modspilsteknikker kan øves med skjulte hænder.** Modspilleren vælger ét kort, og kortet kan regnes over mange fordelinger af de to skjulte hænder. Det gik ikke for flere af spilførerens teknikker, fordi en hel plan skulle holdes. Kun modspillets kup, udgangskort og garder bliver stillinger med åbne kort.

## 2. Kritisk gennemgang af noterne

| Noten | Vurdering | Løsning her |
| --- | --- | --- |
| Forcing defence mangler i ordbogen | Forkert. Ordbogen har allerede "Trumfpres på spilfører" | Temaet hedder **Trumfpres** overalt. "Trumfkontrol" bruges fortsat kun om spilførerens begreb |
| Merrimac og Deschapelles har samme regel (D) | De gør det modsatte: Merrimac fjerner bordets indkomst, Deschapelles skaber en hos makker | To mærker og to tekster |
| Krokodillekup: den ene modspiller overtager makkers single honnør | Reglen alene rammer langt for bredt: 3,2 % af farvekontrakterne og 8,2 % af sanskontrakterne, mest betydningsløse stik i slutningen. Kræves det, at kun det kort holder, bliver det 0,5 % og 1,1 % | Kortet skal være det eneste rigtige (Franks valg) |
| Trumfforfremmelse (A): makker sidder foran Syd og trumfer med B, 10 eller 9 | Det er uppercut. En forfremmelse opstår også, når spilfører trumfer højt, og modspilleren bagved lader være med at overtrumfe | Mærket følger noten. Begge former øves. Den anden form er så sjælden i målingen (1 af 2.000), at den ikke får et mærke |
| Bryd forbindelsen (C): "spilførers længde minus 1" | Kilderne siger: vind på det kort, der er spilførers sidste i farven. Det kræver makkers længdemarkering | Teksten skrives efter kilderne. Post Mortem viser allerede hold-up i modspil, så der bygges intet nyt mærke |
| Trumfpres (B) | Kun når den **lange** trumfhånd trumfer. Trumfninger på bordets korte trumf hjælper spilfører | Står i reglen og som modeksempel i øvelsen |
| "Dæk honnør med honnør" | Kun når et kort hos én selv eller makker kan blive forfremmet. Af to honnører i følge dækkes den sidste | Halvdelen af opgaverne er undtagelser |
| Bydeform og "rejst" i teksterne | I strid med husets sprog | Omskrevet i afsnit 6 |

Desuden:
- Dobbeltdummy lader spilfører se alle kort. Et dyk, der kun virker, fordi spilfører gætter forkert, tæller derfor ikke. Facit er forsigtigt og siger det i ⓘ.
- Makkers markeringer indgår ikke i beregningen. Facit bygger på kortene, meldingerne og de spillede stik.
- Hyppighederne fra noterne har ingen læst kilde og vises ikke på sitet. Tallene fra vores egen måling her er kun til dette dokument.

## 3. Afprøvning

Prøvekoden ligger i `kortfoering-modspil/proeve/`. Hver stilling er regnet over 200–300 fordelinger, som passer med meldinger og spillede kort. Tallene er modspillets stik i snit og chancen for bet.

| Tema | Bedste kort | Næstbedste | Skjulte hænder? |
| --- | --- | --- | --- |
| Bryd forbindelsen (♣E 10 4 bag K D B 9 7 6, 3NT) | dyk 3,81 · 17 % | esset 1,27 · 0 % | Ja |
| Tredje hånd med K B 5 bag D 7 2 | knægten 3,75 · 30 % | kongen 2,51 · 0 % | Ja |
| Dæk honnør (D fra D x x, selv K 5 4) | kongen 3,27 · 14 % | lavt 2,52 · 6 % | Ja |
| Dæk ikke (D fra D B 10 8, selv K 6 3) | lavt 2,13 | kongen 1,80 | Ja |
| Afblokering (E 4 på makkers K) | esset 4,89 · 85 % | lavt 2,06 · 0 % | Ja |
| Afblokering (K 4 under makkers D) | kongen 3,28 · 31 % | lavt 2,46 · 16 % | Ja |
| Giv makker en trumfning (makker har spillet sin single ud) | farven igen 2,38 · 46 % | klør 1,83 · 23 % | Ja |
| Trumfforfremmelse (fjerde runde af klør) | klør 1,07 · 27 % | hjerter 0,93 · 14 % | Ja |
| Afslå overtrumfning (K 10 4 efter Syds D) | afkast 2,85 · 100 % | lav trumf 1,86 · 74 % | Ja, men trumfkongen koster næsten intet (2,83 · 87 %), så stillingen skal strammes |
| Trumfpres (E 4 3 2 i trumf) | hjerter 2,56 · 52 % | klør 2,47 · 50 % | Ikke klart endnu; hænderne findes med søgning |
| Trumfskift (single på bordet) | trumf 3,17 · 6 % | hjerter 2,90 · 0 % | Ja, men følsomt for hånden |
| Anden hånd lavt (K 8 3, bordet D 10 5 4) | lavt 2,40 | kongen 1,68 | Ja |
| Merrimac (♣K ind i bordets E x) | kongen 2,71 · 19 % | andet 1,45 · 0 % | Ja |
| Deschapelles | andre kort lige så gode | | Nej: åbne kort |
| Krokodillekup | esset 3 stik | damen 2 stik | Virker (♣K 46 % mod 24 %), men kræver optælling: åbne kort |
| Udgangskort (♥K under esset) | lavt 30 % | kongen 25 % | Nej: rigtigt kun ved bestemte hænder, så åbne kort |
| Garder mod skvis | 26 % mod 12 % og 0 % | | Virker, men svaret er kun forståeligt med optælling: åbne kort |

**Aktivt eller passivt** findes bedst ved at søge: af 71 tilfældige spil, hvor en modspiller er inde i stik 2–4, gav 34 en klar opgave (mindst 0,2 stik til næstbedste farve), og 25 af dem også mindst 5 procentpoint på bettet. Søgningen tog 30 sekunder. Samme søgning bruges til trumfpres og trumfskift.

**Planlægning i stik 1** kan også findes med søgning: af 138 tilfældige spil, hvor makker spiller ud, og bordet lægger lavt, var tredje hånds kort en klar opgave i 78. I 15 af dem var det højeste kort forkert.

## 4. Øvelserne

### 4.1 Placering
- Nyt kort **Kortføring** på Modspils forside, adresse `#modspil/kortfoering`, bygget som Avancerede teknikker i Spilplan: liste over temaer med løste opgaver, "Næste opgave" og valg af tema.
- Det er en fast samling opgaver ved siden af Dagens session. Dagens session, niveauerne og metoderne i Modspil er uændrede.
- Forsidens og vejledningens beskrivelse af Modspil udvides med kortføring på dansk og engelsk.

### 4.2 De fire opgaveformer
1. **Vælg kortet** (skjulte hænder). Bordet, egen hånd, meldinger med point og længder i ord, og de spillede stik. Brugeren vælger et kort. Facit: stik i snit og chancen for bet for hvert kort, en forklaring på højst tre sætninger, og et eksempel med alle fire hænder, hvor valget afgør kontrakten.
2. **Tæl spilføreren ned.** Meldinger, udspil og de første fire stik. Brugeren svarer på spilførers længde i de fire farver og på hans point som interval. Når tre længder er udfyldt, udfyldes den fjerde af sig selv, så summen er 13; den kan stadig rettes, og en sum over 13 kan ikke afleveres. Derefter ét spørgsmål: hvor sidder nøglekortet? Facit er ren udledning og kræver ikke dobbeltdummy.
3. **Modspillets kup** (åbne kort). Alle fire hænder, modspilleren er inde, og nøglekortet findes. Samme form som Avancerede teknikker, set fra modspillets side.
4. **Planlægning i stik 1** (skjulte hænder). Makker har spillet ud, bordet er kommet ned og har lagt et lille kort, og brugeren sidder i tredje hånd. Tre korte trin på samme skærm:
   1. Hvor mange hp kan makker højst have? (40 minus egne, bordets og spilførers mindste.)
   2. Hvor mange sikre stik har spilfører i de farver, der kan ses fra bordet og meldingerne, og hvor mange stik mangler modspillet for at sætte kontrakten?
   3. Hvilket kort lægges nu? Facit regnes som i form 1.

   Trin 1 og 2 giver svar med det samme, så trin 3 bygger på de rigtige tal. XP gives for trin 3.

Kort, der ligger i følge, tæller som samme svar. Rigtigt giver 10 XP første gang pr. opgave. Kort, der er under 0,1 stik fra det bedste, er også rigtige.

### 4.3 Temaer og antal

| Hold | Tema | Form | Opgaver |
| --- | --- | --- | --- |
| 1 | Aktivt eller passivt | 1 | 10 |
| 1 | Bryd forbindelsen | 1 | 4 |
| 1 | Trumfforfremmelse | 1 | 4 |
| 1 | Trumfpres | 1 | 4 |
| 1 | Giv makker en trumfning | 1 | 4 |
| 1 | Trumfskift | 1 | 3 |
| 2 | Planlægning i stik 1 | 4 | 6 |
| 2 | Dæk honnør, og hvornår ikke | 1 | 6 |
| 2 | Anden hånd lavt, tredje hånd højt | 1 | 6 |
| 2 | Afblokering | 1 | 3 |
| 2 | Tæl spilføreren ned | 2 | 8 |
| 3 | Merrimac | 1 | 3 |
| 3 | Deschapelles og krokodillekup | 3 | 5 |
| 3 | Udgangskort | 3 | 3 |
| 3 | Garder mod skvis | 3 | 3 |
| | **I alt** | | **72** |

Hvert tema med form 1 har mindst én opgave, hvor teknikken ligner det rigtige, men er forkert (et modeksempel). Dér siger forklaringen altid, hvad tommelfingerreglen er, og hvorfor den ikke gælder her, fx: "Normalt dækkes en honnør med en honnør. Her har bordet D B 10 8, så kongen kan ikke forfremme noget kort hos modspillet." Forklaringen må ikke love mere, end tallene viser.

**Afgrænsning af Planlægning i stik 1**, så intet øves to gange:
- *Makkers point* (øvelse 1) er kun tallet. Her er tallet første trin mod et kort, og opgaven bruger samme udregning og ordlyd.
- *Regel 11 og 12* (øvelse 2) tæller kort over udspillet. Her spørges der ikke om det; forklaringen må gerne nævne tallet.
- *Tæl spilføreren ned* bruger flere stik og spørger om fordelingen. Her findes kun udspillet og bordet.
- *Anden hånd lavt, tredje hånd højt* handler om farven alene. Her skal optællingen afgøre kortet: i mindst 4 af de 6 opgaver er det kort, som tommelfingerreglen peger på, forkert.

### 4.4 Krav til en opgave
- **Skjulte hænder:** 1.000 fordelinger, som passer med meldinger, spillede kort og renoncer. Det rigtige kort er mindst 0,2 stik bedre end det bedste forkerte **eller** giver mindst 5 procentpoint større chance for bet, og det må ikke være ringere på det andet mål. Mod slem gælder kun chancen for bet. En ny kørsel med et andet seed skal give samme facit.
- **Meldingerne afgrænser begge skjulte hænder**, også det, de *ikke* har meldt: kravene skrives i samme format som i Find udspillet (`tools/udspil/krav.py`), der tjekker hånden mod systemfilen `dk-2over1.json`. Fx er 1NT altid jævn (4-3-3-3, 4-4-3-2 eller 5-3-3-2), så 5-4-2-2 og 6-farver kommer aldrig med, og en makker, der har passet, har ikke en hånd, der ville have meldt. En jævn hånd med en femfarve i major må gerne åbne 1NT i systemet, så den udelades ikke.
- Facit gentages med den løse udgave af kravene (kun point og længder). Skifter det bedste kort, afhænger opgaven af en fin fortolkning af meldingerne og kasseres.
- **Åbne kort:** nøglekortet tager mindst ét stik mere end alle andre kort.
- **Stik 1:** trin 1 og 2 kontrolleres ved udregning og ved at gennemløbe fordelingerne; trin 3 som skjulte hænder.
- **Optælling:** præcis én fordeling, eller præcis det viste interval, passer med oplysningerne. Det kontrolleres ved at gennemløbe alle muligheder.
- Hænder findes med søgning, og meldeforløbet skal være rimeligt for hænderne. Hver hånd ses efter for sig, før den kommer med. Ingen hænder kopieres fra kilderne.
- Kan et tema ikke nå antallet uden at sænke kravene, bygges færre, og det skrives i specen. Kravene sænkes ikke.

## 5. Kode og data i Fordelingstræneren

**Nyt**
- `src/modspil/kortfoering/`: `kortfoering.ts` (model og dom), `optaelling.ts`, `tekster.ts`, `ui/Kortfoering.tsx`, tests ved siden af.
- `src/modspil/content/kortfoering.json`: opgaverne. Hænder, meldinger og forklaringer skrives i hånden, og `tal` og `eksempel` skrives af kontrolscriptet.
- `tools/modspil/kortfoering_kontrol.py` (`--skriv`, `--tjek`, `--kun <id>`), kører parallelt, og `tools/modspil/soeg.py`, bygget på prøvekoden.
- `docs/specs/SPEC-kortfoering-i-modspil.md`.

**Ændres**
- `src/ui/adresse.ts` (adresse, forælder og navn) og `tools/topbjaelke-sider.json`.
- `src/modspil/ui/ModspilScreen.tsx` (kortet og skærmen), `modspil.css`, `ui/tekster.ts`.
- `src/modspil/storage.ts`: valgfrit felt `kortfoering` med løste opgaver i `modspil:v1`. Ingen ny skemaversion.
- `src/app/tracks.ts`, vejledningen, `src/app/info-og-knapper/rettelser.ts`, `src/sprog/bydeform.ts`, `CLAUDE.md`.

**Genbruges uændret:** DDS i browseren (kun form 3), `FeltKort`, bordet fra Modspil med Nord øverst og egen hånd ved sin side, regnereglerne i `spil/spil.ts`.

**Afgrænsning:** spillet kan ikke spilles færdigt som modspiller. `spil.ts` regner i dag altid med Syd som brugeren, og en ombygning rammer flere øvelser i Spilplan. Det kan komme som en selvstændig opgave.

## 6. Post Mortem

Egen spec dér: `docs/specs/SPEC-postmortem-10-modspilsmoenstre.md`.

| Mærke | Regel på den bedste linje | Farve | Sans |
| --- | --- | --- | --- |
| Trumfforfremmelse | En modspiller spiller en farve, hvor makker er renonce og trumfer med 9 eller højere; spilførersiden må overtrumfe med E, K eller D; modspillet får senere et trumfstik | 1,0 % | – |
| Trumfpres | Modspillerne tvinger den lange trumfhånd til at trumfe samme farve mindst to gange, og en modspiller har derefter flere trumf | 1,8 % | – |
| Merrimac * | En modspiller ofrer K eller D til esset **på bordet**, som har en lang sidefarve. Passer begge regler, vises Merrimac | 0,1 % | 0,8 % |
| Deschapelles * | En modspiller spiller K eller D uden den næste honnør ud mod et es hos spilfører **eller** på bordet, og makker vinder senere et stik i farven. Tæller også, når spilfører lader honnøren holde | 0,1 % | 0,6 % |
| Krokodillekup * | En modspiller overtager makkers single honnør | 0,5 % | 1,1 % |
| Afblokering | En modspiller lægger E, K eller D på makkers stik, og kun det kort holder tallet | 3,7 % | 7,2 % |

Målt på 2.000 farvekontrakter og 2.000 sanskontrakter, tilfældigt givet. * Kun når kortet også er det eneste, der holder dobbeltdummys tal (Franks valg); andelen er målt med det krav. I 9 af de 13 spil med Deschapelles sad esset hos spilfører, så reglen må ikke nøjes med bordets es. Målingen tog 0,07 sekund pr. spil, så mærkerne koster ingen mærkbar tid.

Hold-up i modspil vises allerede (1,1 % og 2,2 %).

**Tekster i analysen**
- Trumfforfremmelse: "I stik N: makker trumfer højt foran spilfører, så spilfører må overtrumfe med en honnør, og modspillet får et ekstra trumfstik."
- Trumfpres: "Fra stik N: modspillet bliver ved med den lange sidefarve, så spilfører må trumfe på den lange trumfhånd og mister kontrollen med trumffarven."
- Merrimac: "I stik N: en honnør ofres til bordets es, så indkomsten forsvinder, før den lange farve er etableret."
- Deschapelles: "I stik N: en honnør ofres for at give makker en indkomst til sine etablerede stik."
- Krokodillekup: "I stik N: makkers single honnør overtages, så makker ikke bliver spillet ind."
- Afblokering: "I stik N: den høje honnør lægges på makkers stik, så farven ikke blokeres."

**Filer:** `api/postmortem/teknik.py`, `api/SVAR.md`, `api/tests/test_modspilsmoenstre.py`, testsvar i `src/test/data/` lavet uden cache, og i appen `src/typer.ts`, `src/udledt.ts`, `src/spilplan.ts` (mærkerne vises i "Sådan forsvares den", som i dag springer mønstre over), `src/tekster.ts`, filteret på oversigten og ordbogslinks. Appen skal kunne læse svar uden de nye felter, så rækkefølgen er: app flettes, derefter udrulles funktionen.

## 7. Ordbogen og Planen der vinder

- Nye opslag: **Trumfforfremmelse** (med uppercut), **Merrimac-kup**, **Deschapelles-kup**, **Krokodillekup**, **Udgangskort**, **Garde**. "Hold-up" og "Afblokering" udvides med modspillets side. Tallet på forsiden (449 ord) følger med via `tools/tal.json`.
- Hvert opslag har det engelske navn i feltet Engelsk, som ordbogens søgning allerede bruger: trump promotion og uppercut, Merrimac coup, Deschapelles coup, crocodile coup, exit card, guard.
- Trumfforfremmelse og uppercut er fundet i danske kilder. Krokodillekup er fundet i ingen læst dansk kilde; navnet er Franks.
- **Udgangskort:** et kort, en modspiller kan komme ud med uden at forære et stik væk. Forveksles ikke med indkomsten til makker, som hører under Bryd forbindelsen og Afblokering.
- **Planen der vinder** får tre afsnit, både på sitet (`konventionstraener/viden/planen-der-vinder.html`) og i Franks fil på pc'en (`planen-der-vinder-opdateret.html`; kopien i projektet følger med):
  1. **Modspillets trumfstik** i kapitel 12 "Modspil i praksis": trumfforfremmelse, trumfpres og at give makker en trumfning. Skrives efter hold 1.
  2. **Trumfkup** i kapitel 7 "Trumfteknik", på linje med omvendt trumfning og krydstrumf. Kan bygge på stilling 16 og 17 i Avancerede teknikker, som allerede er live.
  3. **Garder mod skvis** efter kapitel 13. Skrives efter hold 3.
- Hvert afsnit får ét helt spil, der er kontrolleret med dobbeltdummy, bogens tone og form og en linje i indholdsfortegnelsen. Findes en stilling kun som slutspil, laves et helt spil, der fører til den. Øvelserne på sitet henviser ikke til bogen.

## 8. Byggerækkefølge

Hver del er sin egen gren og går live for sig.

1. **Hold 1:** skærm, model, kontrolscript og de første 29 opgaver.
2. **Hold 2:** Planlægning i stik 1 (6), de tre korttemaer (15) og optællingen (8), i alt 29.
3. **Hold 3:** Merrimac og stillingerne med åbne kort, 14 opgaver.
4. **Ordbogen.** Kan laves samtidig med hold 1.
5. **Post Mortem:** app, derefter udrulning af funktionen fra Franks pc.
6. **Planen der vinder:** de tre afsnit samlet, når hold 1 og 3 er live.
7. Planen over åbne opgaver rettes efter hver del.

Først hentes nyeste `main` i alle repoer, og ændringer fra tråden om spilteknikker læses igennem.

## 9. Accepttest

1. `kortfoering_kontrol.py --tjek` genregner alle opgaver med to seeds og giver 0 afvigelser fra kravene i 4.4.
2. Alle kort i en opgave er lovlige, 52 forskellige kort pr. eksempel, og meldingernes point og længder passer med hænderne.
3. Hvert tema har det aftalte antal og mindst ét modeksempel (form 1).
4. Løste opgaver huskes efter genindlæsning, gamle data fra `modspil:v1` læses uændret, og XP gives kun én gang.
5. Dansk og engelsk på alle skærme, beskrivende form, husets fagord, og kun ♥ og ♦ er røde.
6. 320, 390, 768 og 1280 px uden vandret rulning, trykflader mindst 44 × 44 px, tastatur og synligt fokus. Designtjekket er grønt uden hævede grænser, og siden holdes op mod Avancerede teknikker på skærmbilleder.
7. Dagens session i Modspil og alle øvrige spor er uændrede.
8. Post Mortem: mindst ét spil pr. mærke og ét modeksempel, gamle svar vises stadig, og tiden pr. spil stiger højst 10 %.
9. Efter hver udgivelse: grøn CI og kontrol af de berørte sider på kontraktbridge.dk.

## 10. Kilder, der er læst

- Wikipedia: Trump promotion, Uppercut, Forcing defense, Merrimac coup, Deschapelles coup, Crocodile coup.
- Larry Cohen: Defensive Ducking, Defense: Passive or Aggressive, Trump Promotion, Accounting of Counting.
- Richard Pavlicek (rpbridge.net): Defensive Trump Tricks, Third-hand Play, Second-hand Play, lektion 6H om optælling.
- ACBL (Crocodile Coup), BridgeHands (Crocodile Coup, Defense to a Squeeze), No Fear Bridge (Covering Honours), CSB News (Merrimac or Deschapelles), kwbridge (Defense), Bob Hertzog (Defensive Adages), Allestree Bridge Club (Tactics for Defence 4, afblokering), Beckenham (Discarding).
- Dansk: Jyderup Bridgeklub (Planlægning af modspil) og Bridgebutikken (Stik på trumfer), kun for ordene trumfforfremmelse og uppercut.

**Hvad kilderne er uenige om:** hvor tit anden hånd skal afvige fra "lavt", og hvornår en honnør dækkes. Øvelserne bruger kun stillinger, hvor beregningen giver et klart svar.

**Udgangskort:** Pavlicek 6E skriver, at et indspil kun lykkes, når modspillerens sikre udgangskort er fjernet, og viser en modspiller, der undgår det ved at beholde de rigtige kort. Bridgetastic (Throw-In Play) siger det samme fra modspillets side: et sikkert udgangskort beholdes i en farve, spilfører ikke har elimineret. Det er temaets regel.

## 11. Valg

**Franks ja 28. december 2026** til temaet Planlægning i stik 1 og til afsnittene Modspillets trumfstik og Trumfkup i bogen.

**Taget her:** én skærm med temaer frem for tre øvelser, ingen mock-up, fordi siden følger Avancerede teknikker, og navnet Trumfpres.

**Franks valg 28. december 2026:** Merrimac, Deschapelles og krokodillekup mærkes i Post Mortem kun, når kortet var det eneste rigtige. Trumfforfremmelse og trumfpres følger noterne.

Post Mortems funktion må udrulles fra Franks pc i denne opgave, når alle tjek er grønne. Ingen spørgsmål udestår.

## 12. Afklaret

**Hold 1 (28. december 2026):**

- Skærmen er `#modspil/kortfoering` med kortet Kortføring på Modspils forside. Opgaverne står i `src/modspil/content/kortfoering.json`; `tal`, `eksempel` og `forloeb` skrives af `tools/modspil/kortfoering_kontrol.py --skriv` og rettes aldrig i hånden.
- Et kort er rigtigt, når det ligger højst 0,1 stik og 3 procentpoint fra det bedste. En opgave bruges kun, når alle andre kort ligger mindst 0,2 stik eller 5 procentpoint efter, og når et andet seed og løsere krav til hænderne giver samme svar. `--tjek` regner igen med et tredje seed og giver de rigtige kort lidt mere plads (0,15 stik og 5 procentpoint), fordi stikprøven svinger.
- Findes der færre end 1.000 mulige fordelinger, regnes alle, og facit skriver antallet.
- Temaet Aktivt eller passivt har ikke mærket "Undtagelse fra reglen", fordi opgaverne selv går begge veje. De fem andre temaer har mindst ét modeksempel.
- Eksemplet i facit har højst seks kort i en farve hos Vest og Øst, så hånden kan være ved siden af feltet på en telefon.
- XP er 10 første gang pr. opgave. Løste opgaver står i det valgfrie felt `kortfoering` i `modspil:v1`; ingen ny skemaversion.

**Hold 2 (29. december 2026):**

- 29 opgaver: Planlægning i stik 1 (6), Tæl spilføreren ned (8), Dæk honnør, og hvornår ikke (6), Anden hånd lavt, tredje hånd højt (6) og Afblokering (3). Temaerne følger efter hold 1's på skærmen.
- **Planlægning i stik 1:** trin 2 spørger om bordets sikre stik, altså kortene i følge fra esset i hver farve. Spilførers egne sikre stik kan ikke ses, så de tælles ikke med. Svaret nævner, hvor mange stik modspillet skal have. Tommelfingerreglen (tredje hånd højt) er forkert i fem af de seks opgaver. Trin 1 og 2 regnes i koden af hænderne og `hp` i `forloeb`.
- **Tæl spilføreren ned:** længderne i de fire farver, de viste hp og til sidst nøglekortets plads: hos Syd, hos makker eller kan ikke afgøres. Der spørges om de viste hp i stedet for et interval, fordi intervallet står i meldingerne; svaret viser begge dele. Opgaverne har tre til fem stik.
- 10 XP gives for det sidste trin i begge former, fordi de første trin viser det rigtige svar, før der spørges videre.
- Facit i optællingen (`optael`) er skrevet af `tools/modspil/optael.py` gennem kontrolscriptet og regnet efter i `optaelling.test.ts`, som deler de skjulte kort på alle måder. Præcis én fordeling passer i hver opgave.

**Hold 3 (29. december 2026):**

- 14 opgaver: Merrimac-kup (3, skjulte hænder, heraf ét modeksempel), Krokodillekup og Deschapelles (5), Udgangskort (3) og Garder mod skvis (3). I alt 72.
- **Åbne kort (form 3)** har feltet `aaben` med trumf og den, der begyndte stikket; `nord`, `dig` og `eksempel` er de kort, der er tilbage. Der er intet meldeforløb; skærmen skriver trumf, og hvor mange stik modspillet kan tage.
- Tallene med åbne kort er regnet på forhånd som i de andre temaer, så skærmen ikke henter DDS i browseren. `--tjek` regner dem med endplay, og testen regner dem med appens egen DDS.
- Nøglekortet giver mindst ét stik mere end alle andre kort. Kort i følge tæller som samme svar.
- Temaerne med åbne kort har ikke mærket "Undtagelse fra reglen", fordi det kun gælder form 1.
- Stillingerne er fundet med `tools/modspil/aaben_soeg.py`, som spiller tilfældige spil til ende og gemmer de valg, hvor kun ét kort holder.

## 13. Flere valg i samme spil (31. december 2026)

Tre prøvespil i temaet Flere valg i samme spil (`fv1`–`fv3`), bestilt af Frank: 4♠ (brugeren er Vest), 3NT (Vest) og 4♥ (Øst), hver med to valg. Der er ingen markeringer og ingen gentagelse.

**Forløb:** efter det første kort spiller appen de øvrige kort frem til næste valg. Et forkert valg meldes, det rigtige kort lægges, og spillet fortsætter. Stiktal og chance for bet vises først i facit, som viser alle fire hænder, hele linjen til kontrakten er sat og tallene for hvert valg.

**XP:** 10 XP, når alle valg er rigtige i det første forsøg. Et forsøg, der er begyndt (også før en genindlæsning), står i det valgfrie felt `kortfoeringForsoegt`. Opgaven tæller som løst, når alle valg er rigtige, også i et senere forsøg.

**Data:** `videre` er de opfølgende valg (`spillet`, `tal`, `forklaring`), `slut` hele forløbet, og `eksempel` er det faste spil, som scriptet ikke selv vælger. `kortfoering_kontrol.py` (`tools/modspil/flere.py`) afviser spillet, hvis et krav ikke holder:

- Hvert valg er klart over 1.000 fordelinger, eller alle, når der findes færre (mindst 200, og antallet står i facit) (0,2 stik eller 5 procentpoint og ikke ringere på det andet mål), med to seeds og løsere krav.
- Et opfølgende valg har højst hver tredje gruppe ligeværdige kort rigtig, og svaret er ikke at indkassere et højeste kort eller det, tommelfingerreglen giver (lavt, billigste stik, højeste).
- Før sidste valg er kun ét kort rigtigt.
- I det faste spil lægges et rigtigt kort, og forløbet sætter kontrakten.
- De kort, appen lægger fra brugerens egen hånd mellem valgene, er selv rigtige.
- Makker spiller ud efter udspilsaftalen, og det første valg er ikke at indkassere et højeste kort eller tommelfingerreglen.
- Bordet har ingen single eller seksfarve mod sans.

Kandidater findes med `tools/modspil/soeg_flere.py` og læses igennem i hånden. En uafhængig evaluering (31. dec.) af første udgave fandt to spil for lette og flere forklaringer, der ikke holdt; de er skiftet ud. Senere stik regnes, som om alle så alle kort, så kun klare valg bruges, og ⓘ siger det.
