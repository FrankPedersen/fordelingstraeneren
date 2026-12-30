import { TilbageKnap } from '../../ui/TilbageKnap';
import type { Saved, Skill } from '../../engine/storage';
import { READ_MS } from '../../modes/read/task';
import { secondsText } from '../../ui/text';
import { tx } from '../../i18n';
import { DineDataLink } from '../../ui/DineDataLink';
import { Info } from '../../ui/Info';
import { Ramme } from '../../ui/Ramme';

interface SettingsScreenProps {
  saved: Saved;
  onSave(saved: Saved): void;
}

const FAST_STEP_MS = 500;
const FAST_MIN_MS = 1000;
const FAST_MAX_MS = 30_000;

export function SettingsScreen({ saved, onSave }: SettingsScreenProps) {
  function setFast(skill: Skill, ms: number) {
    const value = Math.min(FAST_MAX_MS, Math.max(FAST_MIN_MS, ms));
    onSave({ ...saved, settings: { ...saved.settings, fastMs: { ...saved.settings.fastMs, [skill]: value } } });
  }

  return (
    <Ramme className="screen" skabelon="smal">
      <TilbageKnap />
      <header className="screen-head">
        <h1>{tx('Indstillinger', 'Settings')}</h1>
        {/* Hjælpen stod på Trænere, hvor knappen er; den hører til her (../SPEC-navigation-og-layout.md, del 4, rådgiverens svar 1). */}
        <Info topic={tx('Indstillinger', 'Settings')}>
          {tx(
            'Tærsklerne for hurtige svar og visningen i Lynaflæsning. Sikkerhedskopien findes under Dine data.',
            'The thresholds for fast answers and the display in Lightning reading. The backup is found under Your data.',
          )}
        </Info>
      </header>

      <section className="card">
        <div className="with-info">
          <h2>{tx('Hurtige svar', 'Fast answers')}</h2>
          <Info topic={tx('Hurtige svar', 'Fast answers')}>
            {tx(
              'Tærsklen er den tid, et svar højst må tage for at tælle som hurtigt. Kun hurtige rigtige svar rykker emnet op i Leitner-systemet; langsomme rigtige svar bliver stående. − og + justerer tærsklen.',
              'The threshold is the longest time an answer may take to count as fast. Only fast right answers move the item up in the Leitner system; slow right answers stay where they are. − and + adjust the threshold.',
            )}
          </Info>
        </div>
        <p className="muted small">{tx('Et rigtigt svar under tærsklen rykker emnet op i næste kasse.', 'A right answer below the threshold moves the item up to the next box.')}</p>
        <Stepper
          label={tx('Højere/lavere', 'Higher/lower')}
          value={saved.settings.fastMs.compare}
          onChange={(ms) => setFast('compare', ms)}
        />
        <Stepper
          label={tx('Fuldfør mønsteret', 'Complete the pattern')}
          value={saved.settings.fastMs.complete}
          onChange={(ms) => setFast('complete', ms)}
        />
        <Stepper
          label={tx('Lynaflæsning', 'Lightning reading')}
          value={saved.settings.fastMs.read}
          onChange={(ms) => setFast('read', ms)}
        />
      </section>

      <section className="card">
        <div className="with-info">
          <h2>{tx('Lynaflæsning', 'Lightning reading')}</h2>
          <Info topic={tx('Lynaflæsning', 'Lightning reading')}>
            {tx(
              '"Til jeg trykker Klar": hånden står, til du er klar, og svartiden måles derfra. "Kort tid": hånden vises kun et øjeblik, og tiden tilpasser sig dig. "Sorteret efter farve" er en hjælp i starten.',
              '"Until I tap Ready": the hand stays until you are ready, and the answer time is measured from then. "Short time": the hand is shown only for a moment, and the time adapts to you. "Sorted by suit" is a help at the start.',
            )}
          </Info>
        </div>
        <p className="muted small">
          {tx(
            'Svartiden måles fra, hånden er skjult. Med kort visningstid bliver tiden 10 % kortere efter et rigtigt svar og 15 % længere efter en fejl (0,8–5 s).',
            'The answer time is measured from when the hand is hidden. With a short display time, the time gets 10 % shorter after a right answer and 15 % longer after a mistake (0.8–5 s).',
          )}
        </p>
        <Choice
          label={tx('Hånden vises', 'The hand is shown')}
          options={[
            ['tap', tx('Til jeg trykker Klar', 'Until I tap Ready')],
            ['timed', tx(`Kort tid (nu ${secondsText(saved.readMs ?? READ_MS.start)})`, `Short time (now ${secondsText(saved.readMs ?? READ_MS.start)})`)],
          ]}
          value={saved.settings.readShow ?? 'tap'}
          onChange={(readShow) => onSave({ ...saved, settings: { ...saved.settings, readShow } })}
        />
        <Choice
          label={tx('Kortene', 'The cards')}
          options={[
            ['unsorted', tx('Usorteret', 'Unsorted')],
            ['sorted', tx('Sorteret efter farve', 'Sorted by suit')],
          ]}
          value={saved.settings.readSorted ? 'sorted' : 'unsorted'}
          onChange={(v) => onSave({ ...saved, settings: { ...saved.settings, readSorted: v === 'sorted' } })}
        />
      </section>
      <DineDataLink />
    </Ramme>
  );
}

function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: [T, string][];
  value: T;
  onChange(value: T): void;
}) {
  return (
    <div className="field" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="actions">
        {options.map(([key, text]) => (
          <button
            key={key}
            type="button"
            className={`btn small-btn choice-btn${value === key ? ' selected' : ''}`}
            aria-pressed={value === key}
            onClick={() => onChange(key)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function Stepper({ label, value, onChange }: { label: string; value: number; onChange(ms: number): void }) {
  return (
    <div className="stepper">
      <span>{label}</span>
      <button
        type="button"
        className="round"
        aria-label={tx(`Kortere tærskel for ${label}`, `Shorter threshold for ${label}`)}
        disabled={value <= FAST_MIN_MS}
        onClick={() => onChange(value - FAST_STEP_MS)}
      >
        −
      </button>
      <output>{secondsText(value)}</output>
      <button
        type="button"
        className="round"
        aria-label={tx(`Længere tærskel for ${label}`, `Longer threshold for ${label}`)}
        disabled={value >= FAST_MAX_MS}
        onClick={() => onChange(value + FAST_STEP_MS)}
      >
        +
      </button>
    </div>
  );
}
