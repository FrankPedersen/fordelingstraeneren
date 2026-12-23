import { useMemo, useState } from 'react';
import { formatDecimal } from '../../engine/format';
import { bandFields, disagreements, linesForGoal, sortFields, type Grouping, type LineView } from '../analysis';
import { randomSeed } from '../../engine/rng';
import { guessInterval } from '../model/guess';
import type { Room, Station } from '../training/palace';
import { bestOption, vacantWeights, type FbAnswer, type FbTask, type Graded, type LineTask, type PairsOption } from '../training/tasks';
import { disagreeText, LayoutList } from './Analysevindue';
import { whyText } from './hvorfor';
import { Bridgebord } from './Bridgebord';
import { Linjekort } from './Linjekort';
import { FørsteRunde, handsOf, letteredLines } from './Opgave';
import { Resultatkort } from './Resultatkort';
import { Rumkort } from './Rumkort';
import { MixedNote, Sandsynlighedsbånd } from './Sandsynlighedsbånd';
import { PlayResult, SpilSelv } from './SpilSelv';
import { LedigeFacit } from './Ledige';
import { SplitFacit } from './Splitprocenter';
import { TEXT } from './texts';
import { BoardColumn } from '../../ui/BoardColumn';
import { Info, InfoList } from '../../ui/Info';

interface FacitProps {
  task: FbTask;
  answer: Omit<FbAnswer, 'ms'>;
  graded: Graded;
  /** Kun i Træning: XP og rigtige i træk. */
  reward?: { xp: number; combo: number };
  place: { room: Room; station: Station | null } | null;
  onNext(): void;
}

const percent = (p: number) => `${formatDecimal(100 * p, 1)} %`;

/** Emnerne i facits ⓘ ved Linjerne: det, der findes i facit (SPEC-design-som-forsiden.md, Del 3). */
const FACIT_TOPICS = ['lines', 'average', 'result'];

/** Opgavens linjer med bogstaverne fra opgaven; den bedste markeres. */
function facitLines(task: LineTask): LineView[] {
  if (task.type === 'spil-selv') return linesForGoal(task.bank, task.goal);
  const best = bestOption(task);
  const options = task.type === 'chancen' || task.type === 'find-hullet' ? [task.line] : task.options;
  return letteredLines(options).map((l, i) => ({ ...l, best: options[i] === best, nearBest: false }));
}

/** Facit: Splitprocenter har sit eget (ingen linjer); de andre opgavetyper har analysevinduet nedenfor. */
export function Facit(props: FacitProps) {
  const { task } = props;
  if (task.type === 'splitprocenter') return <SplitFacit {...props} task={task} />;
  if (task.type === 'ledige-pladser') return <LedigeFacit {...props} task={task} />;
  return <LineFacit {...props} task={task} />;
}

/**
 * Facitskærmen er analysevinduet for opgaven: først svaret, så linjerne og forskellen i sandsynlighedsbåndet;
 * "Hvorfor" viser huskeregel, billede og alle sidninger. Tonen skiller beslutning fra resultat.
 */
