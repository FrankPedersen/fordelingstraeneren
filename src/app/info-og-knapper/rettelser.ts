/*
 * Rettelserne i hjælpeteksterne efter rådgiverens svar på del 4 (../SPEC-navigation-og-layout.md, Afklaret; Franks
 * valg 8. dec. 2026). Accepttest 2 lægger dem oven på teksterne fra tagget, før de sammenlignes, så alt andet stadig
 * skal være som på tagget:
 *
 * - svar 1: Indstillingers hjælp står ikke længere i titlens ⓘ på Trænere, Pointregnskab og Håndevaluering. Trænere-
 *   teksten står i stedet ved titlen på appens Indstillinger; Pointregnskabs og Håndevaluerings står der allerede.
 * - svar 3, tekst 1: Modspil-gruppens eget emne på Trænere udgår, så kun sporets emne er tilbage.
 * - svar 3, tekst 2: emnerne med mere end to sætninger er lagt sammen eller delt, uden at noget indhold er fjernet.
 *
 * En rettelse rammer de steder, hvis navn passer med `steder`. `fra` er et stykke af den gamle tekst, og hver gammel
 * tekst, der indeholder det, erstattes af `til`; med `fra: null` lægges `til` til stedet.
 */

export interface Rettelse {
  steder: RegExp;
  fra: string | null;
  til: string[];
}

const ALLE = /./;

