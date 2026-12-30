import { dayOf } from '../../engine/dates';
import { isDue, newItem, review, type Item } from '../../engine/leitner';
import { mulberry32, shuffle } from '../../engine/rng';
import { completeDay } from '../../engine/streak';
import { addXp } from '../../engine/xp';
import type { Datasaet } from '../model/datasaet';
import { bedoem, type Dom, type Svar } from '../model/dom';
import { BOGENS_SPIL, bogensOpgave, lavTypeOpgave, opgavePaaHaand, haandFacit, type Niveau, type OpgaveNr, type SpilplanOpgave } from '../model/opgaver';
import { ANSWER_LOG_SIZE, fraPostNoegle, postNoegle, type SpAnswerEntry, type SpSaved } from '../storage';

/**
 * Spilplans sessioner (SPEC-spilplan.md, trin 3) efter Modspils `training/session.ts`.
 *
 * - Sessionens seed er `randomSeed()` (`src/engine/rng.ts`) som i Modspil, og hver opgave får sit eget seed ud fra det.
 * - Typerne afhænger kun af valget og seedet (`sessionensTyper`), ikke af svarene eller bunken (accepttest 3): Dagens
 *   session har de fire typer én gang hver i en rækkefølge fra seedet, og Vælg selv har fire af den valgte type.
 * - En plads af typen T tager i denne orden: bogens spil (første gang T = 1, 2 eller 3 trænes), den ældste forfaldne
 *   post af typen T i bunken (repetition) og ellers en ny opgave fra seedet (`lavTypeOpgave` i `model/opgaver.ts`).
 * - Status registrerer sessionen og streaken; begge slags sessioner giver XP og tæller i streak og i appens I dag.
 */

/** Opgaver pr. session ("opgave 2 af 4"). */
export const ANTAL_OPGAVER = 4;

/** Dagens session eller Vælg selv med typen 0–3. */
export type SpValg = 'dagens' | OpgaveNr;

/** XP for et rigtigt og et halvt rigtigt svar (skemaet `spilplan:v1`). */
export const XP_RIGTIGT = 10;
export const XP_HALVT = 5;

/** Et rigtigt svar inden for så mange ms flytter posten én kasse op (som Modspil). */
export const HURTIGT_MS = 60_000;

/** Typerne i sessionen, i rækkefølge, ud fra valget og seedet alene. */
export function sessionensTyper(valg: SpValg, seed: number): OpgaveNr[] {
  if (valg !== 'dagens') return Array.from({ length: ANTAL_OPGAVER }, () => valg);
  // En egen talrække fra seedet, så rækkefølgen er uafhængig af opgavernes seeds.
  return shuffle<OpgaveNr>([0, 1, 2, 3], mulberry32((seed ^ 0x5bd1e995) >>> 0));
}

export interface SpSession {
  /** Dagens blanding: stoppets antal opgaver; kun gentagelser og ingen sessionspost. */
  antal?: number;
  valg: SpValg;
  seed: number;
  started: number;
  typer: OpgaveNr[];
  /** Antal opgaver indtil nu; giver hver opgave sit eget seed. */
  count: number;
  xp: number;
  correct: number;
  half: number;
  total: number;
  opgave: SpilplanOpgave | null;
  /** Posterne og bogens spil, sessionen allerede har vist, så de ikke kommer to gange i samme session. */
  vist: string[];
  /** Hvornår opgaven blev vist. */
  shownAt: number;
  /** Status: sessionen er gennemført og registreret. */
  done: boolean;
}

const todayOf = (saved: SpSaved, now: number) => dayOf(now, saved.settings.dayStartsAtHour);

/** Antallet af forfaldne poster i bunken i dag (forsidens "N til repetition" og appens forside). */
export function forfaldne(saved: SpSaved, today: string): number {
  return Object.values(saved.items).filter((item) => isDue(item, today)).length;
}

