import { useMemo, useState } from 'react';
import { dayOf } from '../../engine/dates';
import { formatInt } from '../../engine/format';
import { mulberry32, randomSeed } from '../../engine/rng';
import type { BankItem } from '../analysis';
import type { FbSaved, TaskType } from '../storage';
import { placeOf, type Technique } from '../training/palace';
import { filterOptions, logPractice, matchCount, NO_FILTER, practiceItems, type FilterKey, type PracticeFilter } from '../training/practice';
import { parseItemKey } from '../training/progression';
import { chooseType } from '../training/session';
import { accuracy, techniqueStats, weakest } from '../training/stats';
import { grade, ledigeTask, LEDIGE_LEVELS, makeSplitTask, makeTask, makeVaelgSelv, SPLIT_CARDS, splitTask, type FbAnswer, type FbTask, type Graded, type LedigeLevel, type LedigeQuestion, type SplitLevel } from '../training/tasks';
import { Facit } from './Facit';
import { Opgave } from './Opgave';
import { TEXT } from './texts';
import { Info, InfoList } from '../../ui/Info';

interface SelvvalgtProps {
  bank: readonly BankItem[];
  saved: FbSaved;
  update(next: FbSaved): void;
  techniques: readonly Technique[];
  /** Tekniken, der er valgt fra start (fra statistikken). */
  startTechnique?: string;
}

interface Run {
  task: FbTask;
  shownAt: number;
  count: number;
  history: TaskType[];
  /** Splitprocenter: opgaverne kommer fra listen over opgavetyper, ikke fra filtrene. */
  split?: boolean;
  /** Ledige pladser, Vælg selv: de fire opgaver, og hvor mange der er stillet. */
  ledige?: { questions: LedigeQuestion[]; index: number };
}

const KEYS: readonly FilterKey[] = ['technique', 'cards', 'missing', 'goal'];

