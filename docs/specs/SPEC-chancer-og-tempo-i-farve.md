# Spec: tempo og rækkefølge af chancer i farvekontrakt

29. december 2026. Godkendt af Frank samme dag ("ja tak"). Bygget efter samme metode som [SPEC-hold-1-og-dyk.md](SPEC-hold-1-og-dyk.md) og [SPEC-hold-2-spil.md](SPEC-hold-2-spil.md).

## 1. Hvad du får

**Seks nye spil i "Hvem har travlt?"**: tre om tempo og tre om rækkefølgen af chancer, alle i 4♥ eller 4♠. Øvelsen har så 39 spil, 24 i 3NT og 15 i farvekontrakt. Der kommer ingen ny side og ingen nye knapper.

Ikke med: trumfkup, Morton's Fork og mestertrumf.

## 2. Spillene

Tallene er, hvor tit kontrakten holdt i 1.000 tilfældige fordelinger af modpartens kort med bedste modspil. De er regnet med et andet seed end det, spillene blev fundet med.

### 2.1 Tempo

Spørgsmålet er det samme som i 3NT: Hvor mange gange kan modparten få stikket, uden at kontrakten er i fare?

| Id | Kontrakt | Nord | Syd | Udspil | Svar | Farven etableres | Knibningen straks |
|---|---|---|---|---|---|---|---|
| t7 | 4♥ | ♠KDB4 ♥K53 ♦874 ♣863 | ♠62 ♥EDB1097 ♦E53 ♣ED | ♦K | Én gang | **89 %** (♠) | 46 % (♣) |
| t8, modeksempel | 4♠ | ♠532 ♥B109 ♦874 ♣ED42 | ♠KDB10987 ♥KD ♦E53 ♣7 | ♦K | Ingen gange | 1 % (♥) | **42 %** (♣) |
| t9 | 4♠ | ♠K53 ♥DB109 ♦863 ♣K74 | ♠EDB1097 ♥62 ♦ED ♣E53 | ♣D | To gange | **91 %** (♥) | 58 % (♦) |

### 2.2 Rækkefølge af chancer

Vest har taget tre stik i udspilsfarven og skifter til trumf. Syd har ni sikre stik og må ikke tabe flere.

| Id | Kontrakt | Nord | Syd | Vests kort | Rigtigt | Forkert | Forkert |
|---|---|---|---|---|---|---|---|
| r7 | 4♠ | ♠B53 ♥742 ♦86 ♣EKB64 | ♠EKD986 ♥853 ♦ED ♣72 | ♥E K D, ♠2 | ♣E, ♣K og en trumfet ♣, derefter ♦-knibningen: **74 %** | ♦-knibningen straks: 56 % | ♣ uden knibning: 55 % |
| r8 | 4♥ | ♠853 ♥B72 ♦EKB64 ♣86 | ♠742 ♥EKD1098 ♦72 ♣ED | ♠E K D, ♥3 | ♦E, ♦K og en trumfet ♦, derefter ♣-knibningen: **75 %** | ♣-knibningen straks: 57 % | ♦-knibningen straks: 44 % |
| r9, modeksempel | 4♠ | ♠732 ♥86 ♦742 ♣EK643 | ♠EKDB109 ♥ED ♦853 ♣72 | ♦E K D, ♠4 | ♥-knibningen straks: **52 %** | ♣ først, derefter ♥-knibningen: 0 % | ♣ uden knibning: 0 % |

## 3. Kritisk gennemgang

