/*
 * Fælles hjælp til accepttestene for Spilplan, trin 3 (SPEC-spilplan.md, "Accepttest for trin 3"). Kun til testene;
 * appen henter ikke filen. Testene er skrevet i session 3a, før skærmene er bygget, og er røde, indtil 3b har bygget
 * dem.
 *
 * GRÆNSEFLADEN, byggeriet (3b) skal give. Forbilledet er mock-up'en i docs/specs/design/spilplan/ (board 11C er facit);
 * er mock-up'en og specen uenige, gælder specen.
 *
 * Model, lagring og session
 * - `src/spilplan/storage.ts`: skemaet `spilplan:v1` (forslaget fra 3a, godkendes af Frank), `SP_STORAGE_KEY`,
 *   `defaultSpSaved()`, `readSpSaved(input)` → `{ saved, problems }`, `loadSpSaved`, `saveSpSaved`,
 *   `parseSpImport(tekst)` → `{ ok: true, saved } | { ok: false, error }` og `spExportFileName(dag)`, som Modspils.
 * - `src/spilplan/training/session.ts`: `ANTAL_OPGAVER` (4) og `sessionensTyper(valg, seed)`: Dagens session har de
 *   fire typer én gang hver i en rækkefølge fra seedet, Vælg selv fire af den valgte type. Sessionens seed er
 *   `randomSeed()` fra `src/engine/rng.ts` (som Modspil), og typerne afhænger ikke af svarene eller bunken.
 * - `src/spilplan/model/opgaver.ts`: `lavTypeOpgave(nr, seed, data)` (opgave 0 og 3 blander 3NT og 4♥/4♠) og
 *   `bogensOpgave(nr, data)` (opgave 1, 2 og 3: bogens spil 5, 2 og 1).
 * - `haandFacit(ref, data).forklaring` har de fire rettelser (specens ordlyd): spil 1's nye note i stedet for den gamle,
 *   linjen om tempoet, når dobbeltdummy holder i under 25 af 50 fordelinger, "sikker for ét og to stik mere" i
 *   `kildeTekst`, og linjen om op til to stik mere pr. farve, når underskuddet er over 2.
 *
 * Skærmen `SpilplanScreen` (standardeksport fra `src/spilplan/ui/SpilplanScreen.tsx`, `{ start?: boolean }`)
 * - Sporets forside (board 1): overskriften "Spilplan" (h1) med ⓘ, streak, XP og "N til repetition"; kortet I dag med
 *   knappen "Start dagens session" ("Start today's session"); kortet Vælg selv med fire knapper, hvis navn begynder med
 *   "Én farve", "Tæl stikkene", "Tæl taberne" og "Find kilden" og som har `data-vaelg` "0"–"3" (opgavetypen; bruges af
 *   `tjek-bred-layout.mjs --spilplan` på begge sprog); kortet Sådan tælles stikkene; knappen "Indstillinger" ("Settings").
 *   Intet niveau.
 * - Indstillinger (board 2): kun Dine data med "Eksportér data" og "Importér data" (eksport og import som Modspil).
 * - Sessionen slutter med status, overskriften "Sessionen er gennemført" ("The session is complete").
 *
 * Opgaven (`Opgave` fra `src/spilplan/ui/Opgave.tsx` med `{ opgave, art, nummer, antal, svar?, onSvar, onNaeste }`;
 * med `svar` viser den facit; svaret er modellens `Svar` fra `model/dom.ts`)
 * - Roden har `data-opgavetype` (0–3), `data-ref` (kontrakttype, liste og indeks som `OpgaveRef`, fx "3NT:opgaver:9" og
 *   "3NT:faste:0"), `data-seed` og i opgave 0 `data-farve` (0–3).
 * - Hovedet: "Dagens session · opgave 2 af 4" eller "Vælg selv · opgave 1 af 4" og typens navn. Spilnummeret
 *   står ikke på skærmen.
 * - Bordet: "Nord · bordet" øverst og "Syd · dig" nederst; Vest og Øst er "?" i opgaven og har deres kort i facit.
 *   Kortene står med danske bogstaver (E K D B 10) på dansk og A K Q J 10 på engelsk. Kun ♥ og ♦ er røde.
 * - Opgave 0–2: talpanelet med knapperne "0"–"9", ⌫ og "Svar" ("Answer"). Opgave 3: fire farveknapper ♠ ♥ ♦ ♣ i den
 *   rækkefølge med `aria-pressed` og knappen "Svar", der er aktiv, også uden valg.
 *
 * Facit
 * - Dommen: et element med `data-dom` ("rigtigt", "halvt" eller "forkert") med ✓, ½ eller ✕ og en overskrift
 *   (heading) med dommen fra `bedoem`; under den "Dit svar: N" (opgave 0–2) eller "Dit valg: ♣" (opgave 3).
 * - Opgave 3: farveknapperne har efter svaret `data-tilstand` med teksten: "kilde" (✓ kilde), "mangler"
 *   (kilde · mangler), "ikke-kilde" (ikke kilde) eller "valgt-ikke-kilde" (ikke kilde · valgt).
 * - Opgave 1–3 (board 11C) i denne rækkefølge: dommen; "Regnskabet" med modellens regellinje, en `<table>` med en række
 *   pr. farve (cellerne farve, Nord, Syd og tallet, "(trumf)" i trumffarvens række) og rækken "I alt", og
 *   underskuddet; "Farver, der kan give flere stik" med linjen om den bedste farve og med en `<table>` med en række pr. kilde i facits orden (cellerne farve,
 *   type, "+1 stik" og "+2 stik": "95,16 %", "sikker" eller "–"; i opgave 3 står "✓ valgt" eller "ikke valgt" i
 *   typecellen), linjen om chancerne; boksen "Tempoet" eller "Pointen"; "Alle
 *   fire hænder" med dobbeltdummy-linjerne; `<details>` med `<summary>` "Om tallene" (lukket) og forbeholdene; knappen
 *   "Næste opgave" ("Next task"). Etiketterne er elementer, hvis egen tekst er ordene i anførselstegn.
 * - Opgave 0 (board 4): dommen, modellens regellinje og linjen, der forklarer farven.
 * - Fra 1000 px (kun CSS; samme HTML ved alle bredder): roden har barnet `.wide-left` med bordet (`BoardColumn`), og
 *   spørgsmålet og facit står til højre for det. Alle fire hænder står i venstre spalte i facit (placeret med CSS, så
 *   HTML'en følger rækkefølgen ved 390 px). Det tjekkes i Chrome med `tjek-bred-layout.mjs --spilplan`.
 *
 * Appen
 * - `src/app/tracks.ts`: menupunktet og kortet `spilplan` i gruppen Spilføring lige efter Analyse, med status og ⓘ.
 * - `src/app/App.tsx`: `#spilplan` henter `SpilplanScreen` dovent. `src/app/status.ts`: `trackStatuses(…).spilplan`
 *   læser `spilplan:v1` med `readSpSaved` uden at skrive; `level` er null. `GuideScreen.tsx`: afsnittet "Spilplan".
 */
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, vi } from 'vitest';
import { TRACK_CARDS } from '../../app/tracks';
import { getLang, setLang } from '../../i18n';
import type { Datasaet } from '../model/datasaet';
import type { Svar } from '../model/dom';
import { knapEllerSporkort } from '../../app/info-og-knapper/klik';
import { datasaet } from '../model/hjaelp';
import { haandFacit, lavOpgave, type Niveau, type OpgaveNr, type OpgaveRef, type SpilplanOpgave } from '../model/opgaver';
import type { Kontrakttype } from '../model/regnskab';
import type { SpArt } from '../storage';
import { Opgave } from '../ui/Opgave';

