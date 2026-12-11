import { useCallback, useEffect, useMemo, useState } from 'react';
import { dayOf } from '../../engine/dates';
import { formatInt } from '../../engine/format';
import { streakOn } from '../../engine/streak';
import { Info, InfoList } from '../../ui/Info';
import { aabn, aktuelAdresse, erstat, forladSession, gaaTil, underAf, useAdresse } from '../../ui/adresse';
import { Tilbagelink } from '../../ui/Tilbagelink';
import { Ramme, SPALTE, SPALTER } from '../../ui/Ramme';
import { VaelgNiveau } from '../../ui/VaelgNiveau';
import type { Level } from '../model/generator';
import { heExportDue, HE_STORAGE_KEY, loadHeSaved, modelOf, saveHeSaved, type HeSaved } from '../storage';
import { warmupQueue } from '../training/deck';
import { HvilkenModel } from './HvilkenModel';
import { downloadHeExport, Indstillinger } from './Indstillinger';
import { Session } from './Session';
import { TEXT } from './texts';
import '../../farvebehandling/ui/tokens.css';
import './haandevaluering.css';

type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void };

/** Browserens lagring under `haandevaluering:v1`; er den spærret (fx privat vindue), bruges en midlertidig i hukommelsen. */
function browserStorage(): Storage {
  try {
    const storage = window.localStorage;
    storage.getItem(HE_STORAGE_KEY);
    return storage;
  } catch {
    const memory = new Map<string, string>();
    return { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => void memory.set(k, v) };
  }
}

/** Sporets adresse (#haandevaluering); underskærmene er session, indstillinger og hvilken-model. */
const SPOR = 'haandevaluering';
/** Adressen på skærmen "Hvilken model?" (SPEC-modelvalg.md). */
export const MODEL_HASH = '#haandevaluering/hvilken-model';

/**
 * Håndevaluering: forsiden med dagens plan, sessionen og indstillingerne med data. `start`: skærmen begynder i dagens
 * session (forsidens "Start dagens session i …", SPEC-forside-spor.md). Adressen bestemmer skærmen
 * (SPEC-navigation-og-layout.md, del 1): sporets forside afslutter en session, og browserens Tilbage i sessionen gør det
 * samme som ✕.
 */
export default function HaandevalueringScreen({ onBack, start = false }: { onBack(): void; start?: boolean }) {
  const storage = useMemo(browserStorage, []);
  // Intet skrives, før brugeren gør noget.
  const [saved, setSaved] = useState<HeSaved>(() => loadHeSaved(storage));
  const [failed, setFailed] = useState(false);
  // Med start står sessionen på sin adresse; App har lagt den, og ellers lægges den her.
  useState(() => {
    if (start && underAf(aktuelAdresse(), SPOR) !== 'session') aabn(`${SPOR}/session`);
  });
  const under = underAf(useAdresse(), SPOR);
  // Sessionen er i gang (dens tilstand ligger i Session, der står, så længe adressen er sessionens eller modellens).
  const [iSession, setISession] = useState(start);
  // Vælg niveau: det valgte niveau; nøglen giver en ny session ved "Samme niveau igen".
  const [chosen, setChosen] = useState<{ level: Level; key: number } | null>(null);
  // Skærmen "Hvilken model?" har sin egen adresse, så den kan gemmes som bogmærke. Åbnet fra facit skjules sessionen og
  // fortsætter, når skærmen lukkes; ellers er skærmen en underskærm i sporet.
  const modelOpen = under === 'hvilken-model';
  const view = (under === 'session' || modelOpen) && iSession ? 'session' : under === 'indstillinger' ? 'settings' : 'home';
  // Sporets forside afslutter sessionen, mens skærmen tegnes (så et nyt tryk på Start ikke kan nå at blive nulstillet
  // bagefter), og en sessionsadresse uden en session viser forsiden.
  const [forrigeUnder, setForrigeUnder] = useState(under);
  if (under !== forrigeUnder) {
    setForrigeUnder(under);
    if (under === '') setISession(false);
  }
  useEffect(() => {
    if (under === 'session' && !iSession) erstat(SPOR);
  }, [under, iSession]);
  const showModel = () => {
    aabn(`${SPOR}/hvilken-model`);
    window.scrollTo(0, 0);
  };
  const update = useCallback(
    (next: HeSaved) => {
      setSaved(next);
      setFailed(!saveHeSaved(storage, next));
    },
    [storage],
  );
  /** ✕ og sessionens slutning: sessionen ender på sporets forside, som med browserens Tilbage. */
  const home = () => {
    forladSession(SPOR);
    window.scrollTo(0, 0);
  };
  const startSession = () => {
    setChosen(null);
    setISession(true);
    aabn(`${SPOR}/session`);
  };

  const startChosen = (level: Level) => {
    setChosen((c) => ({ level, key: (c?.key ?? 0) + 1 }));
    setISession(true);
    if (underAf(aktuelAdresse(), SPOR) !== 'session') aabn(`${SPOR}/session`);
  };
  let content;
  if (view === 'session')
    content = (
      <Session
        key={chosen?.key ?? 0}
        saved={saved}
        update={update}
        onExit={home}
        hidden={modelOpen}
        onModel={showModel}
        chosen={chosen?.level}
        onAgain={chosen ? () => startChosen(chosen.level) : undefined}
      />
    );
  else if (modelOpen) content = null;
  else if (view === 'settings') content = <Indstillinger saved={saved} update={update} onModel={showModel} />;
  else content = <Forside saved={saved} update={update} onStart={startSession} onChoose={startChosen} onSettings={() => aabn(`${SPOR}/indstillinger`)} />;

  // Topbjælken og sidefoden står på sporets skærm, men ikke i en session (SPEC-forside-spor.md).
  const frame = view !== 'session';
  return (
    <Ramme
      vis={frame}
      className={`screen he-screen${modelOpen || view === 'settings' ? '' : view === 'session' ? ' wide-screen' : ` ${SPALTER}`}`}
      skabelon={modelOpen || view === 'settings' ? 'smal' : view === 'session' ? undefined : 'bred'}
    >
      {/* Sporets hoved står på forsiden og i sessionen; Indstillinger og "Hvilken model?" har deres eget med tekstlinket. */}
      {(view === 'session' || (view === 'home' && !modelOpen)) && (
        <header className="screen-head">
          <Tilbagelink til="" onClick={onBack} />
          <h1>{TEXT.title}</h1>
          {/* Sporet og niveauet som to emner; Indstillingers hjælp står ved titlen på Indstillinger
              (../SPEC-navigation-og-layout.md, del 4, rådgiverens svar 1 og 3). */}
          <Info topic={TEXT.title}>
            <InfoList
              topics={[
                { id: 'spor', title: TEXT.title, text: modelOf(saved) === 'normal' ? TEXT.normal.help.screen : TEXT.help.screen },
                { id: 'niveau', title: TEXT.levelInfo, text: TEXT.help.levelRule },
              ]}
            />
          </Info>
          <span className="he-level">{TEXT.level(saved.level)}</span>
        </header>
      )}
      {failed && (
        <p role="alert" className="he-note">
          {TEXT.saveFailed}
        </p>
      )}
      {modelOpen && <HvilkenModel saved={saved} update={update} from={view} onBack={() => gaaTil(`${SPOR}/session`)} />}
      {content}
    </Ramme>
  );
}

