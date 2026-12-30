import { TilbageKnap } from '../../ui/TilbageKnap';
import { Info } from '../../ui/Info';
import { DineDataLink } from '../../ui/DineDataLink';
import { modelOf, type HeSaved } from '../storage';
import { MODEL_CHOICES } from './HvilkenModel';
import { TEXT } from './texts';

interface IndstillingerProps {
  saved: HeSaved;
  update(next: HeSaved): void;
  /** Åbner skærmen "Hvilken model?". */
  onModel(): void;
}

/**
 * Indstillinger: modellen (SPEC-modelvalg.md) og niveauet. Sikkerhedskopien står under Dine data. Et skift af model ændrer kun `settings.model`; niveau, XP, streak, sessioner og træfsikkerhed er fælles.
 */
export function Indstillinger({ saved, update, onModel }: IndstillingerProps) {
  const model = modelOf(saved);
  const levelNames = model === 'normal' ? TEXT.normal.levelNames : TEXT.levelNames;
  return (
    <>
      <TilbageKnap />
      <header className="screen-head">
        <h1>{TEXT.settings}</h1>
        <Info topic={TEXT.settings}>{TEXT.help.settings}</Info>
      </header>
      <section className="card" aria-labelledby="he-model">
        <div className="with-info">
          <h3 id="he-model">{TEXT.modelCard}</h3>
          <Info topic={TEXT.modelCard}>{TEXT.help.model}</Info>
        </div>
        <div className="he-models" role="radiogroup" aria-labelledby="he-model">
          {MODEL_CHOICES.map((m) => (
            <label key={m} className="he-model">
              <input
                type="radio"
                name="he-model"
                value={m}
                checked={m === model}
                onChange={() => update({ ...saved, settings: { ...saved.settings, model: m } })}
              />
              <span>{m === 'normal' ? TEXT.standardModel(TEXT.models.normal) : TEXT.models.p}</span>
            </label>
          ))}
        </div>
        <button type="button" className="btn" onClick={onModel}>
          {TEXT.whichModel}
        </button>
      </section>
      <section className="card">
        <div className="with-info">
          <h3>{TEXT.levelNow(saved.level, levelNames[saved.level])}</h3>
          <Info topic={TEXT.levelInfo}>{model === 'normal' ? TEXT.normal.help.level : TEXT.help.level}</Info>
        </div>
      </section>
      <DineDataLink />
    </>
  );
}
