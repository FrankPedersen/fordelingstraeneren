import { useState, type ReactNode } from 'react';
import { BoardColumn } from '../../ui/BoardColumn';
import { SuitText } from '../../ui/SuitText';
import type { LineView } from '../analysis';
import { rankFromSymbol, type Rank } from '../model/cards';
import type { TrickCard } from '../model/whatnow';
import type { FbAnswer, FbTask, LineOption } from '../training/tasks';
import { Bridgebord } from './Bridgebord';
import { Linjekort } from './Linjekort';
import { SpilSelv } from './SpilSelv';
import { LedigeOpgave } from './Ledige';
import { SplitOpgave } from './Splitprocenter';
import { TEXT } from './texts';
import { cardLetter } from '../lineText';
import { Info } from '../../ui/Info';

interface OpgaveProps {
  task: FbTask;
  /** Selvvalgt: facit vises efter valg af linje, så gættet er valgfrit. */
  optionalGuess?: boolean;
  onAnswer(answer: Omit<FbAnswer, 'ms'>): void;
}

/** Linjerne i opgavens rækkefølge med bogstaverne A, B, C … som brugeren ser dem. */
export function letteredLines(options: readonly LineOption[]): LineView[] {
  return options.map((o, i) => ({ ...o.line, letter: String.fromCharCode(65 + i), value: o.value }));
}

const HONORS = new Set(['E', 'K', 'D', 'B', '10']);
const DISPLAY_SYMBOL: Record<string, string> = { E: 'A', K: 'K', D: 'Q', B: 'J' };

/** Bordet og hånden, som de står i opgaven: i Hvad nu? uden kortene fra første runde. */
export function handsOf(task: FbTask): { north: Rank[]; south: Rank[] } {
  const { north, south } = task.bank;
  if (task.type !== 'hvad-nu') return { north, south };
  const played = (seat: 'N' | 'S') =>
    task.situation.trick.filter((t) => t.seat === seat && t.card !== '–').map((t) => rankFromSymbol(DISPLAY_SYMBOL[t.card] ?? t.card));
  return { north: north.filter((r) => !played('N').includes(r)), south: south.filter((r) => !played('S').includes(r)) };
}

/** Første runde i spillerækkefølge, fx "Nord E · Øst D · Syd 7 · Vest x"; honnører står med fed. */
export function FørsteRunde({ trick }: { trick: readonly TrickCard[] }) {
  return (
    <p className="fb-trick" aria-label={`${TEXT.firstRound}: ${trick.map((t) => `${TEXT.seats[t.seat]} ${cardLetter(t.card)}`).join(', ')}`}>
      <span className="fb-label">{TEXT.firstRound}:</span>
      {trick.map((t) => (
        <span key={t.seat} className="fb-trick-card">
          <span className="fb-seat-name">{TEXT.seats[t.seat]}</span> <span className={HONORS.has(t.card) ? 'fb-honor' : undefined}>{cardLetter(t.card)}</span>
        </span>
      ))}
    </p>
  );
}

