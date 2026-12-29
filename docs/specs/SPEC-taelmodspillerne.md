# Spec: Tæl modspillerne ud (optælling i hele spil, Spilplan)

29. december 2026. Version 3, rettet efter to uafhængige evalueringer. Frank sagde ja samme dag, og spillet er bygget. Spillene skrives af `tools/optaelling/byg.py`.

## 1. Hvad du får

Et nyt kort i Spilplan: **Tæl modspillerne ud**. Du er spilfører, ser din egen hånd og bordet og følger spillet stik for stik. På et bestemt tidspunkt stopper spillet, og du svarer:

1. **Hvor mange kort havde Vest fra start i hver farve?** (Øst er resten.)
2. **Hvordan spilles den afgørende farve?** Fx "knib Øst for ♣D", "knib Vest" eller "top".

Alle fire længder udfyldes i hånden. Der er ingen automatisk udfyldning og ingen tæller, for regnestykket "13 minus de kendte" er det, der øves.

Teknikken, der øves, er: hold øje med, hvem der ikke bekender, tæl de kendte farver sammen, og brug resten på den sidste farve.

## 2. Sådan ser et spil ud (prøvespil)

4♠ af Syd. Meldinger: Vest 3♥, Nord pas, Øst pas, Syd 3♠, Vest pas, Nord 4♠, alle pas.

| | ♠ | ♥ | ♦ | ♣ |
|---|---|---|---|---|
| Nord (bordet) | D B 5 4 | 4 3 2 | K D B | E B 4 |
| Syd (dig) | E K 10 9 3 | 7 5 | 6 4 2 | K 10 5 |
| Vest (skjult) | 8 6 | E D B 10 9 8 6 | E 7 | 8 3 |
| Øst (skjult) | 7 2 | K | 10 9 8 5 3 | D 9 7 6 2 |

| Stik | Spillet (udspilleren først) | Det kan ses |
|---|---|---|
| 1 | Vest ♥E, ♥2, ♥K, ♥5 | |
| 2 | Vest ♥D, ♥3, ♦3, ♥7 | Øst havde 1 hjerter, så Vest havde 7 |
| 3 | Vest ♥B, ♥4, ♦5, ♠3 | |
| 4 | Syd ♠E, ♠6, ♠4, ♠2 | |
| 5 | Syd ♠K, ♠8, ♠5, ♠7 | 4 trumfer var ude, og de sad 2-2 |
| 6 | Syd ♦2, ♦E, ♦B, ♦8 | |
| 7 | Vest ♦7, ♦D, ♦9, ♦4 | |
| 8 | Bordet ♦K, ♦10, ♦6, ♥6 | Vest havde 2 ruder |

**Stop efter stik 8.** Vest havde 2 spar, 7 hjerter og 2 ruder, altså **2 klør**. Øst havde 5.

**Facit:** ♣D sidder hos Øst i 5 ud af 7 tilfælde (71 %). Bordet er inde og har ♠D B ♣E B 4. Der knibes mod Øst: ♣E tages først, og ♣4 spilles mod Syds 10. Knibning den anden vej holder kun i 29 %. Uden optælling og meldinger ligner det 50-50.

**Regnet efter** (endplay og egen søgning, der ikke ser de skjulte kort):

- Alle 32 kort er lovlige, og intet modspilskort forærer et stik væk.
- Ved stoppet er der ingen bedre spillemåde end 15 af 21 (71 %). Søgningen har prøvet alle fortsættelser.
- Før stik 8 er den bedste spillemåde 22 af 28, og ♦K, som spillet bruger, når netop den.
- Før stik 7 og 8 findes der ingen linje, der altid vinder.
- **Ikke regnet efter:** om der i stik 1-7 findes en linje med bedre chance end manuskriptets. Det kræver en længere beregning. Findes der en, udskiftes spillet (krav 6).

I dette spil giver meldingen alene samme svar ("Vest er lang i hjerter, så knib Øst"). Det er derfor et af de få spil med markant melding (krav 4) og ikke et af de neutrale.

## 3. Indhold

12 spil, fire på hvert niveau.

| Niveau | Undervejs | Ved stoppet |
|---|---|---|
| 1 | I stik 1: "Hvor mange kort mangler I i hver farve?" Senere et par pauser: "Hvor mange ♥ havde Vest?" Svaret kan være "kan ikke vides endnu" | Vests længde i den afgørende farve og hvordan den spilles |
| 2 | Ingen pauser | Vests fire længder og hvordan farven spilles |
| 3 | Ingen pauser. Ét valg undervejs: "Hvad spilles nu?" (knib straks, eller spil først en sidefarve) | Vests fire længder og hvordan farven spilles |

