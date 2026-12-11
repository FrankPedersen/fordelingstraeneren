# Håndevaluering v2, G2: makkers styrke ud fra meldingerne

Status: udkast til Franks gennemgang (11. december 2026). G1 er udgivet (PR 4). Intet er bygget.

## Hvad opgaven er

Man ser sin egen hånd (som åbner) og en kort meldingsrække, fx 1♥ – 3♥, og vælger pas, udgang eller slem. Makkers hånd ses ikke. Facit er ikke ét resultat, men en frekvens: i hvor mange af de fordelinger, der passer til makkers meldinger, holder udgangen (og slem). Samme måde som G1 (50 Øst–Vest-fordelinger pr. par), men nu også med mange mulige makkerhænder.

## Rækkerne i v2 (forslag)

Kun naturlige standardrækker, ingen konventioner og ikke Mine konventioner:

1. 1♥/1♠ – 2♥/2♠ (enkelt hævning, 6–9 hp, 3+ trumf)
2. 1♥/1♠ – 3♥/3♠ (limit-hævning, 10–12 hp, 4+ trumf)
3. 1NT – 2NT (invit, 8–9 hp, jævn)

Grænserne skal tjekkes mod eksterne kilder, før der bygges (Franks regel). Søgningen 11. dec. pegede på bl.a. SAYC-oversigten (asivura.github.io/bridge-docs/sayc), Marstons 2/1-noter (danluu.com/bridge/marston-2-over-1/) og Bridge Club Bidding (olli.gmu.edu). Jeg har endnu ikke læst dem igennem, så ovenstående tal er mit udgangspunkt og ikke verificeret. Systemfilen `src/system/dk-2over1.json` har kun åbninger, indmeldinger og DONT, ikke svar, så svarintervallerne er nye data.

## Fremgangsmåde

1. Opgaven trækkes fra en pulje, som et Python-script bygger (som `byg_dd_pulje.py`): åbnerhånden efter åbningsreglerne i systemfilen, makkerhånden efter rækkens grænser, begge hænder med fordelingskrav (fx 3+/4+ trumf).
2. Facit pr. opgave: for hver åbnerhånd trækkes N makkerhænder (forslag 40) og for hver 20 Øst–Vest-fordelinger, og dobbeltdummy giver stikkene. Facit er andelen, hvor udgang holder, og andelen, hvor slem holder.
3. Opgaven vises med makkers vist interval; facit viser frekvensen og de grænser, åbneren tæller med (P-sum for intervallets midte og ender).
4. Puljen er et genereret datasæt, der aldrig rettes i hånden, og kontrolleres som G1 med en anden DDS-indgang.

## Valg, der er Franks

- Rækkerne: de tre ovenfor, eller flere (fx 1M – 2NT, 1M – 2♥ efter 2-over-1)?
- Grænserne for rækkerne efter kildetjekket (jeg lægger tabellen frem, før noget bygges).
- Antal makkerhænder pr. opgave (40 giver en frekvens med ca. ±7 procentpoint usikkerhed; flere er dyrere).
- Om opgaven kun gælder normal model (som opgave 4 og 8 i G1) og P-modellen forbliver uændret.

## Accepttest (skal være røde, før der bygges)

1. Pulje: hver åbnerhånd opfylder åbningens regler i systemfilen; hver makkerhånd opfylder rækkens grænser.
2. Kontrol: hver sjette opgave regnes igen med anden DDS-indgang, 0 afvigelser.
3. Facit: frekvenserne passer med puljens tal; svaret er det, der holder i mindst halvdelen.
4. P-modellens opgaver og hash er uændret.
5. Sprog og bydeform i hele suiten; layout ved 320, 390 og 1280 px.
