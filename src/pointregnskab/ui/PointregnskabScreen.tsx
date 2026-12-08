import { useCallback, useEffect, useMemo, useState } from 'react';
import { dayOf } from '../../engine/dates';
import { formatInt } from '../../engine/format';
import { streakOn } from '../../engine/streak';
import { Info, InfoList } from '../../ui/Info';
import { aabn, aktuelAdresse, erstat, forladSession, underAf, useAdresse } from '../../ui/adresse';
import { Tilbagelink } from '../../ui/Tilbagelink';
import { Ramme, SPALTE, SPALTER } from '../../ui/Ramme';
import { loadPrSaved, prExportDue, PR_STORAGE_KEY, savePrSaved, type PrSaved } from '../storage';
import { warmupQueue } from '../training/deck';
import { isBossSession } from '../training/session';
import { downloadPrExport, Indstillinger } from './Indstillinger';
import { Session } from './Session';
import { TEXT } from './texts';
import '../../farvebehandling/ui/tokens.css';
import './pointregnskab.css';

type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void };

/** Browserens lagring under `pointregnskab:v1`; er den spærret (fx privat vindue), bruges en midlertidig i hukommelsen. */
function browserStorage(): Storage {
  try {
    const storage = window.localStorage;
    storage.getItem(PR_STORAGE_KEY);
    return storage;
  } catch {
    const memory = new Map<string, string>();
    return { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => void memory.set(k, v) };
  }
}

/** Sporets adresse (#pointregnskab); underskærmene er #pointregnskab/session og #pointregnskab/indstillinger. */
const SPOR = 'pointregnskab';

/**
 * Pointregnskabet: forsiden med dagens plan, sessionen og indstillingerne med data. `start`: skærmen begynder i dagens
 * session (forsidens "Start dagens session i …", SPEC-forside-spor.md). Adressen bestemmer skærmen
 * (SPEC-navigation-og-layout.md, del 1): sporets forside afslutter en session, og browserens Tilbage i sessionen gør det
 * samme som ✕.
 */
export default function PointregnskabScreen({ onBack, start = false }: { onBack(): void; start?: boolean }) {
  const storage = useMemo(browserStorage, []);
  // Intet skrives, før brugeren gør noget.
  const [saved, setSaved] = useState<PrSaved>(() => loadPrSaved(storage));
  const [failed, setFailed] = useState(false);
  // Med start står sessionen på sin adresse; App har lagt den, og ellers lægges den her.
  useState(() => {
    if (start && underAf(aktuelAdresse(), SPOR) !== 'session') aabn(`${SPOR}/session`);
  });
  const under = underAf(useAdresse(), SPOR);
  // Sessionen er i gang (dens tilstand ligger i Session, der står, så længe adressen er sessionens).
  const [iSession, setISession] = useState(start);
  const view = under === 'indstillinger' ? 'settings' : under === 'session' && iSession ? 'session' : 'home';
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
  const update = useCallback(
    (next: PrSaved) => {
      setSaved(next);
      setFailed(!savePrSaved(storage, next));
    },
    [storage],
  );
  /** ✕ og sessionens slutning: sessionen ender på sporets forside, som med browserens Tilbage. */
  const home = () => {
    forladSession(SPOR);
    window.scrollTo(0, 0);
  };
  const startSession = () => {
    setISession(true);
    aabn(`${SPOR}/session`);
  };

  let content;
  if (view === 'session') content = <Session saved={saved} update={update} onExit={home} />;
  else if (view === 'settings') content = <Indstillinger saved={saved} update={update} />;
  else content = <Forside saved={saved} update={update} onStart={startSession} onSettings={() => aabn(`${SPOR}/indstillinger`)} />;

  // Topbjælken og sidefoden står på sporets skærm, men ikke i en session (SPEC-forside-spor.md).
  const frame = view !== 'session';
  return (
    <Ramme
      vis={frame}
      className={`screen pr-screen${view === 'session' ? ' wide-screen' : view === 'home' ? ` ${SPALTER}` : ''}`}
      skabelon={view === 'settings' ? 'smal' : view === 'home' ? 'bred' : undefined}
    >
      {/* Sporets hoved står på forsiden og i sessionen; Indstillinger har sit eget med tekstlinket til sporet. */}
      {view !== 'settings' && (
        <header className="screen-head">
          <Tilbagelink til="" onClick={onBack} />
          <h1>{TEXT.title}</h1>
          {/* På forsiden har titlens ⓘ også Indstillinger, i sessionen kun sporets tekst (../SPEC-navigation-og-layout.md, del 4). */}
          <Info topic={TEXT.title}>
            {view === 'home' ? (
              <InfoList
                topics={[
                  { id: 'spor', title: TEXT.title, text: TEXT.help.screen },
                  { id: 'indstillinger', title: TEXT.settings, text: TEXT.help.settings },
                ]}
              />
            ) : (
              TEXT.help.screen
            )}
          </Info>
          <span className="pr-level">{TEXT.level(saved.level)}</span>
        </header>
      )}
      {failed && (
        <p role="alert" className="pr-note">
          {TEXT.saveFailed}
        </p>
      )}
      {content}
    </Ramme>
  );
}

interface ForsideProps {
  saved: PrSaved;
  update(next: PrSaved): void;
  onStart(): void;
  onSettings(): void;
}

/** Pointregnskabets forside: streak og XP, dagens plan, startknappen, husketeknikkerne og indstillinger. */
function Forside({ saved, update, onStart, onSettings }: ForsideProps) {
  const today = dayOf(Date.now(), saved.settings.dayStartsAtHour);
  const streak = streakOn(saved.streak, today).current;
  const cards = warmupQueue(saved.items, today).length;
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
                { id: 'i-dag', title: TEXT.today, text: TEXT.help.today },
                { id: 'start', title: TEXT.start, text: TEXT.help.start },
              ]}
            />
          </Info>
        </div>
        <p>{TEXT.todayPlan(cards, saved.level, isBossSession(saved))}</p>
        {saved.streak.lastDay === today && <p className="pr-note">{TEXT.doneToday}</p>}
        <button type="button" className="btn primary wide" onClick={onStart}>
          {TEXT.start}
        </button>
        <p className="pr-note">{TEXT.ownTrack}</p>
      </section>
      {prExportDue(saved, today) && (
        <section className={`card ${SPALTE.venstre}`} aria-label={TEXT.data}>
          <p className="pr-note">{TEXT.exportReminder}</p>
          <button type="button" className="btn small-btn" onClick={() => update({ ...saved, lastExport: downloadPrExport(saved) })}>
            {TEXT.exportNow}
          </button>
        </section>
      )}
      <section className={`card ${SPALTE.hoejreHele}`} aria-labelledby="pr-techniques">
        <div className="with-info">
          <h2 id="pr-techniques">{TEXT.techniques}</h2>
          <Info topic={TEXT.techniques}>
            <InfoList
              topics={[
                { id: 'husketeknikker', title: TEXT.techniques, text: TEXT.help.techniques },
                { id: 'blokke', title: TEXT.blocks, text: TEXT.help.blocks },
                { id: 'intervalkort', title: TEXT.rangeCards, text: TEXT.help.rangeCards },
              ]}
            />
          </Info>
        </div>
        <dl className="pr-techniques">
          {TEXT.techniqueList.map((t) => (
            <div key={t.key}>
              <dt>{t.name}</dt>
              <dd>{t.text}</dd>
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
