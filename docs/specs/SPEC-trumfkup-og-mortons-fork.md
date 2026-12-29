# Spec: trumfkup og Morton's Fork med skjulte hænder

30. december 2026. Frank bad om det 29. december ("kan vi fortsætte med Kortlægning af manglende spilteknikker"). Bygget efter samme metode som [SPEC-hold-1-og-dyk.md](SPEC-hold-1-og-dyk.md) og [SPEC-hold-2-spil.md](SPEC-hold-2-spil.md).

## 1. Hvad du får

**Seks nye spil i "Indgange og blokader"**: tre om trumfkup og tre om Morton's Fork. Øvelsen har så 27 spil. Begge teknikker handler om at bruge bordets indgange på det rigtige tidspunkt. Der kommer ingen ny side, men to nye forklaringer under hjælpeknappen.

Mestertrumf er stadig udeladt, fordi den næsten aldrig giver klare spil.

## 2. Spillene

Tallene er, hvor tit kontrakten holdt i 1.000 tilfældige fordelinger af modpartens kort med bedste modspil. De er regnet med et andet seed end det, spillene blev fundet med.

### 2.1 Trumfkup

Vest tager ♦E, ♦K og ♦D og skifter til ♣3. Syd vinder med ♣E og spiller trumf to gange. Vest bekender ikke anden gang, så Øst har trumfbonden og én trumf mere tilbage. Der må ikke tabes flere stik.

| Id | Kontrakt | Nord | Syd | Rigtigt | Forkert |
|---|---|---|---|---|---|
| t01 | 4♠ | ♠53 ♥EK62 ♦864 ♣K742 | ♠EKD1096 ♥43 ♦753 ♣E5 | ♣K og en trumfet ♣, ♥E og endnu en trumfet ♣: **78 %** | ♥E og ♥K i træk: 0 %. ♠D: 0 % |
| t02 | 4♥ | ♠EK62 ♥75 ♦864 ♣KD74 | ♠43 ♥EKD1096 ♦753 ♣E5 | ♣K, ♣D trumfet, ♠E og endnu en trumfet ♣: **74 %** | Afkast på ♣D: 0 %. ♥D: 0 % |
| t03, modeksempel | 4♠ | ♠543 ♥862 ♦B64 ♣K742 | ♠EKD109 ♥EKD ♦753 ♣E5 | ♣K og knibning i ♠: **92 %** | En trumfet ♣: 0 %. ♠D: 0 % |

### 2.2 Morton's Fork

Opgaven oplyser, at Vest har ♣E.

| Id | Kontrakt | Nord | Syd | Udspil | Rigtigt | Forkert | Forkert |
|---|---|---|---|---|---|---|---|
| m01 | 6♠ | ♠32 ♥E8743 ♦865 ♣KD5 | ♠EKDB987 ♥– ♦EDB ♣64 | ♥K | ♣ mod bordet, ♥E gemmes: **100 %** | ♣ kastes på ♥E: 3 % | ♦ kastes, så knibning i ♦: 58 % |
| m02 | 6♥ | ♠EK73 ♥52 ♦865 ♣KD83 | ♠4 ♥EKDB1097 ♦EDB ♣64 | ♠D | ♣ mod bordet, ♠K gemmes: **100 %** | ♣ kastes på ♠K: 5 % | ♦ kastes, så knibning i ♦: 54 % |
| m03, modeksempel | 4♠ | ♠83 ♥EK72 ♦842 ♣KD53 | ♠EKDB1097 ♥4 ♦B53 ♣64 | ♥D | ♦ kastes straks: **96 %** | ♣ mod bordet først: 9 % | ♣ kastes: 6 % |

## 3. Kritisk gennemgang

| Indvending | Svar |
|---|---|
| Kravet er 70 % ved trumfkup og 75 % ved de andre. | Ja. Trumfkup kræver, at Øst bekender flere gange i begge sidefarver, og de andre planer holder aldrig. Grænsen blev sat, før de endelige tal blev regnet, men efter prøver med 70-76 %. Kun t02 ligger under 75 %. |
| I m01 og m02 kan en meget dygtig spiller også vinde efter afkastet af en ♦. | Det er rigtigt med åbne kort: så holder kontrakten i 300 af 300 (m01) og 288 af 300 (m02), for Vest kan sættes ind på ♣E, når Vest har ♦K. Men så skal du vide, hvor ♦K sidder. Svaret siger derfor udtrykkeligt "derefter knibning i ♦". Den rigtige plan kræver ingen viden om ♦K. |
| Trumfen 4-1 med fire hos Øst er sjælden. | Ja, trumfkup er sjælden ved bordet. Derfor er der kun tre spil, og det ene er en almindelig knibning. |
| Hvorfor vises de første seks stik? | Trumfkup kan først planlægges, når det er set, at Vest er løbet tør for trumf. Bordet viser kun de syv kort, der er tilbage på hver hånd. |
| Kan svaret gættes ud fra slagsen? | Slagsen står ikke på skærmen, og hver slags har et modeksempel, der ligner de to andre: i t03 har bordet en trumf tilbage, og i m03 har modparten tre ♦ at tage. |
| Titlen "Indgange og blokader" nævner ikke teknikkerne. | Nej, men begge drejer sig om indgange. Tre spil af hver er for lidt til en egen øvelse. |

## 4. Kontrol af forklaringerne

300 nye fordelinger pr. spil med et tredje seed:

- **Trumfkup** (t01 og t02) går aldrig ned, når Øst har mindst tre kort i begge sidefarver (112 og 96 fordelinger). Den går altid ned ved én (23 og 28) og sjældent ved to (29 af 165 og 32 af 176). t03 går kun ned, når Øst er singleton i en sidefarve.
- **Morton's Fork**: m01 gik aldrig ned og m02 én gang. Afkastet af en ♦ med knibning går altid ned, når ♦K sidder hos Vest (125 af 125 og 132 af 132).

## 5. Kildetjek (læst 29.-30. december 2026)

| Teknik | Kilde | Hvad den siger |
|---|---|---|
| Trumfkup | [Wikipedia, Trump coup](https://en.wikipedia.org/wiki/Trump_coup) | Spilføreren skal have lige så mange trumfer som modspilleren og være på bordet, når modspilleren kun har trumf tilbage. Er det trumfede kort selv et stik, hedder det en Grand Coup |
| Trumfkup | [BridgeBum, Grand Coup](https://bridgebum.com/grand_coup.php) | En eller flere vindere trumfes for at forkorte trumfen; bordets honnører bruges som indgange undervejs |
| Morton's Fork | [BridgeBum, Morton's Fork Coup](https://www.bridgebum.com/mortons_fork_coup.php) | Et eksempel i 6♠ med ♥K ud: udspillet trumfes, og en lav ♣ spilles mod K D. Lægger Vest lavt, kastes den sidste ♣ på ♥E. Stikker Vest, kastes tre tabere. Det er samme idé som m01 |

Hænderne er vores egne, og facit hviler på vores egen beregning.

## 6. Teknik

- `tools/spilplan/blokade_kontrol.py`: `start` (Vests kort), `traek` (Nords og Syds kort i de viste stik), `oest_antal` og `oest_har` ved trumfkup; planerne `mod_honnoerer` og `kast_og_knib` ved Morton's Fork. Trumfer Øst foran Syd, er planen udført, og resten løses med åbne kort.
- `forspil` i `content/blokade.json` skrives af værktøjet. Bordet og "Spil spillet selv" begynder efter de viste stik.
- `storage.ts` godkender nu også `t` og `m` i det valgfrie felt `blokade`. Ingen ny version af de gemte data.
