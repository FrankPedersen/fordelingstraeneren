# Generatoren til Spilplan

SPEC-spilplan.md, trin 1. Alle kommandoer køres fra repoets rod (`C:\Users\frank\Kontraktbridge\Fordelingstræneren`) i PowerShell. Generatoren bruger samme Python og venv som Find udspillet (`tools/udspil/.venv` med endplay 0.5.12; første gang: `tools/udspil/README.md`).

## Kørslen

Kørslen laver 300 opgaver i 3NT og 300 i 4M (4♥ og 4♠) og regner dobbeltdummy for hver. Den skriver fremdriften og den forventede tid, og den kan afbrydes med Ctrl+C og startes igen: den fortsætter, hvor den slap.

```powershell
tools\udspil\.venv\Scripts\python tools\spilplan\generer.py --alle
```

Én kontrakttype ad gangen: `--kontrakt 3NT` eller `--kontrakt 4M`. Rettes regnskabsreglen, regnes de gemte hænder igen med `--genregn` (ingen nye hænder og ingen DDS), og derefter kører `spilplan-facit.ts`. Prøvekørslen (2 opgaver pr. kontrakttype, 8 s) tog under et minut i alt med kontrollen, og den fulde kørsel ventes at tage 15–30 minutter.

Bagefter kontrollen (DDS-tabellen mod generatorens tal i 5 % af opgaverne og bogens spil, ca. 10 minutter):

```powershell
tools\udspil\.venv\Scripts\python tools\spilplan\kontrol.py
```

Den slutter med `0 afvigelser`, og så skal accepttestene være grønne: `npx vitest run src/spilplan`.

En prøvekørsel i en anden mappe: `generer.py --alle --antal 2 --ud C:\temp\spilplan-proeve` og `kontrol.py --raa C:\temp\spilplan-proeve\raa`. Testene kan køres mod den med `$env:SPILPLAN_PROEVE = "C:/temp/spilplan-proeve"; $env:SPILPLAN_ANTAL = "2"`; kravet om Nord som trumfhånd i en fjerdedel af 4M-opgaverne kan ikke opfyldes med 2 opgaver.

## Kildernes chancer (trin 2): spilplan-facit.ts

`scripts/spilplan-facit.ts` regner hver farvekombination i datasættet (2403, bogens spil med) én gang med Farvebehandlings spiltræ og løser og skriver `src/spilplan/content/farver.json` (SPEC-spilplan.md, trin 2). Filen rettes aldrig i hånden. Scriptet er Node (TypeScript direkte, som `scripts/solve.ts`), ikke Python.

**Kørslen** tager ca. 8 timer (5–10) med 8 processer, så den køres bedst om natten: løseren mangler højst 1377 mål med 863 mio. items (grænserne, 2. december 2026), og en proces regner ca. 250–300 µs pr. item, når alle 8 regner. Maskinen (i7-1355U, 32 GB) har 2 ydelseskerner og 8 effektivitetskerner; under fuld belastning regner hver proces ca. 2,8 gange langsommere end alene, så flere processer giver næsten ikke mere fart, men mere hukommelse. Hver proces får sit eget vindue:

```powershell
cd C:\Users\frank\Kontraktbridge\Fordelingstræneren
0..7 | ForEach-Object { Start-Process powershell -ArgumentList '-NoExit', '-Command', "cd C:\Users\frank\Kontraktbridge\Fordelingstræneren; node scripts/spilplan-facit.ts --shard $_/8" }
```

Hvert vindue regner først grænserne: G kontrolleret mod spiltræet og dobbeltdummy for hvert mål (ca. 20 minutter; målt 2. december 2026 med 8 processer: 18 minutter uden uenigheder). Så skriver det, hvor mange mål løseren højst mangler, og regner dem med de tungeste farver først. Hver linje viser målet, løserens chance, tiden, den forventede tid tilbage og hukommelsen (nu og højst). Den forventede tid er "højst": den falder, når et +1 viser sig ikke at være en kilde, så +2 ikke skal regnes. En proces bruger højst ca. 3 GB (det største træ, 7,6 mio. items, tager 2,5 GB at bygge), så 8 processer bruger højst ca. 24 GB.

Kørslen kan afbrydes med Ctrl+C (eller ved at lukke vinduet) og startes igen med samme kommando. Mellemlageret (`%TEMP%\fordelingstraeneren-spilplan-facit`, én fil pr. farvekombination, eller mappen i `$env:FB_SPILPLAN_CACHE`) skrives efter hvert mål, så højst det mål, der var i gang, regnes igen. Antallet af processer kan ændres mellem to kørsler.

Når alle vinduer har skrevet "færdig", samles filen:

```powershell
node scripts/spilplan-facit.ts --saml
```

