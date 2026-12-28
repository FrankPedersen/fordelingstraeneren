import type { Kort, Spiller } from '../../spilplan/dds/dds';
import type { Tekst } from '../../spilplan/model/forklaring';
import data from '../content/kortfoering.json';

/**
 * Kortføring i modspil (docs/specs/SPEC-kortfoering-i-modspil.md): en modspiller skal vælge ét kort med to skjulte
 * hænder. `tal` og `eksempel` er skrevet af `tools/modspil/kortfoering_kontrol.py` (dobbeltdummy over 1.000
 * fordelinger, der passer med meldinger, udspil og spillede kort) og rettes aldrig i hånden. Syd er altid spilfører,
 * og Vest spiller ud.
 */

export type Modspiller = 'E' | 'W';
export type TemaId = 'aktivt' | 'forbindelse' | 'forfremmelse' | 'trumfpres' | 'trumfning' | 'trumfskift';

/** Ét lovligt kort: modspillets stik i snit, chancen for bet i procent, og om kortet er et af de rigtige. */
export interface KortTal {
  kort: Kort;
  stik: number;
  bet: number;
  rigtig: boolean;
}

export interface Opgave {
  id: string;
  tema: TemaId;
  /** Et modeksempel: teknikken ligner det rigtige, men et andet kort er bedre. */
  nej?: boolean;
  forloeb: string;
  plads: Modspiller;
  /** Nords og brugerens hånd fra start (13 kort, "AK2.QJ3.…" i ♠ ♥ ♦ ♣). */
  nord: string;
  dig: string;
  spillet: Kort[];
  forklaring: Tekst;
  tal: KortTal[];
  /** Ét spil, der passer; `afgoer`: dér afgør valget kontrakten. */
  eksempel: { syd: string; makker: string; afgoer: boolean; af?: number };
}

export interface Forloeb {
  kontrakt: string;
  meldinger: string[];
  /** Det, Syds meldinger viser. */
  syd: Tekst;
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
];

export const XP_FOR_KORTFOERING = 10;

export const opgaverI = (tema: TemaId) => OPGAVER.filter((o) => o.tema === tema);
export const forloebet = (o: Opgave) => FORLOEB[o.forloeb];

const FARVER = 'SHDC';
const RANG = 'AKQJT98765432';
const ORDEN: readonly Spiller[] = ['N', 'E', 'S', 'W'];
export const makkerAf = (p: Modspiller): Modspiller => (p === 'E' ? 'W' : 'E');
export const kortene = (haand: string): Kort[] => haand.split('.').flatMap((s, i) => [...s].map((r) => `${FARVER[i]}${r}` as Kort));
export const trumfen = (o: Opgave) => (forloebet(o).kontrakt.endsWith('NT') ? null : forloebet(o).kontrakt[1]);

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
  /** Modspillets stik indtil nu, og hvor mange der skal til for at sætte kontrakten. */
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
  let leder: Spiller = 'W';
  let modspil = 0;
  const antal: Record<Spiller, number> = { N: 13, E: 13, S: 13, W: 13 };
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
    krav: 8 - Number(forloebet(o).kontrakt[0]),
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