/** Dagens blanding: de ældste forfaldne poster, højst `antal`. */
export function startSpBlanding(saved: SpSaved, now: number, seed: number, antal: number): SpSession {
  const today = todayOf(saved, now);
  const typer = Object.entries(saved.items)
    .filter(([key, item]) => fraPostNoegle(key) && isDue(item, today))
    .sort(([a, x], [b, y]) => x.due.localeCompare(y.due) || a.localeCompare(b))
    .slice(0, antal)
    .map(([key]) => fraPostNoegle(key)!.nr);
  return { ...startSpSession('dagens', now, seed), typer, antal: typer.length };
}

export function startSpSession(valg: SpValg, now: number, seed: number): SpSession {
  return {
    valg,
    seed,
    started: now,
    typer: sessionensTyper(valg, seed),
    count: 0,
    xp: 0,
    correct: 0,
    half: 0,
    total: 0,
    opgave: null,
    vist: [],
    shownAt: now,
    done: false,
  };
}

function seedFor(s: SpSession): number {
  return mulberry32((s.seed + Math.imul(s.count, 0x9e3779b1)) >>> 0).uint32();
}

const NIVEAU: Record<OpgaveNr, Niveau> = { 0: 1, 1: 2, 2: 3, 3: 4 };
const bogNoegle = (spil: number) => `bog:${spil}`;

/** Den ældste forfaldne post af typen, som sessionen ikke har vist, som opgave; ellers null. */
function repetition(type: OpgaveNr, s: SpSession, saved: SpSaved, today: string, seed: number, data: Datasaet): { key: string; opgave: SpilplanOpgave } | null {
  const poster = Object.entries(saved.items)
    .filter(([key, item]) => fraPostNoegle(key)?.nr === type && isDue(item, today) && !s.vist.includes(key))
    .sort(([a, x], [b, y]) => x.due.localeCompare(y.due) || a.localeCompare(b));
  for (const [key] of poster) {
    const p = fraPostNoegle(key)!;
    // En post, datasættet ikke har (fx fra en anden version), springes over.
    if (!data[p.ref.type].opgaver[p.ref.indeks]) continue;
    try {
      return { key, opgave: opgavePaaHaand(type, p.ref, p.farve, seed, NIVEAU[type], data) };
    } catch {
      continue;
    }
  }
  return null;
}

/**
 * Bunken uden de poster til Find kilden, hvis hånd ikke (længere) har underskud 1 og en kilde (rettet taberregel). De
 * kan aldrig stilles, så de må ikke blive ved med at stå som forfaldne.
 */
function udenForaeldede(saved: SpSaved, data: Datasaet): SpSaved {
  const items = Object.entries(saved.items).filter(([key]) => {
    const p = fraPostNoegle(key);
    if (p?.nr !== 3 || !data[p.ref.type].opgaver[p.ref.indeks]) return true;
    const f = haandFacit(p.ref, data);
    return f.regnskab.underskud === 1 && f.kilder.length > 0;
  });
  return items.length === Object.keys(saved.items).length ? saved : { ...saved, items: Object.fromEntries(items) };
}

/** Registrerer sessionen og streaken, når status vises. */
function finish(s: SpSession, saved: SpSaved, now: number): SpSaved {
  const day = todayOf(saved, now);
  // Dagens blanding tæller dagen med i stimen, men er ikke en session.
  if (s.antal !== undefined) return { ...saved, streak: completeDay(saved.streak, day) };
  const record = {
    day,
    ms: Math.max(0, now - s.started),
    art: s.valg === 'dagens' ? ('dagens' as const) : ('vaelg' as const),
    ...(s.valg === 'dagens' ? {} : { type: s.valg }),
    correct: s.correct,
    half: s.half,
    total: s.total,
    xp: s.xp,
  };
  return { ...saved, streak: completeDay(saved.streak, day), sessions: [...saved.sessions, record] };
}