function LineFacit({ task, answer, graded, reward, place, onNext }: FacitProps & { task: LineTask }) {
  const [page, setPage] = useState<'facit' | 'why' | 'play'>('facit');
  const [grouping, setGrouping] = useState<Grouping>('fordeling');
  const lines = useMemo(() => facitLines(task), [task]);
  // Med optælling regnes sidningerne med de ledige pladser; i Hvad nu? med chancen efter første runde.
  const weights = useMemo(
    () => (task.type === 'optælling' ? vacantWeights(task.bank, task.vacant) : task.type === 'hvad-nu' ? task.situation.posterior : undefined),
    [task],
  );
  const fields = useMemo(
    () => sortFields(bandFields(task.bank, lines, weights), grouping).filter((f) => f.probability > 0),
    [task, lines, weights, grouping],
  );
  const failing = task.type === 'find-hullet' ? task.fields.find((f) => f.outcomes[0] === 0) ?? null : null;
  const [selected, setSelected] = useState<string | null>(failing?.id ?? null);
  const field = fields.find((f) => f.id === selected) ?? null;
  const best = lines.find((l) => l.best) ?? lines[0];
  const decisive = lines.length > 1 ? disagreements(fields) : fields.filter((f) => f.outcomes[0] === 0);

  const title = graded.score === 1 ? TEXT.right : graded.score === 0.5 ? TEXT.half : TEXT.wrong;
  const details: string[] = [];
  switch (task.type) {
    case 'chancen':
      details.push(TEXT.chanceIs(percent(best.value), TEXT.intervals[guessInterval(100 * best.value)]));
      details.push(TEXT.yourGuess(TEXT.intervals[answer.guess ?? 0], !!graded.guessCorrect));
      break;
    case 'hold-eller-par':
      for (const form of ['hold', 'par'] as const) {
        const chosen = answer.forms?.[form] ?? -1;
        const right = task.options.findIndex((o) => o.bestFor === form);
        details.push(TEXT.yourForm(TEXT.formName(form, task.goal), lines[chosen]?.letter ?? '–', lines[right].letter, chosen === right));
      }
      break;
    case 'find-hullet': {
      const chosen = task.fields.find((f) => f.id === answer.field);
      if (failing) details.push(TEXT.holeIs(TEXT.layout(failing.west, failing.east)));
      if (chosen) details.push(TEXT.yourHole(TEXT.layout(chosen.west, chosen.east), !!graded.lineCorrect));
      break;
    }
    default: {
      const chosen = lines[answer.line ?? -1];
      if (chosen) details.push(TEXT.yourLine(chosen.letter, !!graded.lineCorrect));
      details.push(TEXT.bestLine(best.letter, percent(best.value)));
      if (task.type !== 'linje-mod-linje') {
        details.push(answer.guess === undefined ? TEXT.noGuess : TEXT.yourGuess(TEXT.intervals[answer.guess], !!graded.guessCorrect));
      }
    }
  }
  const tone =
    graded.score === 1
      ? TEXT.goodDecision
      : graded.score === 0.5
        ? TEXT.halfDecision
        : task.type === 'chancen' || task.type === 'find-hullet' || task.type === 'hold-eller-par'
          ? null
          : TEXT.betterLine(best.letter);

  const next = (
    <button type="button" className="btn primary wide" onClick={onNext}>
      {TEXT.next}
    </button>
  );

  if (page === 'play') {
    return (
      <div className="fb-facit">
        <SpilSelv item={task.bank} goal={task.goal} seed={randomSeed()} onClose={() => setPage('facit')} />
        {next}
      </div>
    );
  }

  if (task.type === 'spil-selv' && answer.play && page === 'facit') {
    return (
      <div className="fb-facit">
        <PlayResult
          item={task.bank}
          goal={task.goal}
          state={answer.play}
          title={title}
          meta={reward && reward.xp > 0 ? TEXT.gained(reward.xp, reward.combo) : undefined}
        />
        <div className="fb-actions">
          <button type="button" className="btn small-btn" onClick={() => setPage('why')}>
            {TEXT.why}
          </button>
          {next}
        </div>
      </div>
    );
  }

  if (page === 'why') {
    return (
      <div className="fb-facit">
        {place && <Rumkort room={place.room} station={place.station?.order ?? null} scene={place.station?.scene} />}
        <section className="card" aria-labelledby="fb-all-layouts">
          <div className="with-info">
            <h2 id="fb-all-layouts">{TEXT.allLayouts}</h2>
            <Info topic={TEXT.allLayouts}>
              <InfoList topics={TEXT.help.layoutsList} />
            </Info>
          </div>
          <MixedNote lines={lines} />
          <GroupingButtons grouping={grouping} onChange={setGrouping} />
          <LayoutList fields={fields} lines={lines} selected={selected} onSelect={setSelected} grouping={grouping} />
        </section>
        <Resultatkort item={task.bank} goal={task.goal} best={best} />
        <div className="fb-actions">
          <button type="button" className="btn small-btn" onClick={() => setPage('facit')}>
            {TEXT.back2}
          </button>
          {next}
        </div>
      </div>
    );
  }

  return (
    <div className="fb-facit cols">
      <section className={`feedback ${graded.score > 0 ? 'ok' : 'bad'}`} role="status">
        <span className="feedback-title">{title}</span>
        {tone && <span>{tone}</span>}
        {details.map((d) => (
          <span key={d}>{d}</span>
        ))}
        {reward && reward.xp > 0 && <span className="feedback-meta">{TEXT.gained(reward.xp, reward.combo)}</span>}
      </section>

      {task.type === 'hold-eller-par' && <Turneringsformer goal={task.goal} options={task.options} letters={lines.map((l) => l.letter)} />}

      <BoardColumn>
      <section className="card" aria-labelledby="fb-facit-problem">
        <h2 id="fb-facit-problem">{TEXT.goalPrompt(task.goal)}</h2>
        {task.type === 'hvad-nu' ? (
          <>
            <Bridgebord north={handsOf(task).north} south={handsOf(task).south} />
            <FørsteRunde trick={task.situation.trick} />
            {field && <p className="fb-note">{TEXT.layout(field.west, field.east)}</p>}
          </>
        ) : (
          <Bridgebord north={task.bank.north} south={task.bank.south} west={field?.west} east={field?.east} />
        )}
      </section>
      </BoardColumn>

      <section className="card" aria-labelledby="fb-facit-difference">
<div className="with-info">
          <h2 id="fb-facit-difference">{TEXT.difference}</h2>
          <Info topic={TEXT.difference}>{TEXT.help.band}</Info>
        </div>
        <Sandsynlighedsbånd lines={lines} fields={fields} selected={selected} onSelect={setSelected} />
        {lines.length > 1 && <p>{whyText(lines, fields)}</p>}
        {lines.length > 1 && (
          <p>
            {decisive.length
              ? disagreeText(decisive)
              : TEXT.agree}
          </p>
        )}
        {task.type === 'optælling' && <p className="fb-note">{TEXT.countingNote}</p>}
        {task.type === 'hvad-nu' && <p className="fb-note">{TEXT.posteriorNote}</p>}
      </section>

      <section className="card" aria-labelledby="fb-facit-lines">
<div className="with-info">
          <h2 id="fb-facit-lines">{TEXT.lines}</h2>
          <Info topic={TEXT.lines}>
            <InfoList topics={TEXT.help.linesList.filter((t) => FACIT_TOPICS.includes(t.id))} />
          </Info>
        </div>
        <div className="fb-lines">
          {lines.map((l, i) => (
            <Linjekort key={l.letter} line={l} chosen={answer.line === i && task.type !== 'chancen' && task.type !== 'find-hullet'} />
          ))}
        </div>
        <p className="fb-note">{TEXT.assumptions}</p>
      </section>

      <div className="fb-actions">
        <button type="button" className="btn small-btn" onClick={() => setPage('why')}>
          {TEXT.why}
        </button>
        <button type="button" className="btn small-btn" onClick={() => setPage('play')}>
          {TEXT.playButton}
        </button>
        {next}
      </div>
    </div>
  );
}

