import { formatDecimal } from '../../engine/format';
import { BoardColumn } from '../../ui/BoardColumn';
import { Info } from '../../ui/Info';
import { SuitText } from '../../ui/SuitText';
import { ledigeFacit, type LedigeOption, type LedigeQuestion } from '../training/ledige';
import type { FbAnswer, FbTask, Graded } from '../training/tasks';
import { TEXT } from './texts';

/**
 * Ledige pladser i Træning og Selvvalgt (SPEC-ledige-pladser.md) i Farvebehandlings opgave- og facitlayout: i det
 * brede layout står tabellen med det viste og spørgsmålet i venstre spalte og svarknapperne til højre.
 */

const SUITS = ['♠', '♥', '♦', '♣'];
const percent = (p: number) => `${formatDecimal(100 * p, 1)} %`;
const whole = (p: number) => `${Math.round(100 * p)} %`;

/** Knappens tekst: tal (niveau 1), siden (niveau 2) eller hele procent (niveau 3–4). */
const optionText = (q: LedigeQuestion, o: LedigeOption) => (o.label ? TEXT.ledigeSide[o.label] : q.level === 1 ? String(o.value) : whole(o.value!));

/** Tabellen med det, Vest og Øst har vist; den spurgte farve står med "?" (`ledigt` viser de ledige pladser i den). */
function ShownTable({ q, ledigt = false }: { q: LedigeQuestion; ledigt?: boolean }) {
  const cell = (hand: 'west' | 'east', suit: number) => {
    const i = q.shown.suits.indexOf(suit);
    if (i >= 0) return q.shown[hand][i];
    return ledigt ? q.vacant[hand] : '?';
  };
  return (
    <table className="fb-forms fb-shown" aria-label={TEXT.ledigeShown}>
      <thead>
        <tr>
          <th scope="col">{TEXT.ledigeHand}</th>
          {SUITS.map((s) => (
            <th key={s} scope="col">
              <SuitText text={s} />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {(['W', 'E'] as const).map((seat) => (
          <tr key={seat}>
            <th scope="row">{TEXT.ledigeSeat(seat)}</th>
            {[0, 1, 2, 3].map((suit) => (
              <td key={suit} className={suit === q.suit ? 'fb-shown-ask' : undefined}>
                {cell(seat === 'W' ? 'west' : 'east', suit)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function LedigeOpgave({ question, onAnswer }: { question: LedigeQuestion; onAnswer(answer: Omit<FbAnswer, 'ms'>): void }) {
  const name = TEXT.taskNames['ledige-pladser'];
  const text = TEXT.ledigeQuestion(question);
  return (
    <section className="card fb-task cols" aria-label={name}>
      <BoardColumn>
        <div className="with-info">
          <p className="prompt">{name}</p>
          <Info topic={name}>{TEXT.help.tasks['ledige-pladser']}</Info>
        </div>
        <h2 className="fb-task-heading">{TEXT.ledigeShown}</h2>
        <ShownTable q={question} />
        <p className="fb-note">
          <SuitText text={TEXT.ledigeNote(question)} />
        </p>
      </BoardColumn>
      <div className="wide-right">
        <h2 className="fb-task-heading">
          <SuitText text={text} />
        </h2>
        <div className="fb-intervals" role="group" aria-label={text}>
          {question.options.map((o, i) => (
            <button key={i} type="button" className="btn small-btn" onClick={() => onAnswer({ choice: i })}>
              {optionText(question, o)}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

interface LedigeFacitProps {
  task: FbTask & { type: 'ledige-pladser' };
  answer: Omit<FbAnswer, 'ms'>;
  graded: Graded;
  reward?: { xp: number; combo: number };
  onNext(): void;
}

/** Facit: svaret i en sætning, tabellen "Ledige pladser" med chancerne, huskereglen og hvad det betyder ved bordet. */
export function LedigeFacit({ task, answer, graded, reward, onNext }: LedigeFacitProps) {
  const q = task.ledige;
  const f = ledigeFacit(q);
  const chosen = q.options[answer.choice ?? -1];
  const chosenText = chosen ? optionText(q, chosen) : '';
  const equal = q.vacant.west === q.vacant.east;
  const best = Math.max(f.west.chance, f.east.chance);
  return (
    <div className="fb-facit cols">
      <section className={`feedback ${graded.score > 0 ? 'ok' : 'bad'}`} role="status">
        <span className="feedback-title">{graded.score === 1 ? TEXT.right : TEXT.wrong}</span>
        <span>
          <SuitText text={TEXT.ledigeAnswer(q, percent(q.level === 4 ? q.value : q.level === 2 ? best : q.value))} />
        </span>
        {chosen && <span>{TEXT.ledigeChoice(chosenText, chosen.correct)}</span>}
        {reward && reward.xp > 0 && <span className="feedback-meta">{TEXT.gained(reward.xp, reward.combo)}</span>}
      </section>

      <BoardColumn>
        <section className="card">
          <h2>{TEXT.ledigeShown}</h2>
          <ShownTable q={q} ledigt />
          <p className="fb-note">
            <SuitText text={TEXT.ledigeNote(q)} />
          </p>
        </section>
      </BoardColumn>

      <section className="card" aria-labelledby="fb-ledige-table">
        <h2 id="fb-ledige-table">{TEXT.ledigeFacitTitle}</h2>
        <table className="fb-forms" aria-labelledby="fb-ledige-table">
          <thead>
            <tr>
              <th scope="col">{TEXT.ledigeHand}</th>
              <th scope="col">{TEXT.ledigeShownColumn}</th>
              <th scope="col">{TEXT.ledigeVacantColumn}</th>
              <th scope="col">{TEXT.ledigeOneColumn}</th>
              {f.both && <th scope="col">{TEXT.ledigeBothColumn}</th>}
            </tr>
          </thead>
          <tbody>
            {(['W', 'E'] as const).map((seat) => {
              const side = seat === 'W' ? f.west : f.east;
              const mine = seat === q.seat;
              const bold = (text: string) => (mine ? <strong>{text}</strong> : text);
              return (
                <tr key={seat}>
                  <th scope="row">{mine ? <strong>{TEXT.ledigeSeat(seat)}</strong> : TEXT.ledigeSeat(seat)}</th>
                  <td>{side.shown}</td>
                  <td>{bold(String(side.vacant))}</td>
                  <td>{bold(`${side.vacant}/${q.n} = ${percent(side.chance)}`)}</td>
                  {f.both && <td>{percent(seat === 'W' ? f.both.west : f.both.east)}</td>}
                </tr>
              );
            })}
            {f.both && (
              <tr>
                <th scope="row">{TEXT.ledigeOneEach}</th>
                <td />
                <td />
                <td />
                <td>{percent(f.both.oneEach)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </section>

      <section className="card" aria-labelledby="fb-ledige-why">
        <h2 id="fb-ledige-why">{TEXT.ledigeWhy}</h2>
        <p>
          <span className="fb-label">{TEXT.memory}:</span> {TEXT.ledigeRule}
        </p>
        {equal ? <p>{TEXT.ledigeEqual(q.vacant.west)}</p> : <p><SuitText text={TEXT.ledigeAtTable(q)} /></p>}
        {q.level >= 3 && <p>{TEXT.ledigePrior}</p>}
      </section>

      <div className="fb-actions">
        <button type="button" className="btn primary wide" onClick={onNext}>
          {TEXT.next}
        </button>
      </div>
    </div>
  );
}