/** Selvvalgt: filtrene med antal kombinationer, derefter opgaver uden XP. Facit vises efter valg af linje. */
export function Selvvalgt({ bank, saved, update, techniques, startTechnique }: SelvvalgtProps) {
  const [filter, setFilter] = useState<PracticeFilter>(() => (startTechnique ? { ...NO_FILTER, technique: startTechnique } : NO_FILTER));
  const [run, setRun] = useState<Run | null>(null);
  const [ledigeOpen, setLedigeOpen] = useState(false);
  const [result, setResult] = useState<{ answer: Omit<FbAnswer, 'ms'>; graded: Graded } | null>(null);
  const order = useMemo(() => [...techniques].sort((a, b) => a.order - b.order).map((t) => t.id), [techniques]);
  const options = useMemo(() => filterOptions(bank, filter, order), [bank, filter, order]);
  const count = matchCount(bank, filter);
  // Forslaget: tekniken med lavest træfsikkerhed (mindst 5 svar).
  const weak = useMemo(() => {
    const today = dayOf(Date.now(), saved.settings.dayStartsAtHour);
    return weakest(techniqueStats(saved, bank, order, today));
  }, [saved, bank, order]);
  const nameOf = (id: string) => techniques.find((t) => t.id === id)?.name ?? id;

  function nextTask(previous: Run | null) {
    if (previous?.split) return nextSplit(previous);
    if (previous?.ledige) return nextLedige(previous.ledige.questions, previous.ledige.index + 1, previous);
    const items = practiceItems(bank, filter);
    if (!items.length) return;
    const rng = mulberry32(randomSeed());
    const pool = items.length > 1 ? items.filter((k) => k !== previous?.task.item) : items;
    const { id, goal } = parseItemKey(pool[rng.int(pool.length)]);
    const item = bank.find((b) => b.combination.id === id)!;
    const history = previous?.history ?? [];
    const task = makeTask(chooseType(item, goal, history, rng), item, goal, rng);
    setRun({ task, shownAt: Date.now(), count: (previous?.count ?? 0) + 1, history: [...history, task.type] });
    setResult(null);
  }

  /**
   * Splitprocenter (SPEC-splitprocenter.md): niveau 1–4 blandes tilfældigt. Opgaven stilles ved en kombination med
   * samme antal kort ude (vises ikke); svaret logges som de andre, og ingen kort i bunken flyttes.
   */
  function nextSplit(previous: Run | null) {
    const rng = mulberry32(randomSeed());
    const question = makeSplitTask((1 + rng.int(4)) as SplitLevel, rng);
    const item = bank.find((b) => 13 - b.north.length - b.south.length === question.n) ?? bank[0];
    const task = splitTask(question, item, item.combination.goals[0]);
    const history = previous?.history ?? [];
    setRun({ task, shownAt: Date.now(), count: (previous?.count ?? 0) + 1, history: [...history, task.type], split: true });
    setResult(null);
  }

  /**
   * Ledige pladser, Vælg selv (SPEC-ledige-pladser.md): fire opgaver af det valgte niveau (eller blandet); efter den fjerde
   * vises Selvvalgt igen. Svarene logges som `ledige:<niveau>:selv`, og ingen XP gives.
   */
  function startLedige(level: LedigeLevel | 'blandet') {
    nextLedige(makeVaelgSelv(level, randomSeed()), 0, null);
  }

  function nextLedige(questions: LedigeQuestion[], index: number, previous: Run | null) {
    if (index >= questions.length) {
      setRun(null);
      setResult(null);
      return;
    }
    const item = bank[0];
    const task = ledigeTask(questions[index], item, item.combination.goals[0]);
    const history = previous?.history ?? [];
    setRun({ task, shownAt: Date.now(), count: (previous?.count ?? 0) + 1, history: [...history, task.type], ledige: { questions, index } });
    setResult(null);
  }

  function answer(a: Omit<FbAnswer, 'ms'>) {
    if (!run) return;
    const now = Date.now();
    const ms = Math.max(0, now - run.shownAt);
    const graded = grade(run.task, { ...a, ms }, saved.settings.fastMs, { optionalGuess: true });
    const day = dayOf(now, saved.settings.dayStartsAtHour);
    update(logPractice(saved, { day, item: run.ledige ? `${run.task.item}:selv` : run.task.item, task: run.task.type, score: graded.score, ms }));
    setResult({ answer: a, graded });
  }

  if (run) {
    return (
      <div className="fb-narrow fb-run">
        <div className="session-bar">
          <span className="phase">{TEXT.tabs.practice}</span>
          <button type="button" className="btn small-btn fb-push" onClick={() => setRun(null)}>
            {TEXT.changeFilter}
          </button>
        </div>
        {result ? (
          <Facit
            task={run.task}
            answer={result.answer}
            graded={result.graded}
            place={placeOf(saved, bank, techniques, run.task.bank.combination.id)}
            onNext={() => nextTask(run)}
          />
        ) : (
          <Opgave key={run.count} task={run.task} optionalGuess onAnswer={answer} />
        )}
      </div>
    );
  }

  const label = (key: FilterKey, value: string | number) => {
    if (key === 'technique') return techniques.find((t) => t.id === value)?.name ?? String(value);
    if (key === 'cards') return TEXT.cardsOption(value as number);
    if (key === 'goal') return TEXT.goalOption(value as number);
    return value === '' ? TEXT.noHonors : String(value);
  };

  return (
    <div className="fb-narrow">
      <section className="card">
        <div className="with-info">
          <h2>{TEXT.practiceTitle}</h2>
          <Info topic={TEXT.practiceTitle}>{TEXT.help.practice}</Info>
        </div>
        <p className="fb-note">{TEXT.practiceHelp}</p>
      </section>
      {weak && filter.technique !== weak.key && (
        <section className="card">
          <p className="fb-note">{TEXT.practiceSuggestion(nameOf(weak.key), `${formatInt(100 * accuracy(weak.all)!)} %`, weak.all.answers)}</p>
          <button type="button" className="btn small-btn" onClick={() => setFilter({ ...NO_FILTER, technique: weak.key })}>
            {TEXT.practiceSuggestionPick(nameOf(weak.key))}
          </button>
        </section>
      )}
      {KEYS.map((key) => {
        const all = matchCount(bank, { ...filter, [key]: null });
        return (
          <section key={key} className="card" aria-labelledby={`fb-filter-${key}`}>
            <h2 id={`fb-filter-${key}`}>{TEXT.filters[key]}</h2>
            <div className="fb-filter" role="group" aria-label={TEXT.filters[key]}>
              <button
                type="button"
                className={`btn small-btn${filter[key] === null ? ' selected' : ''}`}
                aria-pressed={filter[key] === null}
                onClick={() => setFilter({ ...filter, [key]: null })}
              >
                {TEXT.option(TEXT.all, all)}
              </button>
              {(options[key] as { value: string | number; count: number }[]).map((o) => (
                <button
                  key={String(o.value)}
                  type="button"
                  className={`btn small-btn${filter[key] === o.value ? ' selected' : ''}`}
                  aria-pressed={filter[key] === o.value}
                  disabled={o.count === 0}
                  onClick={() => setFilter({ ...filter, [key]: o.value })}
                >
                  {TEXT.option(label(key, o.value), o.count)}
                </button>
              ))}
            </div>
          </section>
        );
      })}
      <button type="button" className="btn primary wide" disabled={count === 0} onClick={() => nextTask(null)}>
        {TEXT.startPractice(count)}
      </button>
      <section className="card" aria-labelledby="fb-practice-types">
        {/* Kortets ⓘ står i overskriftslinjen, ikke ved knappen (../SPEC-navigation-og-layout.md, del 4). */}
        <div className="with-info">
          <h2 id="fb-practice-types">{TEXT.practiceTypes}</h2>
          <Info topic={TEXT.practiceTypes}>
            <InfoList topics={[
                { id: 'splitprocenter', title: TEXT.taskNames.splitprocenter, text: TEXT.help.splitPractice },
                { id: 'ledige-pladser', title: TEXT.taskNames['ledige-pladser'], text: TEXT.help.ledigePractice },
              ]} />
          </Info>
        </div>
        <div className="fb-menu">
          <button type="button" className="btn" onClick={() => nextSplit(null)}>
            {TEXT.splitStart(SPLIT_CARDS.length)}
          </button>
          <button type="button" className="btn" aria-expanded={ledigeOpen} onClick={() => setLedigeOpen(!ledigeOpen)}>
            {TEXT.ledigePracticeStart}
          </button>
        </div>
      </section>
      {ledigeOpen && (
        <section className="card" aria-labelledby="fb-ledige-choose">
          <h2 id="fb-ledige-choose">{TEXT.ledigeChoose}</h2>
          <p className="fb-note">{TEXT.ledigeChooseText}</p>
          <p className="fb-note">{TEXT.ledigeLevels}</p>
          <div className="fb-menu">
            {LEDIGE_LEVELS.map((level) => (
              <button key={level} type="button" className="btn" onClick={() => startLedige(level)}>
                {TEXT.ledigeLevelButton(level)}
              </button>
            ))}
            <button type="button" className="btn" onClick={() => startLedige('blandet')}>
              {TEXT.ledigeMixed}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
