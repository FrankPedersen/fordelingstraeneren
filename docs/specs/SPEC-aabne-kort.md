# SPEC – Åbne kort (under Avancerede teknikker)

Franks valg 30. december 2026: byg oven på Avancerede teknikker, ingen markeringer, Åbne kort først. Modspil over flere stik bygges ikke her.

## Sådan virker det

- 12 slutstillinger (t23–t34) på 6–7 kort i kortet "Avancerede teknikker" under overskriften Åbne kort. Alle fire hænder er åbne, og brugeren spiller alle Nords og Syds kort. Modspillet er fast: det laveste af de bedste kort (ved lige rang spar, hjerter, ruder, klør).
- Kravet står øverst. Efter hvert kort står der "holder" eller "koster N stik" (mod DDS).
- Et kort, der koster: **Fortryd** eller **Spil videre**. Efter Spil videre siges det, at kravet ikke længere kan nås, og næste kort bedømmes mod det nye maksimum. Ved det andet kort, der koster, stopper forsøget og viser vendepunktet.
- 10 XP kun, når **første** forsøg går igennem uden et kort, der koster, og uden Fortryd. Senere forsøg uden fejl markerer stillingen som løst uden XP. Forsøget tælles fra det første spillede kort.
- Teknikkens navn og forklaringen vises til sidst og kun, når stillingen er spillet til ende.
- "Spil stillingen færdig" i de 22 eksisterende stillinger har samme dom og Fortryd, men ingen XP og intet stop.

## Data

`src/spilplan/content/aabne.json` er skrevet i hånden. `teknikker/aabne.test.ts` kontrollerer mod DDS, at kravet er det højst mulige, og at hver bedste spillelinje har mindst to afgørende kort: kun én gruppe ligeværdige kort holder, og tommelfingerreglen (lavt i 2. hånd, højt i 3., stik billigt i 4., ellers en top) giver den ikke. `spilplan:v1` får det valgfrie felt `forsoegt`; løste stillinger står i `teknikker` som hidtil.