interface ForsideProps {
  saved: HeSaved;
  update(next: HeSaved): void;
  onStart(): void;
  onChoose(level: Level): void;
  onSettings(): void;
}

/** Forsiden: streak og XP, dagens plan, startknappen, husketeknikkerne og indstillinger. */
function Forside({ saved, update, onStart, onChoose, onSettings }: ForsideProps) {
  const today = dayOf(Date.now(), saved.settings.dayStartsAtHour);
  const streak = streakOn(saved.streak, today).current;
  // Med den normale model har dagens plan, husketeknikkerne og deres ⓘ hp og støttepoint (SPEC-modelvalg.md).
  const model = modelOf(saved);
  const t = model === 'normal' ? TEXT.normal : TEXT;
  const cards = warmupQueue(saved.items, today, model).length;
  return (
    <>
      <div className={`stats ${SPALTE.venstre}`}>
        <div className="stat">
          <span className="stat-value">{streak}</span>
          <span className="stat-label">{TEXT.daysInRow(streak)}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{formatInt(saved.xp)}</span>
          <span className="stat-label">{TEXT.xp}</span>
        </div>
      </div>
      <section className={`card ${SPALTE.venstre}`}>
        <div className="with-info">
          <h2>{TEXT.today}</h2>
          <Info topic={TEXT.today}>
            <InfoList
              topics={[
                { id: 'i-dag', title: TEXT.today, text: t.help.today },
                { id: 'start', title: TEXT.start, text: TEXT.help.start },
              ]}
            />
          </Info>
        </div>
        <p>{t.todayPlan(cards, saved.level)}</p>
        {saved.streak.lastDay === today && <p className="he-note">{TEXT.doneToday}</p>}
        <button type="button" className="btn primary wide" onClick={onStart}>
          {TEXT.start}
        </button>
        <p className="he-note">{TEXT.ownTrack}</p>
      </section>
      <VaelgNiveau
        className={SPALTE.venstre}
        title={TEXT.chooseLevel}
        text={TEXT.chooseLevelText}
        levels={([1, 2, 3, 4, 5] as const).map((level) => ({ level, label: TEXT.levelButton(level), name: t.levelNames[level] }))}
        current={saved.level}
        currentTag={TEXT.yourLevel}
        help={TEXT.help.chooseLevel}
        onStart={(level) => onChoose(level as Level)}
      />
      {heExportDue(saved, today) && (
        <section className={`card ${SPALTE.venstre}`} aria-label={TEXT.data}>
          <p className="he-note">{TEXT.exportReminder}</p>
          <button type="button" className="btn small-btn" onClick={() => update({ ...saved, lastExport: downloadHeExport(saved) })}>
            {TEXT.exportNow}
          </button>
        </section>
      )}
      <section className={`card ${SPALTE.hoejreHele}`} aria-labelledby="he-techniques">
        <div className="with-info">
          <h2 id="he-techniques">{TEXT.techniques}</h2>
          <Info topic={TEXT.techniques}>{t.help.techniques}</Info>
        </div>
        <dl className="he-techniques">
          {t.techniqueList.map((technique) => (
            <div key={technique.key}>
              <dt>{technique.name}</dt>
              <dd>{technique.text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <div className={SPALTE.venstre}>
        <button type="button" className="btn wide" onClick={onSettings}>
          {TEXT.settings}
        </button>
      </div>
    </>
  );
}
