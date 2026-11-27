import { useCallback, useEffect, useMemo, useState } from 'react';
import { dayOf } from '../../engine/dates';
import { formatInt } from '../../engine/format';
import { streakOn } from '../../engine/streak';
import { Footer } from '../../ui/Footer';
import { Info } from '../../ui/Info';
import { TopBar } from '../../ui/TopBar';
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

/** Adressen på skærmen "Hvilken model?" (SPEC-modelvalg.md) og sporets egen adresse. */
export const MODEL_HASH = '#haandevaluering/hvilken-model';
const TRACK_HASH = '#haandevaluering';

/** Håndevaluering: forsiden med dagens plan, sessionen og indstillingerne med data. */
/** `start`: skærmen begynder i dagens session (forsidens "Start dagens session i …", SPEC-forside-spor.md). */
export default function HaandevalueringScreen({ onBack, start = false }: { onBack(): void; start?: boolean }) {
  const storage = useMemo(browserStorage, []);
  // Intet skrives, før brugeren gør noget.
  const [saved, setSaved] = useState<HeSaved>(() => loadHeSaved(storage));
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<'home' | 'session' | 'settings'>(start ? 'session' : 'home');
  // Skærmen "Hvilken model?" ligger oven på den skærm, den er åbnet fra; åbnet fra facit skjules sessionen og
  // fortsætter, når skærmen lukkes. Adressen følger med (uden en ny post i historikken, som Indstillinger), så den kan
  // gemmes som bogmærke, og #haandevaluering/hvilken-model åbner skærmen direkte.
  const [modelOpen, setModelOpen] = useState(() => window.location.hash === MODEL_HASH);
  useEffect(() => {
    const follow = () => setModelOpen(window.location.hash === MODEL_HASH);
    window.addEventListener('popstate', follow);
    window.addEventListener('hashchange', follow);
    return () => {
      window.removeEventListener('popstate', follow);
      window.removeEventListener('hashchange', follow);
    };
  }, []);
  const showModel = (open: boolean) => {
    window.history.replaceState(window.history.state, '', open ? MODEL_HASH : TRACK_HASH);
    setModelOpen(open);
    window.scrollTo(0, 0);
  };
  const update = useCallback(
    (next: HeSaved) => {
      setSaved(next);
      setFailed(!saveHeSaved(storage, next));
    },
    [storage],
  );
  const home = () => {
    setView('home');
    window.scrollTo(0, 0);
  };

  let content;
  if (view === 'session') content = <Session saved={saved} update={update} onExit={home} hidden={modelOpen} onModel={() => showModel(true)} />;
  else if (modelOpen) content = null;
  else if (view === 'settings') content = <Indstillinger saved={saved} update={update} onBack={home} onModel={() => showModel(true)} />;
  else content = <Forside saved={saved} update={update} onStart={() => setView('session')} onSettings={() => setView('settings')} />;

  // Topbjælken og sidefoden står på sporets skærm, men ikke i en session (SPEC-forside-spor.md).
  const frame = view !== 'session';
  const wide = modelOpen || view === 'settings' ? ' wide-screen settings-grid' : view === 'session' ? ' wide-screen' : '';
  return (
    <>
      {frame && <TopBar />}
      <main className={`screen he-screen${wide}`}>
        <header className="screen-head">
          <button type="button" className="round" aria-label={TEXT.back} onClick={onBack}>
            ←
          </button>
          <h1>{TEXT.title}</h1>
          <Info topic={TEXT.title}>{modelOf(saved) === 'normal' ? TEXT.normal.help.screen : TEXT.help.screen}</Info>
          <span className="he-level">{TEXT.level(saved.level)}</span>
        </header>
        {failed && (
          <p role="alert" className="he-note">
            {TEXT.saveFailed}
          </p>
        )}
        {modelOpen && <HvilkenModel saved={saved} update={update} from={view} onBack={() => showModel(false)} />}
        {content}
        {frame && <Footer />}
      </main>
    </>
  );
}

interface ForsideProps {
  saved: HeSaved;
  update(next: HeSaved): void;
  onStart(): void;
  onSettings(): void;
}

/** Forsiden: streak og XP, dagens plan, startknappen, husketeknikkerne og indstillinger. */
function Forside({ saved, update, onStart, onSettings }: ForsideProps) {
  const today = dayOf(Date.now(), saved.settings.dayStartsAtHour);
  const streak = streakOn(saved.streak, today).current;
  // Med den normale model har dagens plan, husketeknikkerne og deres ⓘ hp og støttepoint (SPEC-modelvalg.md).
  const model = modelOf(saved);
  const t = model === 'normal' ? TEXT.normal : TEXT;
  const cards = warmupQueue(saved.items, today, model).length;
  return (
    <>
      <div className="stats">
        <div className="stat">
          <span className="stat-value">{streak}</span>
          <span className="stat-label">{TEXT.daysInRow(streak)}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{formatInt(saved.xp)}</span>
          <span className="stat-label">{TEXT.xp}</span>
        </div>
      </div>
      <section className="card">
        <div className="with-info">
          <h2>{TEXT.today}</h2>
          <Info topic={TEXT.today}>{t.help.today}</Info>
        </div>
        <p>{t.todayPlan(cards, saved.level)}</p>
        {saved.streak.lastDay === today && <p className="he-note">{TEXT.doneToday}</p>}
        <div className="with-info">
          <button type="button" className="btn primary wide" onClick={onStart}>
            {TEXT.start}
          </button>
          <Info topic={TEXT.start}>{TEXT.help.start}</Info>
        </div>
        <p className="he-note">{TEXT.ownTrack}</p>
      </section>
      {heExportDue(saved, today) && (
        <section className="card" aria-label={TEXT.data}>
          <p className="he-note">{TEXT.exportReminder}</p>
          <button type="button" className="btn small-btn" onClick={() => update({ ...saved, lastExport: downloadHeExport(saved) })}>
            {TEXT.exportNow}
          </button>
        </section>
      )}
      <section className="card" aria-labelledby="he-techniques">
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
      <div className="with-info">
        <button type="button" className="btn" onClick={onSettings}>
          {TEXT.settings}
        </button>
        <Info topic={TEXT.settings}>{TEXT.help.settings}</Info>
      </div>
    </>
  );
}