- Spillet går ét stik frem pr. tryk på "Næste stik". Kun det aktuelle stik ligger på bordet, og "Sidste stik" kan ses igen, som ved bordet. Ældre stik kan ikke ses før facit.
- Pauserne på niveau 1 kommer også, hvor intet kan siges endnu, så de ikke røber, at der er noget at se.
- I nogle spil ligger stoppet et par stik efter den sidste oplysning.
- Forkert valg på niveau 3: spillet spiller videre efter manuskriptet, og facit viser, hvad man ikke ville have vidst, hvis knibningen var taget med det samme. Spillet tæller ikke som løst.
- "Tjek svar" giver besked, hvis de fire tal ikke giver 13 ("Vest har 13 kort; tallene giver 14"). Beskeden siger ikke, hvilket tal der er forkert.
- "Sidste stik" kan også ses, mens spørgsmålet ved stoppet er åbent.
- Facit viser alle fire hænder, stikkene, hvor hver længde kunne ses, og regnestykket.
- 10 XP første gang et spil løses, når både længder og spillemåde er rigtige. "Prøv igen" starter forfra.

## 4. Krav til et spil

1. Vests længde i den afgørende farve følger **sikkert** af det, der er set, fordi en modspiller ikke har bekendt i nok af de **andre tre** farver (eller i den afgørende). Meldinger og udspil må støtte, men aldrig være eneste grundlag.
2. Spørgsmålet gælder en manglende **dame**. Svarene er "knib Vest", "knib Øst" og "top".
3. Den rigtige spillemåde holder i mindst 60 % af de fordelinger, der passer med det sete, og er mindst 15 procentpoint bedre end den næstbedste. Så er også 3-2 og 4-2 med.
4. I mindst 8 af de 12 spil er meldingerne neutrale (fx 1NT-3NT eller 1♠-2♠-4♠ uden indmeldinger), så de ikke peger på svaret. Markante meldinger bruges både i spil, hvor tommelfingerreglen holder, og hvor den ikke gør, så meldingen ikke i sig selv røber et modeksempel.
5. Mindst 4 af de 12 spil er modeksempler, hvor tommelfingerreglen ud fra melding eller udspil giver forkert svar, fx hvor den, der meldte den lange farve, alligevel har længden i den afgørende farve, eller hvor tallene siger "top".
6. Ingen anden linje i hele spillet har bedre chance (indspil, skvis, trumfning), og manuskriptets spilførerkort forspilder ingen. Det kontrolleres med en søgning, der ikke ser de skjulte kort, ikke kun dobbeltdummy.
7. Modspillerne kaster ikke kort i den afgørende farve før stoppet, medmindre de er tvunget til det, fordi de kun har den farve tilbage. Der kastes kun småkort. Procenten regnes af længderne fra start, og krav 3 skal også holde, hvis den regnes af de kort, der er tilbage.
8. Alle modspilskort er lovlige, og intet forærer et stik væk.
9. To spil har ikke samme forløb, og svarene er blandet, så de ikke kan gættes.

## 5. Det, der ikke gentages

| Findes i dag | Forskellen |
|---|---|
| Pointregnskab | Tæller honnørpoint ud fra meldinger og viste honnører. Her tælles kort, og intet svar kræver point |
| Tæl spilføreren ned (Kortføring i modspil) | Modspillerens side, fire stik, spilførers hånd. Her er du spilfører og følger 8–10 stik |
| 13-sudoku | Ledetrådene gives som sætninger. Her skal du selv opdage dem i kortene |
| Ledige pladser | Længderne står i en tabel. Her finder du dem selv |
| Hele spil | Du spiller kortene, og teknikken er en spilleteknik. Her spiller appen, og du tæller |

## 6. Kildetjek (læst 29. december 2026)

