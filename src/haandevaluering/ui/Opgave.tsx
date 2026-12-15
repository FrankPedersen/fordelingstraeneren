import { SUIT_SYMBOLS, suitLengths } from '../../domain/cards';
import { callText, chooseCall } from '../../system/interpreter';
import { BoardColumn } from '../../ui/BoardColumn';
import { Info } from '../../ui/Info';
import { SuitText } from '../../ui/SuitText';
import { compareMethods, type Exercise, type HandTask, type Method, type MethodComparison } from '../model/generator';
import { normalPoints } from '../model/normalmodel';
import { DECISIONS, pOf, type Strain } from '../model/pmodel';
import type { HandAnswer, Terms } from '../training/scoring';
import { pointsText } from './format';
import { Hånd } from './Hånd';
import type { AabningSvar } from '../model/aabning';
import { RAEKKER, type MakkerSvar, type Raekke } from '../model/makker';
import { Meldinger } from './Meldinger';
import { NormalRegnskab, Regnskab } from './Regnskab';
import { Talpanel } from './Talpanel';
import { TEXT } from './texts';

/** Øvelsens ⓘ-tekst med opgavens model: den normale models egen, hvor den findes, ellers den fælles. */
export const exerciseHelp = (task: HandTask, exercise: Exercise = task.exercise): string =>
  (task.model === 'normal' ? TEXT.normal.help.exercises[exercise] : undefined) ?? TEXT.help.exercises[exercise];

/** Spørgsmålet med ⓘ for øvelsen. */
function Prompt({ task, text }: { task: HandTask; text: string }) {
  return (
    <div className="with-info">
      <p className="prompt">
        <SuitText text={text} />
      </p>
      <Info topic={TEXT.exercises[task.exercise]}>{exerciseHelp(task)}</Info>
    </div>
  );
}

/** Svarknapperne. */
export function Choices<T>({ options, onPick }: { options: readonly (readonly [T, string])[]; onPick(value: T): void }) {
  return (
    <div className="he-choices" role="group" aria-label={TEXT.answers}>
      {options.map(([value, label]) => (
        <button key={label} type="button" className="choice he-choice" onClick={() => onPick(value)}>
          <SuitText text={label} />
        </button>
      ))}
    </div>
  );
}

/**
 * Meldingernes linjer: det, der er kendt i situationen. Honnørpoint og Farve eller sans har ingen. Med den normale
 * model viser Fordelingsled begge antal trumf, fx "Fit fundet i ♠: du har 3, makker 5" (SPEC-modelvalg.md).
 */
export function situation(task: HandTask): string[] {
  if (task.model === 'normal' && task.exercise === 'distribution') {
    return [TEXT.normal.fitCounts(SUIT_SYMBOLS[task.trump], suitLengths(task.hands.S)[task.trump], suitLengths(task.hands.N)[task.trump])];
  }
  switch (task.exercise) {
    case 'open':
      return [TEXT.normal.open.situation(task.seat)];
    case 'invite': {
      const [lo, hi] = RAEKKER[task.raekke].hp;
      const suit = task.trump === null ? '' : SUIT_SYMBOLS[task.trump];
      return [TEXT.normal.invite.situation(task.raekke, suit, lo, hi, RAEKKER[task.raekke].trumf)];
    }
    case 'distribution':
    case 'decision':
    case 'partner':
    case 'compare':
      return [TEXT.fitFound(SUIT_SYMBOLS[task.trump])];
    case 'form':
      return [TEXT.fitFound(SUIT_SYMBOLS[task.trump]), TEXT.forms[task.form]];
    case 'wasted':
      return [TEXT.fitFound(SUIT_SYMBOLS[task.trump]), TEXT.shortnessShown(SUIT_SYMBOLS[task.short])];
    case 'add': {
      const hcp = chooseCall('opening', task.hands.N)!.hcp as [number, number];
      return [TEXT.partnerOpens(callText(task.opening), `${hcp[0]}–${hcp[1]}`)];
    }
    default:
      return [];
  }
}

/** Opgave 8: hp- og Zar-linjerne med tal og beslutning, fx "Hp: 12 + 14 = 26 hp → udgang (grænse 23)" (HCP på engelsk). */
export function methodLines(m: MethodComparison): string[] {
  return (['hcp', 'zar'] as const).map((method) => {
    const c = m[method];
    return TEXT.methodLine(TEXT.methods[method], c.you, c.partner, c.total, TEXT.pointUnits[method], TEXT.decisions[c.decision].toLowerCase(), c.limit);
  });
}

const TRUMF_SYMBOL = { S: '♠', H: '♥' } as const;

/** Udgangen i opgave 10: 4♥, 4♠ eller 3NT. */
export const gameBid = (_raekke: Raekke, trumf: 'S' | 'H' | 'NT') => (trumf === 'NT' ? '3NT' : `4${TRUMF_SYMBOL[trumf]}`);

/** Svarene i opgave 10 som meldinger: Pas, 3M (invit) og udgang. */
export function callLabel(raekke: Raekke, trumf: 'S' | 'H' | 'NT', call: MakkerSvar): string {
  if (call === 'pas') return TEXT.normal.invite.pass;
  if (call === 'invit') return TEXT.normal.invite.invite(trumf === 'NT' ? '3NT' : `3${TRUMF_SYMBOL[trumf]}`);
  return gameBid(raekke, trumf);
}

/** Kontrakten for en udgang i fittets farve, fx 4♠. */
export const gameIn = (trump: number) => `4${SUIT_SYMBOLS[trump]}`;

