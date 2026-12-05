/**
 * Appens sprog: dansk som standard, engelsk efter valg med sprogknappen i topbjælken. Valget følger med på hele
 * www.kontraktbridge.dk under `lang` i localStorage og gemmes også i `fordelingstraener:v1` som `settings.language`
 * (SPEC.md, Data og lagring; ../SPEC-navigation-og-layout.md, del 2c). Teksterne står på begge sprog ved
 * siden af hinanden: `tx('Start dagens session', "Start today's session")`.
 */
export type Lang = 'da' | 'en';

let current: Lang = 'da';
const listeners = new Set<() => void>();

export function getLang(): Lang {
  return current;
}

/** Dokumentets titel på de to sprog; den danske står også i index.html. */
const TITEL: Record<Lang, string> = {
  da: 'Trænere – fordeling, point, spilføring og modspil i bridge',
  en: 'Trainers – distribution, points, declarer play and defence in bridge',
};

/** Nøglen, sproget følger med under på hele sitet. */
const SITE_NOEGLE = 'lang';

const erSprog = (v: unknown): v is Lang => v === 'da' || v === 'en';

/**
 * Sproget, når appen indlæses: ?lang= i adressen går forud (som på resten af sitet), så valget under `lang`, så appens
 * eget `settings.language` og ellers dansk. Der skrives intet.
 */
export function startSprog(gemt: Lang | undefined): Lang {
  const query = new URLSearchParams(window.location.search).get('lang');
  if (erSprog(query)) return query;
  try {
    const site = window.localStorage.getItem(SITE_NOEGLE);
    if (erSprog(site)) return site;
  } catch {
    // Spærret lagring (fx et privat vindue): appens eget valg gælder.
  }
  return gemt ?? 'da';
}

/** Et skift med sprogknappen: valget gemmes under `lang`, ?lang= fjernes fra adressen, og sproget skifter. */
export function vaelgSprog(next: Lang): void {
  try {
    window.localStorage.setItem(SITE_NOEGLE, next);
  } catch {
    // Valget gælder, indtil siden lukkes.
  }
  const url = new URL(window.location.href);
  if (url.searchParams.has('lang')) {
    url.searchParams.delete('lang');
    window.history.replaceState(window.history.state, '', url);
  }
  setLang(next);
}

/** Skifter sprog; komponenter, der bruger `useLang` (src/ui/useLang.ts), tegnes igen; App gør det for hele træet. */
export function setLang(next: Lang): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = next;
    document.title = TITEL[next];
  }
  if (next === current) return;
  current = next;
  for (const listener of listeners) listener();
}

/** Lytter efter sprogskift (bruges af `useLang` i src/ui/useLang.ts). Modulet er uden React, så løserens Web Worker kan bruge det. */
export function subscribeLang(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Teksten på det aktuelle sprog. */
export function tx<T>(da: T, en: T): T {
  return current === 'en' ? en : da;
}
