# Spec: hvorfor den bedste linje vinder

Franks ønske 23. december 2026. Bygget samme dag (grenen `hvorfor-forklaring`, appen før er tagget `v-foer-hvorfor-forklaring`).

## Hvor
Kortet "Forskellen" i Farvebehandling (Analyse og facit), over "Linjerne er uenige i …". Ingen nye kort.

## Hvad
Den bedste linje sammenlignes med den næste, der er mere end 0,5 procentpoint dårligere.
Teksten regnes i appen ud fra løserens resultat pr. sidning. Intet skrives i hånden.

## Tre eksempler (tallene er regnet ud af banken)

**1. ♠ E D 6 5 over for 4 3 2, 2 stik** (77,0 % mod 35,5 % for damen fra hånden)
> Linje A er 41,5 procentpoint bedre. Den vinder, når Øst har kongen, eller når Vest har kongen højst tredje. Damen fra hånden vinder kun ved 3-3.

**2. ♠ E K 10 4 over for D 9 3 2, 4 stik** (88,7 % mod 86,7 %; begge vinder noget, den anden ikke gør)
> Linje A er 2,0 procentpoint bedre. Kun den vinder, når Vest har knægten mindst fjerde (13,3 %). Kun linje B vinder, når Øst har knægten fjerde (11,3 %).

**3. Lige gode linjer**
> Linje A og B er lige gode (begge 77,0 %).

Ingen forklaring ud over tallet. Er de ikke helt ens, står begge tal.

**4. Når ingen kort sætning passer: ♠ E 9 8 7 over for B 3 2, 2 stik** (89,0 % mod 82,2 %)
> Linje A er 6,8 procentpoint bedre. Kun linje A vinder i 17,8 % af sidningerne, mest når Vest har K D tredje (5,3 %), K D fjerde (4,8 %) eller to små (4,8 %). Kun linje B vinder, når Vest har K, D og 10 (11,0 %).

## Kritisk gennemgang
- Banken har 1.233 mål. I 1.128 er der en klart dårligere linje; i 449 af dem vinder begge linjer i sidninger, hvor den anden taber. Teksten skal derfor kunne sige begge dele.
- Forklaringen siger **hvornår** en linje vinder, ikke den spilletekniske grund.
- Sætninger som "3-3" eller "Øst har kongen" må kun skrives, når de dækker sidningerne præcist. Ellers vises de to-tre største sidninger med procent (den sikre reserve).
- Hvor modspillet blander, vinder en linje kun en del af tiden i en sidning. Det skal afprøves, før ordlyden låses.
- Bygningen er ren visning: ingen ny løsning af banken og ingen ændring i chancerne.

## Accepttest
- De tre eksempler giver ordlyden ovenfor.
- For alle 657 kombinationer: procenterne i teksten stemmer med sidningstabellen, og ingen påstand er falsk (kontrolleres sidning for sidning).
- Dansk og engelsk; 320, 390 og 1280 px; fagord og beskrivende form grønne.

## Valg til Frank
Skal reserven (de største sidninger med procent) bruges, når ingen kort sætning passer? Anbefalet: ja.

## Ekstra kontrol 23. dec 2026
- bridgehands.com (bankens kilde, altså ikke uafhængig) har 77 %, 89 % og 89 % for eksempel 1, 2 og 4: det stemmer.
- Eksempel 1 er talt efter uafhængigt: Øst har K, eller Vest har K højst tredje = 77,05 %.
- Ingen af kombinationerne er fundet i de encyklopædisider, vi har (s. 427-433), på Wikipedia eller i fire numre af Dansk Bridge (sep.-nov. 2023, nov. 2024). Tallene for den næstbedste linje kommer kun fra løseren.
- Sprog i de fire numre: "bonde(n)" 28 gange, "knægt" 1 gang; "♠K anden", "♠B tredje", "i plads" bruges.

## Afklaret under bygningen (23. dec 2026)
- Linjerne nævnes med de bogstaver, kortene har ("end linje C"), også i eksempel 1, hvor "Damen fra hånden" er linje D.
- "Kun linje A vinder" skrives kun, når ingen anden vist linje vinder i de sidninger. Ellers: "Linje A vinder, men ikke linje C, når …".
- Gælder et led begge modspillere: "Øst eller Vest har …". Vinder linjen altid: "Den vinder i alle sidninger."
- Kan en af de største sidninger ikke siges i ord: "blandt andet når Vest har …", eller kun procenten.
- Kontrol: `scripts/tjek-hvorfor.py` tolker alle 1.233 tekster og holder dem op mod sidningerne.
- Rettet 23. dec efter Franks tilbagemelding: kræver den bedste linje eller den, der sammenlignes med, blandet spil, svarer sidningerne (én spillemåde) ikke til linjens chance. Så står kun forskellen og en sætning om det blandede spil (12 tekster), og "Kun linje X vinder" skrives ikke, når en anden vist linje kræver blandet spil.
- "Lige gode" skrives kun, når tallene er ens; ellers "næsten lige gode". Komma før "når" efter "Kun linje X vinder".
- Kontrollen fejler nu også, hvis forskellen ikke kan findes i sidningerne (afrunding højst 0,1).
- Vinder kun den bedste linje ekstra sidninger, er deres procent den samme størrelse som forskellen. Så står tallet kun én gang (forskellen mellem linjekortenes chancer), og procenten i parentes udelades; 0,1 i afrunding kunne ellers ligne en regnefejl. Har begge linjer egne sidninger, beholdes procenterne.
- Blandede linjer: under søjlerne (og på "Hvorfor"-siden over tabellen) står en note om, at kun én af spillemåderne vises, og at linjekortets chance er den rigtige.
