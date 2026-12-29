# Spec: taber på taber, omvendt trumfning og sikkerhedsspil i Spilplan

29. december 2026. Godkendt af Frank samme dag ("Ja tak"). Bygget efter samme metode som [SPEC-hold-1-og-dyk.md](SPEC-hold-1-og-dyk.md).

## 1. Hvad du får

**Ni nye spil i to øvelser, der allerede findes**, og tre udskiftede. Der kommer ingen ny side.

| Øvelse | Nyt indhold | Nye spil | Spil i alt |
|---|---|---|---|
| Træk trumf eller vent? | Taber på taber (3) og omvendt trumfning (3) | 6 | 30 |
| Indgange og blokader | Sikkerhedsspil (3) | 3 | 21 |

Ikke med: rækkefølge af chancer, tempo, trumfkup og Morton's Fork. Optælling i et helt spil får sin egen spec.

## 2. Spillene

Tallene er, hvor tit kontrakten holdt i tilfældige fordelinger af modpartens kort med bedste modspil. De er regnet med et andet seed end det, spillene blev fundet med.

### 2.1 Taber på taber (400 fordelinger)

Vest tager to stik og spiller en tredje runde. Øst har kun to kort i farven, og det står over spørgsmålet.

| Id | Kontrakt | Nord | Syd | Udspil | Taber kastes | Trumfes på bordet |
|---|---|---|---|---|---|---|
| t05 | 4♠ | ♠963 ♥74 ♦52 ♣EK7643 | ♠EKDB85 ♥E83 ♦864 ♣5 | ♦K | **94 %** | 47 % |
| t06 | 4♥ | ♠42 ♥954 ♦E97643 ♣63 | ♠863 ♥EKDB87 ♦K5 ♣E7 | ♠K | **91 %** | 59 % |
| t07, modeksempel | 4♠ | ♠DB10 ♥42 ♦63 ♣ED8743 | ♠K98765 ♥863 ♦E7 ♣K5 | ♥K | 0 % | **95 %** |

### 2.2 Omvendt trumfning (200 fordelinger)

| Id | Kontrakt | Nord | Syd | Udspil | Tre trumfninger på hånden | Fristelsen |
|---|---|---|---|---|---|---|
| o04 | 4♥ | ♠E9743 ♥KDB ♦K2 ♣532 | ♠6 ♥E10987 ♦ED3 ♣8764 | ♥2 | **84 %** | Trumf trækkes: 29 % |
| o05 | 4♠ | ♠EKD ♥532 ♦D2 ♣E9432 | ♠B10987 ♥8764 ♦EK3 ♣6 | ♣K | **88 %** | Trumfning på bordet: 57 % |
| o06 | 4♥ | ♠10432 ♥KDB ♦E543 ♣E2 | ♠8765 ♥E10987 ♦6 ♣KD3 | ♦K | **95 %** | Trumf trækkes: 22 % |
| o07 | 4♠ | ♠DB10 ♥E5432 ♦432 ♣K2 | ♠EK975 ♥6 ♦8765 ♣ED3 | ♥K | **91 %** | Trumfning på bordet: 57 % |
| o08 | 4♠ | ♠KDB ♥532 ♦E9432 ♣K2 | ♠E10987 ♥8764 ♦6 ♣ED3 | ♠2 | **83 %** | Trumf trækkes: 25 % |
| o09 | 4♥ | ♠532 ♥EDB ♦E2 ♣E9432 | ♠8764 ♥K10987 ♦KD3 ♣6 | ♣K | **91 %** | Trumfning på bordet: 61 % |

**De tre gamle spil (o01–o03) er taget ud.** Svaret "Trumf tabere på bordet først" var næsten lige så godt som facit (51-52 mod 53-54 af 60), så et fornuftigt svar blev kaldt forkert. De nye har egne id'er og tæller som uløste.

### 2.3 Sikkerhedsspil (1.000 fordelinger)

| Id | Kontrakt | Nord | Syd | Udspil | Rigtigt | Forkert | Forkert |
|---|---|---|---|---|---|---|---|
| s01 | 3NT | ♠K52 ♥K74 ♦E853 ♣B32 | ♠E73 ♥E52 ♦64 ♣EK954 | ♠D | ♣E, så lavt mod ♣B: **96 %** | ♣E og ♣K: 78 % | ♣E, så lavt fra begge hænder: 76 % |
| s02 | 6NT | ♠EK5 ♥K74 ♦DB9 ♣E853 | ♠D62 ♥ED3 ♦E8743 ♣K4 | ♠B | Lavt mod ♦D B to gange: **90 %** | ♦E først: 77 % | ♦D fra bordet: 71 % |
| s03 | 3NT | ♠E85 ♥K74 ♦B432 ♣K52 | ♠K64 ♥E52 ♦EK95 ♣E73 | ♣D | ♦E, så lavt mod ♦B: **100 %** | ♦E og ♦K: 91 % | ♦E, så lavt fra begge hænder: 83 % |