export const FARVER = ['♠', '♥', '♦', '♣'] as const;

let gemt: Datasaet | undefined;
/** Datasættet med farver.json (læst fra disken én gang). */
export const data = (): Datasaet => (gemt ??= datasaet());

/** "3NT-opgave N" i specen er opgaver[N − 1]. */
export const opgaveRef = (type: Kontrakttype, n: number): OpgaveRef => ({ type, liste: 'opgaver', indeks: n - 1 });

/** Bogens spil N (1, 2 eller 5) i datasættets faste opgaver. */
export function bogRef(n: number): OpgaveRef {
  for (const type of ['3NT', '4M'] as const) {
    const indeks = data()[type].faste.findIndex((o) => o.bog === n);
    if (indeks >= 0) return { type, liste: 'faste', indeks };
  }
  throw new Error(`Bogens spil ${n} står ikke i datasættet`);
}

/** Opgavetypen, der viser bogens spil første gang: spil 5 i Tæl stikkene, 2 i Tæl taberne og 1 i Find kilden. */
export const BOG_TYPE: Record<number, 1 | 2 | 3> = { 5: 1, 2: 2, 1: 3 };

/** `data-ref` for en opgave: "3NT:opgaver:9". */
export const refTekst = (ref: OpgaveRef): string => `${ref.type}:${ref.liste}:${ref.indeks}`;
export function fraRefTekst(t: string): OpgaveRef {
  const [type, liste, indeks] = t.split(':');
  if (!['3NT', '4M'].includes(type) || !['opgaver', 'faste'].includes(liste) || !/^\d+$/.test(indeks)) throw new Error(`Referencen "${t}" er ugyldig`);
  return { type: type as Kontrakttype, liste: liste as OpgaveRef['liste'], indeks: Number(indeks) };
}

