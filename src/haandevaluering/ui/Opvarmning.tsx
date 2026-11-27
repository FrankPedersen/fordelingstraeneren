import { BoardColumn } from '../../ui/BoardColumn';
import { Info } from '../../ui/Info';
import { SuitText } from '../../ui/SuitText';
import type { Model } from '../model/normalmodel';
import { trickMnemonic } from '../model/pmodel';
import { RULE_CHOICES, type DeckTask } from '../training/deck';
import { pointsText, signedText, tricksText } from './format';
import { Choices } from './Opgave';
import { Talpanel } from './Talpanel';
import { TEXT, type DeckGroup, type NormalDeckGroup, type ShortcutKind } from './texts';

/** Kortets gruppe og argument; den normale models egne kort har præfikset `normal:`, fx "normal:makker:16". */
function keyParts(key: string): { group: string; arg?: string } {
  const [first, ...rest] = key.split(':');
  return first === 'normal' ? { group: rest[0], arg: rest[1] } : { group: first, arg: rest[0] };
}

/**
 * Kortets spørgsmål med den normale model: dens egne kort og de fælles kort (korthed og mønstrene) med støttepoint,
 * fx "korthed:1" → "Støttepoint for en singleton?".
 */
function normalPrompt(task: DeckTask): string {
  const { group, arg } = keyParts(task.key);
  switch (group as NormalDeckGroup) {
    case 'anker':
      return TEXT.normal.anchorPrompt[arg!];
    case 'korthed':
      return TEXT.normal.shortnessPrompt(Number(arg));
    case 'regel':
      return TEXT.normal.rulePrompt;
    case 'moenster':
      return TEXT.patternPrompt(arg!);
    case 'makker':
      return TEXT.normal.partnerPrompt(Number(arg));
  }
}

/** Kortets spørgsmål ud fra nøglen, fx "korthed:1" → "Kortfarvepoint for en singleton?". */
function prompt(task: DeckTask): string {
  const [group, arg] = task.key.split(':') as [DeckGroup, string | undefined];
  switch (group) {
    case 'anker':
      return TEXT.anchorPrompt[arg!];
    case 'korthed':
      return TEXT.shortnessPrompt(Number(arg));
    case 'genvej':
      return TEXT.shortcutPrompt(arg as ShortcutKind);
    case 'moenster':
      return TEXT.patternPrompt(arg!);
    case 'makker':
      return TEXT.partnerPrompt(pointsText(Number(arg)));
    case 'stik':
      return TEXT.tricksPrompt(pointsText(task.kind === 'choice' ? task.P! : 0));
  }
}

/** Et svar som tekst: stik med decimal, genvejens led med fortegn, ellers point med brøk. */
function valueText(task: DeckTask, value: number): string {
  if (task.key === 'normal:regel') return TEXT.normal.ruleChoices[RULE_CHOICES[value]];
  if (task.key === 'stik') return tricksText(value);
  if (task.key.startsWith('genvej:')) return signedText(value);
  return pointsText(value);
}

interface OpvarmningProps {
  task: DeckTask;
  onAnswer(answer: number): void;
  /** Resultatet, når der er svaret. */
  result?: { ok: boolean; xp: number };
  onNext(): void;
  /** Sessionens model; de fælles kort har den normale models ordlyd med den. Standard: P-modellen. */
  model?: Model;
}

/** Opvarmningens kort fra Leitner-bunken: et tal på talpanelet eller ét af fire svar. */
export function Opvarmning({ task, onAnswer, result, onNext, model = 'p' }: OpvarmningProps) {
  const normal = model === 'normal' || task.key.startsWith('normal:');
  const group = keyParts(task.key).group;
  const name = normal ? TEXT.normal.deckGroups[group as NormalDeckGroup] : TEXT.deckGroups[group as DeckGroup];
  const help = normal ? TEXT.normal.help.deck[group as NormalDeckGroup] : TEXT.help.deck[group as DeckGroup];
  return (
    <div className="task cols">
      <BoardColumn>
        <div className="with-info">
          <p className="he-eyebrow">{name}</p>
          <Info topic={name}>{help}</Info>
        </div>
        <p className="he-deck-card">
          <SuitText text={normal ? normalPrompt(task) : prompt(task)} />
        </p>
      </BoardColumn>
      {result ? (
        <section className={`feedback ${result.ok ? 'ok' : 'bad'}`}>
          <p className="feedback-title">
            {result.ok ? TEXT.right : TEXT.wrong} · {TEXT.gained(result.xp)}
          </p>
          <p>{TEXT.deckFacit(valueText(task, task.answer))}</p>
          {task.kind === 'choice' && task.P !== undefined && <p className="he-note">{TEXT.mnemonic(tricksText(trickMnemonic(task.P)))}</p>}
          <button type="button" className="btn primary wide" onClick={onNext}>
            {TEXT.next}
          </button>
        </section>
      ) : task.kind === 'number' ? (
        <Talpanel onSubmit={onAnswer} fractions={!normal} />
      ) : (
        <Choices options={task.options.map((v) => [v, valueText(task, v)] as const)} onPick={onAnswer} />
      )}
    </div>
  );
}
