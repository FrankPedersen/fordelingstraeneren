import { useEffect, useRef, useState } from 'react';
import { dayOf } from '../../engine/dates';
import { formatDecimal } from '../../engine/format';
import { randomSeed } from '../../engine/rng';
import { streakOn } from '../../engine/streak';
import type { BankItem } from '../analysis';
import { exportDue, type FbSaved } from '../storage';
import { placeOf, type Technique } from '../training/palace';
import { dueItems, dueTomorrow, freshToday, inBank } from '../training/progression';
import {
  answerFb,
  finishFbSession,
  FB_PHASE_MS,
  introduceFb,
  nextFbStep,
  startFbSession,
  type FbFeedback,
  type FbSession,
} from '../training/session';
import type { FbAnswer } from '../training/tasks';
import { Indstillinger } from './Indstillinger';
import { eksporterAlt } from '../../app/dineData';
import { Facit } from './Facit';
import { Introduktion } from './Introduktion';
import { Klubaften } from './Klubaften';
import { Opgave } from './Opgave';
import { Palads } from './Palads';
import { Statistik } from './Statistik';
import { TEXT } from './texts';
import { Info, InfoList } from '../../ui/Info';
import { UniversBoks } from '../univers/ui/Univers';
import { aabn, aktuelAdresse, erstat, forladSession, underAf, useAdresse } from '../../ui/adresse';

/** Sporets adresse (#farvebehandling) og Trænings underskærme som adresser (SPEC-navigation-og-layout.md, del 1). */
const SPOR = 'farvebehandling';
type View = 'home' | 'session' | 'palace' | 'club' | 'stats' | 'settings';
const VISNING: Record<string, View> = { session: 'session', palads: 'palace', klubaften: 'club', statistik: 'stats', indstillinger: 'settings' };
const ADRESSE: Record<Exclude<View, 'home'>, string> = { session: 'session', palace: 'palads', club: 'klubaften', stats: 'statistik', settings: 'indstillinger' };

interface TræningProps {
  bank: readonly BankItem[];
  saved: FbSaved;
  update(next: FbSaved): void;
  techniques: readonly Technique[];
  /** Åbner en kombination i Analyse (fra klubaftenen). */
  onOpenAnalysis?(id: string): void;
  /** Åbner Selvvalgt med en teknik valgt (fra statistikken). */
  onOpenPractice?(technique: string): void;
  /** Sessionen starter eller slutter; skærmen skjuler topbjælken og sidefoden under en session (SPEC-forside-spor.md). */
  onSession?(active: boolean): void;
  /** Begynder i dagens session i stedet for Trænings forside. */
  startSession?: boolean;
}

/**
 * Træning: forsiden med dagens plan, den daglige session, paladset, klubaftenen, statistikken og dine data. Hver
 * underskærm har sin adresse (#farvebehandling/palads …); sporets forside afslutter en session, og browserens Tilbage i
 * sessionen gør det samme som ✕.
 */