Den skriver antallet af mål efter art (umulig, G, dobbeltdummy og løseren). Mangler noget i mellemlageret, stopper den med en liste og skriver ikke filen. Bagefter kører session 2c testene (`npx vitest run src/spilplan` og hele `npm test`).

Stopper en proces med "G = … er uenig med spiltræet", er modellens G og Farvebehandlings spiltræ uenige (accepttest 3), og kørslen fortsættes først, når årsagen er fundet.

**Flere valg** (øverst i scriptet): `--kun-graenser` regner kun grænserne og skriver, hvor meget løseren mangler; `--uden-dobbeltdummy` lader løseren regne alle mål over G; `--kun NØGLE,…` og `--farve NØGLE:B` vælger farvekombinationer; `--ud MAPPE` skriver farver.json i en anden mappe (en prøvekørsel). Testene kan køres mod en prøve med `$env:SPILPLAN_FARVER = "<mappe>/farver.json"`; så tjekker accepttest 5 kun de opgaver, hvis fire farver står i prøven. Vitest køres fra PowerShell (fra Git Bash fejler den her med "Cannot read properties of undefined (reading 'config')").

## Hvad generatoren gør

- **Opgaverne:** `mulberry32` med kontrakttypens seed i `opsaetning.json` giver en række seeds, og `deal(seed)` giver de fire hænder. Nords og Syds hænder skal opfylde kravene i `regnskab.py` (3NT: ingen 8-korts majorfit, 24–28 hp, ingen singleton eller renonce, 6–9 sikre stik; 4M: 8+ korts fit i ♥ eller ♠, 22–28 hp, trumfhånden har 3–6 tabere). En hånd med underskud 1 og mindst én kilde (opgave 3) tages altid, en anden kun, mens der er færre end 150 af dem. Så har hver kontrakttype 300 opgaver, og 150 kan bruges til opgave 3.
- **Kilderne** er kun et filter: en farve giver et stik mere end regnskabet med dobbeltdummy i mindst 20 % af sidningerne (farven for sig, med sidningernes chance a priori), eller den korte trumfhånd kan trumfe en taber. Facit regnes i trin 2 med Farvebehandlings løser.
- **Dobbeltdummy:** Syds stik som spilfører med Vest i udspil, i den faktiske fordeling og i 50 fordelinger af Øst–Vests 26 kort (seeds fra opgavens seed). Tallene bruges kun i facit.
- **Bogens spil** 1, 2 og 5 står fast i `opsaetning.json` (`faste`) med bogens fire hænder; seedet bruges kun til fordelingerne.

## Filerne

- `opsaetning.json`: antallene, kontrakttypernes seeds og bogens spil.
- `farve.py`: én farve for sig: sikre stik (definition 1), garanterede stik G (definition 2) og dobbeltdummy pr. sidning.
- `regnskab.py`: regnskabet for Nords og Syds hænder, kilderne (filtret) og kravene.
- `dobbeltdummy.py`: Syds stik med DDS (`solve_all_boards`).
- `generer.py`: opgaverne og dobbeltdummy. Skriver rådata i `raa/<type>.json` (med regnskabet, kilderne og fordelingernes seeds) og appens data i `src/spilplan/content/<type>.json` (hænderne som PBN, seeds og dobbeltdummy-tallene; ingen facit).
- `kontrol.py`: dobbeltdummy for hver tyvende opgave og bogens spil igen med DDS-tabellen (`calc_dd_table`); skriver `raa/kontrol.json`.
- Fra `tools/udspil/` bruges `rng.py`, `dealer.py` og `dds.py` (porte af appens `rng.ts` og `deal`); de ændres ikke.

Accepttestene står i `src/spilplan/data/` (trin 1) og `src/spilplan/model/` (trin 2); `data/hjaelp.ts` kontrollerer kravene med egen TS-kode.

## Hvem har travlt? (travlt.py)

`tools/spilplan/travlt.py` bygger de 24 spil til "Hvem har travlt?" (docs/specs/SPEC-hvem-har-travlt.md) af skabelonerne i filen, prøver hver plan mod 1.000 fordelinger, der passer til udspillet og de viste stik (modspillet med DDS, `endplay`), og skriver `src/spilplan/content/travlt.json`, som aldrig rettes i hånden. Kørslen tager ca. 10 minutter med 4 kerner; `--tjek` genregner og sammenligner med filen.

`tools/spilplan/travlt_farve.py` gør det samme for de 15 spil i farvekontrakt (docs/specs/SPEC-hold-1-og-dyk.md og SPEC-chancer-og-tempo-i-farve.md) og skriver `src/spilplan/content/travlt-farve.json`: `PYTHONPATH=tools/spilplan python tools/spilplan/travlt_farve.py --skriv h7`. Et spil om hold-up tager et par minutter et om den farlige hånd 10-20 minutter og et om tempo eller rækkefølge af chancer under to minutter; giv et id pr. kørsel, og kør fire ad gangen.
