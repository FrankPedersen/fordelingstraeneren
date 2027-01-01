import { tx } from '../../../i18n';
import type { InfoTopic } from '../../../ui/Info';
import type { Tekst } from '../../model/forklaring';
import type { Svar } from '../trumf';

/** Al tekst til "Træk trumf eller vent?". */
export const TT = {
  titel: () => tx('Træk trumf eller vent?', 'Draw trumps or wait?'),
  intro: () => tx('Udspillet ligger på bordet. Du vælger, hvad der skal ske, før modparten får trumferne at se.', 'The lead is on the table. You choose what comes first in the trump contract.'),
  loest: (n: number, af: number) => tx(`${n} af ${af} løst`, `${n} of ${af} solved`),
  start: () => tx('Start med spil 1', 'Start with deal 1'),
  fortsaet: (n: number) => tx(`Fortsæt med spil ${n}`, `Continue with deal ${n}`),
  igen: () => tx('Gå igennem spillene igen', 'Go through the deals again'),
  spilAf: (n: number, af: number) => tx(`Spil ${n} af ${af}`, `Deal ${n} of ${af}`),
  hjaelp: (): InfoTopic[] => [
    {
      id: 'hvad',
      title: tx('Hvad øves?', 'What is practised?'),
      text: tx('Hvornår trumf skal trækkes, og hvornår det skal vente. Du er Syd og spilfører i 4♠ eller 4♥.', 'When to draw trumps and when to wait. You are South, declarer in 4♠ or 4♥.'),
    },
    {
      id: 'regel',
      title: tx('Huskereglen', 'The rule of thumb'),
      text: tx('Trumf trækkes, medmindre der er en grund til at vente. Grunden kan være trumfning på bordet, et afkast, en sidefarve, der bruger bordets indkomst, eller krydstrumfning, hvor begge hænder tager trumfstik hver for sig, eller omvendt trumfning, hvor man trumfer på den lange trumfhånd og trækker modpartens trumf med bordets.', "Trumps are drawn unless there is a reason to wait. The reason may be a ruff in dummy, a discard, a side suit that needs dummy's entry, or a cross-ruff, where both hands score their trumps separately, or a dummy reversal, where you ruff in the long trump hand and draw the trumps with dummy’s."),
    },
    {
      id: 'kontrol',
      title: tx('Hvornår trumfes der ikke?', 'When not to ruff?'),
      text: tx('Har hånden kun fire trumfer, kan en trumfning koste kontrollen over trumfen. Er der en sikker taber, kastes den i stedet, og bordet trumfer næste gang.', 'With only four trumps in hand, a ruff can cost control of the trump suit. If there is a sure loser, it is discarded instead, and dummy ruffs the next round.'),
    },
    {
      id: 'taber',
      title: tx('Hvad er taber på taber?', 'What is loser on loser?'),
      text: tx('Et kort, der alligevel skal tabes, kastes i modpartens stik i stedet for at trumfe. På bordet hjælper det, når den næste modspiller ellers kan overtrumfe.', 'A card that must be lost anyway goes on a trick the defenders win, instead of a ruff. In dummy it helps when the next defender could otherwise overruff.'),
    },
    {
      id: 'tal',
      title: tx('Hvor kommer tallene fra?', 'Where do the numbers come from?'),
      text: tx('Planen er prøvet i tilfældige fordelinger af modpartens kort med bedste modspil. Resten af spillet er regnet med åbne kort, så tallene er lidt i spilførerens favør.', "The plan is tried on random layouts of the defenders' cards against best defence. The rest of the play is computed with open cards, so the numbers favour declarer slightly."),
    },
  ],
  kryds: () => tx('Krydstrumfning', 'Cross-ruff'),
  kontrol: () => tx('Trumfkontrol', 'Trump control'),
  gentager: (farve: string) => tx(`Vest fortsætter med ${farve} i andet og tredje stik.`, `West continues with ${farve} in tricks two and three.`),
  taber: () => tx('Taber på taber', 'Loser on loser'),
  tredje: (farve: string) => tx(`Vest har taget to stik i ${farve} og spiller en tredje runde. Øst har kun to ${farve}.`, `West has won two tricks in ${farve} and plays a third round. East has only two ${farve}.`),
  omvendt: () => tx('Omvendt trumfning', 'Dummy reversal'),
  spoergsmaal: () => tx('Hvad gør du først?', 'What do you do first?'),
  svar: (s: Svar) =>
    ({
      traek: tx('Træk trumf nu', 'Draw trumps now'),
      trumf: tx('Trumf tabere på bordet først', 'Ruff losers in dummy first'),
      afkast: tx('Hent et afkast først', 'Take a discard first'),
      rejs: tx('Rejs en sidefarve først', 'Set up a side suit first'),
      kryds: tx('Trumf på begge hænder først', 'Ruff in both hands first'),
      omvendt: tx('Trumf på den lange trumfhånd først', 'Ruff in the long trump hand first'),
      kontrol: tx('Kast en taber i stedet for at trumfe', 'Discard a loser instead of ruffing'),
    })[s],
  /** I trumfkontrol (t01–t04) står valget ved tredje stik, så "træk trumf" siger også, at der trumfes først. */
  svarI: (s: Svar, p: { gentager?: string; taber: boolean }) =>
    s === 'traek' && p.gentager && !p.taber ? tx('Trumf, og træk derefter trumf', 'Ruff, then draw trumps') : TT.svar(s),
  udspil: (kort: string) => tx(`Udspil ${kort}`, `Lead ${kort}`),
  midte: (kontrakt: string, udspil: string) => tx(`${kontrakt} · Udspil ${udspil}`, `${kontrakt} · Lead ${udspil}`),
  rigtigt: (xp: number) => (xp > 0 ? tx(`✓ Rigtigt · +${xp} XP`, `✓ Right · +${xp} XP`) : tx('✓ Rigtigt', '✓ Right')),
  forkert: (s: string) => tx(`✗ Ikke her. Svaret er: ${s}.`, `✗ Not here. The answer is: ${s}.`),
  tal: (s: string, n: number, af: number) => tx(`${s}: kontrakten holdt i ${n} af ${af} prøvede fordelinger.`, `${s}: the contract made in ${n} of ${af} tried layouts.`),
  proevIgen: () => tx('Prøv igen', 'Try again'),
  naeste: () => tx('Næste spil', 'Next deal'),
  tilFacit: () => tx('Tilbage til facit', 'Back to the answer'),
  tilbage: () => tx('Tilbage til Spilplan', 'Back to Game plan'),
  spilSelv: () => tx('Spil spillet selv', 'Play the deal yourself'),
  spilIgen: () => tx('Spil det igen', 'Play it again'),
  dinTur: (spiller: string) => tx(`${spiller} skal spille et kort`, `${spiller} to play a card`),
  modspil: () => tx('Modspillet spiller …', 'The defenders play …'),
  stik: (ns: number, krav: number) => tx(`Nord–Syd har ${ns} af de ${krav} stik, der kræves.`, `North–South have ${ns} of the ${krav} tricks needed.`),
  resultat: (ns: number, krav: number) =>
    ns >= krav ? tx(`Kontrakten holdt med ${ns} stik.`, `The contract made with ${ns} tricks.`) : tx(`Kontrakten gik ned med ${ns} stik.`, `The contract failed with ${ns} tricks.`),
  fejl: () => tx('Modspillet kunne ikke regnes; spillet kan spilles igen.', 'The defence could not be computed; the deal can be played again.'),
  bordet: () => tx('Nord · bordet', 'North · dummy'),
  vest: () => tx('Vest', 'West'),
  oest: () => tx('Øst', 'East'),
  syd: () => tx('Syd · dig', 'South · you'),
  kort: (n: number) => tx(`${n} kort`, `${n} cards`),
};