export function Træning({ bank, saved, update, techniques, onOpenAnalysis, onOpenPractice, onSession, startSession = false }: TræningProps) {
  // Med startSession står sessionen på sin adresse; App har lagt den, og ellers lægges den her.
  useState(() => {
    if (startSession && underAf(aktuelAdresse(), SPOR) !== 'session') aabn(`${SPOR}/session`);
  });
  const under = underAf(useAdresse(), SPOR);
  const [iSession, setISession] = useState(startSession);
  const fundet = VISNING[under] ?? 'home';
  const view: View = fundet === 'session' && !iSession ? 'home' : fundet;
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
  const setView = (next: Exclude<View, 'home'>) => {
    if (next === 'session') setISession(true);
    aabn(`${SPOR}/${ADRESSE[next]}`);
  };
  /** ✕ og sessionens slutning: sessionen ender på sporets forside, som med browserens Tilbage. */
  const home = () => forladSession(SPOR);
  useEffect(() => {
    onSession?.(view === 'session');
    return () => onSession?.(false);
  }, [view, onSession]);
  if (view === 'session') return <SessionView bank={bank} saved={saved} update={update} techniques={techniques} onExit={home} />;
  if (view === 'palace') return <Palads bank={bank} saved={saved} update={update} techniques={techniques} />;
  if (view === 'club') return <Klubaften bank={bank} techniques={techniques} onOpen={(id) => onOpenAnalysis?.(id)} />;
  if (view === 'stats') {
    return <Statistik bank={bank} saved={saved} techniques={techniques} onPractice={(t) => onOpenPractice?.(t)} />;
  }
  if (view === 'settings') return <Indstillinger saved={saved} update={update} />;

  const today = dayOf(Date.now(), saved.settings.dayStartsAtHour);
  const due = dueItems(saved, today).filter((k) => inBank(bank, k)).length;
  const fresh = freshToday(saved, bank, today).length;
  const streak = streakOn(saved.streak, today).current;
  return (
    <div className="fb-narrow un-hjem">
      <div className="stats">
        <div className="stat">
          <span className="stat-value">{streak}</span>
          <span className="stat-label">{TEXT.daysInRow(streak)}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{saved.xp}</span>
          <span className="stat-label">{TEXT.xp}</span>
        </div>
      </div>
      <section className="card">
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
        <p>{TEXT.todayPlan(due, fresh)}</p>
        {saved.sessions.some((s) => s.day === today) && <p className="fb-note">{TEXT.doneToday}</p>}
        <button type="button" className="btn primary wide" onClick={() => setView('session')}>
          {TEXT.start}
        </button>
        <p className="fb-note">{TEXT.ownTrack}</p>
      </section>
      <UniversBoks saved={saved} />
      {exportDue(saved, today) && (
        <section className="card" aria-label={TEXT.data}>
          <p className="fb-note">{TEXT.exportReminder}</p>
          <button type="button" className="btn small-btn" onClick={() => update({ ...saved, lastExport: eksporterAlt({ farvebehandling: saved }) })}>
            {TEXT.exportNow}
          </button>
        </section>
      )}
      {/* Knappernes hjælp står i titlens ⓘ (FarvebehandlingScreen, ../SPEC-navigation-og-layout.md, del 4). */}
      <div className="fb-menu">
        {(
          [
            ['palace', TEXT.palace],
            ['club', TEXT.club],
            ['stats', TEXT.stats],
          ] as const
        ).map(([target, label]) => (
          <button key={target} type="button" className="btn" onClick={() => setView(target)}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Opdaterer visningen hvert sekund, så tidslinjen følger med. */
function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

const SESSION_MS = FB_PHASE_MS.repetition + FB_PHASE_MS.niveau + FB_PHASE_MS.lynrunde + FB_PHASE_MS.status;

function SessionView({ bank, saved, update, techniques, onExit }: TræningProps & { onExit(): void }) {
  const [session, setSession] = useState<FbSession>(() => {
    const now = Date.now();
    return nextFbStep(startFbSession(saved, bank, now, randomSeed()), saved, bank, now);
  });
  const [result, setResult] = useState<{ answer: Omit<FbAnswer, 'ms'>; feedback: FbFeedback } | null>(null);
  const recorded = useRef(false);
  const now = useNow(1000);
  const step = session.step!;

  // Status: sessionen er gennemført og tæller i streaken.
  useEffect(() => {
    if (step.kind === 'status' && !recorded.current) {
      recorded.current = true;
      update(finishFbSession(session, saved, Date.now()));
    }
  }, [step, session, saved, update]);

  function advance() {
    setResult(null);
    setSession(nextFbStep(session, saved, bank, Date.now()));
  }

  function confirmIntro(id: string) {
    const r = introduceFb(session, saved, bank, id, Date.now());
    update(r.saved);
    setSession(nextFbStep(r.session, r.saved, bank, Date.now()));
  }

  function answer(a: Omit<FbAnswer, 'ms'>) {
    const r = answerFb(session, saved, a, Date.now());
    update(r.saved);
    setSession(r.session);
    setResult({ answer: a, feedback: r.feedback });
  }

  if (step.kind === 'status') {
    const today = dayOf(Date.now(), saved.settings.dayStartsAtHour);
    return (
      <div className="fb-narrow">
        <section className="card" aria-labelledby="fb-status">
          <h2 id="fb-status">{TEXT.sessionDone}</h2>
          <p>{TEXT.sessionScore(formatDecimal(session.correct, session.correct % 1 ? 1 : 0), session.total)}</p>
          <p>{TEXT.sessionXp(session.xp)}</p>
          <div className="stats">
            <div className="stat">
              <span className="stat-value">{streakOn(saved.streak, today).current}</span>
              <span className="stat-label">{TEXT.streak}</span>
            </div>
            <div className="stat">
              <span className="stat-value">{saved.xp}</span>
              <span className="stat-label">{TEXT.xp}</span>
            </div>
          </div>
          <p>{TEXT.tomorrow(dueTomorrow(saved, today))}</p>
          <button type="button" className="btn primary wide" onClick={onExit}>
            {TEXT.toHome}
          </button>
        </section>
      </div>
    );
  }

  const phase = step.kind === 'task' ? step.phase : 'niveau';
  const progress = Math.min(100, (100 * (now - session.started)) / SESSION_MS);
  let content;
  if (step.kind === 'intro') {
    const item = bank.find((b) => b.combination.id === step.combination)!;
    content = <Introduktion item={item} room={placeOf(saved, bank, techniques, item.combination.id)?.room ?? null} onNext={() => confirmIntro(item.combination.id)} />;
  } else if (result) {
    content = (
      <Facit
        task={step.task}
        answer={result.answer}
        graded={result.feedback.graded}
        reward={{ xp: result.feedback.xp, combo: result.feedback.combo }}
        place={placeOf(saved, bank, techniques, step.task.bank.combination.id)}
        onNext={advance}
      />
    );
  } else {
    content = <Opgave key={session.count} task={step.task} onAnswer={answer} />;
  }
  return (
    <div className="fb-narrow fb-session">
      <div className="session-bar">
        <span className="phase">{TEXT.phases[phase]}</span>
        <span className="session-meta">{TEXT.sessionMeta(session.xp, session.combo)}</span>
        <button type="button" className="round" aria-label={TEXT.stop} onClick={onExit}>
          ✕
        </button>
      </div>
      <div className="progress" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>
      {content}
    </div>
  );
}
