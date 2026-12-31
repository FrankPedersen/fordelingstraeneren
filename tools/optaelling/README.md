# Tæl modspillerne ud: kontrolscriptet

`python3 byg.py --skriv` skriver `src/spilplan/content/optaelling.json`, som aldrig rettes i hånden. Uden valg tjekkes, at filen er den, scriptet skriver. Kræver `endplay` (se `tools/spilplan/requirements.txt`).

- `skabeloner.py`: Nords og Syds kort, modspillets første stik og den rækkefølge, spilfører tager sine topkort i. Vests og Østs kort trækkes med et frø.
- `motor.py`: spillet kort for kort (modspillet følger lavt og kaster aldrig i den afgørende farve).
- `meldinger.py`: meldekravene fra `src/system/dk-2over1.json`.
- `loeser.py`: søgning uden indsigt i de skjulte kort: hvor mange fordelinger kan højst vindes fra stoppet.

Kontrol (hver gang filen ændres):

- `python3 byg.py --eksakt` (ca. 7 minutter): fra stoppet findes der ingen bedre linje end facits, og facits spillemåde (honnøren først, derefter lille mod saksen) når samme antal.
- `python3 byg.py --dds`: kort for kort med åbne kort forærer modspillet intet, og spilfører spilder intet.

Før stoppet er der ikke søgt efter en linje, der altid vinder. Alle 12 kontrakter kræver alle de resterende stik, så indspil og tabte stik kan ikke hjælpe.
