import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, vi } from 'vitest';
import { getLang, setLang } from '../../i18n';
import { defaultSaved } from '../../engine/storage';
import { mulberry32 } from '../../engine/rng';
import { PATTERNS, patternById } from '../../domain/patterns';
import { routeOf } from '../../memory/palace';
import { CompleteView } from '../../modes/complete/CompleteView';
import { makeCompleteTask } from '../../modes/complete/task';
import { EstimateView } from '../../modes/estimate/EstimateView';
import { makeEstimateTask } from '../../modes/estimate/task';
import { HigherLowerView } from '../../modes/higherLower/HigherLowerView';
import { makeHigherLowerTask } from '../../modes/higherLower/task';
import { PalaceView } from '../../modes/palace/PalaceView';
import { makePalaceTask } from '../../modes/palace/task';
import { ReadView } from '../../modes/read/ReadView';
import { makeRandomReadTask } from '../../modes/read/task';
import { SudokuView } from '../../modes/sudoku/SudokuView';
import { makeSudoku } from '../../modes/sudoku/task';
import { TASK_TYPES } from '../../farvebehandling/storage';
import { TEST_BANK } from '../../farvebehandling/testBank';
import { grade as fbGrade, makeTask as fbTask, possibleTypes } from '../../farvebehandling/training/tasks';
import { Facit as FbFacit } from '../../farvebehandling/ui/Facit';
import { Opgave as FbOpgave } from '../../farvebehandling/ui/Opgave';
import { GENERATED, makeTask as heTask } from '../../haandevaluering/model/generator';
import { deckTask as heDeckTask } from '../../haandevaluering/training/deck';
import { facitOf as heFacitOf, grade as heGrade, type HandAnswer } from '../../haandevaluering/training/scoring';
import { Facit as HeFacit } from '../../haandevaluering/ui/Facit';
import { Opgave as HeOpgave } from '../../haandevaluering/ui/Opgave';
import { Opvarmning as HeOpvarmning } from '../../haandevaluering/ui/Opvarmning';
import { makeTask as prTask, type Exercise, type Level } from '../../pointregnskab/model/generator';
import { correctAnswer as prRight, grade as prGrade } from '../../pointregnskab/training/scoring';
import { deckTask as prDeckTask, RANGE_CARDS } from '../../pointregnskab/training/deck';
import { Facit as PrFacit } from '../../pointregnskab/ui/Facit';
import { flashes, Opgave as PrOpgave } from '../../pointregnskab/ui/Opgave';
import { Opvarmning as PrOpvarmning } from '../../pointregnskab/ui/Opvarmning';
import { defaultMsSaved, MS_STORAGE_KEY } from '../../modspil/storage';
import { eksempler as msEksempler, navn as msNavn, svarPaa as msSvarPaa, visOpgave as msVisOpgave } from '../../modspil/ui/testhjaelp';
import type { Svar as SpSvar } from '../../spilplan/model/dom';
import { bogensOpgave, type SpilplanOpgave } from '../../spilplan/model/opgaver';
import { BOG_TYPE, data as spData, opgaveFra, opgaveRef, visOpgave as spVisOpgave } from '../../spilplan/skaerme/hjaelp';
import { FORSIDE, SKAERME, startApp, vises, type Skaerm } from '../adresser-tilbage/hjaelp';

/*
 * Stederne, del 4's accepttest måler (../SPEC-navigation-og-layout.md, accepttest 1, 2 og 6): alle appens skærme med
 * adresse (som i del 1's adressetabel) og hver opgavetype i hvert spor før og efter svaret. Kun til testene.
 *
 * Et sted tegner sig selv i dokumentet; den, der kalder, rydder op bagefter (`cleanup`).
 */

export interface Sted {
  navn: string;
  /** Tegner stedet og venter, til det står. */
  vis(): Promise<void> | void;
}

/** Lagring med én session i Modspil for en måned siden: Trænere viser I dag, og Modspil påminder om eksporten. */
export function medData() {
  const saved = { ...defaultMsSaved(), sessions: [{ day: '2026-11-01', ms: 60_000, correct: 3, total: 4, xp: 40, level: 1 as const }] };
  localStorage.setItem(MS_STORAGE_KEY, JSON.stringify(saved));
}

/**
 * Venter, til skærmen står stille: antallet af elementer i main er det samme fire gange i træk med 150 ms imellem (et
 * spor hentes dovent, og Farvebehandling henter banken efter overskriften).
 */
export async function roligSkaerm() {
  let forrige = -1;
  let ens = 0;
  for (let i = 0; i < 140 && ens < 4; i++) {
    await new Promise((r) => setTimeout(r, 150));
    const n = document.querySelectorAll('main *').length;
    ens = n === forrige && n > 0 ? ens + 1 : 0;
    forrige = n;
  }
}

/** En skærm i appen på sin adresse; et tungt spor har kort, når det står (Farvebehandling henter banken). */
function skaerm(s: Skaerm, navn = s.adresse || 'Trænere', foer?: () => void): Sted {
  return {
    navn,
    async vis() {
      foer?.();
      startApp(s.adresse);
      // vises kender de danske overskrifter; på engelsk ventes på en overskrift i main.
      if (getLang() === 'da') await vises(s);
      else await waitFor(() => expect(document.querySelector('main h1, main h2')).toBeTruthy(), { timeout: 20_000 });
      await roligSkaerm();
    },
  };
}

