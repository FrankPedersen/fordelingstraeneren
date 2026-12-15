# Håndevaluering: 20-reglen (udkast til Franks gennemgang)

15. december 2026. Intet er bygget. Opgave 5 i Franks liste, lav prioritet.

## Reglen og hvad kilderne siger (tjekket 15. dec.)

**Reglen:** læg hp sammen med længden af de to længste farver. Er summen mindst 20, kan man åbne i 1. eller 2. hånd. Ved lighed for længste eller næstlængste farve må man vælge frem for den ene. Kilder: [ACBL, Rule of 20](https://www.acbl.org/rule-of-20/), [Larry Cohen på BBO News](https://news.bridgebase.com/?p=16234) og [bridgehands.com](https://bridgehands.com/R/Rule_of_20.htm). Ækvivalent tabel (bridgehands): 9 hp med 11 kort i de to farver, 10 med 10, 11 med 9, 12 med 8.

**Forbehold, de to første kilder er enige om:**
- Det er en tommelfingerregel, ikke en lov. Cohen kalder den "general advice", mest nyttig for nyere spillere.
- Honnører i de lange farver tæller mere end i sidefarverne (bridgehands). Singleton konge og doubleton dame/knægt er værd mindre; AJ10 og AQ10 er værd mere. Gode mellemkort (10 og 9) tæller med.
- Man kan være dristigere, når man ikke er i zonen, og må gerne pas på en tynd 5-4-hånd med et akavet genmeld (Cohens eksempel: en 11-hånd med 5-4).
- Kilderne nævner ikke 3. og 4. hånd. **Det har jeg ikke kunnet bekræfte.** Georgia Techs side "Rule of 22" er en anden regel (hp + de to længste farver + quick tricks ≥ 22), ikke en 3. hånds-variant af 20-reglen. Jeg har ikke læst en kilde til Rule of 15 (4. hånd) eller til, at 3. hånd skærpes.

## Forslag

**Afgrænsning:** kun 1. og 2. hånd, ingen 3./4. hånd, ingen quick tricks. Det er det, der er kildetjekket.

**Ny opgave 11 "Skal du åbne?"** (kun den normale model, som opgave 10, så P-modellens opgaver og hash er uændret):
1. Brugeren ser sin egen hånd (13 kort) og en plads ("1. hånd" eller "2. hånd", ikke i zonen vises ikke, se spørgsmål 3). Svar: **Åbn** eller **Pas**.
2. Reglen er facit: hp + to længste farver ≥ 20 giver Åbn. Facit viser regnestykket ("11 hp + 5 + 4 = 20: åbn"), og når hånden ligger på 19, 20 eller 21, en linje om kvalitet ("honnørerne sidder i de lange farver" eller "singleton konge tæller mindre").
3. Hænder tæt på grænsen (summen 18–22) trækkes oftest, ligesom opgave 4 ligger tæt ved en grænse. Hp-grænsen 12 og 20-reglen er uenige i en del hænder (fx 11 hp med 5-4: 20, åbn; 13 hp 4-3-3-3: 19, pas), og de uenige par vises som en egen del af udvalget, så man ser, hvad reglen ændrer. De hænder, hvor reglen kun giver 20 på grund af sidefarver, undgås.
4. Hånden regnes med kortgiveren (seedbar) og BigInt-tællere som resten; intet tal tastes ind. Ingen ny pulje.
5. Niveau: opgaven kommer på niveau 2 (ved siden af 2 og 3), da den bruger hp og længder og ingen fit. Dansk og engelsk tekst, ⓘ som emne i Håndevaluerings eksisterende ⓘ, bydeformstest og sprogtjek.

**Arbejdsgang:** spec i roden, tag `v-foer-20-reglen`, gren `haandevaluering-20-reglen`, accepttest først (røde), derefter generator, facit og skærm, PR. Du godkender før fletning. Sonnet, medium.

## Spørgsmål til dig (anbefaling først)

1. **Kun 1.–2. hånd, eller også 3./4.?** Anbefaling: kun 1.–2., fordi 3./4. ikke er kildetjekket.
2. **Må jeg tjekke reglen mod Franks egne data?** Anbefaling: ja, hvis `bridge-model` har åbningshænder med dobbeltdummy; ellers står kilderne alene, og facit siger "tommelfingerregel". Ingen ny pipeline bygges til det.
3. **Skal 'zonen' med** (dristigere, når man ikke er i zonen)? Anbefaling: nej i første version, kun en sætning i facit.
4. **Niveau 2** som foreslået, eller en ny opgave på niveau 1?

## Accepttest (røde først)

1. Summen regnes rigtigt for 1000 seedede hænder, også ved lige lange farver (den højeste sum tæller).
2. Facit er Åbn ved ≥ 20 og Pas ved ≤ 19, og samme seed giver samme opgave.
3. Mindst en tredjedel af opgaverne har summen 18–22, og de uenige par (12 hp-regel mod 20-regel) forekommer.
4. Opgaven trækkes aldrig med P-modellen, og P-modellens hash og eksisterende tests er uændrede.
5. Dansk og engelsk tekst, bydeformstest, sprogtjek og ⓘ-reglen er grønne.
6. Layout ved 320, 390 og 1280 px (tjek-bred-layout findes ikke i cloud, så det måles med Chrome eller tages til Franks tjek).

## Bygget (15. december 2026)

Franks svar: som anbefalet på alle fire spørgsmål (kun 1.–2. hånd, kun datatjek uden ny pipeline, zonen kun som sætning i facit, niveau 2). Der findes intet åbningsdatasæt i repoet, så reglen står på kilderne alene. Udvalget blev halvdelen sum 18–22, en fjerdedel uenige hænder og en fjerdedel tilfældige. Rettede testhjælpere (kun én linje for opgave 11): `steder.tsx`, `ui/i18n.test.tsx`, `ui/modelvalg.test.tsx` og `training/training.test.ts` (to steder). Layout ved 320, 390 og 1280 px er ikke målt.
