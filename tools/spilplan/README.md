# Generatoren til Spilplan

SPEC-spilplan.md, trin 1. Alle kommandoer køres fra repoets rod (`C:\Users\frank\Kontraktbridge\Fordelingstræneren`) i PowerShell. Generatoren bruger samme Python og venv som Find udspillet (`tools/udspil/.venv` med endplay 0.5.12; første gang: `tools/udspil/README.md`).

## Kørslen

Kørslen laver 300 opgaver i 3NT og 300 i 4M (4♥ og 4♠) og regner dobbeltdummy for hver. Den skriver fremdriften og den forventede tid, og den kan afbrydes med Ctrl+C og startes igen: den fortsætter, hvor den slap.

```powershell
tools\udspil\.venv\Scripts\python tools\spilplan\generer.py --alle
```

Én kontrakttype ad gangen: `--kontrakt 3NT` eller `--kontrakt 4M`. Prøvekørslen (2 opgaver pr. kontrakttype, 8 s) tog under et minut i alt med kontrollen, og den fulde kørsel ventes at tage 15–30 minutter.

Bagefter kontrollen (DDS-tabellen mod generatorens tal i 5 % af opgaverne og bogens spil, ca. 10 minutter):

```powershell
tools\udspil\.venv\Scripts\python tools\spilplan\kontrol.py
```

Den slutter med `0 afvigelser`, og så skal accepttestene være grønne: `npx vitest run src/spilplan`.

En prøvekørsel i en anden mappe: `generer.py --alle --antal 2 --ud C:\temp\spilplan-proeve` og `kontrol.py --raa C:\temp\spilplan-proeve\raa`. Testene kan køres mod den med `$env:SPILPLAN_PROEVE = "C:/temp/spilplan-proeve"; $env:SPILPLAN_ANTAL = "2"`; kravet om Nord som trumfhånd i en fjerdedel af 4M-opgaverne kan ikke opfyldes med 2 opgaver.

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

Accepttestene står i `src/spilplan/data/`; `hjaelp.ts` kontrollerer kravene med egen TS-kode.
