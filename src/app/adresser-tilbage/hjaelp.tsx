import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, vi } from 'vitest';
import { defaultSaved, STORAGE_KEY } from '../../engine/storage';
import { setLang } from '../../i18n';
import App from '../App';

/*
 * Fælles testkode til accepttestene for del 1 i ../SPEC-navigation-og-layout.md (adresser og Tilbage). Kun til testene.
 *
 * Appen ligger på /fordelingstraeneren/, og siden før appen i historikken er /ordbog/ (en side uden for appen), så
 * testene kan se, om Tilbage forlader appen.
 */

export const APP = '/fordelingstraeneren/';
export const UDE = '/ordbog/';
/** Forsidens overskrift (appens forside hedder "Trænere" i bjælken og i tekstlinket). */
export const FORSIDEN = 'Fordelingstræneren';

export interface Skaerm {
  /** Adressen uden #; '' er appens forside. */
  adresse: string;
  /** Forælderens adresse i adressetabellen. */
  foraelder: string;
  /** Forælderens navn i tekstlinket "← <forælder>". */
  navn: string;
  /** En overskrift (alle niveauer), der kun står på skærmen. */
  overskrift: string;
  /** Knappen på forælderen, der åbner skærmen; mangler, hvor skærmen ikke åbnes fra forælderen. */
  knap?: string;
  /** Vejen til skærmen fra forsiden, når den ikke åbnes fra forælderen (knapperne i rækkefølge). */
  vej?: string[];
  /** Sporet indlæses dovent (og Farvebehandling henter banken), så der ventes længere. */
  tung?: boolean;
}

export const FORSIDE: Skaerm = { adresse: '', foraelder: '', navn: '', overskrift: FORSIDEN };

/**
 * Underskærmene i adressetabellen (Sidehovedet og Tilbage) med topbjælke, og Farvebehandlings underskærme i Træning
 * (Claude Codes valg i del 1, Afklaret). Sessionerne står i SESSIONER.
 */
export const SKAERME: Skaerm[] = [
  { adresse: 'indstillinger', foraelder: '', navn: 'Trænere', overskrift: 'Indstillinger', knap: 'Indstillinger' },
  { adresse: 'vejledning', foraelder: '', navn: 'Trænere', overskrift: 'Vejledning', knap: 'Læs vejledningen' },
  { adresse: 'klubaften', foraelder: '', navn: 'Trænere', overskrift: 'Klubaften', knap: 'Se en klubaften: 100 hænder' },
  { adresse: 'fordeling', foraelder: '', navn: 'Trænere', overskrift: 'Fordeling', knap: 'Fordeling' },
  { adresse: 'fordeling/huskepalads', foraelder: 'fordeling', navn: 'Fordeling', overskrift: 'Huskepalads', knap: 'Huskepalads' },
  { adresse: 'fordeling/album', foraelder: 'fordeling', navn: 'Fordeling', overskrift: 'Album', knap: 'Album' },
  { adresse: 'fordeling/klubaften', foraelder: 'fordeling', navn: 'Fordeling', overskrift: 'Klubaften', knap: 'Klubaften' },
  { adresse: 'fordeling/kurver', foraelder: 'fordeling', navn: 'Fordeling', overskrift: 'Kurver', knap: 'Kurver' },
  { adresse: 'pointregnskab', foraelder: '', navn: 'Trænere', overskrift: 'Pointregnskab', knap: 'Pointregnskab', tung: true },
  { adresse: 'pointregnskab/indstillinger', foraelder: 'pointregnskab', navn: 'Pointregnskab', overskrift: 'Indstillinger', knap: 'Indstillinger', tung: true },
  { adresse: 'farvebehandling', foraelder: '', navn: 'Trænere', overskrift: 'Farvebehandling', knap: 'Farvebehandling', tung: true },
  { adresse: 'farvebehandling/palads', foraelder: 'farvebehandling', navn: 'Træning', overskrift: 'Paladset', knap: 'Paladset', tung: true },
  { adresse: 'farvebehandling/klubaften', foraelder: 'farvebehandling', navn: 'Træning', overskrift: 'Klubaften', knap: 'Klubaften', tung: true },
  { adresse: 'farvebehandling/statistik', foraelder: 'farvebehandling', navn: 'Træning', overskrift: 'Statistik', knap: 'Statistik', tung: true },
  { adresse: 'farvebehandling/data', foraelder: 'farvebehandling', navn: 'Træning', overskrift: 'Dine data', knap: 'Dine data', tung: true },
  { adresse: 'analyse', foraelder: '', navn: 'Trænere', overskrift: 'Farvebehandling – Analyse', knap: 'Analyse', tung: true },
  { adresse: 'spilplan', foraelder: '', navn: 'Trænere', overskrift: 'Spilplan', knap: 'Spilplan', tung: true },
  { adresse: 'spilplan/indstillinger', foraelder: 'spilplan', navn: 'Spilplan', overskrift: 'Indstillinger', knap: 'Indstillinger', tung: true },
  { adresse: 'modspil', foraelder: '', navn: 'Trænere', overskrift: 'Modspil', knap: 'Modspil', tung: true },
  { adresse: 'modspil/indstillinger', foraelder: 'modspil', navn: 'Modspil', overskrift: 'Indstillinger', knap: 'Indstillinger', tung: true },
  { adresse: 'haandevaluering', foraelder: '', navn: 'Trænere', overskrift: 'Håndevaluering', knap: 'Håndevaluering', tung: true },
  { adresse: 'haandevaluering/indstillinger', foraelder: 'haandevaluering', navn: 'Håndevaluering', overskrift: 'Indstillinger', knap: 'Indstillinger', tung: true },
  // "Hvilken model?" åbnes fra Indstillinger og fra facit i sessionen, ikke fra sporets forside.
  {
    adresse: 'haandevaluering/hvilken-model',
    foraelder: 'haandevaluering',
    navn: 'Håndevaluering',
    overskrift: 'Hvilken model?',
    vej: ['Håndevaluering', 'Indstillinger', 'Hvilken model?'],
    tung: true,
  },
];

