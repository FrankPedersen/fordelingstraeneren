import type { MouseEvent, ReactNode } from 'react';
import { tx } from '../../i18n';
import { BoardColumn } from '../../ui/BoardColumn';
import { Ramme } from '../../ui/Ramme';

interface Section {
  title: string;
  body: ReactNode;
}

/** Punkter som liste: hvert punkt er en tekst på det aktuelle sprog. */
const List = ({ items }: { items: string[] }) => (
  <ul>
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

function sections(): Section[] {
  return [
    {
      title: tx('Første skridt', 'Getting started'),
      body: (
        <>
          <p>
            {tx(
              'Fordelingssporet træner hånd-fordelinger i bridge i daglige sessioner på 5 minutter. Først lærer du de 39 mønstres rangorden og hyppighed, dernæst at tænke i mønstre under optælling: når Vest har vist 5 spar og 4 hjerter, ser du "5-4-3-1 eller 5-4-2-2" uden at regne.',
              'The Distribution track trains hand distributions in bridge in daily 5-minute sessions. First you learn the order and frequency of the 39 patterns, then to think in patterns while counting: when West has shown 5 spades and 4 hearts, you see "5-4-3-1 or 5-4-2-2" without calculating.',
            )}
          </p>
          <List
            items={[
              tx('Knappen under I dag på forsiden starter dagens session i det næste spor. Appen vælger selv opgaverne.', 'The button under Today on the front page starts today\'s session in the next track. The app chooses the tasks.'),
              tx('ⓘ ved et element viser en kort forklaring lige der.', 'ⓘ next to an element shows a short explanation right there.'),
              tx('Sprogknappen i topbjælken, på smalle skærme i menuen ☰, skifter mellem dansk og engelsk.', 'The language button in the top bar, on narrow screens in the ☰ menu, switches between Danish and English.'),
              tx('Alt gemmes i din browser. Ingen login og ingen server.', 'Everything is saved in your browser. No login and no server.'),
            ]}
          />
        </>
      ),
    },
    {
      title: tx('Forsidens grupper', 'The groups on the front page'),
      body: (
        <List
          items={[
            tx(
              'Forsiden er delt i grupper efter, hvad sporene træner: Optælling (Fordeling og Pointregnskab), Spilføring (Farvebehandling og Spilplan) og Vurdering (Håndevaluering). Hvert spor har sit eget kort. Grupper uden spor vises ikke.',
              'The front page is divided into groups by what the tracks train: Counting (Distribution and Point count), Declarer play (Suit combinations and Game plan) and Hand evaluation (the track of the same name). Each track has its own card. Groups without a track are not shown.',
            ),
            tx(
              'Modspil er gruppen mellem Spilføring og Vurdering med sporet af samme navn, der træner at tælle og aflæse som modspiller.',
              'Defence is the group between Declarer play and Hand evaluation, with the track of the same name, which trains counting and reading the cards as a defender.',
            ),
            tx(
              'Fordeling-skærmen har fordelingssporets streak, XP, niveau, dagens plan og startknap og menupunkterne Huskepalads, Album, Klubaften og Kurver. Streak og XP hører til fordelingssporet; de andre spor har deres egne inde i sporet.',
              "The Distribution screen has the distribution track's streak, XP, level, today's plan and start button and the menu items Memory palace, Album, Club evening and Charts. The streak and XP belong to the distribution track; the other tracks have their own inside the track.",
            ),
            tx(
              'Hvert spor åbnes med ét tryk, og ⓘ ved en gruppe forklarer, hvad den træner. Vejledningen og Dine data står under grupperne.',
              'Each track opens with one tap, and ⓘ next to a group explains what it trains. The guide and Your data are below the groups.',
            ),
          ]}
        />
      ),
    },
    {
      title: tx('Forsiden, sporenes kort og sidefoden', 'The front page, the track cards and the footer'),
      body: (
        <List
          items={[
            tx(
              'I dag øverst viser, hvor mange af de seks spor du har trænet i dag, og hvilket spor der er det næste: det første spor på forsiden, der ikke er trænet. Knappen starter dets session. Første gang står Velkommen i stedet.',
              'Today at the top shows how many of the six tracks you have trained today and which track is next: the first track on the front page that is not yet trained. The button starts its session. On your first visit, Welcome is shown instead.',
            ),
            tx(
              'Hvert spor har sit eget kort med streak, niveau og ét mærke: trænet i dag, emner til repetition eller ikke startet endnu. Et tryk på kortet åbner sporet.',
              'Each track has its own card with streak, level and one badge: trained today, items to review or not started yet. Tapping the card opens the track.',
            ),
            tx(
              'Hvert spor har sin egen adresse (#fordeling, #pointregnskab, #farvebehandling og #haandevaluering), så du kan gemme et spor som bogmærke, og browserens tilbage-knap fører til forsiden.',
              'Each track has its own address (#fordeling, #pointregnskab, #farvebehandling and #haandevaluering), so you can bookmark a track, and the browser’s back button returns to the front page.',
            ),
            tx(
              'Den sorte bjælke øverst og sidefoden nederst er fælles for alle sider på www.kontraktbridge.dk. Sidefoden har links til de andre trænere og min mailadresse; links ud af appen virker kun online. Under en session vises ingen af dem.',
              'The black bar at the top and the footer at the bottom are shared by all pages on www.kontraktbridge.dk. The footer has links to the other trainers and my email address; links out of the app only work online. Neither is shown during a session.',
            ),
          ]}
        />
      ),
    },
    {
      title: tx('Den daglige session', 'The daily session'),
      body: (
        <>
          <List
            items={[
              tx('Repetition (ca. 60 s): emner, der er forfaldne i dag, blandet på tværs af øvelserne.', 'Review (about 60 s): items due today, mixed across the exercises.'),
              tx('Niveauøvelse: Fuldfør mønsteret eller Paladsvandring på dit niveau; nye mønstre præsenteres her.', 'Level practice: Complete the pattern or Palace walk at your level; new patterns are presented here.'),
              tx('Lynrunde (60 s): Højere/lavere og Lynaflæsning skiftevis fra dag til dag. Måles i rigtige svar pr. minut.', 'Lightning round (60 s): Higher/lower and Lightning reading on alternate days. Measured in correct answers per minute.'),
              tx('13-sudoku: én opgave, hvis der er tid. Hver 7. session er ugens boss med dobbelt XP.', '13-sudoku: one task if there is time. Every 7th session is the weekly boss with double XP.'),
              tx('Status: streak, XP, dagens kurvepunkt og hvad der kommer igen i morgen.', "Status: streak, XP, today's chart point and what comes back tomorrow."),
            ]}
          />
          <p>
            {tx(
              'Timeren er blød: opgaven, du er i gang med, gøres altid færdig. Dagen tæller i din streak, når en session er gennemført, og ugens joker dækker én glemt dag pr. uge.',
              'The timer is soft: the task you are on is always finished. The day counts in your streak when a session is complete, and the weekly joker covers one missed day per week.',
            )}
          </p>
        </>
      ),
    },
    {
      title: tx('Øvelserne', 'The exercises'),
      body: (
        <List
          items={[
            tx('Mønstertastaturet: du taster de fire længder i vilkårlig rækkefølge; den fjerde udfyldes selv. "10+" er den lange farve.', 'The pattern keypad: you type the four lengths in any order; the fourth fills itself in. "10+" is the long suit.'),
            tx('Højere/lavere: svaret er det hyppigste af to mønstre, eller ≈, når de er lige hyppige (under 2 % forskel).', 'Higher/lower: the answer is the more frequent of two patterns, or ≈ when they are equally frequent (less than 2 % apart).'),
            tx('Fuldfør mønsteret: ud fra 1–2 kendte farvelængder taster du de mulige mønstre, hyppigste først.', 'Complete the pattern: from 1–2 known suit lengths you type the possible patterns, most frequent first.'),
            tx('Lynaflæsning: en tilfældig hånd vises, og du taster dens mønster. Hånden står, til du trykker Klar (eller i t ms, se tandhjulet på Fordeling).', 'Lightning reading: a random hand is shown, and you type its pattern. The hand stays until you tap Ready (or for t ms, see the gear on Distribution).'),
            tx('Paladsvandring: station → mønster (tastes) og mønster → station (vælges på ruten).', 'Palace walk: station → pattern (typed) and pattern → station (chosen on the route).'),
            tx('Klubaften-estimat: hvor mange af aftenens 100 hænder har et givet mønster? Rigtigt inden for ±1 (±2 over 10).', 'Club evening estimate: how many of the evening’s 100 hands have a given pattern? Right within ±1 (±2 above 10).'),
            tx('13-sudoku: du udleder alle fire hænders længder af meldinger og spilhændelser og låser fordelingen, når du er sikker; jo færre ledetråde, jo flere point.', '13-sudoku: you work out the lengths of all four hands from the bidding and play events and lock the distribution when you are sure; the fewer clues, the more points.'),
          ]}
        />
      ),
    },
    {
      title: tx('Leitner, støtte og XP', 'Leitner, support and XP'),
      body: (
        <List
          items={[
            tx('Hvert emne (mønster × færdighed) står i en kasse 1–5 og kommer igen om 1, 2, 4, 8 eller 16 dage.', 'Each item (pattern × skill) sits in a box 1–5 and comes back in 1, 2, 4, 8 or 16 days.'),
            tx('Rigtigt og hurtigt: én kasse op. Rigtigt men langsomt: bliver stående. Forkert: kasse 1.', 'Right and fast: one box up. Right but slow: stays. Wrong: box 1.'),
            tx('Indsats i repetitionen: "Sikker" giver +15/−10 XP, "Gæt" +5/0. Et forkert "sikker" gentages sidst i sessionen.', 'Stake in review: "Sure" gives +15/−10 XP, "Guess" +5/0. A wrong "sure" is repeated at the end of the session.'),
            tx('Støtte trappes ud: først præsentation og ledetråd, siden kun facit. En ledetråd koster 5 XP på støtteniveau 2.', 'Support is faded out: first presentation and hint, later only the answer. A hint costs 5 XP at support level 2.'),
            tx('Combo: ×1,5 efter 5 rigtige i træk og ×2 efter 10.', 'Combo: ×1.5 after 5 right in a row and ×2 after 10.'),
          ]}
        />
      ),
    },
    {
      title: tx('Husketeknikker, album, klubaften og kurver', 'Memory techniques, album, club evening and charts'),
      body: (
        <List
          items={[
            tx('Huskepalads: de 13 hyppigste mønstre på 13 stationer på en rute, du kender; de episke ligger på Loftet. Stationerne får navne og hver sin scene.', 'Memory palace: the 13 most frequent patterns on 13 stations along a route you know; the epic ones live in the Attic. The stations get names and a scene each.'),
            tx('Skyline: hvert mønster tegnes som fire faldende søjler med et billede, der udspringer af formen. Du kan skrive dit eget billede.', 'Skyline: every pattern is drawn as four descending bars with an image that grows out of the shape. You can write your own image.'),
            tx('Familiefarver: længste farve giver farven: blå (4), grøn (5), rav (6) og violet (7+). Der står altid tekst eller tal ved.', 'Family colours: the longest suit gives the colour: blue (4), green (5), amber (6) and violet (7+). There is always text or a number with it.'),
            tx('Album: 39 pladser; et mønster samles første gang, det optræder i en tilfældig hånd.', 'Album: 39 slots; a pattern is collected the first time it appears in a random hand.'),
            tx('Klubaften: 100 hænder (25 spil × 4) vist som små skylines i rangorden.', 'Club evening: 100 hands (25 boards × 4) shown as small skylines in order of rank.'),
            tx('Kurver: rigtige pr. minut i lynrunden og træfsikkerhed pr. grad, uge for uge.', 'Charts: correct per minute in the lightning round and accuracy per grade, week by week.'),
          ]}
        />
      ),
    },
    {
      title: tx('Farvebehandling', 'Suit combinations'),
      body: (
        <>
          <p>
            {tx(
              'Et selvstændigt spor om at spille én farve: hvilken linje giver størst chance for det antal stik, du skal bruge? Tallene er løserens med optimalt modspil og ubegrænsede forbindelser, a priori.',
              'A separate track about playing one suit: which line gives the best chance of the number of tricks you need? The figures are the solver’s, with best defence and unlimited entries, a priori.',
            )}
          </p>
          <List
            items={[
              tx('Træning: din egen daglige session med repetition, niveau, lynrunde og status, egen streak og XP.', 'Training: your own daily session with review, level, lightning round and status, its own streak and XP.'),
              tx('Opgavetyperne: Vælg linjen, Hvor stor er chancen?, Linje mod linje, Nyt mål, Find hullet, Spil den selv, Med optælling, Hold eller par, Splitprocenter og Ledige pladser.', 'Task types: Choose the line, How big is the chance?, Line against line, New goal, Find the hole, Play it yourself, With counting, Teams or pairs, Split percentages and Vacant places.'),
              tx('Splitprocenter: hvor ofte modpartens 2–8 kort i farven sidder 3-2, 4-1 og så videre, a priori. Når du har mødt 4 kombinationer, er der én opgave i hver session fra en bunke med de 23 sidninger, så dem, du svarer forkert på, kommer igen. I Selvvalgt står den under Opgavetyper med fire niveauer.', 'Split percentages: how often the opponents’ 2–8 cards in the suit split 3-2, 4-1 and so on, a priori. Once you have met 4 combinations, each session has one task from a deck of the 23 splits, so the ones you get wrong come back. In Free practice it is under Task types with four levels.'),
              tx('Ledige pladser: Vest og Øst har vist, hvor mange kort de har i de tre andre farver, og det, de ikke har vist, er ledige pladser. Et bestemt kort sidder oftest hos den, der har flest, og chancen er ledige pladser delt med alle ledige pladser. Opgaven har fire niveauer: antal pladser, hvem der har kortet, chancen for ét kort og for to kort. Efter fire kombinationer kommer den af og til i en session, og i Selvvalgt kan du under Opgavetyper vælge niveau selv.', 'Vacant places: West and East have shown how many cards they hold in the other three suits, and what they have not shown are vacant places. A given card is most often with the one who has the most, and the chance is the vacant places divided by all vacant places. The task has four levels: the number of places, who has the card, the chance for one card and for two. After four combinations it turns up now and then in a session, and in Free practice you can choose the level yourself under Task types.'),
              tx('Selvvalgt: du vælger frit teknik, antal kort, manglende honnører og mål; svarene logges, men ændrer ikke dagsplanen.', 'Free practice: you choose technique, number of cards, missing honours and goal freely; answers are logged but do not change the daily plan.'),
              tx('Analyse: bankens kombinationer, kortvælgeren (regner også kombinationer uden for banken), linjerne, sandsynlighedsbåndet og dine egne linjer.', 'Analysis: the bank’s combinations, the card picker (also solves combinations outside the bank), the lines, the probability band and your own lines.'),
              tx('Paladset, Klubaften (de 100 hyppigste kombinationer) og Statistik (dine svage punkter) findes på Trænings forside, og tandhjulet øverst har indstillingerne.', 'The palace, Club evening (the 100 most frequent combinations) and Statistics (your weak spots) are on the Training front page, and the gear at the top has the settings.'),
            ]}
          />
        </>
      ),
    },
    {
      title: tx('Pointregnskab', 'Point count'),
      body: (
        <>
          <p>
            {tx(
              'Pointregnskab er et selvstændigt spor om at tælle honnørpoint (E 4, K 3, D 2, B 1) som spilfører og slutte sig til, hvor de manglende honnører sidder. Det har sin egen daglige session, streak og XP.',
              'Point count is a separate track about counting high-card points (A 4, K 3, Q 2, J 1) as declarer and working out where the missing honours are. It has its own daily session, streak and XP.',
            )}
          </p>
          <List
            items={[
              tx('Sessionen: opvarmning med blokke og intervalkort, regnestykket som lynrunde, 3–4 opgaver på dit niveau og status. Hver 7. session er ugens boss med Fuldt regnskab og dobbelt XP.', 'The session: a warm-up with blocks and range cards, the sum as a lightning round, 3–4 tasks at your level and status. Every 7th session is the weekly boss with Full count and double XP.'),
              tx('Øvelserne: Regnestykket, Løbende tælling, Kan han have den?, Hvem har den?, Knibningsretning og Fuldt regnskab med længder fra en 13-sudoku.', 'The exercises: The sum, Running count, Can he have it?, Who has it?, Finesse direction and Full count with lengths from a 13-sudoku.'),
              tx('Regnskabspanelet viser interval, vist og rest for Vest og Øst. Rest er interval minus vist; panelet afslører aldrig løserens slutning og er skjult fra niveau 4.', 'The count panel shows range, shown and left for West and East. Left is range minus shown; the panel never reveals what the solver concludes and is hidden from level 4.'),
              tx('"Kan ikke afgøres" og "det er et gæt" er altid gyldige svar. At svare sikkert, når det ikke kan afgøres, er forkert: "Det kunne du ikke vide endnu."', `"Can't tell" and "it's a guess" are always valid answers. Answering as if sure when it can't be told is wrong: "You couldn't know that yet."`),
              tx('Niveauet stiger, når over 90 % af de seneste 20 svar er rigtige, og falder under 80 %. Sikkerhedskopien findes under Dine data.', 'Your level rises when more than 90% of your last 20 answers are right, and falls below 80%. The backup is found under Your data.'),
            ]}
          />
        </>
      ),
    },
    {
      title: tx('Håndevaluering', 'Hand evaluation'),
      body: (
        <>
          <p>
            {tx(
              'Håndevaluering er et selvstændigt spor i gruppen Vurdering. Det træner at regne din hånd med hp og støttepoint eller Franks P-model og at vælge niveau ud fra parrets samlede styrke. Det har sin egen daglige session, streak og XP.',
              "Hand evaluation is a separate track with its own group on the front page. It trains valuing your hand with HCP and support points or Frank's P model and choosing the level from the pair's total strength. It has its own daily session, streak and XP.",
            )}
          </p>
          <List
            items={[
              tx(
                'Modellen vælges under Håndevaluering → Indstillinger: hp og støttepoint (standard) eller P-modellen. Med hp og støttepoint tæller begge hænder hp, og kun bordet (hånden med færrest trumf) lægger støttepoint til, når det har mindst 3 trumf: renonce 5, singleton 3 og doubleton 1. Grænserne er 25 – 31 – 35 for udgang, lilleslem og storeslem. Spildte værdier og Turneringsform er kun med P-modellen. Skærmen "Hvilken model?" viser de to modeller side om side med tallene fra Franks simuleringer. Punkterne nedenfor gælder P-modellen.',
                'The model is chosen under Hand evaluation → Settings: HCP and support points (the default) or the P model. With HCP and support points both hands count HCP, and only dummy (the hand with fewer trumps) adds support points when it has at least 3 trumps: void 5, singleton 3 and doubleton 1. The limits are 25 – 31 – 35 for game, small slam and grand slam. Wasted values and Form of scoring are only with the P model. The screen "Which model?" shows the two models side by side with the figures from Frank’s simulations. The points below apply to the P model.',
              ),
              tx('Honnørpoint: E 5, K 3, D 1½, B ½ og 10 ¼, eller genvejen hp + 1 pr. es − ½ pr. dame − ½ pr. knægt + ¼ pr. tier. Sporets talpanel har ½ og ¼.', 'Honour points: A 5, K 3, Q 1½, J ½ and 10 ¼, or the shortcut HCP + 1 per ace − ½ per queen − ½ per jack + ¼ per ten. The track’s keypad has ½ and ¼.'),
              tx('Når fittet er bekræftet: 1½ pr. trumf ud over 4, minus 1½ pr. trumf under 4, og korthed 5-3-1 i sidefarverne, minus 1 pr. konge over for makkers viste korthed. Det giver din p. Eksempel med 5-3-fit: den med 5 trumf får +1½, den med 3 trumf −1½, så parret får 0.', 'Once the fit is confirmed: 1½ per trump beyond 4, minus 1½ per trump short of 4, and shortness 5-3-1 in the side suits, minus 1 per king opposite partner’s shown shortness. That gives your p. Example with a 5-3 fit: the hand with 5 trumps gets +1½, the hand with 3 trumps −1½, so the pair gets 0.'),
              tx('P er din p plus makkers. Udgang ved P ≥ 28½, lilleslem ved 35 og storeslem ved 41; stik ≈ P/3. Lilleslem kræver, at parret højst mangler ét af de fem nøglekort (de fire es og trumfkongen), og storeslem alle fem. I sans tæller hp + ¼ pr. tier og stoppere, ikke længde.', 'P is your p plus partner’s. Game at P ≥ 28½, small slam at 35 and grand slam at 41; tricks ≈ P/3. Small slam needs the pair to miss at most one of the five key cards (the four aces and the trump king), and grand slam all five. In notrump, HCP + ¼ per ten and stoppers count, not length.'),
              tx('Sessionen: opvarmning med nøgletal og kortfarvepoint pr. mønster, en lynrunde med honnørpoint, opgaver på dit niveau og status.', 'The session: a warm-up with key numbers and shortness points per pattern, a lightning round with honour points, tasks at your level and status.'),
              tx('Niveau 4 og 5: Sammenlign metoder, hvor hp og Zar er uenige, og P afgør, hvem der har ret; og Turneringsform, hvor udgang er rigtig fra P ≈ 27½ ved holdturnering i zonen, 28 uden for zonen og 28½ ved parturnering.', 'Levels 4 and 5: Compare methods, where HCP and Zar disagree and P decides which is right; and Form of scoring, where game is right from P ≈ 27½ at teams vulnerable, 28 not vulnerable and 28½ at pairs.'),
              tx('Niveauet stiger, når over 90 % af de seneste 20 svar er rigtige, og falder under 80 %. Sikkerhedskopien findes under Dine data.', 'Your level rises when more than 90% of your last 20 answers are right, and falls below 80%. The backup is found under Your data.'),
            ]}
          />
        </>
      ),
    },
    {
      title: tx('Modspil', 'Defence'),
      body: (
        <>
          <p>
            {tx(
              'Modspil er et selvstændigt spor i gruppen af samme navn. Det træner at tælle og aflæse som modspiller efter de metoder, du vælger: Standard, Omvendt eller Kompendiet, og hver metode kan rettes enkeltvis. Det har sin egen daglige session, streak og XP.',
              'Defence is a separate track in the group of the same name. It trains counting and reading the cards as a defender by the methods you choose: Standard, Upside-down or The Compendium, and each method can be changed on its own. It has its own daily session, streak and XP.',
            )}
          </p>
          <List
            items={[
              tx('Øvelserne: Makkers point, Regel 11 og 12, Udspillets længde, Aflæs markeringen, Vælg kortet, Første afkast, Forsinket kald og Find udspillet. Øvelser, som metoderne ikke har, springes over.', 'The exercises: Partner’s points, Rule of 11 and 12, Length from the lead, Read the signal, Choose the card, First discard, Delayed signal and Find the lead. Exercises the methods do not have are skipped.'),
              tx('Opgaven viser meldeforløbet, bordet, stikket og din hånd. "Kan ikke afgøres" er altid et svar, og at vide, hvornår kortene ikke afgør det, er en del af færdigheden.', `The task shows the bidding, dummy, the trick and your hand. "Can't tell" is always an answer, and knowing when the cards do not settle it is part of the skill.`),
              tx('Facit nævner metoden og har regnestykket, forklaringen, hvad du gør ved bordet, og et link til ordbogen.', 'The solution names the method and has the sum, the explanation, what you do at the table and a link to the dictionary.'),
              // Kortføring (SPEC-kortfoering-i-modspil.md).
              tx(
                'Kortføring er opgaver i selve modspillet, ordnet efter tema: bordet og din egen hånd er åbne, og svaret er ét kort. I temaet Flere valg i samme spil følger to valg efter hinanden, ét kort ad gangen. Facit er regnet med dobbeltdummy på op til 1.000 fordelinger, der passer med meldinger, udspil og spillede kort. Et kort er rigtigt, når det ligger under 0,1 stik fra det bedste og giver næsten samme chance for bet.',
                'Card play has problems in the defence itself, sorted by theme: dummy and your own hand are open, and the answer is one card. The Several choices in one deal theme has two choices in a row, one card at a time. The solution is computed double dummy on up to 1,000 deals that fit the bidding, the lead and the cards played. A card is right when it is less than 0.1 tricks from the best and gives almost the same chance of beating the contract.',
              ),
              // Øvelse 8, Find udspillet (SPEC-modspil-v2.md, trin 3).
              tx(
                'Øvelse 8, Find udspillet, viser din hånd som Vest og meldeforløbet, men ikke bordet, fordi det er udspillet. Svaret er farven på niveau 1–2 og fra niveau 3 kortet efter profilens udspilsregel; der er ingen "Kan ikke afgøres". Kortet Find udspillet på sporets forside giver fire udspil efter hinanden på et valgt niveau.',
                `Exercise 8, Find the lead, shows your hand as West and the bidding, but not dummy, because it is the opening lead. The answer is the suit at levels 1–2 and from level 3 the card by your profile's lead rule; there is no "Can't tell". The Find the lead card on the track page gives four leads in a row at a chosen level.`,
              ),
              tx(
                'Facit i Find udspillet er regnet med dobbeltdummy på 100 fordelinger af de tre andre hænder, der passer med meldingerne, efter metoden i Bird og Anthias\' Winning Notrump Leads og Winning Suit Contract Leads. Tabellen viser pr. farve middelstik til modspillet og chancen for at sætte kontrakten, og det bedste udspil giver flest stik i gennemsnit (som i parturnering). Farver under 0,1 stik fra den bedste er lige gode og alle rigtige; fra niveau 3 er det profilens kort i de farver. Et forkert svar viser, hvad det koster i stik i snit.',
                `The solution in Find the lead is computed double dummy on 100 deals of the other three hands that fit the bidding, by the method of Bird and Anthias' Winning Notrump Leads and Winning Suit Contract Leads. The table shows for each suit the average tricks for the defence and the chance of defeating the contract, and the best lead gives the most tricks on average (as at pairs). Suits within 0.1 tricks of the best are equally good and all right; from level 3 it is the profile's card in those suits. A wrong answer shows what it costs in tricks on average.`,
              ),
              tx(
                'Mod de to lilleslemmer er facit chancen for at sætte kontrakten, regnet på 400 fordelinger. Udspil inden for 2 procentpoint af det bedste er lige gode, og en opgave bruges kun, når mindst én farve er 5 procentpoint dårligere.',
                'Against the two small slams the solution is the chance of defeating the contract, computed on 400 deals. Leads within 2 percentage points of the best are equally good, and a task is used only when at least one suit is 5 percentage points worse.',
              ),
              tx(
                'Markeringer indgår ikke i Find udspillet, fordi dobbeltdummy ikke regner med dem: alle kort er synlige. Kortet i en farve følger profilens udspilsregel, så profilen Kompendiet spiller ALA ud mod sans.',
                `Signals are not part of Find the lead, because double dummy does not account for them: all cards are visible. The card in a suit follows your profile's lead rule, so the Compendium profile leads ALA against notrump.`,
              ),
              tx(
                'Forklaringen nævner Kompendiets råd efter meldeforløbet med siden. Er dobbeltdummy og Kompendiet uenige, er dobbeltdummy facit, og de opgaver kommer først fra niveau 4.',
                `The explanation names the Compendium's advice after the bidding with the page. When double dummy and the Compendium disagree, double dummy is the solution, and those tasks only appear from level 4.`,
              ),
              tx(
                'Som baggrund: i simuleringerne bag MODEL.md (afsnit 7), med dobbeltdummy på tilfældige fordelinger uden meldeforløb, er forskellen mellem det bedste og det dårligste udspil i tætte kontrakter i gennemsnit 1,33 stik mod 3NT og 0,98 stik mod 4 i major, og trumfudspil er det svageste mod 4 i major. Tallene er ikke facit i øvelsen, fordi fordelingerne ikke er udvalgt efter meldingerne.',
                'As background: in the simulations behind MODEL.md (section 7), double dummy on random deals without bidding, the difference between the best and the worst lead in close contracts is 1.33 tricks on average against 3NT and 0.98 tricks against 4 of a major, and a trump lead is the weakest against 4 of a major. The figures are not the solution in the exercise, because the deals are not selected by the bidding.',
              ),
              tx(
                'Dobbeltdummy kender alle fire hænder. Et udspil, der sætter spilføreren på et gæt, kan derfor være bedre ved bordet, end tallene viser.',
                'Double dummy sees all four hands, so a lead that leaves declarer a guess can be better at the table than the figures show.',
              ),
              tx('Sessionen: fire opgaver, først højst to øvelser til repetition og så opgaver på dit niveau. Niveauet stiger, når over 90 % af de seneste 20 svar er rigtige, og falder under 80 %.', 'The session: four tasks, first at most two exercises for review and then tasks at your level. Your level rises when more than 90% of your last 20 answers are right, and falls below 80%.'),
              tx('Profil og metoder vælges med tandhjulet på Modspil.', 'Profile and methods are chosen with the gear on Defence.'),
            ]}
          />
        </>
      ),
    },
    {
      // Spilplan (SPEC-spilplan.md, trin 3).
      title: tx('Spilplan', 'Game plan'),
      body: (
        <>
          <p>
            {tx(
              'Spilplan er et selvstændigt spor i gruppen Spilføring. Det træner regnskabet før første stik: de sikre stik i sans, trumfhåndens tabere i farve og kilden til det manglende stik. Det har sin egen daglige session, streak og XP.',
              'Game plan is a separate track in the group Declarer play. It trains the count before the first trick: the sure tricks in notrump, the trump hand’s losers in a suit contract and the source of the missing trick. It has its own daily session, streak and XP.',
            )}
          </p>
          <List
            items={[
              tx(
                'Opgavetyperne: Én farve (sikre stik eller tabere i én farve), Tæl stikkene (sikre stik i 3NT), Tæl taberne (trumfhåndens tabere i 4♥ og 4♠) og Find kilden (farverne, der kan give det manglende stik, i 3NT og 4♥/4♠).',
                'The task types: One suit (sure tricks or losers in one suit), Count the tricks (sure tricks in 3NT), Count the losers (the trump hand’s losers in 4♥ and 4♠) and Find the source (the suits that can provide the missing trick, in 3NT and 4♥/4♠).',
              ),
              tx(
                'Dagens session har fire opgaver, én af hver type i tilfældig rækkefølge. Med Vælg selv på sporets forside er alle fire opgaver af samme type.',
                'Today’s session has four tasks, one of each type in random order. With Choose a type on the track’s front page, all four tasks are of the same type.',
              ),
              tx(
                'Første gang Tæl stikkene, Tæl taberne og Find kilden trænes, er første opgave en fast øvehånd. Bagefter kommer hænderne fra et datasæt med 300 hænder i 3NT og 300 i 4♥/4♠.',
                'The first time Count the tricks, Count the losers and Find the source are trained, the first task is a fixed practice deal. After that the hands come from a data set with 300 hands in 3NT and 300 in 4♥/4♠.',
              ),
              tx(
                'Et forkert eller halvt rigtigt svar lægger hånden i bunken til repetition, og den kommer igen efter 1, 2, 4, 8 og 16 dage. Rigtigt giver 10 XP og halvt rigtigt 5 XP; Spilplan har ingen niveauer.',
                'A wrong or half-right answer puts the hand in the review deck, and it comes back after 1, 2, 4, 8 and 16 days. Right gives 10 XP and half right 5 XP; Game plan has no levels.',
              ),
              tx(
                'Facit viser regnskabet farve for farve, kilderne med chancen for ét og to stik mere fra Farvebehandlings løser, hænderne og dobbeltdummy på 50 fordelinger af Øst–Vests kort. Vest og Øst er skjult, til spillet er spillet til ende, eller Vis alle fire hænder er trykket. Om tallene forklarer, hvad tallene ikke regner med.',
                'The solution shows the count suit by suit, the sources with the odds of one and two more tricks from the Suit combinations solver, the hands and double dummy on 50 deals of the East–West cards. West and East are hidden until the deal is played to the end or Show all four hands is pressed. About the numbers explains what the numbers do not take into account.',
              ),
              tx('Sikkerhedskopien findes under Dine data.', 'The backup is found under Your data.'),
            ]}
          />
        </>
      ),
    },
    {
      title: tx('Sprog og hjælp', 'Language and help'),
      body: (
        <List
          items={[
            tx('Sprogknappen i topbjælken skifter mellem dansk og engelsk. Valget gemmes og gælder hele www.kontraktbridge.dk.', 'The language button in the top bar switches between Danish and English. The choice is saved and applies to all of www.kontraktbridge.dk.'),
            tx('På engelsk vises honnørerne som A K Q J; på dansk som E K D B.', 'In English the honours are shown as A K Q J; in Danish as E K D B.'),
            tx('Et ⓘ ved et element viser en kort forklaring; et nyt tryk skjuler den.', 'An ⓘ next to an element shows a short explanation; tap again to hide it.'),
          ]}
        />
      ),
    },
    {
      title: tx('Dine data', 'Your data'),
      body: (
        <List
          items={[
            tx('Alt ligger i din browser på denne enhed. Hver træner har sine egne data, og én eksport gemmer dem alle.', 'Everything is stored in your browser on this device. Each trainer has its own data, and one export saves them all.'),
            tx('En jævnlig eksport sikrer dine data: Dine data → Gem som fil. Siden åbnes nederst på Trænere.', 'A regular export keeps your data safe: Your data → Save to file. The page opens at the bottom of Trainers.'),
            tx('Appen beder browseren om fast lagring og minder dig om at eksportere, når det er over en måned siden.', 'The app asks the browser for persistent storage and reminds you to export when it has been more than a month.'),
            tx('En ny version vises som en knap øverst på siderne; appen genindlæser aldrig midt i en session.', 'A new version shows up as a button at the top of the pages; the app never reloads in the middle of a session.'),
          ]}
        />
      ),
    },
  ];
}

/** Den samlede vejledning: hvert afsnit kan foldes ud. */
export function GuideScreen() {
  const list = sections();
  // Fra 1000 px (SPEC-bred-layout.md): indholdsfortegnelsen åbner afsnittet og ruller til det uden at ændre adressen.
  const show = (event: MouseEvent, i: number) => {
    event.preventDefault();
    const details = document.getElementById(`guide-${i}`) as HTMLDetailsElement | null;
    if (!details) return;
    details.open = true;
    details.scrollIntoView?.({ block: 'start' });
  };
  return (
    <Ramme className="screen guide wide-screen">
      <header className="screen-head">
        <h1>{tx('Vejledning', 'Guide')}</h1>
      </header>
      <div className="guide-cols">
        <BoardColumn>
          <nav className="guide-toc" aria-label={tx('Indhold', 'Contents')}>
            <h2>{tx('Indhold', 'Contents')}</h2>
            <ul>
              {list.map((s, i) => (
                <li key={s.title}>
                  <a href={`#guide-${i}`} onClick={(event) => show(event, i)}>
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </BoardColumn>
        <section className="card">
          {list.map((s, i) => (
            <details key={s.title} id={`guide-${i}`} open={i === 0}>
              <summary>{s.title}</summary>
              {s.body}
            </details>
          ))}
        </section>
      </div>
    </Ramme>
  );
}
