import { useSyncExternalStore } from 'react';
import { tx } from '../i18n';

/*
 * Appens adresser og historik (SPEC-navigation-og-layout.md, del 1, Sidehovedet og Tilbage). Adressen er hashen uden #:
 * '' er appens forside (Trænere), 'modspil' er et spors forside og 'modspil/indstillinger' en underskærm. Forælderen står
 * i adressetabellen og udledes ikke af adressen ("Hvilken model?" ligger under #haandevaluering/, men forælderen er
 * Indstillinger). Hver post, appen selv lægger, har skærmens adresse og den forrige posts adresse i history.state, så
 * tekstlinket "← <forælder>" kan gå et skridt tilbage, når den forrige post er forælderen, og ellers erstatte posten.
 * Linket lægger aldrig en ny post.
 */

/** Sporene, hvis forside er `#<spor>`. Analyse er et modul uden underskærme. */
export const SPOR = ['fordeling', 'pointregnskab', 'farvebehandling', 'spilplan', 'modspil', 'haandevaluering'] as const;

/** Gennemgangene i De 10 hyppigste og de næste pakker er nummereret efter hyppighed; antallet er testet mod `SITUATIONER`. */
const SITUATIONSNUMRE = Array.from({ length: 25 }, (_, i) => i + 1);

/**
 * Adressetabellen: hver gyldig adresse og dens forælder (tekstlinkets mål, '' er appens forside). En session har intet
 * tekstlink; dens forælder er sporets forside, hvor den ender.
 */
const FORAELDER: Readonly<Record<string, string>> = {
  indstillinger: '',
  'dine-data': '',
  // Dagens blanding (docs/specs/SPEC-dagens-blanding.md): stoppene i appen. Passet startes på sitets forside.
  blanding: '',
  vejledning: '',
  klubaften: '',
  analyse: '',
  fordeling: '',
  'fordeling/session': 'fordeling',
  'fordeling/huskepalads': 'fordeling',
  'fordeling/album': 'fordeling',
  'fordeling/klubaften': 'fordeling',
  'fordeling/kurver': 'fordeling',
  'fordeling/indstillinger': 'fordeling',
  pointregnskab: '',
  'pointregnskab/session': 'pointregnskab',
  'pointregnskab/indstillinger': 'pointregnskab',
  farvebehandling: '',
  'farvebehandling/session': 'farvebehandling',
  // Farvebehandlings fire skærme i Træning: forælderen er sporets forside med fanen Træning ("← Træning").
  'farvebehandling/palads': 'farvebehandling',
  'farvebehandling/klubaften': 'farvebehandling',
  'farvebehandling/statistik': 'farvebehandling',
  'farvebehandling/data': 'farvebehandling',
  'farvebehandling/indstillinger': 'farvebehandling',
  // De 10 hyppigste (SPEC-de-10-hyppigste.md): universets forside, gennemgangene og Spørg mig.
  'farvebehandling/hyppigste': 'farvebehandling',
  'farvebehandling/spoerg-mig': 'farvebehandling/hyppigste',
  ...Object.fromEntries(SITUATIONSNUMRE.map((n) => [`farvebehandling/situation-${n}`, 'farvebehandling/hyppigste'])),
  spilplan: '',
  'spilplan/session': 'spilplan',
  'spilplan/indstillinger': 'spilplan',
  'spilplan/teknikker': 'spilplan',
  'spilplan/helespil': 'spilplan',
  'spilplan/optaelling': 'spilplan',
  'spilplan/skvis': 'spilplan',
  'spilplan/trumf': 'spilplan',
  'spilplan/bridgementor': 'spilplan',
  'spilplan/blokade': 'spilplan',
  'spilplan/travlt': 'spilplan',
  'spilplan/hovedet': 'spilplan',
  'spilplan/dagens': 'spilplan',
  modspil: '',
  'modspil/session': 'modspil',
  'modspil/indstillinger': 'modspil',
  'modspil/kortfoering': 'modspil',
  haandevaluering: '',
  'haandevaluering/session': 'haandevaluering',
  'haandevaluering/indstillinger': 'haandevaluering',
  'haandevaluering/hvilken-model': 'haandevaluering/indstillinger',
};

const kendt = (adresse: string) => Object.hasOwn(FORAELDER, adresse);

