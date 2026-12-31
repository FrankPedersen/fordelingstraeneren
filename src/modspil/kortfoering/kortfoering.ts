import type { Kort, Spiller } from '../../spilplan/dds/dds';
import type { Tekst } from '../../spilplan/model/forklaring';
import data from '../content/kortfoering.json';

/**
 * Kortføring i modspil (docs/specs/SPEC-kortfoering-i-modspil.md): en modspiller skal vælge ét kort med to skjulte
 * hænder, eller i de sidste temaer med åbne kort. `tal` og `eksempel` er skrevet af `tools/modspil/kortfoering_kontrol.py` (dobbeltdummy over 1.000
 * fordelinger, der passer med meldinger, udspil og spillede kort) og rettes aldrig i hånden. Syd er altid spilfører,
 * og Vest spiller ud.
 */

export type Modspiller = 'E' | 'W';
export type TemaId =
  | 'aktivt'
  | 'forbindelse'
  | 'forfremmelse'
  | 'trumfpres'
  | 'trumfning'
  | 'trumfskift'
  | 'stik1'
  | 'optaelling'
  | 'daek'
  | 'haand'
  | 'afblokering'
  | 'merrimac'
  | 'kup'
  | 'udgang'
  | 'garder'
  | 'flere';

/** Ét lovligt kort: modspillets stik i snit, chancen for bet i procent (0 med åbne kort), og om kortet er et af de rigtige. */
export interface KortTal {
  kort: Kort;
  stik: number;
  bet: number;
  rigtig: boolean;
}

/** Hvor et skjult kort sidder: hos Syd, hos makker eller begge dele muligt. */
export type Hos = 'S' | 'M' | null;

/** Et opfølgende valg i samme spil: forløbet frem til valget, tallene og forklaringen. */
export interface Trin {
  spillet: Kort[];
  tal: KortTal[];
  forklaring: Tekst;
  /** Antal fordelinger bag tallene, når der findes færre end 1.000 (første valg har det i `eksempel.af`). */
  af?: number;
}

export interface Opgave {
  id: string;
  tema: TemaId;
  /** Et modeksempel: teknikken ligner det rigtige, men et andet kort er bedre. */
  nej?: boolean;
  /** Tom med åbne kort. */
  forloeb: string;
  /** Åbne kort: en slutstilling uden meldinger, hvor alle fire hænder ses. `spillet` er stikket i gang, som `leder` begyndte. */
  aaben?: { trumf: string | null; leder: Spiller };
  plads: Modspiller;
  /** Nords og brugerens hånd fra start (13 kort, med åbne kort dem, der er tilbage før stikket; "AK2.QJ3.…" i ♠ ♥ ♦ ♣). */
  nord: string;
  dig: string;
  spillet: Kort[];
  forklaring: Tekst;
  /** Tom i Tæl spilføreren ned. */
  tal: KortTal[];
  /** Tæl spilføreren ned: kortet, der spørges efter, og facit (Syds længder i ♠ ♥ ♦ ♣, viste hp og kortets plads). */
  noegle?: Kort;
  optael?: { form: number[]; vist: number; hos: Hos };
  /** Flere valg i samme spil: de opfølgende valg. Appen spiller kortene imellem, og `eksempel` er det faste spil. */
  videre?: Trin[];
  /** Flere valg: hele forløbet til og med det stik, der sætter kontrakten. */
  slut?: Kort[];
  /** Ét spil, der passer; `afgoer`: dér afgør valget kontrakten. */
  eksempel: { syd: string; makker: string; afgoer: boolean; af?: number };
}

export interface Forloeb {
  kontrakt: string;
  meldinger: string[];
  /** Det, Syds meldinger viser. */
  syd: Tekst;
  /** Syds hp efter meldingerne: mindst og højst. */
  hp: [number, number];
}

const FORLOEB = data.forloeb as unknown as Record<string, Forloeb>;
export const OPGAVER = data.opgaver as unknown as Opgave[];