/** Opgaven: problemet, linjerne uden chancer og svarfelterne. Linjer og forskel er skjult indtil svaret. */
export function Opgave({ task, optionalGuess = false, onAnswer }: OpgaveProps) {
  const [line, setLine] = useState<number | null>(null);
  const [guess, setGuess] = useState<number | null>(null);
  const [forms, setForms] = useState<{ hold?: number; par?: number }>({});
  const { goal } = task;
  const hands = handsOf(task);
  if (task.type === 'spil-selv') {
    return <SpilSelv item={task.bank} goal={goal} seed={task.seed} onDone={(play) => onAnswer({ play })} />;
  }
  if (task.type === 'splitprocenter') return <SplitOpgave question={task.split} onAnswer={onAnswer} />;
  if (task.type === 'ledige-pladser') return <LedigeOpgave question={task.ledige} onAnswer={onAnswer} />;

  const guessGroup = (label: string) => (
    <>
      <h2 className="fb-task-heading">{label}</h2>
      <div className="fb-intervals" role="group" aria-label={label}>
        {TEXT.intervals.map((text, i) => (
          <button
            key={text}
            type="button"
            className={`btn small-btn${guess === i ? ' selected' : ''}`}
            aria-pressed={guess === i}
            onClick={() => setGuess(guess === i && optionalGuess ? null : i)}
          >
            {text}
          </button>
        ))}
      </div>
    </>
  );

  const submit = (ready: boolean, answer: Omit<FbAnswer, 'ms'>) => (
    <button type="button" className="btn primary wide" disabled={!ready} onClick={() => onAnswer(answer)}>
      {TEXT.answer}
    </button>
  );

  let body: ReactNode;
  switch (task.type) {
    case 'vælg-linjen':
    case 'nyt-mål':
    case 'hvad-nu':
    case 'optælling': {
      const lines = letteredLines(task.options);
      body = (
        <>
          {task.type === 'nyt-mål' && <p>{TEXT.newGoal(task.previousGoal, goal)}</p>}
          {task.type === 'hvad-nu' && <FørsteRunde trick={task.situation.trick} />}
          {task.type === 'optælling' && (
            <section className="fb-counting" aria-label={TEXT.counting}>
              <h2 className="fb-task-heading">{TEXT.counting}</h2>
              <p className="fb-note">{TEXT.countingHelp}</p>
              {(['west', 'east'] as const).map((seat) => (
                <p key={seat}>
                  <SuitText
                    text={TEXT.shown(
                      seat === 'west' ? TEXT.west : TEXT.east,
                      task.shown.suits.map((s, i) => `${TEXT.suitSymbols[s]} ${task.shown[seat][i]}`).join(' · '),
                      task.vacant[seat],
                    )}
                  />
                </p>
              ))}
              <p className="fb-note">{TEXT.countingNote}</p>
            </section>
          )}
          <h2 className="fb-task-heading">{task.type === 'hvad-nu' ? TEXT.whatNow : TEXT.chooseLine}</h2>
          <div className="fb-options">
            {lines.map((l, i) => (
              <Linjekort key={l.letter} line={l} hideResult selected={line === i} onSelect={() => setLine(i)} />
            ))}
          </div>
          {guessGroup(optionalGuess ? TEXT.guessOptional : task.type === 'hvad-nu' ? TEXT.guessNow(goal) : TEXT.guessPrompt(goal))}
          {submit(line !== null && (guess !== null || optionalGuess), {
            line: line ?? undefined,
            ...(guess !== null ? { guess } : {}),
          })}
        </>
      );
      break;
    }
    case 'chancen':
      body = (
        <>
          <h2 className="fb-task-heading">{TEXT.theLine}</h2>
          <Linjekort line={{ ...task.line.line, letter: 'A' }} hideResult />
          {guessGroup(TEXT.guessPrompt(goal))}
          {submit(guess !== null, { guess: guess ?? undefined })}
        </>
      );
      break;
    case 'linje-mod-linje':
      body = (
        <>
          <h2 className="fb-task-heading">{TEXT.pickBest}</h2>
          <div className="fb-options">
            {letteredLines(task.options).map((l, i) => (
              <Linjekort key={l.letter} line={l} hideResult onSelect={() => onAnswer({ line: i })} />
            ))}
          </div>
        </>
      );
      break;
    case 'hold-eller-par': {
      const lines = letteredLines(task.options);
      body = (
        <>
          <p>{TEXT.formsHelp}</p>
          <div className="fb-options">
            {lines.map((l) => (
              <Linjekort key={l.letter} line={l} hideResult />
            ))}
          </div>
          {(['hold', 'par'] as const).map((form) => (
            <div key={form} className="fb-filter" role="group" aria-label={TEXT.formName(form, goal)}>
              <span>{TEXT.formName(form, goal)}:</span>
              {lines.map((l, i) => (
                <button
                  key={l.letter}
                  type="button"
                  className={`btn small-btn${forms[form] === i ? ' selected' : ''}`}
                  aria-pressed={forms[form] === i}
                  onClick={() => setForms({ ...forms, [form]: i })}
                >
                  {TEXT.lineName(l.letter)}
                </button>
              ))}
            </div>
          ))}
          {submit(forms.hold !== undefined && forms.par !== undefined, { forms: { hold: forms.hold ?? -1, par: forms.par ?? -1 } })}
        </>
      );
      break;
    }
    case 'find-hullet':
      body = (
        <>
          <h2 className="fb-task-heading">{TEXT.theLine}</h2>
          <Linjekort line={{ ...task.line.line, letter: 'A' }} hideResult />
          <h2 className="fb-task-heading">{TEXT.findHole}</h2>
          <div className="fb-options" role="group" aria-label={TEXT.findHole}>
            {task.fields.map((f) => (
              <button key={f.id} type="button" className="btn wide fb-hole" onClick={() => onAnswer({ field: f.id })}>
                {TEXT.layout(f.west, f.east)}
              </button>
            ))}
          </div>
        </>
      );
      break;
  }

  return (
    <section className="card fb-task cols" aria-label={TEXT.goalPrompt(goal)}>
      <BoardColumn>
        <Bridgebord north={hands.north} south={hands.south} />
      </BoardColumn>
      <div className="wide-right">
        <div className="with-info">
          <p className="prompt">{TEXT.goalPrompt(goal)}</p>
          <Info topic={TEXT.taskNames[task.type]}>{TEXT.help.tasks[task.type]}</Info>
        </div>
        {body}
      </div>
    </section>
  );
}
