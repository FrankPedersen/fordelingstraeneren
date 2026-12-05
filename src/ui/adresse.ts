import { useSyncExternalStore } from 'react';
import { tx } from '../i18n';

/*
 * Appens adresser og historik (SPEC-navigation-og-layout.md, del 1, Sidehovedet og Tilbage). Adressen er hashen uden #:
 * '' er appens forside (Trænere), 'modspil' er et spors forside og 'modspil/indstillinger' en underskærm. Forælderen er
 * adressen før "/" (eller forsiden). Hver post, appen selv lægger, har skærmens adresse og den forrige posts adresse i
 * history.state, så tekstlinket "← <forælder>" kan gå et skridt tilbage, når den forrige post er forælderen, og ellers
 * erstatte posten. Linket lægger aldrig en ny post.
 */

/** Sporene, hvis forside er `#<spor>`. Analyse er et modul uden underskærme. */
export const SPOR = ['fordeling', 'pointregnskab', 'farvebehandling', 'spilplan', 'modspil', 'haandevaluering'] as const;

/** De gyldige adresser: forsidens underskærme, sporenes forsider og deres underskærme. */
const UNDER: Record<string, readonly string[]> = {
  '': ['indstillinger', 'vejledning', 'klubaften', 'analyse', ...SPOR],
  fordeling: ['session', 'huskepalads', 'album', 'klubaften', 'kurver'],
  pointregnskab: ['session', 'indstillinger'],
  farvebehandling: ['session', 'palads', 'klubaften', 'statistik', 'data'],
  spilplan: ['session', 'indstillinger'],
  modspil: ['session', 'indstillinger'],
  haandevaluering: ['session', 'indstillinger', 'hvilken-model'],
};

/** Navnet på en skærm i tekstlinket "← <navn>". */
const NAVNE: Record<string, { da: string; en: string }> = {
  '': { da: 'Trænere', en: 'Trainers' },
  fordeling: { da: 'Fordeling', en: 'Distribution' },
  pointregnskab: { da: 'Pointregnskab', en: 'Point count' },
  farvebehandling: { da: 'Farvebehandling', en: 'Suit combinations' },
  spilplan: { da: 'Spilplan', en: 'Game plan' },
  modspil: { da: 'Modspil', en: 'Defence' },
  haandevaluering: { da: 'Håndevaluering', en: 'Hand evaluation' },
};

/** Skærmens navn på det aktuelle sprog, til tekstlinket. */
export function navnAf(adresse: string): string {
  const n = NAVNE[adresse] ?? NAVNE[''];
  return tx(n.da, n.en);
}

/**
 * Adressen for en hash: en kendt adresse, et spors forside for en ukendt underadresse (#modspil/noget) og ellers
 * forsiden, som før.
 */