const sammeRef = (a: OpgaveRef, b: OpgaveRef) => refTekst(a) === refTekst(b);

/** En opgave fra trin 2's generator, fundet ved at prøve seeds: opgave nr på hånden ref (og i opgave 0 farven). */
export function opgaveFra(nr: OpgaveNr, ref: OpgaveRef, farve: number | null = null): SpilplanOpgave {
  const niveauer: Niveau[] = nr === 0 ? [1] : nr === 1 ? [2] : nr === 2 ? [3] : ref.type === '3NT' ? [4] : [5];
  for (const niveau of niveauer) {
    for (let seed = 1; seed <= 200_000; seed++) {
      const o = lavOpgave(niveau, seed, data());
      if (o.nr === nr && sammeRef(o.ref, ref) && (farve === null || o.farve === farve)) return o;
    }
  }
  throw new Error(`Ingen seed giver opgave ${nr} på ${refTekst(ref)}${farve === null ? '' : ` i ${FARVER[farve]}`}`);
}

/** Antal af de 50 fordelinger, hvor kontrakten holder med dobbeltdummy. */
export function holder(ref: OpgaveRef): number {
  const o = data()[ref.type][ref.liste][ref.indeks];
  const kraevet = o.kontrakt === '3NT' ? 9 : 10;
  return o.dd.fordelinger.filter((x) => x >= kraevet).length;
}

// ---------------------------------------------------------------- skærmen

const ingenting = () => {};

/** Opgaven som "Vælg selv · opgave 1 af 4" (eller art og nummer efter valg); med `svar` viser den facit. */
export function visOpgave(
  opgave: SpilplanOpgave,
  ekstra: { art?: SpArt; nummer?: number; svar?: Svar; onSvar?: (s: Svar) => void; onNaeste?: () => void } = {},
) {
  return render(
    <Opgave
      opgave={opgave}
      art={ekstra.art ?? 'vaelg'}
      nummer={ekstra.nummer ?? 1}
      antal={4}
      svar={ekstra.svar}
      onSvar={ekstra.onSvar ?? ingenting}
      onNaeste={ekstra.onNaeste ?? ingenting}
    />,
  );
}