/** Alle skærme med adresse og de to varianter med data (I dag på Trænere og påmindelsen i Modspil). */
export function skaermene(): Sted[] {
  return [
    skaerm(FORSIDE, 'Trænere (første besøg)'),
    skaerm(FORSIDE, 'Trænere (I dag)', medData),
    ...SKAERME.map((s) => skaerm(s)),
    skaerm(SKAERME.find((s) => s.adresse === 'modspil')!, 'modspil (påmindelse om eksport)', medData),
    {
      // Fanen Selvvalgt har ingen adresse (faner laver ingen post i historikken).
      navn: 'farvebehandling (Selvvalgt)',
      async vis() {
        await skaerm(SKAERME.find((s) => s.adresse === 'farvebehandling')!).vis();
        fireEvent.click(document.querySelectorAll<HTMLElement>('.fb-tabs button')[1]);
        await roligSkaerm();
      },
    },
  ];
}

const ingenting = () => {};

/** Fordelings øvelser i sessionen (som i src/modes/i18n.test.tsx). */
function fordeling(): Sted[] {
  const pattern = patternById('5-4-3-1');
  const complete = makeCompleteTask(1, pattern, 'normal');
  const route = routeOf(defaultSaved(), 3);
  return [
    { navn: 'Fordeling: Højere/lavere med facit', vis: () => void render(<HigherLowerView task={makeHigherLowerTask(3, pattern, PATTERNS.slice(0, 13), 'normal')} chosen="a" reveal onAnswer={ingenting} />) },
    { navn: 'Fordeling: Fuldfør', vis: () => void render(<CompleteView task={complete} reveal={false} onAnswer={ingenting} />) },
    { navn: 'Fordeling: Fuldfør med facit', vis: () => void render(<CompleteView task={complete} submitted={['5-4-3-1']} reveal onAnswer={ingenting} />) },
    { navn: 'Fordeling: Klubaften-estimat med facit', vis: () => void render(<EstimateView task={makeEstimateTask(4, pattern)} answer={5} reveal onAnswer={ingenting} />) },
    ...(['easy', 'hard'] as const).map((d) => ({
      navn: `Fordeling: Paladsvandring (${d})`,
      vis: () => void render(<PalaceView task={makePalaceTask(5, pattern, d)} route={route} reveal={false} skylines onAnswer={ingenting} />),
    })),
    { navn: 'Fordeling: Lynaflæsning', vis: () => void render(<ReadView task={makeRandomReadTask(7, 3000)} reveal={false} skylines show="tap" sorted={false} onAnswer={ingenting} />) },
    { navn: 'Fordeling: 13-sudoku', vis: () => void render(<SudokuView task={makeSudoku(1, false)} onDone={ingenting} />) },
  ];
}

/** Farvebehandlings opgavetyper med facit (som i src/farvebehandling/ui/i18n.test.tsx). */
function farvebehandling(): Sted[] {
  return TASK_TYPES.flatMap((type) => {
    const item = TEST_BANK.find((b) => b.combination.goals.some((g) => possibleTypes(b, g).includes(type)))!;
    const goal = item.combination.goals.find((g) => possibleTypes(item, g).includes(type))!;
    const task = fbTask(type, item, goal, mulberry32(2));
    return [
      { navn: `Farvebehandling: ${type}`, vis: () => void render(<FbOpgave task={task} onAnswer={ingenting} />) },
      {
        navn: `Farvebehandling: ${type} med facit`,
        vis: () => void render(<FbFacit task={task} answer={{}} graded={fbGrade(task, { ms: 1 }, 20_000)} place={null} onNext={ingenting} />),
      },
    ];
  });
}

/** Pointregnskabs øvelser og opvarmning (som i src/pointregnskab/ui/i18n.test.tsx); den løbende visning spoles frem. */
function pointregnskab(): Sted[] {
  const opgaver: [Exercise, Level][] = [['sum', 1], ['running', 2], ['can', 1], ['who', 2], ['finesse', 3], ['who', 4], ['can', 5], ['full', 3], ['who', 5]];
  const ud: Sted[] = opgaver.flatMap(([exercise, level]) => {
    const task = prTask(exercise, level, 11);
    return [
      {
        navn: `Pointregnskab: ${exercise} ${level}`,
        vis() {
          vi.useFakeTimers();
          render(<PrOpgave task={task} showMs={100} onAnswer={ingenting} />);
          if (flashes(task)) for (let i = 0; i < 20; i++) act(() => vi.advanceTimersByTime(100));
          vi.useRealTimers();
        },
      },
      {
        navn: `Pointregnskab: ${exercise} ${level} med facit`,
        vis() {
          const answer = prRight(task);
          render(<PrFacit task={task} answer={answer} graded={prGrade(task, answer, 1_000)} onNext={ingenting} />);
        },
      },
    ];
  });
  for (const key of ['blok:EKD', RANGE_CARDS[0].key, 'interval:two-suited']) {
    const task = prDeckTask(key, mulberry32(1));
    ud.push({ navn: `Pointregnskab: opvarmning ${key}`, vis: () => void render(<PrOpvarmning task={task} onAnswer={ingenting} onNext={ingenting} />) });
    ud.push({ navn: `Pointregnskab: opvarmning ${key} med facit`, vis: () => void render(<PrOpvarmning task={task} result={{ ok: false, xp: 0 }} onAnswer={ingenting} onNext={ingenting} />) });
  }
  return ud;
}