| Påstand | Kilde | Hvad den siger |
|---|---|---|
| Man tæller modspillernes længde i den afgørende farve og bruger udspil, meldinger og spil | [Karen Walker, Counting the hand](https://www.kwbridge.com/counting.htm) | Samme fremgangsmåde; eksemplet er en tovejsknibning mod damen, hvor man kniber mod den hånd, der har flest ukendte kort |
| Sidefarver spilles først for at få mere at vide | [ACBL, Dormer on Discovery](https://acbl.org/?p=2764) | Vælg den linje, der fortæller mest om modspillernes fordeling, før du binder dig |
| Fordelingsmønstre gør optællingen hurtigere; udspil og kast giver oplysninger | [Pavlicek, Counting by Declarer](https://www.rpbridge.net/6a00.htm) | Genkend de 39 mønstre; tænk over, hvad et kort betyder |

Kilderne nævner også optælling af point. Det holdes uden for denne øvelse, fordi Pointregnskab træner det.

## 7. Kritisk gennemgang

| Indvending | Svar |
|---|---|
| Når appen spiller, øver man ikke rækkefølgen (hvilken farve spilles først?) | Delvist rigtigt. Niveau 3 har ét valg om det. At spille hele spillet selv er en større opgave og er ikke med |
| Kun 60-70 %: man kan svare rigtigt og alligevel tabe | Facit viser procenten og siger det. Point gives for det rigtige valg, ikke for udfaldet. I de byggede spil sidder kortet, hvor tallene peger |
| Så kan man efter få spil regne ud, at kortet altid sidder hos den med flest | Ja. Det er også det, optællingen skal føre til. Alternativet, at kortet nogle gange sidder "forkert", kan lægges ind i 1-2 spil uden at ændre point. Vælges ikke i første udgave |
| Procenten forudsætter, at modspillernes spil intet røber om kortet | Derfor krav 7. Et udspil eller et signal kan i virkeligheden flytte chancen; det regnes ikke med, og ⓘ siger det |
| Kan et spil vindes uden at gætte? | I første udgave af prøvespillet kunne det: Øst kunne sættes ind. Krav 6 er skrevet til det |
| Man kan tælle med papir | Det kan man. Ældre stik skjules, men ingen kan hindres i at notere |
| Er 12 spil nok? | Til at lære fremgangsmåden. Spil huskes efter få gange; flere spil kan tilføjes uden kodeændring |
| Modspillet er skrevet på forhånd og kan virke kunstigt | Hvert spil læses igennem, og krav 8 fanger de grove fejl. Det er ikke et bevis for godt modspil |

## 8. Teknisk

- Data i `src/spilplan/content/optaelling.json`: fire hænder, kontrakt, meldinger, kortene stik for stik, stopsteder, svar og forklaring på dansk og engelsk.
- Appen har ikke brug for dobbeltdummy. Et kontrolscript uden for appen tjekker kravene: det optæller fordelingerne, spiller facits linje kort for kort og søger efter bedre linjer. I hvert stik tjekkes, at der ikke findes en linje, der altid vinder, og de sidste 5-6 kort regnes helt igennem. En test regner tallene efter.
- Bord og hænder genbruges fra Hele spil (`Spil.tsx`, stikket og samlingen af stik). Valgfrit felt i `spilplan:v1`, ingen ny skemaversion.
- Adresse `#spilplan/optaelling`. Dansk og engelsk, beskrivende form, ⓘ efter reglerne.

## 9. Sådan testes det

1. Hvert spil består kravene i afsnit 4. Kontrolscriptet tjekker krav 6 og 8, resten testes i `npm test`.
2. Ingen skærm før facit viser en skjult hånd eller en længde.
3. `npm test` er grøn. Skærmbilleder ved 320, 390 og 1280 px mod `docs/DESIGN.md`: ingen vandret rulning, trykflader 44 px, røde ♥ og ♦.
4. Live-tjek på kontraktbridge.dk efter fletning.

## 10. Valg, jeg har taget

1. Du følger spillet i stedet for at spille det. Det var det, forslaget lovede, og det træner selve optællingen.
2. Kun fordeling, ingen point.
3. 12 spil i tre niveauer.
4. Kortet hedder "Tæl modspillerne ud", fordi forsiden allerede har en gruppe, der hedder Optælling.

## Afklaret ved bygningen

- Prøvespillet i afsnit 2 er spil 1. De andre 11 er fundet med skabeloner og frø; hvert er kontrolleret med en søgning uden indsigt i de skjulte kort fra stoppet (ingen bedre linje end facits) og kort for kort med åbne kort (modspillet forærer intet, spilfører spilder intet).
- Krav 6 før stoppet: der er ikke søgt efter en linje, der altid vinder, i de tidlige stik. Alle 12 kontrakter kræver alle de resterende stik, så indspil og tabte stik kan ikke hjælpe.
- Krav 7: modspillerne kaster aldrig i den afgørende farve, også ikke tvunget, før stoppet.
- Markante meldinger: spil 1, 5 og 9 (Vest spærrer). I spil 5 og 9 dobler Nord, så Syd nævner sans først og er spilfører. Spil 5 har Vest 0=1=5=7; en anden fordeling gav ikke 60 %.
- Stoppet ligger et stik efter den sidste oplysning i to spil (2 og 5). Flere passer ikke, fordi spilfører løber tør for topkort i sidefarverne.
- "Hvor mange mangler I?" og pauserne tæller ikke med i pointene. Et forkert valg på niveau 3 gør, at spillet ikke tæller som løst.
- Skærmene viser ingen niveauer (Spilplans regel); niveauet styrer kun, hvad der spørges om.
- Facit viser hænder, stik, hvor hver længde kunne regnes, og procenten. Teksten regnes af data; der er ingen håndskrevet forklaring pr. spil.
- Knapperne hedder "Knibning mod Vest", "Knibning mod Øst", "Knibning straks" og "Top farven" (husets ord).