/** Facit skjuler Vest og Øst, til de vises (SPEC-udspil-og-skjulte-haender.md). */
export function visAlleHaender() {
  const k = screen.queryByRole('button', { name: /^(Vis alle fire hænder|Show all four hands)$/ });
  if (k) fireEvent.click(k);
}

export const knap = (name: string | RegExp) => screen.queryByRole('button', { name });
export const klik = (name: string | RegExp) => fireEvent.click(knapEllerSporkort(name));

/** Talpanelet: cifrene og "Svar" ("Answer"). */
export function taster(n: number, sprog: 'da' | 'en' = 'da') {
  for (const c of String(n)) klik(c);
  klik(sprog === 'da' ? 'Svar' : 'Answer');
}

/** Farveknapperne i Find kilden: de fire knapper med aria-pressed, i rækkefølgen ♠ ♥ ♦ ♣. */
export function farveKnapper(): HTMLElement[] {
  const k = screen.queryAllByRole('button').filter((b) => b.hasAttribute('aria-pressed'));
  expect(k.map((b) => FARVER.find((f) => (b.textContent ?? '').includes(f))), 'fire farveknapper ♠ ♥ ♦ ♣, der slås til og fra').toEqual([...FARVER]);
  return k;
}

/** Vælger farverne og trykker Svar (uden farver: Svar uden valg). */
export function vaelg(farver: readonly number[], sprog: 'da' | 'en' = 'da') {
  const k = farveKnapper();
  for (const f of farver) fireEvent.click(k[f]);
  klik(sprog === 'da' ? 'Svar' : 'Answer');
}

/** Svarer på opgaven med handlingen og giver svaret, som skærmen sendte med `onSvar`. Skærmen ryddes ikke. */
export function svarPaa(opgave: SpilplanOpgave, handling: () => void): Svar {
  let svar: Svar | undefined;
  visOpgave(opgave, { onSvar: (s) => (svar = s) });
  handling();
  expect(svar, 'skærmen sender svaret').toBeDefined();
  return svar!;
}

/** Dommens element (data-dom) og dens værdi. */
export const domElement = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-dom]');
export const dom = (): string | null => domElement()?.dataset.dom ?? null;

/** Elementet, hvis egen tekst er teksten (en etiket som "Regnskabet"). */
export function etiket(tekst: string): HTMLElement {
  const e = screen.queryAllByText(tekst, { exact: true });
  expect(e.length, `etiketten "${tekst}"`).toBeGreaterThan(0);
  return e[0];
}

/** a står før b i dokumentet. */
export const foer = (a: Node, b: Node): boolean => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

/** Teksten uden mellemrum, så "♠ E D 5" og "♠ED5" læses ens. */
export const taet = (s: string | null | undefined): string => (s ?? '').replace(/\s+/g, '');

/** Cellerne i en tabelrække, uden mellemrum. */
export const celler = (raekke: Element): string[] => [...raekke.querySelectorAll('th, td')].map((c) => taet(c.textContent));

/** Rækkerne i en tabel, der har celler (uden overskriftsrækken). */
export const raekker = (tabel: Element): Element[] => [...tabel.querySelectorAll('tr')].filter((r) => r.querySelector('td'));

/** Kortene i en farve med danske eller engelske bogstaver, fx "ED5" og "AQ5"; en renonce er "–". */
export function farveTekst(kort: readonly number[], farve: number, sprog: 'da' | 'en' = 'da'): string {
  const navn = sprog === 'da' ? ['E', 'K', 'D', 'B'] : ['A', 'K', 'Q', 'J'];
  const v = kort.filter((c) => Math.floor(c / 13) === farve).map((c) => (c % 13) + 2).sort((a, b) => b - a);
  return v.length ? v.map((x) => (x >= 11 ? navn[14 - x] : String(x))).join('') : '–';
}

/** En hånd som tekst uden mellemrum: "♠ED5♥874♦K98♣ED65". */
export const haandTekst = (kort: readonly number[], sprog: 'da' | 'en' = 'da'): string => FARVER.map((f, i) => `${f}${farveTekst(kort, i, sprog)}`).join('');