/** Forklaringen pr. spil: hvorfor og planen. Honnører skrives E K D B. */
export const FORKLARING: Record<string, { hvorfor: Tekst; plan: Tekst }> = {
  v01: {
    hvorfor: { da: 'Der er otte sikre stik, og der skal bruges ti. De to sidste kommer ved at trumfe to hjertere på bordet. Trækkes trumf først, er bordets trumfer væk.', en: "There are eight sure tricks and ten are needed. The last two come from ruffing two hearts in dummy. If trumps are drawn first, dummy's trumps are gone." },
    plan: { da: '♣E, ♥E og en hjerter trumfet på bordet, ind på hånden og den sidste hjerter trumfet. Derefter trækkes trumf.', en: 'The ♣A, the ♥A and a heart ruff in dummy, back to hand and ruff the last heart. Then trumps are drawn.' },
  },
  v02: {
    hvorfor: { da: 'Der er ni sikre stik. Det tiende er en hjertertrumfning på bordet, hvor der kun er to hjertere.', en: 'There are nine sure tricks. The tenth is a heart ruff in dummy, which has only two hearts.' },
    plan: { da: '♥E og en hjerter mere. Hånden nås med ♦E eller en trumf, og den tredje hjerter trumfes på bordet. Derefter trækkes trumf.', en: 'The ♥A and another heart. Back to hand with the ♦A or a trump, and the third heart is ruffed in dummy. Then trumps are drawn.' },
  },
  v03: {
    hvorfor: { da: 'Bordet har kun én ruder. To rudertrumfninger på bordet giver de to manglende stik, men kun hvis trumferne stadig er der.', en: 'Dummy has only one diamond. Two diamond ruffs in dummy give the two missing tricks, but only while the trumps are still there.' },
    plan: { da: '♦E, ruder trumfet på bordet, ind på hånden og endnu en rudertrumfning. Derefter trækkes trumf.', en: 'The ♦A, a diamond ruff in dummy, back to hand and another diamond ruff. Then trumps are drawn.' },
  },
  n01: {
    hvorfor: { da: 'Stikkene er der allerede, selv om modparten får tre klørstik. Tages hjerterne først, kan en modspiller uden flere hjertere trumfe en af dem.', en: 'The tricks are already there, even with three club losers. If the hearts are cashed first, a defender who runs out can ruff one.' },
    plan: { da: 'Trumf i tre runder, derefter hjerterne.', en: 'Three rounds of trumps, then the hearts.' },
  },
  n02: {
    hvorfor: { da: 'Der er ti stik fra toppen: fem trumfer, fire rudere og ♣E. Tages ruderne først, kan modparten trumfe en af dem.', en: 'There are ten top tricks: five trumps, four diamonds and the ♣A. If the diamonds are cashed first, a defender can ruff one.' },
    plan: { da: 'Trumf, til modparten er tom, derefter ruder.', en: 'Trumps until the defenders have none, then diamonds.' },
  },
  n03: {
    hvorfor: { da: 'Ti stik ligger klar, selv om modparten får tre klørstik. Trækkes trumf først, kan hjerterne ikke blive trumfet.', en: 'Ten tricks are ready, even with three club losers. With trumps drawn first, the hearts cannot be ruffed.' },
    plan: { da: 'Trumf først, derefter hjerterne.', en: 'Trumps first, then the hearts.' },
  },
  a01: {
    hvorfor: { da: 'Der er fire mulige tabere: ♠E, en ruder og to klør. Den tredje hjerter kan tage en af dem, men kun før modparten kommer ind på ♠E.', en: 'There are four possible losers: the ♠A, a diamond and two clubs. The third heart can take care of one, but only before the defenders get in with the ♠A.' },
    plan: { da: '♦E, derefter ♥E, ♥K og ♥D med en taber kastet af. Så trækkes trumf.', en: 'The ♦A, then the ♥A, ♥K and ♥Q, discarding a loser. Then trumps are drawn.' },
  },
  a02: {
    hvorfor: { da: 'Der er fire mulige tabere: ♠E, to hjertere og en ruder. Den tredje klør kan tage en hjerter, før modparten kommer ind.', en: 'There are four possible losers: the ♠A, two hearts and a diamond. The third club can take a heart before the defenders get in.' },
    plan: { da: '♦E, derefter klørhonnørerne med en hjerter kastet af. Så trækkes trumf.', en: 'The ♦A, then the club honours, discarding a heart. Then trumps are drawn.' },
  },
  a03: {
    hvorfor: { da: 'Trumfesset mangler, og der er tabere i ruder og klør. Den tredje spar fra bordet tager en af dem, før modparten kommer ind.', en: "The trump ace is missing, and there are losers in diamonds and clubs. Dummy's third spade takes one of them before the defenders get in." },
    plan: { da: '♦E, derefter ♠E, ♠K og ♠D med en taber kastet af. Så trækkes trumf.', en: 'The ♦A, then the ♠A, ♠K and ♠Q, discarding a loser. Then trumps are drawn.' },
  },
  r01: {
    hvorfor: { da: 'Ruderen på bordet kan give de manglende stik, men ♦E skal ud først. ♠K er vejen ind til de rejste stik, så den må ikke bruges på at trække trumf.', en: "Dummy's diamonds can provide the missing tricks, but the ♦A has to go first. The ♠K is the way back to them, so it must not be spent drawing trumps." },
    plan: { da: '♣E, derefter ♦4 fra hånden til bordet, og der fortsættes, til esset er ude. Så trækkes trumf, med ♠K som indkomst til resten af farven.', en: 'The ♣A, then the ♦4 to dummy, continuing until the ace is gone. Then trumps, keeping the ♠K as the entry to the rest of the suit.' },
  },
  r02: {
    hvorfor: { da: 'Hjerteren på bordet kan give de manglende stik, men ♥E skal ud først. ♠K er vejen ind til de rejste stik, så den må ikke bruges på at trække trumf.', en: "Dummy's hearts can provide the missing tricks, but the ♥A has to go first. The ♠K is the way back to them, so it must not be spent drawing trumps." },
    plan: { da: '♣E, derefter ♥4 fra hånden til bordet, og der fortsættes, til esset er ude. Så trækkes trumf, med ♠K som indkomst til resten af farven.', en: 'The ♣A, then the ♥4 to dummy, continuing until the ace is gone. Then trumps, keeping the ♠K as the entry to the rest of the suit.' },
  },
  r03: {
    hvorfor: { da: 'Ruderen på bordet kan give de manglende stik, men ♦E skal ud først. ♥K er vejen ind til de rejste stik, så den må ikke bruges på at trække trumf.', en: "Dummy's diamonds can provide the missing tricks, but the ♦A has to go first. The ♥K is the way back to them, so it must not be spent drawing trumps." },
    plan: { da: '♣E, derefter ♦4 fra hånden til bordet, og der fortsættes, til esset er ude. Så trækkes trumf, med ♥K som indkomst til resten af farven.', en: 'The ♣A, then the ♦4 to dummy, continuing until the ace is gone. Then trumps, keeping the ♥K as the entry to the rest of the suit.' },
  },
  k01: {
    hvorfor: { da: 'Uden for trumf er der tre sikre stik: ♥E, ♦E og ♣E. Trumferne skal tage stikkene hver for sig, hjerter på bordet og ruder på hånden.', en: 'There are three sure tricks outside trumps: the ♥A, ♦A and ♣A. The trumps have to score separately, hearts in dummy and diamonds in hand.' },
    plan: { da: '♣E, ♥E og ♦E tages, og derefter trumfes der skiftevis. Trumferne trækkes ikke.', en: 'The ♣A, ♥A and ♦A are cashed, then ruffs go back and forth. Trumps are not drawn.' },
  },
  k02: {
    hvorfor: { da: 'Uden for trumf er der tre sikre stik: ♠E, ♦E og ♣E. Trumferne skal tage stikkene hver for sig, ruder på bordet og spar på hånden.', en: 'There are three sure tricks outside trumps: the ♠A, ♦A and ♣A. The trumps have to score separately, diamonds in dummy and spades in hand.' },
    plan: { da: '♣E, ♠E og ♦E tages, og derefter trumfes der skiftevis. Trumferne trækkes ikke.', en: 'The ♣A, ♠A and ♦A are cashed, then ruffs go back and forth. Trumps are not drawn.' },
  },
  k03: {
    hvorfor: { da: 'Uden for trumf er der tre sikre stik: ♥E, ♦E og ♣E. Trumferne skal tage stikkene hver for sig, hjerter på bordet og ruder på hånden.', en: 'There are three sure tricks outside trumps: the ♥A, ♦A and ♣A. The trumps have to score separately, hearts in dummy and diamonds in hand.' },
    plan: { da: '♣E, ♥E og ♦E tages, og derefter trumfes der skiftevis. Trumferne trækkes ikke.', en: 'The ♣A, ♥A and ♦A are cashed, then ruffs go back and forth. Trumps are not drawn.' },
  },
  o04: {
    hvorfor: { da: 'Der er kun ni sikre stik: fem trumfstik (ét for hver trumf på den lange hånd) og ♠E, ♦E, ♦K og ♦D. Bordet har kun to trumfer tilbage efter udspillet. Trumfes der tre gange på hånden, og tager de to bagefter modpartens, giver trumfen seks stik, når modpartens fem trumfer sidder 3-2.', en: 'There are only nine sure tricks: five trump tricks (one for each trump in the long hand) and the ♠A, ♦A, ♦K and ♦Q. Dummy has only two trumps left after the lead. Ruffing three times in hand, and then drawing trumps with those two, makes six trump tricks when the defenders’ five trumps break 3-2.' },
    plan: { da: '♠E tages, og en spar trumfes på hånden, tre gange i alt med bordets indkomster imellem. Derefter trækkes de sidste trumfer med bordets trumfer.', en: "The ♠A is cashed and a spade is ruffed in hand, three times in all, using dummy's entries in between. The last trumps are then drawn with dummy's." },
  },
  o05: {
    hvorfor: { da: 'Der er kun ni sikre stik: fem trumfstik (ét for hver trumf på den lange hånd) og ♦E, ♦K, ♦D og ♣E. Trumfes der tre gange på hånden, og tager bordets tre trumfer bagefter modpartens, giver trumfen seks stik, når modpartens fem trumfer sidder 3-2. Bordet kan først trumfe i fjerde hjerter, og modparten kan bruge de tre tabte stik til at trække bordets trumfer.', en: "There are only nine sure tricks: five trump tricks (one for each trump in the long hand) and the ♦A, ♦K, ♦Q and ♣A. Ruffing three times in hand, and then drawing trumps with the three in dummy, makes six trump tricks when the defenders’ five trumps break 3-2. Dummy can only ruff the fourth heart, and the defenders can use the three lost tricks to pull dummy's trumps." },
    plan: { da: '♣E tages, og en klør trumfes på hånden, tre gange i alt med bordets indkomster imellem. Derefter trækkes de sidste trumfer med bordets trumfer.', en: "The ♣A is cashed and a club is ruffed in hand, three times in all, using dummy's entries in between. The last trumps are then drawn with dummy's." },
  },
  o06: {
    hvorfor: { da: 'Der er kun ni sikre stik: fem trumfstik (ét for hver trumf på den lange hånd) og ♦E, ♣E, ♣K og ♣D. Trumfes der tre gange på hånden, og tager bordets tre trumfer bagefter modpartens, giver trumfen seks stik, når modpartens fem trumfer sidder 3-2.', en: 'There are only nine sure tricks: five trump tricks (one for each trump in the long hand) and the ♦A, ♣A, ♣K and ♣Q. Ruffing three times in hand, and then drawing trumps with the three in dummy, makes six trump tricks when the defenders’ five trumps break 3-2.' },
    plan: { da: '♦E tages, og en ruder trumfes på hånden, tre gange i alt med bordets indkomster imellem. Derefter trækkes de sidste trumfer med bordets trumfer.', en: "The ♦A is cashed and a diamond is ruffed in hand, three times in all, using dummy's entries in between. The last trumps are then drawn with dummy's." },
  },
  o07: {
    hvorfor: { da: 'Der er kun ni sikre stik: fem trumfstik (ét for hver trumf på den lange hånd) og ♥E, ♣E, ♣K og ♣D. Trumfes der tre gange på hånden, og tager bordets tre trumfer bagefter modpartens, giver trumfen seks stik, når modpartens fem trumfer sidder 3-2. Bordet kan først trumfe i fjerde ruder, og modparten kan bruge de tre tabte stik til at trække bordets trumfer.', en: "There are only nine sure tricks: five trump tricks (one for each trump in the long hand) and the ♥A, ♣A, ♣K and ♣Q. Ruffing three times in hand, and then drawing trumps with the three in dummy, makes six trump tricks when the defenders’ five trumps break 3-2. Dummy can only ruff the fourth diamond, and the defenders can use the three lost tricks to pull dummy's trumps." },
    plan: { da: '♥E tages, og en hjerter trumfes på hånden, tre gange i alt med bordets indkomster imellem. Derefter trækkes de sidste trumfer med bordets trumfer.', en: "The ♥A is cashed and a heart is ruffed in hand, three times in all, using dummy's entries in between. The last trumps are then drawn with dummy's." },
  },
  o08: {
    hvorfor: { da: 'Der er kun ni sikre stik: fem trumfstik (ét for hver trumf på den lange hånd) og ♦E, ♣E, ♣K og ♣D. Bordet har kun to trumfer tilbage efter udspillet. Trumfes der tre gange på hånden, og tager de to bagefter modpartens, giver trumfen seks stik, når modpartens fem trumfer sidder 3-2.', en: 'There are only nine sure tricks: five trump tricks (one for each trump in the long hand) and the ♦A, ♣A, ♣K and ♣Q. Dummy has only two trumps left after the lead. Ruffing three times in hand, and then drawing trumps with those two, makes six trump tricks when the defenders’ five trumps break 3-2.' },
    plan: { da: '♦E tages, og en ruder trumfes på hånden, tre gange i alt med bordets indkomster imellem. Derefter trækkes de sidste trumfer med bordets trumfer.', en: "The ♦A is cashed and a diamond is ruffed in hand, three times in all, using dummy's entries in between. The last trumps are then drawn with dummy's." },
  },
  o09: {
    hvorfor: { da: 'Der er kun ni sikre stik: fem trumfstik (ét for hver trumf på den lange hånd) og ♦E, ♦K, ♦D og ♣E. Trumfes der tre gange på hånden, og tager bordets tre trumfer bagefter modpartens, giver trumfen seks stik, når modpartens fem trumfer sidder 3-2. Bordet kan først trumfe i fjerde spar, og modparten kan bruge de tre tabte stik til at trække bordets trumfer.', en: "There are only nine sure tricks: five trump tricks (one for each trump in the long hand) and the ♦A, ♦K, ♦Q and ♣A. Ruffing three times in hand, and then drawing trumps with the three in dummy, makes six trump tricks when the defenders’ five trumps break 3-2. Dummy can only ruff the fourth spade, and the defenders can use the three lost tricks to pull dummy's trumps." },
    plan: { da: '♣E tages, og en klør trumfes på hånden, tre gange i alt med bordets indkomster imellem. Derefter trækkes de sidste trumfer med bordets trumfer.', en: "The ♣A is cashed and a club is ruffed in hand, three times in all, using dummy's entries in between. The last trumps are then drawn with dummy's." },
  },
  t01: {
    hvorfor: { da: 'Der er ti sikre stik, og ♥4 er en sikker taber. Trumfes der i tredje ruder, er der kun tre trumfer tilbage på hånden. Har en modspiller fire trumfer, mister du kontrollen over trumfen.', en: 'There are ten sure tricks, and the ♥4 is a sure loser. Ruffing the third diamond leaves only three trumps in hand. If a defender has four trumps, you lose control of the trump suit.' },
    plan: { da: '♥4 kastes i tredje ruder. Spiller modparten ruder en fjerde gang, trumfer bordet. Derefter trækkes trumf, og sidefarverne tages.', en: 'The ♥4 is discarded on the third diamond. If the defenders play a fourth diamond, dummy ruffs. Then trumps are drawn and the side suits are cashed.' },
  },
  t02: {
    hvorfor: { da: 'Der er ti sikre stik, og ♣4 er en sikker taber. Trumfes der i tredje hjerter, er der kun tre trumfer tilbage på hånden. Har en modspiller fire trumfer, mister du kontrollen over trumfen.', en: 'There are ten sure tricks, and the ♣4 is a sure loser. Ruffing the third heart leaves only three trumps in hand. If a defender has four trumps, you lose control of the trump suit.' },
    plan: { da: '♣4 kastes i tredje hjerter. Spiller modparten hjerter en fjerde gang, trumfer bordet. Derefter trækkes trumf, og sidefarverne tages.', en: 'The ♣4 is discarded on the third heart. If the defenders play a fourth heart, dummy ruffs. Then trumps are drawn and the side suits are cashed.' },
  },
  t03: {
    hvorfor: { da: 'Der er ti sikre stik, og ♦4 er en sikker taber. Trumfes der i tredje spar, er der kun tre trumfer tilbage på hånden. Har en modspiller fire trumfer, mister du kontrollen over trumfen.', en: 'There are ten sure tricks, and the ♦4 is a sure loser. Ruffing the third spade leaves only three trumps in hand. If a defender has four trumps, you lose control of the trump suit.' },
    plan: { da: '♦4 kastes i tredje spar. Spiller modparten spar en fjerde gang, trumfer bordet. Derefter trækkes trumf, og sidefarverne tages.', en: 'The ♦4 is discarded on the third spade. If the defenders play a fourth spade, dummy ruffs. Then trumps are drawn and the side suits are cashed.' },
  },
  t04: {
    hvorfor: { da: 'Der er kun tre tabere: to hjertere og ♠E. Ingen af de andre kort på hånden er en taber, så et afkast giver bare et fjerde stik væk. Med seks trumfer på hånden er der råd til at trumfe.', en: 'There are only three losers: two hearts and the ♠A. No other card in hand is a loser, so a discard just gives away a fourth trick. With six trumps in hand, there is room for the ruff.' },
    plan: { da: 'Tredje hjerter trumfes på hånden. Derefter spilles trumf, til ♠E er ude og modparten er tom.', en: 'The third heart is ruffed in hand. Then trumps are played until the ♠A is gone and the defenders have none left.' },
  },
  t05: {
    hvorfor: { da: 'Bordet har kun ♠9 6 3, så Øst kan overtrumfe med ♠10. Så får modparten to ruderstik, ♠10 og en hjerter. ♥4 på bordet kan undværes, og når den er væk, kan bordet trumfe en hjerter i stedet.', en: 'Dummy has only the ♠9 6 3, so East can overruff with the ♠10. The defenders then get two diamonds, the ♠10 and a heart. The ♥4 in dummy can be spared, and once it is gone, dummy can ruff a heart instead.' },
    plan: { da: '♥4 kastes i tredje ruder. Derefter ♥E og en hjerter trumfet på bordet. Trumf trækkes, og den sidste hjerter kastes på ♣K.', en: 'The ♥4 is discarded on the third diamond. Then the ♥A and a heart ruff in dummy. Trumps are drawn, and the last heart goes on the ♣K.' },
  },
  t06: {
    hvorfor: { da: 'Bordet har kun ♥9 5 4, så Øst kan overtrumfe med ♥10. Så får modparten to sparstik, ♥10 og en klør. ♣3 på bordet kan undværes, og når den er væk, kan bordet trumfe en klør i stedet.', en: 'Dummy has only the ♥9 5 4, so East can overruff with the ♥10. The defenders then get two spades, the ♥10 and a club. The ♣3 in dummy can be spared, and once it is gone, dummy can ruff a club instead.' },
    plan: { da: '♣3 kastes i tredje spar. Derefter ♣E og ♣7 trumfet på bordet, og så trækkes trumf.', en: 'The ♣3 is discarded on the third spade. Then the ♣A, the ♣7 ruffed in dummy, and trumps are drawn.' },
  },
  t07: {
    hvorfor: { da: 'Bordets trumfer er ♠D B 10, så Øst kan kun overtrumfe med ♠E, og det stik får modparten alligevel. Kastes en ruder i stedet, får modparten tre hjerterstik og ♠E.', en: "Dummy's trumps are the ♠Q J 10, so East can only overruff with the ♠A, and the defenders win that trick anyway. If a diamond is discarded instead, the defenders get three hearts and the ♠A." },
    plan: { da: 'Den tredje hjerter trumfes på bordet. Derefter spilles trumf, til modparten er tom, og ♦7 kastes på klørene.', en: 'The third heart is ruffed in dummy. Then trumps are played until the defenders have none, and the ♦7 goes on the clubs.' },
  },
  k04: {
    hvorfor: { da: 'Uden for trumf er der tre sikre stik: ♥E, ♦E og ♣E. Trumferne skal tage stikkene hver for sig, hjerter på bordet og ruder på hånden.', en: 'There are three sure tricks outside trumps: the ♥A, ♦A and ♣A. The trumps have to score separately, hearts in dummy and diamonds in hand.' },
    plan: { da: '♣E, ♥E og ♦E tages, og derefter trumfes der skiftevis. Trumferne trækkes ikke.', en: 'The ♣A, ♥A and ♦A are cashed, then ruffs go back and forth. Trumps are not drawn.' },
  },
  k05: {
    hvorfor: { da: 'Uden for trumf er der tre sikre stik: ♠E, ♦E og ♣E. Trumferne skal tage stikkene hver for sig, spar på bordet og ruder på hånden.', en: 'There are three sure tricks outside trumps: the ♠A, ♦A and ♣A. The trumps have to score separately, spades in dummy and diamonds in hand.' },
    plan: { da: '♣E, ♠E og ♦E tages, og derefter trumfes der skiftevis. Trumferne trækkes ikke.', en: 'The ♣A, ♠A and ♦A are cashed, then ruffs go back and forth. Trumps are not drawn.' },
  },
};