**Kravet er et andet her.** Et sikkerhedsspil koster kun noget, når kortene sidder skævt, så de forkerte svar holder også tit. Den rigtige plan skal holde mindst 75 %, være mindst 8 procentpoint bedre end hver af de andre, og de skal gå ned mindst dobbelt så ofte. Facit viser derfor tallene for alle tre planer, også når svaret er rigtigt.

## 3. Kritisk gennemgang

| Indvending | Svar |
|---|---|
| Den forkerte plan i s03 holder i 91 %. Er det en fejl at vælge den? | Ja, for den rigtige koster intet og holder altid. Men det er det spil, der har den mindste forskel. |
| s02 bestod ikke første gang. | Rigtigt. Med 200 fordelinger manglede ét spil (26 tab mod 51, kravet er 52). I stedet for at prøve nye seeds er alle tre regnet én gang på 1.000 nye fordelinger, og det er de tal, der gælder: 101 tab mod 229 og 290. |
| I taber på taber er Østs længde oplyst. | Uden den oplysning skifter modparten farve, og der bliver intet klart svar. Ved bordet ses det på Østs høj-lav og af, at Vest spiller en tredje runde. |
| Kan svaret gættes ud fra slagsen? | Derfor er t07 et modeksempel, hvor bordets trumfer er høje nok til at trumfe. Omvendt trumfning og sikkerhedsspil har intet modeksempel, men tre svarmuligheder eller syv svar. |
| Sikkerhedsspil hører ikke under "Indgange og blokader". | Titlen passer mindre godt på dem. Tre spil er for lidt til en egen øvelse, så introduktionen nævner nu skæve sidninger. |
| Resten af spillet regnes med åbne kort. | Samme metode og forbehold som de øvrige spil. |

## 4. Kontrol af forklaringerne

- **Taber på taber** (300 fordelinger pr. spil): i t05 og t06 går trumfningen altid ned, når Øst har fire trumfer, og sjældent, når Vest har de fleste. t07 går altid ned med et afkast.
- **Omvendt trumfning** (60 pr. spil): planen går ned i 0-3 af 34-48 fordelinger med trumfen 3-2 og resten ved 4-1 og 5-0. Må modparten ikke spille trumf ud (40 pr. spil), holder trumfningen på bordet i 28 mod 19 (o07), 33 mod 24 (o09) og 30 mod 25 (o05). Trumfudspil forklarer altså en stor del, men ikke det hele, så facit siger "kan bruge".
- **Sikkerhedsspil** (600 pr. spil): s01 går kun ned ved 5-0. I s02 går begge de andre ned, når Øst har fire ruder med ♦K 10; alle tre går ned, når Vest har dem. ♦E først er kun bedre, når Øst har ♦K alene. s03 gik aldrig ned.

## 5. Kildetjek (læst 29. december 2026)

| Teknik | Kilde | Hvad den siger |
|---|---|---|
| Taber på taber | [Wikipedia, Loser on loser](https://en.wikipedia.org/wiki/Loser_on_loser) | En taber kastes på modpartens stik i stedet for at trumfe, blandt andet for at flytte trumfningen til en sikrere farve. Overtrumfning står ikke som et særskilt formål |
| Omvendt trumfning | [Central Coast, Dummy reversals](https://www.bridgewebs.com/centralcoastclubs/95%20-%20Dummy%20Reversals.pdf) | Bordet har typisk tre eller fire trumfer, som regel høje, og trækker modpartens trumf, mens den lange hånd trumfer |
| Sikkerhedsspil | [Wikipedia, Safety play](https://en.wikipedia.org/wiki/Safety_play) | Den sikreste vej til kontrakten uden hensyn til overstik; i parturnering undgås det normalt |
| s01 | [Pavlicek, 4B81](https://rpbridge.net/4b81.htm) | Har samme farve (EK954 over for B32) og de samme tre muligheder, men siden viser ikke svaret. Facit hviler derfor på vores egen beregning |

## 6. Teknik

- `trumf_kontrol.py`: planen `bind.art = "taber"` med `kast` (farven, bordet kaster, eller ingen for at trumfe) og feltet `oest` (Østs længde i udspilsfarven). Valget står efter Vests tredje høje kort. Fordelingen til "Spil spillet selv" skal nu også kunne vindes lige efter udspillet.
- `blokade_kontrol.py`: slagsen `sikkerhed` og kort med plus: `"DJ+"` er mindst knægten, og et højere kort fra modparten dækkes billigst muligt.
- Løste spil: `storage.ts` godkender nu også `s01`-`s03`. Ingen ny version af de gemte data.
- Nye ⓘ-emner: "Hvad er taber på taber?" og "Hvad er et sikkerhedsspil?".