/** Navnet på en skærm i brødkrummen i topbjælken: forælderen og den aktuelle side. Sessioner har ingen bjælke. */
const NAVNE: Record<string, { da: string; en: string }> = {
  '': { da: 'Trænere', en: 'Trainers' },
  indstillinger: { da: 'Indstillinger', en: 'Settings' },
  'dine-data': { da: 'Dine data', en: 'Your data' },
  blanding: { da: 'Dagens blanding', en: "Today's mix" },
  vejledning: { da: 'Vejledning', en: 'Guide' },
  klubaften: { da: 'Klubaften', en: 'Club evening' },
  analyse: { da: 'Farvebehandling – Analyse', en: 'Suit analysis' },
  fordeling: { da: 'Fordeling', en: 'Distribution' },
  'fordeling/huskepalads': { da: 'Huskepalads', en: 'Memory palace' },
  'fordeling/album': { da: 'Album', en: 'Album' },
  'fordeling/klubaften': { da: 'Klubaften', en: 'Club evening' },
  'fordeling/kurver': { da: 'Kurver', en: 'Charts' },
  'fordeling/indstillinger': { da: 'Indstillinger', en: 'Settings' },
  pointregnskab: { da: 'Pointregnskab', en: 'Point count' },
  'pointregnskab/indstillinger': { da: 'Indstillinger', en: 'Settings' },
  farvebehandling: { da: 'Farvebehandling', en: 'Suit combinations' },
  'farvebehandling/palads': { da: 'Paladset', en: 'The palace' },
  'farvebehandling/klubaften': { da: 'Klubaften', en: 'Club evening' },
  'farvebehandling/statistik': { da: 'Statistik', en: 'Statistics' },
  'farvebehandling/data': { da: 'Dine data', en: 'Your data' },
  'farvebehandling/indstillinger': { da: 'Indstillinger', en: 'Settings' },
  'farvebehandling/hyppigste': { da: 'De 10 hyppigste', en: 'The 10 most frequent' },
  'farvebehandling/spoerg-mig': { da: 'Spørg mig', en: 'Quiz me' },
  ...Object.fromEntries(SITUATIONSNUMRE.map((n) => [`farvebehandling/situation-${n}`, { da: `Nr. ${n}`, en: `No. ${n}` }])),
  spilplan: { da: 'Spilplan', en: 'Game plan' },
  'spilplan/indstillinger': { da: 'Indstillinger', en: 'Settings' },
  'spilplan/teknikker': { da: 'Avancerede teknikker', en: 'Advanced techniques' },
  'spilplan/helespil': { da: 'Hele spil', en: 'Whole deals' },
  'spilplan/optaelling': { da: 'Tæl modspillerne ud', en: 'Count out the defenders' },
  'spilplan/skvis': { da: 'Skvisskolen', en: 'Squeeze school' },
  'spilplan/trumf': { da: 'Træk trumf eller vent?', en: 'Draw trumps or wait?' },
  'spilplan/bridgementor': { da: 'BridgeMentor', en: 'BridgeMentor' },
  'spilplan/blokade': { da: 'Indgange og blokader', en: 'Entries and blocked suits' },
  'spilplan/dagens': { da: 'Dagens spil', en: 'Deal of the day' },
  'spilplan/travlt': { da: 'Hvem har travlt?', en: 'Who is in a hurry?' },
  'spilplan/hovedet': { da: 'Med hovedet ved bordet', en: 'Head at the table' },
  modspil: { da: 'Modspil', en: 'Defence' },
  'modspil/indstillinger': { da: 'Indstillinger', en: 'Settings' },
  'modspil/kortfoering': { da: 'Kortføring', en: 'Card play' },
  haandevaluering: { da: 'Håndevaluering', en: 'Hand evaluation' },
  'haandevaluering/indstillinger': { da: 'Indstillinger', en: 'Settings' },
  'haandevaluering/hvilken-model': { da: 'Hvilken model?', en: 'Which model?' },
};

/** Skærmens navn på det aktuelle sprog, til brødkrummen. */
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
  if (!kendt(forste) || FORAELDER[forste] !== '') return '';
  if (anden !== undefined && kendt(`${forste}/${anden}`)) return `${forste}/${anden}`;
  return forste;
}

/** Forælderen i adressetabellen; forsiden har ingen. */
export function foraelderAf(adresse: string): string | null {
  if (adresse === '') return null;
  return kendt(adresse) ? FORAELDER[adresse] : '';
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
 * "← Tilbage": til den skærm, man kom fra. Kendes den ikke (siden er åbnet direkte), går den til forælderen.
 */
export function tilbage(): void {
  const fra = aktuelAdresse();
  const s: unknown = window.history.state;
  const forrige = egen(s) && s.adresse === fra ? s.forrige : null;
  gaaTil(forrige !== null && forrige !== fra ? forrige : (foraelderAf(fra) ?? ''));
}

/**
 * Sessionens ✕ og Afslut: sessionen ender på sporets forside, uanset hvorfra den er startet (rådgiverens svar 6). Er den
 * forrige post sporets forside, går appen et skridt tilbage, så ✕ og browserens Tilbage gør det samme; ellers erstatter
 * sporets forside sessionens post.
 */
export function forladSession(spor: string): void {
  const fra = aktuelAdresse();
  if (fra !== `${spor}/session`) return;
  if (iKoe(() => forladSession(spor), spor)) return;
  gaaTil(spor);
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