export const TEMAER: { id: TemaId; navn: Tekst; tekst: Tekst }[] = [
  {
    id: 'aktivt',
    navn: { da: 'Aktivt eller passivt', en: 'Active or passive' },
    tekst: { da: 'Stikkene tages nu, eller spilfører får lov at arbejde selv.', en: 'The tricks are taken now, or declarer is left to do the work.' },
  },
  {
    id: 'forbindelse',
    navn: { da: 'Bryd forbindelsen', en: 'Cut the communication' },
    tekst: { da: 'Esset eller kongen holdes tilbage, så bordets lange farve ikke kan nås.', en: 'The ace or king is held up, so dummy’s long suit cannot be reached.' },
  },
  {
    id: 'forfremmelse',
    navn: { da: 'Trumfforfremmelse', en: 'Trump promotion' },
    tekst: { da: 'Et lavere trumfkort bliver højt, når spilfører må bruge en honnør.', en: 'A lower trump becomes high when declarer has to spend an honour.' },
  },
  {
    id: 'trumfpres',
    navn: { da: 'Trumfpres', en: 'Forcing defence' },
    tekst: { da: 'Spilfører tvinges til at trumfe på den lange hånd og mister kontrollen.', en: 'Declarer is forced to ruff in the long hand and loses control.' },
  },
  {
    id: 'trumfning',
    navn: { da: 'Giv makker en trumfning', en: 'Give partner a ruff' },
    tekst: { da: 'Kortene tælles, så makkers renonce kan findes.', en: 'The cards are counted to find partner’s void.' },
  },
  {
    id: 'trumfskift',
    navn: { da: 'Trumfskift', en: 'Trump switch' },
    tekst: { da: 'En trumf koster spilføreren en trumfning på bordet.', en: 'A trump costs declarer a ruff in dummy.' },
  },
  {
    id: 'stik1',
    navn: { da: 'Planlægning i stik 1', en: 'Planning at trick 1' },
    tekst: { da: 'Pointene og bordet tælles, før tredje hånd lægger et kort.', en: 'The points and dummy are counted before third hand plays.' },
  },
  {
    id: 'optaelling',
    navn: { da: 'Tæl spilføreren ned', en: 'Count declarer’s hand' },
    tekst: { da: 'Meldinger, udspil og stik viser spilførers fordeling og et vigtigt kort.', en: 'Auction, lead and tricks show declarer’s shape and a key card.' },
  },
  {
    id: 'daek',
    navn: { da: 'Dæk honnør, og hvornår ikke', en: 'Cover an honour, and when not to' },
    tekst: { da: 'En honnør dækkes, når det kan gøre et kort højt hos modspillet.', en: 'An honour is covered when that can make a card high for the defence.' },
  },
  {
    id: 'haand',
    navn: { da: 'Anden hånd lavt, tredje hånd højt', en: 'Second hand low, third hand high' },
    tekst: { da: 'To tommelfingerregler og de spil, hvor de ikke gælder.', en: 'Two rules of thumb and the deals where they do not apply.' },
  },
  {
    id: 'afblokering',
    navn: { da: 'Afblokering', en: 'Unblocking' },
    tekst: { da: 'Et højt kort lægges væk, så makkers farve kan løbe.', en: 'A high card is played early, so partner’s suit can run.' },
  },
  {
    id: 'merrimac',
    navn: { da: 'Merrimac-kup', en: 'Merrimac coup' },
    tekst: { da: 'Kongen ofres for at fjerne bordets eneste indgang.', en: 'The king is sacrificed to remove dummy’s only entry.' },
  },
  {
    id: 'kup',
    navn: { da: 'Krokodillekup og Deschapelles', en: 'Crocodile and Deschapelles coups' },
    tekst: { da: 'Åbne kort: makkers honnør overtages, eller din egen ofres.', en: 'Open cards: partner’s honour is overtaken, or your own is sacrificed.' },
  },
  {
    id: 'udgang',
    navn: { da: 'Udgangskort', en: 'Exit cards' },
    tekst: { da: 'Åbne kort: et kort at komme ud med uden at forære et stik væk.', en: 'Open cards: a card to get off lead with without giving a trick away.' },
  },
  {
    id: 'garder',
    navn: { da: 'Garder mod skvis', en: 'Guards against a squeeze' },
    tekst: { da: 'Åbne kort: du beholder den farve, som makker ikke kan passe på.', en: 'Open cards: you keep the suit that partner cannot guard.' },
  },
  {
    id: 'flere',
    navn: { da: 'Flere valg i samme spil', en: 'Several choices in one deal' },
    tekst: { da: 'Efter det første kort følger et valg mere, og appen spiller kortene imellem. XP kræver, at alle valg er rigtige første gang.', en: 'After the first card comes one more choice, and the app plays the cards in between. XP needs every choice to be right the first time.' },
  },
];

export const XP_FOR_KORTFOERING = 10;

/** Valgene i en opgave med flere valg, hver som sin egen opgave, så bord og facit virker som i de andre temaer. */
export const valgene = (o: Opgave): Opgave[] => [o, ...(o.videre ?? []).map((t) => ({ ...o, ...t }))];

/** Forløbet med det valgte kort, når et andet rigtigt kort blev valgt end det, forløbet bruger. */
export function medValgte(slut: readonly Kort[], valg: readonly Opgave[], valgte: readonly Kort[]): Kort[] {
  return valgte.reduce<Kort[]>(
    (linje, k, i) => {
      const brugt = linje[valg[i].spillet.length];
      return erRigtig(valg[i], k) && k !== brugt ? linje.map((x) => (x === brugt ? k : x === k ? brugt : x)) : linje;
    },
    [...slut],
  );
}

export const opgaverI = (tema: TemaId) => OPGAVER.filter((o) => o.tema === tema);
export const forloebet = (o: Opgave) => FORLOEB[o.forloeb];