// ---------------------------------------------------------------- sessionen i appen

/** Opgavens rod (data-opgavetype), mens en opgave eller dens facit står på skærmen. */
export const opgaveRod = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-opgavetype]');

export const STATUS = { da: 'Sessionen er gennemført', en: 'The session is complete' } as const;
const NAESTE = { da: 'Næste opgave', en: 'Next task' } as const;
export const status = (sprog: 'da' | 'en' = 'da') => screen.queryByRole('heading', { name: STATUS[sprog] });

/** Det rigtige svar på opgaven på skærmen, regnet med modellen ud fra rodens data. */
export function rigtigtSvar(rod: HTMLElement): { tal: number } | { farver: number[] } {
  const nr = Number(rod.dataset.opgavetype);
  const f = haandFacit(fraRefTekst(rod.dataset.ref ?? ''), data());
  const r = f.regnskab;
  if (nr === 3) return { farver: f.kilder.map((k) => k.farve).sort((a, b) => a - b) };
  if (nr === 0) {
    const farve = Number(rod.dataset.farve);
    return { tal: r.art === 'sans' ? r.sikre[farve] : r.tabere[farve] };
  }
  return { tal: r.iAlt };
}

export interface VistOpgave {
  type: number;
  ref: string;
  farve: number | null;
  seed: number;
  /** Rodens tekst før svaret (hovedet, kontrakten og spørgsmålet). */
  tekst: string;
  dom: string | null;
}

/**
 * Kører den startede session til status: hver opgave besvares rigtigt (med modellens facit) eller forkert (99 i
 * talpanelet, Svar uden valg i Find kilden), og Næste opgave går videre. Giver opgaverne, som de blev vist.
 */
export async function koerSession(svar: 'rigtigt' | 'forkert', sprog: 'da' | 'en' = 'da'): Promise<VistOpgave[]> {
  const vist: VistOpgave[] = [];
  for (let i = 0; i < 12; i++) {
    await vi.waitFor(
      () => {
        if (!status(sprog) && !(opgaveRod() && !domElement())) throw new Error('venter på opgaven eller status');
      },
      { timeout: 30_000, interval: 25 },
    );
    if (status(sprog)) return vist;
    const rod = opgaveRod()!;
    const type = Number(rod.dataset.opgavetype);
    const o: VistOpgave = {
      type,
      ref: rod.dataset.ref ?? '',
      farve: rod.dataset.farve === undefined ? null : Number(rod.dataset.farve),
      seed: Number(rod.dataset.seed),
      tekst: rod.textContent ?? '',
      dom: null,
    };
    if (svar === 'rigtigt') {
      const s = rigtigtSvar(rod);
      if ('farver' in s) vaelg(s.farver, sprog);
      else taster(s.tal, sprog);
    } else if (type === 3) vaelg([], sprog);
    else taster(99, sprog);
    await vi.waitFor(() => expect(domElement(), `facit efter svaret på ${o.ref}`).not.toBeNull(), { timeout: 10_000, interval: 25 });
    o.dom = dom();
    vist.push(o);
    klik(NAESTE[sprog]);
  }
  throw new Error('Sessionen sluttede ikke med status');
}

/** Låser sessionens seed: `randomSeed()` læser crypto.getRandomValues. */
export function laasSeed(seed: number) {
  return vi.spyOn(globalThis.crypto, 'getRandomValues').mockImplementation(((a: Uint32Array) => {
    a.fill(seed >>> 0);
    return a;
  }) as never);
}

/** Sporets navn på det aktuelle sprog: "Spilplan" på dansk og titlen i `TRACK_CARDS` på engelsk ("Game plan"). */
export const sporNavn = (): string => TRACK_CARDS.find((c) => c.track === 'spilplan')!.title[getLang()];

/** Sproget for de næste skærme. */
export const sprog = (s: 'da' | 'en') => setLang(s);
