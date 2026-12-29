# SPEC: Udspil mod slem og øvelser i blokader

Frank sagde ja den 24. december 2026. Den fulde udgave med prøveregningen står i
[Claude Docs](https://claude.ai/artifact/EvDrEjZjSY2a1MSUz4DrBe). Blokaderne bygges først.

## Del 2: Indgange og blokader (bygget)

- Kort på Spilplans forside og skærmen `#spilplan/blokade`: tolv faste 3NT-spil, tre pr. type: de høje kort fra den korte
  hånd først (`k`), overtagelse af egen honnør (`o`), afblokering ved at kaste et højt kort (`a`) og udspillet vundet i den
  rigtige hånd (`v`).
- Spørgsmålet er altid "Hvordan spilles de første stik?" med tre muligheder. Facit forklarer hvorfor og viser, hvor tit
  det valgte og det rigtige valg holdt kontrakten. Bagefter kan spillet spilles selv med skjulte modhænder.
- 10 XP første gang pr. spil; løste spil står i det valgfrie felt `blokade` i `spilplan:v1` (ingen ny skemaversion).
- Spillene står i `src/spilplan/content/blokade.json`. `tal` og `fordeling` skrives af
  `PYTHONPATH=tools/spilplan python tools/spilplan/blokade_kontrol.py --skriv --antal 40` og rettes ikke i hånden.
  Hver plan er kortene, Nord og Syd lægger; resten regnes med åbne kort. Kravet: den rigtige plan holder mindst 75 % af
  fordelingerne, hver forkert højst 75 % og går ned mindst dobbelt så ofte.
- Kilder læst til reglerne: se Claude Docs-udgaven. Alle tekster er egne.

## Del 1: Udspil mod slem (bygget)

- To nye situationer i "Find udspillet": S9 lilleslem uden sidefarve (1♥–2NT–4NT–svar–6♥) og S10 lilleslem med sidefarve
  (1♠–2♥–2♠–3♠–4NT–svar–6♠). Syd og Nord har tilsammen mindst tre af de fire esser, fordi parret ellers var standset.
  Svaret på esspørgsmålet (5♣) indskrænker ikke fordelingerne yderligere.
- Facit er chancen for at sætte, regnet på 400 fordelinger. Udspil inden for 2 procentpoint af det bedste er alle rigtige,
  og en opgave bruges kun, hvis mindst én farve er 5 procentpoint dårligere. Niveau 1–2 kræver desuden 5 procentpoint
  foran den næstbedste (niveau 1 har kun S1, S5 og S7). Niveau 3 har også de tætte slemopgaver.
- Fordi parret har mindst tre esser, er kun ca. hver fjerde til tredje hånd brugbar. Der regnes derfor 200 (S9) og 135 (S10)
  opgaver.
- 6NT er ikke med: i prøven var kun 6 af 24 hænder brugbare, og ingen havde et klart bedste udspil. Storeslem er ikke med.
- Kompendiet over modspilsaftaler omskrives med sidetal (s. 22 og 23) og lægges aldrig i repoet. Er det uenigt med
  dobbeltdummy, afgør dobbeltdummy, og forklaringen siger det. Vejledningen nævner forbeholdet om dobbeltdummy.
- Data for de otte eksisterende situationer er uændrede. En variant med kontrolmeldinger kan komme senere.

## Tilføjelse: dyk og farvekontrakt (29. december 2026)

Seks spil mere, 18 i alt: dyk (d01–d04, hvor d04 er et modeksempel) og udspillet vundet i den rigtige hånd i farvekontrakt (v04, v05). Se [SPEC-hold-1-og-dyk.md](SPEC-hold-1-og-dyk.md).

## Tilføjelse: sikkerhedsspil (29. december 2026)

Tre spil mere (s01–s03), 21 i alt, med et eget krav til forskellen mellem svarene. Se [SPEC-hold-2-spil.md](SPEC-hold-2-spil.md).