/** Håndevaluerings øvelser og opvarmning (som i src/haandevaluering/ui/i18n.test.tsx), med det rigtige svar i facit. */
function haandevaluering(): Sted[] {
  const rigtigt = (task: ReturnType<typeof heTask>): HandAnswer => {
    const facit = heFacitOf(task);
    if (facit.exercise === 'open') return { exercise: 'open', call: facit.right };
    if (facit.exercise === 'invite') return { exercise: 'invite', call: facit.makker.right };
    if (facit.exercise === 'add') return { exercise: 'add', terms: facit.terms };
    if (facit.exercise === 'decision' || facit.exercise === 'form') return { exercise: facit.exercise, decision: facit.right[0] };
    if (facit.exercise === 'compare') return { exercise: 'compare', method: facit.right };
    if (facit.exercise === 'strain') return { exercise: 'strain', strain: facit.strain };
    return { exercise: facit.exercise, points: facit.points };
  };
  const ud: Sted[] = GENERATED.flatMap((exercise) =>
    [1, 2].flatMap((seed) => {
      const task = heTask(exercise, seed);
      return [
        { navn: `Håndevaluering: ${exercise} ${seed}`, vis: () => void render(<HeOpgave task={task} onAnswer={ingenting} />) },
        {
          navn: `Håndevaluering: ${exercise} ${seed} med facit`,
          vis() {
            const answer = rigtigt(task);
            render(<HeFacit task={task} answer={answer} graded={heGrade(task, answer, 1_000)} onNext={ingenting} />);
          },
        },
      ];
    }),
  );
  for (const key of ['anker:game', 'korthed:1', 'genvej:queen', 'moenster:5-4-3-1', 'makker:16', 'stik']) {
    ud.push({ navn: `Håndevaluering: opvarmning ${key}`, vis: () => void render(<HeOpvarmning task={heDeckTask(key, mulberry32(1))} onAnswer={ingenting} onNext={ingenting} />) });
  }
  return ud;
}

/** Modspils øvelser i alle profiler før og efter svaret (eksemplerne fra src/modspil/ui/testhjaelp.tsx). */
function modspil(): Sted[] {
  return msEksempler().flatMap((o) => [
    { navn: `Modspil: ${msNavn(o)}`, vis: () => void msVisOpgave(o) },
    {
      navn: `Modspil: ${msNavn(o)} med facit`,
      vis() {
        // Svaret findes på dansk (testhjælpen leder efter gruppen "Svar"), og facit vises på sproget.
        const sprog = getLang();
        setLang('da');
        const svar = msSvarPaa(o);
        setLang(sprog);
        msVisOpgave(o, { svar });
      },
    },
  ]);
}

/** Spilplans fire opgavetyper og bogens spil før og efter svaret (som i src/spilplan/skaerme/sprog.test.tsx). */
function spilplan(): Sted[] {
  const d = spData();
  const opgaver: { navn: string; o: SpilplanOpgave }[] = [
    ...[5, 2, 1].map((spil) => ({ navn: `bogens spil ${spil}`, o: bogensOpgave(BOG_TYPE[spil], d) })),
    { navn: 'opgave 0, 3NT 1', o: opgaveFra(0, opgaveRef('3NT', 1), 2) },
    { navn: 'opgave 1, 3NT 1', o: opgaveFra(1, opgaveRef('3NT', 1)) },
    { navn: 'opgave 2, 4M 1', o: opgaveFra(2, opgaveRef('4M', 1)) },
    { navn: 'opgave 3, 3NT 10', o: opgaveFra(3, opgaveRef('3NT', 10)) },
  ];
  return opgaver.flatMap(({ navn, o }) => {
    const svar: SpSvar = o.nr === 3 ? { farver: o.svar as number[] } : { tal: o.svar as number };
    return [
      { navn: `Spilplan: ${navn}`, vis: () => void spVisOpgave(o, { art: 'dagens', nummer: 2 }) },
      { navn: `Spilplan: ${navn} med facit`, vis: () => void spVisOpgave(o, { svar }) },
    ];
  });
}

/** Opgavetyperne i alle spor før og efter svaret. */
export function opgaverne(): Sted[] {
  return [...fordeling(), ...farvebehandling(), ...pointregnskab(), ...haandevaluering(), ...modspil(), ...spilplan()];
}

/** Venter på skærmen i en test, der selv har startet appen. */
export const synlig = (navn: string) => screen.findByRole('heading', { name: navn }, { timeout: 20_000 });