export const RETTELSER: Record<'da' | 'en', Rettelse[]> = {
  da: [
    // Find udspillet som egen øvelse (Franks ja 30. dec. 2026).
    { steder: /^modspil( \(|$)/, fra: null, til: ["Her øves udspillet alene: fire opgaver i Find udspillet på det niveau, du vælger. Svarene gemmes ikke, giver ingen XP og ændrer ikke dit tilpassede niveau."] },
    // Smith og længde i første afkast (Franks ja 28. dec. 2026): øvelsernes hjælp nævner begge aftaler.
    { steder: ALLE, fra: 'Første gang en modspiller ikke kan bekende, viser afkastet, hvilken farve han vil have spillet, efter jeres aftale om afkast.', til: ['Første gang en modspiller ikke kan bekende, viser afkastet efter jeres aftale enten, hvilken farve han vil have spillet, eller hvor mange kort han har i afkastfarven.'] },
    { steder: ALLE, fra: 'I spilførers første farve viser rækkefølgen af kortene, om modspilleren spiller passivt (lav-høj) eller aktivt (høj-lav).', til: ['I spilførers første farve viser rækkefølgen af kortene noget efter jeres aftale: passivt eller aktivt (omvendt forsinket kald), eller om udspilsfarven er god (Smith, kun mod sans).'] },
    // Samme forside i Pointregnskab og Håndevaluering (Franks ja 24. dec. 2026): niveauerne nævnes i titlens ⓘ.
    { steder: /^pointregnskab( \(|$)/, fra: null, til: ["1: ét interval og én uset honnør; 2: ét interval og flere usete honnører; 3: to intervaller, så restintervallet skal bruges; 4: løbende tælling uden regnskabspanel; 5: fuldt regnskab med længder."] },
    { steder: /^haandevaluering( \(|$)/, fra: null, til: ["1: hp og makkers krav; 2: støttepoint, og hvornår de må lægges til; 3: niveaubeslutningen; 4: farve eller sans og sammenlign metoder; 5: blandede opgaver."] },
    // Modspils forside har kun titlens ⓘ (Franks ønske 24. dec. 2026): titelteksten er delt, og niveauerne nævnes.
    { steder: /^modspil( \(|$)/, fra: "Modspil træner at tælle og aflæse som modspiller: makkers point, regel 11 og 12, udspillets længde og markeringerne efter de metoder, du vælger i Indstillinger. I Find udspillet vælger du udspillet ud fra hånden og meldeforløbet. De andre øvelser har svaret \"Kan ikke afgøres\", når kortene ikke afgør det.", til: ["Modspil træner at tælle og aflæse som modspiller: makkers point, regel 11 og 12, udspillets længde og markeringerne efter de metoder, du vælger i Indstillinger.", "I Find udspillet vælger du udspillet ud fra hånden og meldeforløbet. De andre øvelser har svaret \"Kan ikke afgøres\", når kortene ikke afgør det."] },
    { steder: /^modspil( \(|$)/, fra: null, til: ["1: makkers point, regel 11 og 12 og udspillets længde; 2: markeringerne og Vælg kortet; 3: første afkast, forsinket kald og \"kan ikke afgøres\"; 4: meldingerne indskrænker svaret; 5: tvetydige markeringer."] },
    // Kortføring i Modspil (SPEC-kortfoering-i-modspil.md, 28. dec. 2026).
    { steder: /^modspil( \(|$)/, fra: null, til: ["Opgaver i selve modspillet: hvornår stikkene tages, hvornår esset holdes tilbage, og hvornår trumf er bedst. To hænder er skjulte, og facit er regnet over 1.000 fordelinger."] },
    { steder: /^Trænere /, fra: "Et selvstændigt spor om at tælle og aflæse som modspiller", til: ["Et selvstændigt spor om at tælle og aflæse som modspiller: makkers point, regel 11 og 12, udspillets længde, markeringerne efter de metoder, du vælger, og kortføring. Med egen daglig session, streak og XP."] },
    // Ingen henvisning til Planen der vinder (Franks valg 23. dec. 2026).
    { steder: ALLE, fra: "Et selvstændigt spor om regnskabet før første stik bygget på kapitel 2 i Planen der vinder: de sikre stik i sans, trumfhåndens tabere i farve og kilden til det manglende stik. Med egen daglig session, streak og XP.", til: ["Et selvstændigt spor om regnskabet før første stik: de sikre stik i sans, trumfhåndens tabere i farve og kilden til det manglende stik. Med egen daglig session, streak og XP."] },
    { steder: ALLE, fra: "Spilplan træner regnskabet før første stik bygget på kapitel 2 i Planen der vinder: de sikre stik i sans, trumfhåndens tabere i farve og kilden til det manglende stik. Facit viser regnskabet farve for farve, kilderne med chancer fra Farvebehandlings løser og dobbeltdummy med alle fire hænder.", til: ["Spilplan træner regnskabet før første stik: de sikre stik i sans, trumfhåndens tabere i farve og kilden til det manglende stik. Facit viser regnskabet farve for farve, kilderne med chancer fra Farvebehandlings løser og dobbeltdummy; Vest og Øst er skjult, til spillet er spillet til ende, eller de vises."] },
    // Ingen henvisning til "bogen" i Spilplan (Franks valg 23. dec. 2026).
    // ⓘ på alle kort på Spilplans forside (Franks ønske 29. dec. 2026).
    { steder: /^spilplan$/, fra: null, til: ["Hvornår trumf skal trækkes, og hvornår det skal vente. Du er Syd og spilfører i 4♠ eller 4♥.", "Trumf trækkes, medmindre der er en grund til at vente. Grunden kan være trumfning på bordet, et afkast, en sidefarve, der bruger bordets indkomst, eller krydstrumfning, hvor begge hænder tager trumfstik hver for sig, eller omvendt trumfning, hvor man trumfer på den lange trumfhånd og trækker modpartens trumf med bordets.", "Har hånden kun fire trumfer, kan en trumfning koste kontrollen over trumfen. Er der en sikker taber, kastes den i stedet, og bordet trumfer næste gang.", "Et kort, der alligevel skal tabes, kastes i modpartens stik i stedet for at trumfe. På bordet hjælper det, når den næste modspiller ellers kan overtrumfe.", "Planen er prøvet i tilfældige fordelinger af modpartens kort med bedste modspil. Resten af spillet er regnet med åbne kort, så tallene er lidt i spilførerens favør.", "Rækkefølgen, så en lang farve kan løbe, også når den sidder skævt. Du er Syd og spilfører i en udgang eller en lilleslem.", "De høje kort fra den korte hånd spilles først. Indgangen til den lange farve gemmes, til der er brug for den.", "Første runde af en lang farve gives væk med et lavt kort fra begge hænder. De høje kort er så stadig indgang til resten af farven.", "Farven spilles, så kontrakten også holder, når modpartens kort sidder skævt. Det kan koste et overstik, og i en parturnering er det ikke altid prisen værd.", "Bordet har ingen trumf til en knibning, så hånden trumfer sig ned på lige så mange trumfer som Øst. Til sidst spilles der ud fra bordet, og Øst må trumfe foran dig.", "Der spilles et lavt kort mod konge og dame på bordet, mens et afkast er gemt. Vest har esset og kan stikke eller lægge lavt, og begge dele koster et stik.", "Hver plan er prøvet i tilfældige fordelinger af modpartens kort med bedste modspil. Resten af spillet er regnet med åbne kort, så tallene er lidt i spilførerens favør.", "Hvert spil har 13 stik, og modhænderne er skjulte. Du spiller både Nords og Syds kort.", "Kan en honnør sidde hos begge modspillere, vælger appen til sidst, hvor den sad. Et gæt kan derfor ikke redde spillet.", "Et spil giver 10 XP, første gang det vindes.", "Stillingerne vises med åbne kort. Resten af hver stilling spilles mod det bedste modspil.", "Lektion 5 tæller, når dens stillinger under Avancerede teknikker er løst. Skvisskolen giver ingen XP.", "Du er spilfører, og appen spiller kortene. Kun det aktuelle stik ligger på bordet, og det forrige kan ses igen.", "Når en modspiller ikke bekender, kendes fordelingen i farven. Vest har 13 kort, så den sidste farve følger af de tre andre.", "Den regnes af modspillernes længder fra start. Modspillets kort antages ikke at røbe noget om damen."] },
    { steder: /^spilplan$/, fra: "er første opgave bogens spil.", til: ["Fire opgaver af den type, du trykker på. Første gang Tæl stikkene, Tæl taberne og Find kilden trænes, er første opgave en fast øvehånd. Sessionerne i Vælg selv giver også XP og tæller i streaken."] },
    { steder: /^spilplan$/, fra: "Reglerne fra kapitel 2", til: ["Reglerne, som facit i alle fire opgavetyper følger. Chancerne for farverne er regnet for hver farve for sig med Farvebehandlings løser."] },
    // Avancerede teknikker i Spilplan (19. dec. 2026): et nyt kort med sin ⓘ.
    {
      steder: /^spilplan$/,
      fra: null,
      til: [
        'Stillinger, hvor teknikken afgør, om kontrakten holder: skvis, indspil, trumfkup, taber på taber og andre spilteknikker. Alle fire hænder er åbne, og Syd er inde.',
        'Et kort, der holder kravet, er rigtigt og giver 10 XP første gang. Stillingerne står i fast rækkefølge uden for dagens session.',
        'Stiktallene i facit er regnet med åbne kort. Det rigtige kort kan kun findes, når alle hænderne kan ses.',
        'Modhænderne er skjulte, og teknikken navngives først efter spillet. I enkelte spil vælger appen til sidst, hvor en honnør sidder, så et gæt ikke redder spillet.',
      ],
    },
    // Åbne kort under Avancerede teknikker (Franks ja 30. dec. 2026).
    { steder: /^spilplan$/, fra: null, til: ['I Åbne kort spilles alle Nord–Syds kort, og efter hvert kort står der, om det holder. XP gives kun, når første forsøg går igennem uden et kort, der koster.'] },
    // Hvem har travlt? i Spilplan (23. dec. 2026, farvekontrakt 29. dec. 2026): et nyt kort med sin ⓘ.
    { steder: /^spilplan$/, fra: null, til: [
      'Udspillet ligger på bordet i 3NT eller en udgang i farve, og du svarer på ét spørgsmål om tempo, hold-up, den farlige hånd eller rækkefølgen af chancer. Et spil giver 10 XP, første gang det besvares rigtigt.',
      'Hver plan følges uden at se modhænderne og prøves mod 1.000 fordelinger, der passer til udspillet og det, opgaven oplyser. Modspillet ser alle kort, så tallene er forsigtige.',
    ] },
    // Vælg et bestemt niveau i Fordeling (15. dec. 2026): et nyt kort med sin ⓘ.
    { steder: /^fordeling$/, fra: null, til: ['En session med fire opgaver af ét niveau, også et over dit eget. Svarene giver ingen XP og ingen streak og ændrer hverken dit niveau eller emnernes kasser. Dagens træning står til venstre.'] },
    // Svar 1.
    { steder: /^Trænere /, fra: 'Sikkerhedskopi (eksport og import af dine data)', til: [] },
    { steder: /^pointregnskab$/, fra: 'Dit niveau, visningstiden i løbende tælling', til: [] },
    { steder: /^haandevaluering$/, fra: 'Modellen, dit niveau og Håndevalueringens egen', til: [] },
    // Svar 3, tekst 1.
    { steder: /^Trænere /, fra: 'Træner modspil: makkers point', til: [] },
    // Svar 3, tekst 2.
    {
      steder: ALLE,
      fra: 'Paladset hjælper i starten og trappes ud.',
      til: [
        'De 13 mest almindelige mønstre ligger på 13 stationer på en rute, du kender udenad, fx hjemmet eller klubben. Hver station får et navn og en scene med mønstrets billede, og paladset hjælper i starten og trappes ud.',
      ],
    },
    {
      steder: ALLE,
      fra: 'Legendariske kan også låses op',
      til: [
        'Albummet har 39 pladser, én pr. mønster, og et mønster samles, første gang det optræder i en tilfældig hånd i Lynaflæsning. Sjældne fund fejres med deres odds, og legendariske kan også låses op med tre rigtige svar.',
      ],
    },
    {
      steder: ALLE,
      fra: 'En klubaften er 25 spil × 4 hænder = 100 hænder. Her ser du',
      til: [
        'En klubaften er 25 spil × 4 hænder = 100 hænder, og her ser du, hvor mange af dem der i gennemsnit har hvert mønster. Et tryk på et mønster fremhæver dets hænder.',
      ],
    },
    {
      steder: ALLE,
      fra: 'Der kommer højst 2 nye mønstre pr. dag.',
      til: [
        'Repetition er de emner, Leitner-systemet har sat til i dag, og der kommer højst 2 nye mønstre pr. dag. Et rigtigt og hurtigt svar flytter emnet en kasse op, så det kommer igen om 1, 2, 4, 8 eller 16 dage; et forkert svar sender det tilbage til kasse 1.',
      ],
    },
    {
      steder: ALLE,
      fra: 'gøres altid færdig. Dagen tæller i din streak, når sessionen er gennemført.',
      til: [
        'En session tager ca. 5 minutter: repetition, niveauøvelse, lynrunde, 13-sudoku og status. Timeren er blød, så opgaven, du er i gang med, gøres altid færdig, og dagen tæller i din streak, når sessionen er gennemført.',
      ],
    },
    {
      steder: ALLE,
      fra: 'regnestykket (45 s), niveau (3–4 opgaver) og status.',
      til: [
        'En session tager ca. 5 minutter: opvarmning (45 s), regnestykket (45 s), niveau (3–4 opgaver) og status. Timeren er blød, så opgaven, du er i gang med, gøres altid færdig, og dagen tæller i streaken, når status vises.',
      ],
    },
    {
      steder: ALLE,
      fra: 'lynrunde (45 s), niveauopgaver (150 s) og status.',
      til: [
        'En session tager ca. 5 minutter: opvarmning (45 s), lynrunde (45 s), niveauopgaver (150 s) og status. Timeren er blød, så opgaven, du er i gang med, gøres altid færdig, og dagen tæller i streaken, når status vises.',
      ],
    },
    {
      steder: ALLE,
      fra: 'Kun intervallerne øves her, ikke konventionerne.',
      til: [
        'Meldingernes hp-intervaller fra systemfilen, fx 1NT 15–17 og pas i åbningsposition højst 11. Svaret er det interval, meldingen viser; kun intervallerne øves her, ikke konventionerne.',
      ],
    },
    {
      steder: ALLE,
      fra: 'Træning: din daglige session',
      til: [
        'Din daglige session på ca. 5 minutter med nye kombinationer og repetition.',
        'Du vælger selv, hvad du vil øve, uden at dagsplanen ændres.',
        'Enhver kombination kan slås op med linjerne, chancerne og sidningerne.',
      ],
    },
    {
      steder: ALLE,
      fra: 'Før du har mødt 4, kommer der flere samme dag.',
      til: [
        'Repetition er emner (kombination × mål), som Leitner-systemet har sat til i dag. Nye kombinationer kommer i hyppighedsorden, højst så mange om dagen, som du har valgt under Dine data (standard 2), og øves straks i hvert mål; før du har mødt 4, kommer der flere samme dag.',
      ],
    },
    {
      steder: ALLE,
      fra: 'Under Indstillinger kan Franks P-model vælges i stedet. Niveauet stiger',
      til: [
        'Håndevaluering træner at regne din hånd og at vælge niveau ud fra parrets point med hp og støttepoint: hp for begge hænder, og bordet tæller støttepoint, når det har mindst 3 trumf. Under Indstillinger kan Franks P-model vælges i stedet.',
        'Niveauet stiger, når over 90 % af de seneste 20 svar er rigtige, og falder under 80 %.',
      ],
    },
    // Tandhjul på trænerne og den fælles side Dine data (Franks valg 30. dec. 2026).
    { steder: /^pointregnskab$/, fra: null, til: ["Niveau 1: ét interval og én uset honnør. 2: flere usete honnører. 3: begge modspillere har et interval, så restintervallet skal bruges. 4: honnørerne vises én ad gangen, og regnskabspanelet er skjult. 5: fuldt regnskab med længder."] },
    { steder: /^farvebehandling$/, fra: "Eksport og import af farvebehandlings data, antallet af nye kombinationer om dagen, fast lagring og hvornår du sidst eksporterede. Fordelingssporet har sin egen eksport under Indstillinger.", til: [] },
    { steder: /^farvebehandling$/, fra: "Repetition er emner (kombination × mål), som Leitner-systemet har sat til i dag. Nye kombinationer kommer i hyppighedsorden, højst så mange om dagen, som du har valgt under Dine data (standard 2), og øves straks i hvert mål; før du har mødt 4, kommer der flere samme dag.", til: [] },
    { steder: /^farvebehandling$/, fra: null, til: ["Repetition er emner (kombination × mål), som Leitner-systemet har sat til i dag. Nye kombinationer kommer i hyppighedsorden, højst så mange om dagen, som du har valgt under Indstillinger (standard 2), og øves straks i hvert mål; før du har mødt 4, kommer der flere samme dag."] },
    { steder: /^modspil$/, fra: "Profil og metoder, niveauet og Modspils egen eksport og import. Andre spors data røres ikke.", til: [] },
    { steder: /^modspil$/, fra: null, til: ["Profil, metoder og dit niveau."] },
    { steder: /^modspil\/indstillinger$/, fra: "En eksport gemmer Modspils data som en fil; en import viser først et resumé, før dine data erstattes.", til: [] },
    { steder: /^modspil\/indstillinger$/, fra: "Profil og metoder, niveauet og Modspils egen eksport og import. Andre spors data røres ikke.", til: [] },
    { steder: /^modspil\/indstillinger$/, fra: null, til: ["Profil, metoder og dit niveau."] },
    { steder: /^haandevaluering\/indstillinger$/, fra: "Håndevaluering har sine egne data. En kopi kan eksporteres som fil; en import viser først et resumé og erstatter så dataene her. De andre spors data røres ikke.", til: [] },
    { steder: /^haandevaluering\/indstillinger$/, fra: "Modellen, dit niveau og Håndevalueringens egen eksport og import.", til: [] },
    { steder: /^haandevaluering\/indstillinger$/, fra: null, til: ["Modellen, opgaverne regnes med, og dit niveau."] },
    { steder: /^modspil \(påmindelse om eksport\)$/, fra: "Profil og metoder, niveauet og Modspils egen eksport og import. Andre spors data røres ikke.", til: [] },
    { steder: /^modspil \(påmindelse om eksport\)$/, fra: null, til: ["Profil, metoder og dit niveau."] },
    { steder: /^dine-data$/, fra: null, til: ["\"Gem som fil\" gemmer alle trænernes data i én fil. \"Hent fra fil\" viser først, hvad filen indeholder, og erstatter først dine data, når du bekræfter; en fil fra én træner erstatter kun den træners data."] },
    { steder: /^fordeling\/indstillinger$/, fra: null, til: ["\"Til jeg trykker Klar\": hånden står, til du er klar, og svartiden måles derfra. \"Kort tid\": hånden vises kun et øjeblik, og tiden tilpasser sig dig. \"Sorteret efter farve\" er en hjælp i starten.", "Tærsklen er den tid, et svar højst må tage for at tælle som hurtigt. Kun hurtige rigtige svar rykker emnet op i Leitner-systemet; langsomme rigtige svar bliver stående. − og + justerer tærsklen.", "Tærsklerne for hurtige svar og visningen i Lynaflæsning. Sikkerhedskopien findes under Dine data."] },
    { steder: /^farvebehandling\/indstillinger$/, fra: null, til: ["Din daglige session på ca. 5 minutter med nye kombinationer og repetition.", "Du vælger selv, hvad du vil øve, uden at dagsplanen ændres.", "Enhver kombination kan slås op med linjerne, chancerne og sidningerne.", "Så mange nye kombinationer kommer der højst om dagen (1–10). Før du har mødt 4, kommer der flere samme dag, når dagens nye er øvet i alle mål."] },
  ],
  en: [
    // Open cards under Advanced techniques (30. dec. 2026).
    { steder: /^spilplan$/, fra: null, til: ['In Open cards every North–South card is played, and after each card it says whether it holds. XP is only given when the first attempt goes through without a costly card.'] },
    // Find udspillet som egen øvelse (Franks ja 30. dec. 2026).
    { steder: /^modspil( \(|$)/, fra: null, til: ["Here the opening lead is practised on its own: four Find the lead tasks at the level you choose. The answers are not saved, give no XP and do not change your adapted level."] },
    // Smith og længde i første afkast (Franks ja 28. dec. 2026): øvelsernes hjælp nævner begge aftaler.
    { steder: ALLE, fra: 'The first time a defender cannot follow suit, the discard shows which suit he wants played, by your discard agreement.', til: ['The first time a defender cannot follow suit, the discard shows, by your agreement, either which suit he wants played or how many cards he holds in the suit discarded.'] },
    { steder: ALLE, fra: "In declarer's first suit the order of the cards shows whether the defender plays passively (low-high) or actively (high-low).", til: ["In declarer's first suit the order of the cards shows, by your agreement, passive or active defence (reverse delayed signal) or whether the suit led is good (Smith, against notrump only)."] },
    // Samme forside i Pointregnskab og Håndevaluering (Franks ja 24. dec. 2026): niveauerne nævnes i titlens ⓘ.
    { steder: /^pointregnskab( \(|$)/, fra: null, til: ["1: one range and one unseen honour; 2: one range and several unseen honours; 3: two ranges, so the range left must be used; 4: running count without the count panel; 5: full count with lengths."] },
    { steder: /^haandevaluering( \(|$)/, fra: null, til: ["1: HCP and what partner needs; 2: support points, and when they may be added; 3: the level decision; 4: suit or notrump and compare methods; 5: mixed tasks."] },
    // Modspils forside har kun titlens ⓘ (Franks ønske 24. dec. 2026): titelteksten er delt, og niveauerne nævnes.
    { steder: /^modspil( \(|$)/, fra: "Defence trains counting and reading the cards as a defender: partner's points, the rule of 11 and 12, the length from the lead and signals by the methods you choose in Settings. In Find the lead you choose the lead from the hand and the bidding. The other exercises have the answer \"Can't tell\" when the cards do not settle it.", til: ["Defence trains counting and reading the cards as a defender: partner's points, the rule of 11 and 12, the length from the lead and signals by the methods you choose in Settings.", "In Find the lead you choose the lead from the hand and the bidding. The other exercises have the answer \"Can't tell\" when the cards do not settle it."] },
    { steder: /^modspil( \(|$)/, fra: null, til: ["1: partner's points, the rule of 11 and 12 and the length from the lead; 2: the signals and Choose the card; 3: first discard, delayed signal and \"can't tell\"; 4: the bidding narrows the answer; 5: ambiguous signals."] },
    // Kortføring i Modspil (SPEC-kortfoering-i-modspil.md, 28. dec. 2026).
    { steder: /^modspil( \(|$)/, fra: null, til: ["Problems in the defence itself: when the tricks are taken, when the ace is held up and when a trump is best. Two hands are hidden, and the answer is computed over 1,000 deals."] },
    { steder: /^Trænere /, fra: "A separate track about counting and reading the cards as a defender", til: ["A separate track about counting and reading the cards as a defender: partner's points, the rule of 11 and 12, the length from the lead, signals by the methods you choose and card play. With its own daily session, streak and XP."] },
    // Ingen henvisning til Planen der vinder (Franks valg 23. dec. 2026).
    { steder: ALLE, fra: "A separate track about the count before the first trick, based on chapter 2 of Planen der vinder: the sure tricks in notrump, the trump hand’s losers in a suit contract and the source of the missing trick. With its own daily session, streak and XP.", til: ["A separate track about the count before the first trick: the sure tricks in notrump, the trump hand’s losers in a suit contract and the source of the missing trick. With its own daily session, streak and XP."] },
    { steder: ALLE, fra: "Game plan trains the count before the first trick, based on chapter 2 of Planen der vinder: the sure tricks in notrump, the trump hand’s losers in a suit contract and the source of the missing trick. The solution shows the count suit by suit, the sources with odds from the Suit combinations solver and double dummy with all four hands.", til: ["Game plan trains the count before the first trick: the sure tricks in notrump, the trump hand’s losers in a suit contract and the source of the missing trick. The solution shows the count suit by suit, the sources with odds from the Suit combinations solver and double dummy; West and East are hidden until the deal is played to the end or they are shown."] },
    // Ingen henvisning til "bogen" i Spilplan (Franks valg 23. dec. 2026).
    // ⓘ på alle kort på Spilplans forside (Franks ønske 29. dec. 2026).
    { steder: /^spilplan$/, fra: null, til: ["When to draw trumps and when to wait. You are South, declarer in 4♠ or 4♥.", "Trumps are drawn unless there is a reason to wait. The reason may be a ruff in dummy, a discard, a side suit that needs dummy's entry, or a cross-ruff, where both hands score their trumps separately, or a dummy reversal, where you ruff in the long trump hand and draw the trumps with dummy’s.", "With only four trumps in hand, a ruff can cost control of the trump suit. If there is a sure loser, it is discarded instead, and dummy ruffs the next round.", "A card that must be lost anyway goes on a trick the defenders win, instead of a ruff. In dummy it helps when the next defender could otherwise overruff.", "The plan is tried on random layouts of the defenders' cards against best defence. The rest of the play is computed with open cards, so the numbers favour declarer slightly.", "The order of play that lets a long suit run, even when it breaks badly. You are South, declarer in a game or a small slam.", "The high cards from the short hand go first. The entry to the long suit is kept until it is needed.", "The first round of a long suit is given up with a low card from both hands. The high cards then still provide the entry to the rest of the suit.", "The suit is played so that the contract also makes when the defenders' cards break badly. It can cost an overtrick, and at matchpoints that is not always worth the price.", "Dummy has no trump for a finesse, so declarer ruffs down to as many trumps as East. At the end the lead comes from dummy, and East has to ruff in front of you.", "A low card is led towards the king and queen in dummy while a discard is kept in reserve. West has the ace and can win or play low, and either choice costs a trick.", "Each plan is tried on random layouts of the defenders' cards against best defence. The rest of the play is computed with open cards, so the numbers favour declarer slightly.", "Each deal has 13 tricks, and the defenders’ hands are hidden. You play both North’s and South’s cards.", "If either defender could hold an honour, the app decides last where it was. A guess therefore cannot save the deal.", "A deal gives 10 XP the first time it is won.", "The positions are shown with open cards. The rest of each position is played against best defence.", "Lesson 5 counts when its positions under Advanced techniques are solved. Squeeze school gives no XP.", "You are declarer and the app plays the cards. Only the current trick is on the table, and the previous one can be seen again.", "When a defender fails to follow, the split of that suit is known. West has 13 cards, so the last suit follows from the other three.", "It is worked out from the defenders’ starting lengths. The defenders’ cards are assumed to reveal nothing about the queen."] },
    { steder: /^spilplan$/, fra: "the first task is a deal from the book.", til: ["Four tasks of the type you tap. The first time Count the tricks, Count the losers and Find the source are trained, the first task is a fixed practice deal. Sessions of one type also give XP and count in the streak."] },
    { steder: /^spilplan$/, fra: "The rules from chapter 2", til: ["The rules which the solution in all four task types follows. The odds for the suits are computed for each suit on its own with the Suit combinations solver."] },
    {
      steder: /^spilplan$/,
      fra: null,
      til: [
        'Positions where the technique decides whether the contract makes: squeezes, endplays, trump coups, loser on loser and other card play techniques. All four hands are open, and South is on lead.',
        'A card that holds the requirement is right and gives 10 XP the first time. The positions come in a fixed order, outside the daily session.',
        'The trick counts in the answer are computed with open cards. The right card can only be found when all hands can be seen.',
        "The defenders' hands are hidden, and the technique is named only after the deal. In some deals the app decides last where an honour is, so a guess doesn't save the deal.",
      ],
    },
    { steder: /^spilplan$/, fra: null, til: [
      'The opening lead is on the table in 3NT or a suit game, and you answer one question about tempo, hold-up, the danger hand or the order of chances. A deal gives 10 XP the first time it is answered correctly.',
      'Each plan is followed without seeing the defenders’ hands and tried on 1,000 layouts that fit the lead and what the task tells you. The defenders see all cards, so the numbers are cautious.',
    ] },
    { steder: /^fordeling$/, fra: null, til: ['A session with four tasks of one level, also one above your own. The answers give no XP and no streak and change neither your level nor the boxes of your items. Today’s training is on the left.'] },
    { steder: /^Trænere /, fra: 'Backup (export and import of your data)', til: [] },
    { steder: /^pointregnskab$/, fra: 'Your level, the display time in the running count', til: [] },
    { steder: /^haandevaluering$/, fra: 'The model, your level and the separate export', til: [] },
    { steder: /^Trænere /, fra: "Trains defence: partner's points", til: [] },
    {
      steder: ALLE,
      fra: 'The palace helps at first and is faded out.',
      til: [
        'The 13 most common patterns lie on 13 stations along a route you know by heart, such as your home or the club. Each station gets a name and a scene with the pattern’s image, and the palace helps at first and is faded out.',
      ],
    },
    {
      steder: ALLE,
      fra: 'Legendary ones can also be unlocked',
      til: [
        'The album has 39 slots, one per pattern, and a pattern is collected the first time it appears in a random hand in Lightning reading. Rare finds are celebrated with their odds, and legendary ones can also be unlocked with three right answers.',
      ],
    },
    {
      steder: ALLE,
      fra: 'A club evening is 25 boards × 4 hands = 100 hands. Here you see',
      til: [
        'A club evening is 25 boards × 4 hands = 100 hands, and here you see how many of them have each pattern on average. Tapping a pattern highlights its hands.',
      ],
    },
    {
      steder: ALLE,
      fra: 'At most 2 new patterns arrive per day.',
      til: [
        'Review is the items the Leitner system has scheduled for today, and at most 2 new patterns arrive per day. A right and fast answer moves the item up one box, so it returns in 1, 2, 4, 8 or 16 days; a wrong answer sends it back to box 1.',
      ],
    },
    {
      steder: ALLE,
      fra: 'is always finished. The day counts in your streak when the session is complete.',
      til: [
        'A session takes about 5 minutes: review, level practice, lightning round, 13-sudoku and status. The timer is soft, so the task you are working on is always finished, and the day counts in your streak when the session is complete.',
      ],
    },
    {
      steder: ALLE,
      fra: 'the sum (45 s), level (3–4 tasks) and status.',
      til: [
        'A session takes about 5 minutes: warm-up (45 s), the sum (45 s), level (3–4 tasks) and status. The timer is soft, so the task you are working on is always finished, and the day counts in your streak when the status is shown.',
      ],
    },
    {
      steder: ALLE,
      fra: 'lightning round (45 s), level tasks (150 s) and status.',
      til: [
        'A session takes about 5 minutes: warm-up (45 s), lightning round (45 s), level tasks (150 s) and status. The timer is soft, so the task you are working on is always finished, and the day counts in your streak when the status is shown.',
      ],
    },
    {
      steder: ALLE,
      fra: 'Only the ranges are practised here, not the conventions.',
      til: [
        'The HCP ranges of the calls in the system file, e.g. 1NT 15–17 and a pass in opening position at most 11. The answer is the range the call shows; only the ranges are practised here, not the conventions.',
      ],
    },
    {
      steder: ALLE,
      fra: 'Training: your daily session',
      til: [
        'Your daily session of about 5 minutes with new combinations and review.',
        'You choose for yourself what to practise without changing the daily plan.',
        'Any combination can be looked up with the lines, the chances and the layouts.',
      ],
    },
    {
      steder: ALLE,
      fra: 'Until you have met 4, more arrive the same day.',
      til: [
        'Review is the items (combination × goal) the Leitner system has scheduled for today. New combinations arrive in order of frequency, at most as many a day as you have chosen under Your data (2 by default), and are practised at once in each goal; until you have met 4, more arrive the same day.',
      ],
    },
    {
      steder: ALLE,
      fra: "Frank's P model can be chosen under Settings instead. Your level rises",
      til: [
        "Hand evaluation trains valuing your hand and choosing the level from the pair's points with HCP and support points: HCP for both hands, and dummy counts support points when it has at least 3 trumps. Frank's P model can be chosen under Settings instead.",
        'Your level rises when more than 90% of your last 20 answers are right, and falls below 80%.',
      ],
    },
    // Tandhjul på trænerne og den fælles side Dine data (Franks valg 30. dec. 2026).
    { steder: /^pointregnskab$/, fra: null, til: ["Level 1: one range and one unseen honour. 2: several unseen honours. 3: both defenders have a range, so the range left must be used. 4: the honours are shown one at a time and the count panel is hidden. 5: full count with lengths."] },
    { steder: /^farvebehandling$/, fra: "Export and import of the suit combinations data, the number of new combinations per day, persistent storage and when you last exported. The distribution track has its own export under Settings.", til: [] },
    { steder: /^farvebehandling$/, fra: "Review is the items (combination × goal) the Leitner system has scheduled for today. New combinations arrive in order of frequency, at most as many a day as you have chosen under Your data (2 by default), and are practised at once in each goal; until you have met 4, more arrive the same day.", til: [] },
    { steder: /^farvebehandling$/, fra: null, til: ["Review is the items (combination × goal) the Leitner system has scheduled for today. New combinations arrive in order of frequency, at most as many a day as you have chosen under Settings (2 by default), and are practised at once in each goal; until you have met 4, more arrive the same day."] },
    { steder: /^modspil$/, fra: "Profile and methods, the level and the Defence export and import. Other tracks’ data are not touched.", til: [] },
    { steder: /^modspil$/, fra: null, til: ["Profile, methods and your level."] },
    { steder: /^modspil\/indstillinger$/, fra: "An export saves the Defence data as a file; an import first shows a summary before your data are replaced.", til: [] },
    { steder: /^modspil\/indstillinger$/, fra: "Profile and methods, the level and the Defence export and import. Other tracks’ data are not touched.", til: [] },
    { steder: /^modspil\/indstillinger$/, fra: null, til: ["Profile, methods and your level."] },
    { steder: /^haandevaluering\/indstillinger$/, fra: "Hand evaluation has its own data. A copy can be exported as a file; an import first shows a summary and then replaces the data here. The data of the other tracks is not touched.", til: [] },
    { steder: /^haandevaluering\/indstillinger$/, fra: "The model, your level and the separate export and import of your Hand evaluation data.", til: [] },
    { steder: /^haandevaluering\/indstillinger$/, fra: null, til: ["The model the tasks are calculated with, and your level."] },
    { steder: /^modspil \(påmindelse om eksport\)$/, fra: "Profile and methods, the level and the Defence export and import. Other tracks’ data are not touched.", til: [] },
    { steder: /^modspil \(påmindelse om eksport\)$/, fra: null, til: ["Profile, methods and your level."] },
    { steder: /^dine-data$/, fra: null, til: ["\"Save to file\" saves the data of all the trainers in one file. \"Load from file\" first shows what the file contains and only replaces your data when you confirm; a file from one trainer only replaces that trainer’s data."] },
    { steder: /^fordeling\/indstillinger$/, fra: null, til: ["\"Until I tap Ready\": the hand stays until you are ready, and the answer time is measured from then. \"Short time\": the hand is shown only for a moment, and the time adapts to you. \"Sorted by suit\" is a help at the start.", "The threshold is the longest time an answer may take to count as fast. Only fast right answers move the item up in the Leitner system; slow right answers stay where they are. − and + adjust the threshold.", "The thresholds for fast answers and the display in Lightning reading. The backup is found under Your data."] },
    { steder: /^farvebehandling\/indstillinger$/, fra: null, til: ["Any combination can be looked up with the lines, the chances and the layouts.", "At most this many new combinations arrive each day (1–10). Until you have met 4, more arrive the same day once the day’s new ones have been practised in every goal.", "You choose for yourself what to practise without changing the daily plan.", "Your daily session of about 5 minutes with new combinations and review."] },
  ],
};

/**
 * Teksterne fra tagget på stedet `sted` med rettelserne lagt oven på. `brugt` tæller, hvor mange gange hver rettelse
 * har ramt, så en rettelse, der aldrig rammer (en stavefejl i `fra`), kan findes.
 */
export function rettet(sprog: 'da' | 'en', sted: string, tekster: string[], brugt: Map<Rettelse, number>): string[] {
  let ud = [...tekster];
  for (const r of RETTELSER[sprog]) {
    if (!r.steder.test(sted)) continue;
    if (r.fra === null) {
      ud = [...ud, ...r.til];
      brugt.set(r, (brugt.get(r) ?? 0) + 1);
      continue;
    }
    const fra = r.fra;
    ud = ud.flatMap((t) => {
      if (!t.includes(fra)) return [t];
      brugt.set(r, (brugt.get(r) ?? 0) + 1);
      return r.til;
    });
  }
  return ud;
}

/** Sætningerne i en tekst: et punktum, udråbs- eller spørgsmålstegn efterfulgt af stort bogstav (ikke efter "M."). */
export const saetninger = (tekst: string) => tekst.split(/(?<=(?<!\b[A-ZÆØÅ])[.!?])\s+(?=[A-ZÆØÅ"“])/).length;