/** Hold eller par: begge linjer med chancen for målet og stik i gennemsnit; den bedste i hver form er markeret. */
function Turneringsformer({ goal, options, letters }: { goal: number; options: readonly PairsOption[]; letters: readonly string[] }) {
  const hold = options.findIndex((o) => o.bestFor === 'hold');
  const par = options.findIndex((o) => o.bestFor === 'par');
  const gain = formatDecimal(100 * (options[hold].value - options[par].value), 1);
  const cost = formatDecimal(options[par].tricks - options[hold].tricks, 2);
  return (
    <section className="card" aria-labelledby="fb-facit-forms">
      <h2 id="fb-facit-forms">{TEXT.formsTitle}</h2>
      <table className="fb-forms">
        <thead>
          <tr>
            <th scope="col">{TEXT.formsLine}</th>
            <th scope="col">{TEXT.formsChance(goal)}</th>
            <th scope="col">{TEXT.formsTricks}</th>
          </tr>
        </thead>
        <tbody>
          {options.map((o, i) => (
            <tr key={letters[i]}>
              <th scope="row">{TEXT.lineName(letters[i])}</th>
              <td>
                {percent(o.value)}
                {i === hold ? ' ✓' : ''}
              </td>
              <td>
                {formatDecimal(o.tricks, 2)}
                {i === par ? ' ✓' : ''}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>{TEXT.safetyCost(letters[hold], goal, gain, cost)}</p>
    </section>
  );
}

function GroupingButtons({ grouping, onChange }: { grouping: Grouping; onChange(g: Grouping): void }) {
  return (
    <div className="fb-segment" role="group" aria-label={TEXT.groupBy}>
      <span>{TEXT.groupBy}:</span>
      {(['fordeling', 'honnører'] as const).map((g) => (
        <button
          key={g}
          type="button"
          className={`btn small-btn${grouping === g ? ' selected' : ''}`}
          aria-pressed={grouping === g}
          onClick={() => onChange(g)}
        >
          {g === 'fordeling' ? TEXT.byDistribution : TEXT.byHonors}
        </button>
      ))}
    </div>
  );
}

