import { TilbageKnap } from '../../ui/TilbageKnap';
import { DineDataLink } from '../../ui/DineDataLink';
import { Info } from '../../ui/Info';
import type { FbSaved } from '../storage';
import { TEXT } from './texts';

/** "Nye kombinationer om dagen" kan sættes fra 1 til 10 (SPEC-farvebehandling.md, Data og lagring). */
const NEW_PER_DAY_MIN = 1;
const NEW_PER_DAY_MAX = 10;

interface IndstillingerProps {
  saved: FbSaved;
  update(next: FbSaved): void;
}

/** Farvebehandlingens indstillinger. Sikkerhedskopien står på den fælles side Dine data. */
export function Indstillinger({ saved, update }: IndstillingerProps) {
  const newPerDay = saved.settings.newPerDay;
  function setNewPerDay(n: number) {
    update({ ...saved, settings: { ...saved.settings, newPerDay: Math.min(NEW_PER_DAY_MAX, Math.max(NEW_PER_DAY_MIN, n)) } });
  }

  return (
    <div className="fb-narrow settings-grid">
      <TilbageKnap />
      <header className="screen-head">
        <h2>{TEXT.settings}</h2>
      </header>
      <section className="card" aria-labelledby="fb-new-per-day">
        <div className="with-info">
          <h3 id="fb-new-per-day">{TEXT.newPerDay}</h3>
          <Info topic={TEXT.newPerDay}>{TEXT.help.newPerDay}</Info>
        </div>
        <div className="fb-stepper" role="group" aria-label={TEXT.newPerDay}>
          <button
            type="button"
            className="btn small-btn fb-step"
            aria-label={TEXT.newPerDayLess}
            disabled={newPerDay <= NEW_PER_DAY_MIN}
            onClick={() => setNewPerDay(newPerDay - 1)}
          >
            −
          </button>
          <output className="fb-stepper-value" aria-label={TEXT.newPerDay}>
            {newPerDay}
          </output>
          <button
            type="button"
            className="btn small-btn fb-step"
            aria-label={TEXT.newPerDayMore}
            disabled={newPerDay >= NEW_PER_DAY_MAX}
            onClick={() => setNewPerDay(newPerDay + 1)}
          >
            +
          </button>
        </div>
      </section>
      <DineDataLink />
    </div>
  );
}