export function adresseAf(hash: string): string {
  let tekst: string;
  try {
    tekst = decodeURIComponent(hash.replace(/^#/, ''));
  } catch {
    return '';
  }
  const [forste, anden] = tekst.split('/');
  if (!UNDER[''].includes(forste)) return '';
  if (anden !== undefined && UNDER[forste]?.includes(anden)) return `${forste}/${anden}`;
  return forste;
}

/** Forælderen i adressetabellen; forsiden har ingen. */
export function foraelderAf(adresse: string): string | null {
  if (adresse === '') return null;
  const i = adresse.indexOf('/');
  return i < 0 ? '' : adresse.slice(0, i);
}

/** Underskærmen i sporet ('' er sporets forside, også når adressen ikke hører til sporet). */
export function underAf(adresse: string, spor: string): string {
  return adresse.startsWith(`${spor}/`) ? adresse.slice(spor.length + 1) : '';
}

export const erSession = (adresse: string) => adresse.endsWith('/session');

/** En post, appen selv har lagt. */
interface Post {
  fordelingstraeneren: true;
  adresse: string;
  /** Den forrige posts adresse, når appen kendte den, da posten blev lagt. */
  forrige: string | null;
}

const egen = (s: unknown): s is Post => typeof s === 'object' && s !== null && (s as Post).fordelingstraeneren === true && typeof (s as Post).adresse === 'string';

const lyttere = new Set<() => void>();
/** Et skridt tilbage, som appen har bedt om, og som browseren endnu ikke har udført: skærmen viser målet med det samme. */
let afventer: { fra: string; til: string } | null = null;
/** Navigation, der venter på, at skridtet tilbage er landet, så den ikke sker på den post, browseren er ved at forlade. */
let koe: (() => void)[] = [];

const laes = () => adresseAf(window.location.hash);

/** Den adresse, appen viser. */
export function aktuelAdresse(): string {
  // Er adressen en anden end den, skridtet tilbage går fra, er det landet (popstate kommer straks efter).
  if (afventer && laes() !== afventer.fra) afventer = null;
  return afventer ? afventer.til : laes();
}

const meld = () => lyttere.forEach((l) => l());

/**
 * Venter et skridt tilbage, udføres handlingen, når browseren har taget det, og skærmen viser `vis` med det samme.
 * Svarer `true`, når handlingen er sat i kø.
 */
function iKoe(handling: () => void, vis: string): boolean {
  if (!afventer) return false;
  afventer = { ...afventer, til: vis };
  koe.push(handling);
  meld();
  return true;
}

/** Browserens navigation (Tilbage, Frem, et link eller appens eget skridt tilbage) er landet. */
function navigeret() {
  // Et hashchange fra et tidligere skridt kan komme, mens et nyt skridt tilbage stadig venter.
  if (afventer && laes() === afventer.fra) return;
  afventer = null;
  const venter = koe;
  koe = [];
  venter.forEach((handling) => handling());
  meld();
}

function urlAf(adresse: string): string {
  return adresse ? `#${adresse}` : window.location.pathname + window.location.search;
}

/** Åbner en skærm med en ny post i historikken (som at følge et link). */
export function aabn(adresse: string): void {
  if (iKoe(() => aabn(adresse), adresse)) return;
  const fra = aktuelAdresse();
  if (fra === adresse) return;
  const post: Post = { fordelingstraeneren: true, adresse, forrige: fra };
  window.history.pushState(post, '', urlAf(adresse));
  meld();
}

/** Viser en skærm i stedet for den aktuelle post, uden en ny post (fx en sessionsadresse ved genindlæsning). */
export function erstat(adresse: string): void {
  if (iKoe(() => erstat(adresse), adresse)) return;
  const s: unknown = window.history.state;
  const post: Post = { fordelingstraeneren: true, adresse, forrige: egen(s) ? s.forrige : null };
  window.history.replaceState(post, '', urlAf(adresse));
  meld();
}

/**
 * Tekstlinket "← <forælder>" og andre veje tilbage til en bestemt skærm: er den forrige post skærmen, går appen et
 * skridt tilbage (så der ikke kommer en dobbelt post), ellers erstatter skærmen den aktuelle post. Ingen ny post.
 */
export function gaaTil(maal: string): void {
  const fra = aktuelAdresse();
  if (fra === maal) return;
  if (iKoe(() => gaaTil(maal), maal)) return;
  const s: unknown = window.history.state;
  if (egen(s) && s.adresse === fra && s.forrige === maal) {
    afventer = { fra, til: maal };
    meld();
    window.history.back();
  } else {
    erstat(maal);
  }
}

/**
 * Sessionens Afslut: tilbage til skærmen, sessionen blev startet fra (den forrige post), som browserens Tilbage, så
 * Tilbage og Afslut gør det samme. Uden en kendt forrige post vises sporets forside i stedet for sessionen.
 */
export function forladSession(spor: string): void {
  const s: unknown = window.history.state;
  const fra = aktuelAdresse();
  if (fra !== `${spor}/session`) return;
  if (iKoe(() => forladSession(spor), spor)) return;
  if (egen(s) && s.adresse === fra && s.forrige !== null) gaaTil(s.forrige);
  else erstat(spor);
}

// Lytterne står fast, så et skridt tilbage, der lander, mens ingen skærm er tegnet, stadig rydder op.
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', navigeret);
  window.addEventListener('hashchange', navigeret);
}

function abonner(lytter: () => void): () => void {
  lyttere.add(lytter);
  return () => {
    lyttere.delete(lytter);
  };
}

/** Den adresse, appen viser; skærmen tegnes igen, når den skifter (browserens Tilbage, et link eller appen selv). */
export function useAdresse(): string {
  return useSyncExternalStore(abonner, aktuelAdresse, aktuelAdresse);
}
