# Dagens spil

Godkendt af Frank 23. december 2026. Bygget på grenen `dagens-spil`.

## Hvad det er

Ét 3NT-spil pr. dag, det samme for alle, uden login. Kortet "Dagens spil" står øverst på forsiden (kontraktbridge.dk) på mini-øvelsens plads og viser Nords og Syds hænder og udspillet. Spillet spilles på `#spilplan/dagens`: brugeren spiller Nord og Syd, DDS modspiller, og facit er det samme som i "Spil spillet selv" (hvad kortene kostede, alle fire hænder). Ingen XP. Dagens første resultat gemmes i det valgfrie felt `dagens` i `spilplan:v1`.

## Læringsmål og bevægelse (24. december 2026)

- Kortet "Dagens læringsmål" står over bordet. Før spillet er målene spørgsmål, der kun bygger på Nords og Syds hænder og udspillet (`src/spilplan/dagens/laering.ts`): sikre stik altid; hold-up, lang farve og knibning, når hænderne lægger op til det. Når spillet er spillet, står de sikre stik pr. farve og de knibbare honnørers plads.
- Det valgte kort flyver fra hånden til feltet (`src/ui/flyvKort.ts`), også i "Spil spillet selv". Modpartens kort kommer lige efter. Kun med tilladelse til bevægelse; spillet venter ikke.

## Hånden som kort (24. december 2026, Franks ønske)

Nords og Syds hænder vises som store kort, der overlapper (rang og farve i hjørnet, ♠ ♥ ♦ ♣), i stedet for de fire linjer i docs/DESIGN.md, "Hænder og bord". Kun Dagens spil. Kortene ligner rigtige spillekort (25. december 2026): talkort har det rigtige antal symboler, og knægt, dame og konge er tegnet i 1920-stil (art deco i profil, egne tegninger i `src/spilplan/ui/Billedkort.tsx`; Franks valg mellem tre forslag 26. december 2026); bogstaverne er de danske E, K, D og B. En hånd står på højst to rækker, 7 + 6 (26. december 2026, Franks ønske); på de smalleste skærme er trykfladen derfor smallere end 44 px (ca. 35 px ved 320 px, 68 px høj). Kort, der ikke kan spilles nu, er dæmpede, og de lovlige har en markeret kant.

## Spillene

- `tools/spilplan/dagens.py` skriver `public/dagens.json` (400 spil fra 23. december 2026), som både appen og forsiden læser. Filen rettes aldrig i hånden. `--tjek` genregner de første 20. Løber listen tør, begynder den forfra (først i januar 2028).
- Syd 15–17 hp, jævn; 25–27 hp sammen; ingen 4-farve i major på bordet; højst 8 topstik.
- Udspillet er entydigt efter sitets profil Standard: én længste farve; toppen af tre i træk (eller brudt), ellers 4. højeste. Hænder med to honnører i træk eller indre sekvens er sorteret fra, fordi aftalerne er forskellige.
- 9 stik kan vindes dobbeltdummy på mindst 70 % af 40 omblandede modhænder.
- En spilfører uden kig i modhænderne (vælger efter snittet over 20 gættede fordelinger) får 9 stik mod dobbeltdummy-modspil på netop dette spil.

## Forbehold

- Modspillet ser alle kort.
- Facit forklarer stik, ikke en skreven plan.
- Hænderne kan læses i datafilen; der er ingen rangliste.
- Datoen er dansk tid.

## Kilder (læst 23. december 2026)

[Opening lead](https://en.wikipedia.org/wiki/Opening_lead), [Belk, Opening Leads](https://pi.math.cornell.edu/~belk/Leads.htm).