/** Næste opgave, eller status efter den sidste, der registrerer sessionen. */
export function nextSpStep(session: SpSession, saved: SpSaved, data: Datasaet, now: number): { session: SpSession; saved: SpSaved } {
  if (session.done) return { session, saved };
  if (session.count === 0) saved = udenForaeldede(saved, data);
  if (session.count >= (session.antal ?? ANTAL_OPGAVER)) {
    return { session: { ...session, opgave: null, done: true, shownAt: now }, saved: finish(session, saved, now) };
  }
  const type = session.typer[session.count];
  const seed = seedFor(session);
  let opgave: SpilplanOpgave;
  let key: string | null = null;
  const spil = type === 0 ? null : BOGENS_SPIL[type];
  if (session.antal === undefined && spil !== null && !saved.bogensSpil.includes(spil) && !session.vist.includes(bogNoegle(spil))) {
    opgave = bogensOpgave(type as 1 | 2 | 3, data);
    key = bogNoegle(spil);
  } else {
    const rep = repetition(type, session, saved, todayOf(saved, now), seed, data);
    if (rep) ({ key, opgave } = rep);
    else opgave = lavTypeOpgave(type, seed, data);
  }
  return {
    session: { ...session, opgave, vist: key ? [...session.vist, key] : session.vist, count: session.count + 1, shownAt: now },
    saved,
  };
}

const SCORE: Record<Dom, 0 | 0.5 | 1> = { rigtigt: 1, halvt: 0.5, forkert: 0 };

/**
 * Bunken efter et svar på en opgave fra datasættet (skemaet `spilplan:v1`): forkert og halvt rigtigt opretter posten
 * eller sender den i kasse 1; rigtigt inden for 60 s flytter en forfalden post én kasse op, ellers får den ny
 * forfaldsdato. En post i kasse 5, der besvares rigtigt, mens den er forfalden, fjernes (lært).
 */
function medPost(items: Record<string, Item>, key: string, dom: Dom, ms: number, today: string, now: number): Record<string, Item> {
  const item = items[key];
  const entry = { t: now, ok: dom === 'rigtigt', ms };
  if (dom !== 'rigtigt') return { ...items, [key]: review(item ?? newItem(today), 'wrong', today, entry) };
  if (!item) return items;
  if (item.box === 5 && isDue(item, today)) {
    const { [key]: _laert, ...rest } = items;
    return rest;
  }
  return { ...items, [key]: review(item, ms <= HURTIGT_MS ? 'fast' : 'slow', today, entry) };
}

/** Svar på opgaven: dommen, XP, bunken, svarloggen og bogens spil. */
export function answerSpTask(s: SpSession, saved: SpSaved, svar: Svar, now: number): { session: SpSession; saved: SpSaved; dom: Dom; xp: number } {
  const o = s.opgave;
  if (!o) throw new Error('Ingen opgave at svare på');
  const ms = Math.max(0, now - s.shownAt);
  const { dom } = bedoem(o, svar);
  const xp = dom === 'rigtigt' ? XP_RIGTIGT : dom === 'halvt' ? XP_HALVT : 0;
  const today = todayOf(saved, now);
  const bog = o.ref.liste === 'faste' && o.nr !== 0 ? BOGENS_SPIL[o.nr] : undefined;
  const key = o.ref.liste === 'opgaver' ? postNoegle(o.nr, o.ref, o.farve) : undefined;
  const entry: SpAnswerEntry = { day: today, type: o.nr, kontrakt: o.kontrakt, ...(bog ? { bog } : {}), ...(key ? { key } : {}), score: SCORE[dom], ms };
  const next: SpSaved = {
    ...saved,
    xp: addXp(saved.xp, xp),
    items: key ? medPost(saved.items, key, dom, ms, today, now) : saved.items,
    answers: [...saved.answers, entry].slice(-ANSWER_LOG_SIZE),
    bogensSpil: bog && !saved.bogensSpil.includes(bog) ? [...saved.bogensSpil, bog] : saved.bogensSpil,
  };
  return {
    session: { ...s, xp: s.xp + xp, correct: s.correct + (dom === 'rigtigt' ? 1 : 0), half: s.half + (dom === 'halvt' ? 1 : 0), total: s.total + 1 },
    saved: next,
    dom,
    xp,
  };
}