const FARVER = 'SHDC';
const RANG = 'AKQJT98765432';
const ORDEN: readonly Spiller[] = ['N', 'E', 'S', 'W'];
export const makkerAf = (p: Modspiller): Modspiller => (p === 'E' ? 'W' : 'E');
export const kortene = (haand: string): Kort[] => haand.split('.').flatMap((s, i) => [...s].map((r) => `${FARVER[i]}${r}` as Kort));
export const trumfen = (o: Opgave) => (o.aaben ? o.aaben.trumf : forloebet(o).kontrakt.endsWith('NT') ? null : forloebet(o).kontrakt[1]);

export interface Lagt {
  spiller: Spiller;
  kort: Kort;
}

/** Stikkets vinder. */
export function vinderAf(stik: readonly Lagt[], trumf: string | null): Spiller {
  let bedst = stik[0];
  for (const x of stik.slice(1)) {
    const samme = x.kort[0] === bedst.kort[0];
    if (samme ? RANG.indexOf(x.kort[1]) < RANG.indexOf(bedst.kort[1]) : x.kort[0] === trumf) bedst = x;
  }
  return bedst.spiller;
}

export interface Situation {
  /** De færdige stik og stikket i gang (tomt, når brugeren spiller ud). */
  stik: Lagt[][];
  igang: Lagt[];
  tur: Spiller;
  /** Modspillets stik indtil nu, og hvor mange der skal til for at sætte kontrakten (med åbne kort: dem, der kan tages). */
  modspil: number;
  krav: number;
  /** De kort, der er tilbage hos bordet og brugeren. */
  nord: Kort[];
  dig: Kort[];
  /** Antal kort, hver spiller har tilbage. */
  antal: Record<Spiller, number>;
  lovlige: Kort[];
}

/** Stillingen, brugeren skal vælge i, ud fra de spillede kort. */
export function situationen(o: Opgave): Situation {
  const trumf = trumfen(o);
  const stik: Lagt[][] = [];
  let igang: Lagt[] = [];
  let leder: Spiller = o.aaben?.leder ?? 'W';
  let modspil = 0;
  const fra = kortene(o.dig).length;
  const antal: Record<Spiller, number> = { N: fra, E: fra, S: fra, W: fra };
  for (const kort of o.spillet) {
    const spiller = ORDEN[(ORDEN.indexOf(leder) + igang.length) % 4];
    igang.push({ spiller, kort });
    antal[spiller]--;
    if (igang.length === 4) {
      leder = vinderAf(igang, trumf);
      if (leder === 'E' || leder === 'W') modspil++;
      stik.push(igang);
      igang = [];
    }
  }
  const tilbage = (haand: string) => kortene(haand).filter((k) => !o.spillet.includes(k));
  const dig = tilbage(o.dig);
  const bekend = igang.length ? dig.filter((k) => k[0] === igang[0].kort[0]) : [];
  return {
    stik,
    igang,
    tur: ORDEN[(ORDEN.indexOf(leder) + igang.length) % 4],
    modspil,
    krav: o.aaben ? Math.max(...o.tal.map((t) => t.stik)) : 8 - Number(forloebet(o).kontrakt[0]),
    nord: tilbage(o.nord),
    dig,
    antal,
    lovlige: bekend.length ? bekend : dig,
  };
}

export interface Raekke {
  kort: Kort[];
  stik: number;
  bet: number;
  rigtig: boolean;
}

/** Kortene i facit, hvor kort i samme farve med (næsten) samme tal står på én linje; de bedste først. */
export function raekker(o: Opgave): Raekke[] {
  const ud: Raekke[] = [];
  for (const t of o.tal) {
    const r = ud.find((x) => x.rigtig === t.rigtig && x.kort[0][0] === t.kort[0] && Math.abs(x.stik - t.stik) <= 0.05 && Math.abs(x.bet - t.bet) <= 2);
    if (r) r.kort.push(t.kort);
    else ud.push({ kort: [t.kort], stik: t.stik, bet: t.bet, rigtig: t.rigtig });
  }
  for (const r of ud) r.kort.sort((a, b) => RANG.indexOf(a[1]) - RANG.indexOf(b[1]));
  return ud.sort((a, b) => Number(b.rigtig) - Number(a.rigtig) || b.stik - a.stik);
}

export const erRigtig = (o: Opgave, kort: Kort) => o.tal.some((t) => t.kort === kort && t.rigtig);

/** Alle fire hænder i facits eksempel. */
export function eksemplet(o: Opgave): Record<Spiller, Kort[]> {
  const dig = kortene(o.dig);
  const makker = kortene(o.eksempel.makker);
  return { N: kortene(o.nord), S: kortene(o.eksempel.syd), E: o.plads === 'E' ? dig : makker, W: o.plads === 'W' ? dig : makker };
}
