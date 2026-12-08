import { useRef, useState } from 'react';
import { dayOf } from '../../engine/dates';
import { Info } from '../../ui/Info';
import { Tilbagelink } from '../../ui/Tilbagelink';
import { heExportFileName, modelOf, parseHeImport, type HeSaved } from '../storage';
import { MODEL_CHOICES } from './HvilkenModel';
import { TEXT } from './texts';

/** Gemmer en kopi af dataene som fil og giver dagen tilbage, så den kan gemmes som `lastExport`. */
export function downloadHeExport(saved: HeSaved, now = Date.now()): string {
  const today = dayOf(now, saved.settings.dayStartsAtHour);
  const blob = new Blob([JSON.stringify(saved, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = heExportFileName(today);
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return today;
}

interface IndstillingerProps {
  saved: HeSaved;
  update(next: HeSaved): void;
  /** Åbner skærmen "Hvilken model?". */
  onModel(): void;
}

/**
 * Indstillinger: modellen (SPEC-modelvalg.md), niveauet og Håndevalueringens egen eksport og import. Andre spors data
 * røres ikke. Et skift af model ændrer kun `settings.model`; niveau, XP, streak, sessioner og træfsikkerhed er fælles.
 */
export function Indstillinger({ saved, update, onModel }: IndstillingerProps) {
  const model = modelOf(saved);
  const levelNames = model === 'normal' ? TEXT.normal.levelNames : TEXT.levelNames;
  const [incoming, setIncoming] = useState<HeSaved | null>(null);
  const [message, setMessage] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  function exportData() {
    update({ ...saved, lastExport: downloadHeExport(saved) });
    setMessage(TEXT.exported);
  }

  async function readFile(file: File | undefined) {
    if (!file) return;
    const result = parseHeImport(await file.text());
    if (result.ok) {
      setIncoming(result.saved);
      setMessage('');
    } else {
      setIncoming(null);
      setMessage(TEXT.importErrors[result.error]);
    }
  }

  return (
    <>
      <header className="screen-head">
        <Tilbagelink til="haandevaluering" />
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
      <section className="card" aria-labelledby="he-data">
        <div className="with-info">
          <h3 id="he-data">{TEXT.data}</h3>
          <Info topic={TEXT.data}>{TEXT.help.data}</Info>
        </div>
        <p className="he-note">{TEXT.dataHelp}</p>
        <div className="eksport-import">
          <button type="button" className="btn" onClick={exportData}>
            {TEXT.exportData}
          </button>
          <button type="button" className="btn" onClick={() => fileInput.current?.click()}>
            {TEXT.importData}
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          aria-label={TEXT.importFile}
          hidden
          onChange={(e) => {
            void readFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        {message && (
          <p role="status" className="he-note">
            {message}
          </p>
        )}
        <p className="he-note">{saved.lastExport ? TEXT.lastExport(TEXT.dateText(saved.lastExport)) : TEXT.neverExported}</p>
      </section>
      {incoming && (
        <section className="card" aria-label={TEXT.importData}>
          <p>{TEXT.importSummary(incoming.xp, Object.keys(incoming.items).length, incoming.sessions.length, incoming.streak.current)}</p>
          <div className="he-actions">
            <button type="button" className="btn small-btn" onClick={() => setIncoming(null)}>
              {TEXT.cancel}
            </button>
            <button
              type="button"
              className="btn small-btn primary"
              onClick={() => {
                update(incoming);
                setIncoming(null);
                setMessage(TEXT.imported);
              }}
            >
              {TEXT.replace}
            </button>
          </div>
        </section>
      )}
    </>
  );
}