/** Sporenes sessioner (`#<spor>/session`); sessionen har ingen overskrift, men knappen "Afbryd sessionen". */
export const SESSIONER = ['fordeling', 'pointregnskab', 'farvebehandling', 'spilplan', 'modspil', 'haandevaluering'] as const;

export const skaermAf = (adresse: string): Skaerm => (adresse === '' ? FORSIDE : SKAERME.find((s) => s.adresse === adresse)!);

export const hashAf = (adresse: string) => (adresse ? `#${adresse}` : '');
export const VENT = { timeout: 20_000 };
/** Tidsgrænsen for en test, der åbner flere spor, som hentes dovent. */
export const LANG = 120_000;

export const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
/** Klikker på knappen, når den står (et spor kan stå, før indholdet er hentet). */
export const klikNaar = async (name: string | RegExp) => fireEvent.click(await screen.findByRole('button', { name }, VENT));
/** Sidehovedets tekstlink "← <navn>"; det tilgængelige navn er "Tilbage til <navn>". */
export const tekstlink = (navn: string) => screen.getByRole('link', { name: `Tilbage til ${navn}` });
export const klikTekstlink = (navn: string) => fireEvent.click(tekstlink(navn));

/** Hele lagringen som tekst, så enhver ændring ses. */
export const snapshot = () => JSON.stringify(Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));

/** Siden før appen (uden for appen) og appens post med adressen; intet er tegnet endnu. */
export function historik(adresse = '') {
  window.history.replaceState(null, '', UDE);
  window.history.pushState(null, '', `${APP}${hashAf(adresse)}`);
}

/** Appen tegnet på adressen med siden uden for appen før sig i historikken. */
export function startApp(adresse = '') {
  historik(adresse);
  return render(<App />);
}

/** Venter, til skærmen står på sin adresse med sin overskrift. */
export async function vises(s: Skaerm) {
  await waitFor(
    () => {
      expect(window.location.pathname).toBe(APP);
      expect(window.location.hash).toBe(hashAf(s.adresse));
      expect(screen.getAllByRole('heading', { name: s.overskrift }).length).toBeGreaterThan(0);
    },
    s.tung ? VENT : { timeout: 5_000 },
  );
}

/**
 * Venter, til forælderen står, og barnet er væk. Barnet kendes på sit tekstlink, fordi forælderen kan have en overskrift
 * med samme navn (fx kortet Vejledning på forsiden). Har de to tekstlink samme navn ("Hvilken model?" og Indstillinger
 * har begge "← Håndevaluering"), kendes barnet på sin overskrift.
 */
export async function tilbagePaa(foraelder: Skaerm, barn: Skaerm) {
  await vises(foraelder);
  if (barn.navn !== foraelder.navn) await waitFor(() => expect(screen.queryByRole('link', { name: `Tilbage til ${barn.navn}` })).toBeNull());
  else await waitFor(() => expect(screen.queryByRole('heading', { name: barn.overskrift })).toBeNull());
}

/** Åbner skærmen fra forsiden gennem appen: forælderen først og så knappen (eller vejen, hvor den er en anden). */
export async function aabnFraForsiden(s: Skaerm): Promise<void> {
  if (s.vej) {
    for (const [i, knap] of s.vej.entries()) {
      fireEvent.click(await screen.findByRole('button', { name: knap }, VENT));
      const naesteOverskrift = i === s.vej.length - 1 ? s.overskrift : knap;
      await waitFor(() => expect(screen.getAllByRole('heading', { name: naesteOverskrift }).length).toBeGreaterThan(0), VENT);
    }
    await vises(s);
    return;
  }
  if (s.foraelder !== '') await aabnFraForsiden(skaermAf(s.foraelder));
  // Et spor kan stå med sin overskrift, før indholdet er hentet (Farvebehandlings bank), så der ventes på knappen.
  fireEvent.click(await screen.findByRole('button', { name: s.knap! }, VENT));
  await vises(s);
}

/** Venter, til browserens Tilbage har ført ud af appen (til siden før appen). */
export async function udeAfAppen() {
  await waitFor(() => expect(window.location.pathname).toBe(UDE));
}

/** Runde ←-knapper på skærmen (sidehovedets gamle tilbage-knap). */
export const rundePile = () => [...document.querySelectorAll('button')].filter((b) => b.textContent?.trim() === '←');

export function nulstil() {
  window.scrollTo = vi.fn();
  localStorage.clear();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultSaved()));
  window.history.replaceState(null, '', APP);
}

export function ryd() {
  cleanup();
  vi.restoreAllMocks();
  setLang('da');
}

/** Venter, til en igangværende history.back() er landet, så den ikke rammer næste test. */
export async function roligHistorik() {
  await new Promise((r) => setTimeout(r, 20));
}