/** Majoren i Farve eller sans: fittets farve, eller parrets længste major, når der ikke er et fit. */
export function strainSuit(task: HandTask): number {
  if (task.exercise === 'strain' && task.trump !== null) return task.trump;
  const [spades, hearts] = [0, 1].map((suit) => [...task.hands.S, ...task.hands.N].filter((c) => Math.floor(c / 13) === suit).length);
  return spades >= hearts ? 0 : 1;
}

/** Opgaven: meldingerne, hænderne og spørgsmålet. Begge hænder vises kun, hvor beslutningen gælder parret. */
export function Opgave({ task, onAnswer }: { task: HandTask; onAnswer(answer: HandAnswer): void }) {
  const lines = situation(task);
  const both = task.exercise === 'decision' || task.exercise === 'strain' || task.exercise === 'compare' || task.exercise === 'form';
  const points = (exercise: 'honors' | 'distribution' | 'partner' | 'wasted') => (value: number) => onAnswer({ exercise, points: value });
  // Med den normale model er pointene heltal (hp og støttepoint), så talpanelet har ingen brøker.
  const normal = task.model === 'normal';

  let question;
  switch (task.exercise) {
    case 'honors':
      question = (
        <>
          <Prompt task={task} text={normal ? TEXT.normal.honorsPrompt : TEXT.honorsPrompt} />
          <Talpanel onSubmit={points('honors')} fractions={!normal} />
        </>
      );
      break;
    case 'distribution':
      question = (
        <>
          <Prompt task={task} text={normal ? TEXT.normal.distributionPrompt : TEXT.distributionPrompt(SUIT_SYMBOLS[task.trump])} />
          <Talpanel onSubmit={points('distribution')} fractions={!normal} />
        </>
      );
      break;
    case 'wasted':
      question = (
        <>
          <Prompt task={task} text={TEXT.wastedPrompt(SUIT_SYMBOLS[task.short])} />
          <Talpanel onSubmit={points('wasted')} />
        </>
      );
      break;
    case 'partner': {
      // Dit regnskab vises; spørgsmålet giver alligevel dine point.
      if (normal) {
        const count = normalPoints(task.hands.N, task.hands.S, task.trump);
        question = (
          <>
            <NormalRegnskab count={count} />
            <Prompt task={task} text={TEXT.normal.partnerPrompt(count.you)} />
            <Talpanel onSubmit={points('partner')} fractions={false} />
          </>
        );
        break;
      }
      const you = pOf(task.hands.S, { trump: task.trump });
      question = (
        <>
          <Regnskab you={you} />
          <Prompt task={task} text={TEXT.partnerPrompt(pointsText(you.p))} />
          <Talpanel onSubmit={points('partner')} />
        </>
      );
      break;
    }
    case 'add': {
      const terms = normal ? TEXT.normal.terms : TEXT.terms;
      question = (
        <>
          <Prompt task={task} text={TEXT.addPrompt} />
          <Choices
            options={(['honors', 'distribution', 'notrump'] as const satisfies readonly Terms[]).map((t) => [t, terms[t]] as const)}
            onPick={(value) => onAnswer({ exercise: 'add', terms: value })}
          />
        </>
      );
      break;
    }
    case 'decision':
    case 'form': {
      const exercise = task.exercise;
      question = (
        <>
          <Prompt task={task} text={TEXT.decisionPrompt} />
          <Choices options={DECISIONS.map((d) => [d, TEXT.decisions[d]] as const)} onPick={(decision) => onAnswer({ exercise, decision })} />
        </>
      );
      break;
    }
    case 'compare':
      // P vises først i facit; HCP og Zar står med tal og beslutning.
      question = (
        <>
          {methodLines(compareMethods(task.hands, task.trump)).map((line) => (
            <p key={line} className="he-note">
              {line}
            </p>
          ))}
          <Prompt task={task} text={TEXT.comparePrompt} />
          <Choices<Method>
            options={(['hcp', 'zar'] as const).map((method) => [method, TEXT.methods[method]] as const)}
            onPick={(method) => onAnswer({ exercise: 'compare', method })}
          />
        </>
      );
      break;
    case 'open':
      question = (
        <>
          <Prompt task={task} text={TEXT.normal.open.prompt} />
          <Choices<AabningSvar>
            options={[
              ['open', TEXT.normal.open.open],
              ['pass', TEXT.normal.open.pass],
            ]}
            onPick={(call) => onAnswer({ exercise: 'open', call })}
          />
        </>
      );
      break;
    case 'invite': {
      const trumf = task.trump === null ? 'NT' : task.trump === 0 ? 'S' : 'H';
      question = (
        <>
          <Prompt task={task} text={TEXT.normal.invite.prompt} />
          <Choices<MakkerSvar>
            options={RAEKKER[task.raekke].svar.map((call) => [call, callLabel(task.raekke, trumf, call)] as const)}
            onPick={(call) => onAnswer({ exercise: 'invite', call })}
          />
        </>
      );
      break;
    }
    case 'strain': {
      question = (
        <>
          <Prompt task={task} text={TEXT.strainPrompt} />
          <Choices<Strain>
            options={[
              ['major', gameIn(strainSuit(task))],
              ['notrump', '3NT'],
            ]}
            onPick={(strain) => onAnswer({ exercise: 'strain', strain })}
          />
        </>
      );
      break;
    }
  }

  return (
    <div className="task cols">
      <BoardColumn>
        {lines.length > 0 && <Meldinger lines={lines} />}
        <div className="he-hands">
          <Hånd label={TEXT.you} cards={task.hands.S} />
          {both && <Hånd label={TEXT.partner} cards={task.hands.N} />}
        </div>
      </BoardColumn>
      {question}
    </div>
  );
}