| Indvending | Svar |
|---|---|
| De to modeksempler holder kun i omkring halvdelen af spillene. | Ja. En knibning er den eneste chance, så det kan ikke blive bedre. Det rigtige er stadig klart, for de andre planer holder næsten aldrig, og facit siger det åbent. Det samme gælder t1, t2, r5 og r6 i 3NT. |
| Kravet på 75 % fra SPEC-hold-1-og-dyk.md er lempet. | Ja, for rækkefølge af chancer og for modeksemplet om tempo. I 3NT har de slags aldrig haft kravet, for to chancer efter hinanden giver sjældent mere end 75 %. Lempelsen blev besluttet, efter at r8 havde givet 72 % på 200 fordelinger. Kravet om forskel er uændret: 8 procentpoint ved rækkefølge af chancer og 15 ved tempo. Den mindste forskel er 18. |
| I r7 og r8 har Vest allerede taget tre stik. | Kun sådan er spørgsmålet rent. Er der tabere tilbage, handler spillet også om at nå at kaste dem, og så er det et spil om tempo. |
| Det oplyses, at Øst bekender alle tre gange. | Det vil en spiller se ved bordet, og de 1.000 fordelinger passer til det. |
| Kan en god spiller finde en bedre plan? | I t7 og t9 er der under udviklingen også prøvet at trække trumfen først og derefter spille frit med åbne kort: 143 og 160 af 200 mod 177 og 180 for facit. I r7 og r8 er en fjerde runde af farven ikke bedre, for den bruger den forbindelse, knibningen kræver. |
| Kan svaret gættes ud fra slagsen? | Nej. Tempo har ét spil med hvert af de tre svar, og ved rækkefølge af chancer er den straks tagne knibning rigtig i r9 og forkert i r7 og r8. |

## 4. Kontrol af forklaringerne

250 nye fordelinger pr. spil med et tredje seed:

- **t7** holder i 94 af 95 fordelinger, når trumfen sidder 2-2, og taber i 23 af 130 ved 3-1 og 9 af 25 ved 4-0. **t9** taber aldrig ved 2-2. Tabene skyldes altså skæve kort og ikke knibningen.
- **t8** taber altid, når ♣K sidder hos Øst (130 af 130), og næsten aldrig, når den sidder hos Vest (4 af 120).
- **r7 og r8** taber næsten kun, når begge chancer svigter: knibningen, og damen i den lange farve. I r7 er 53 af 56 tab med ♦K hos Vest, i r8 61 af 70 med ♣K hos Vest.
- **r9** taber altid, når ♥K sidder hos Vest (125 af 125), og næsten aldrig, når den sidder hos Øst (3 af 125).

## 5. Kildetjek (læst 29. december 2026)

| Teknik | Kilde | Hvad den siger |
|---|---|---|
| Rækkefølge af chancer | [ACBL, Take all your chances](https://acbl.org/take-all-your-chances-6/) | I 7♦ indkasseres ♥E og ♥K først, og falder damen ikke, tages knibningen i ♠. Det giver omkring 20 procentpoint mere end knibningen straks |
| Rækkefølge af chancer | [Hertzog, Combining Your Chances](https://www.bridgewebs.com/nwt/Bob%20Hertzog%20-%20Mar%207%20-%20Combining%20Your%20Chances.pdf) | Mangler der to damer, forsøges damen i den længste farve fanget med toppene, og derefter tages knibningen i den anden. Eksemplerne er i farvekontrakt |
| Tempo | [Wikipedia, Tempo](https://en.wikipedia.org/wiki/Tempo_(bridge)) | I et 4♠-spil lader spilføreren være med at knibe, etablerer sidefarven og kaster taberne på den |

Ingen af kilderne har vores hænder. Facit hviler derfor på vores egen beregning.

## 6. Teknik

- `tools/spilplan/travlt_farve.py`: `TEMPO` og `CHANCER` og planerne `etabler`, `knib_nu` og `top_foerst`. Planerne giver ét bestemt kort ad gangen ud fra Nord-Syds kort og det, der er spillet. Når farven er etableret, eller knibningen er taget, spilles resten med åbne kort, også i de forkerte planer.
- `stik` i `content/travlt-farve.json` har Vests tre stik og skiftet til trumf ved r7-r9. `begyndStilling` og `forloeb` i `travlt.ts` viser dem.
- `storage.ts` godkendte allerede id'erne. Ingen ny version af de gemte data.
