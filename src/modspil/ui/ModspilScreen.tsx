import { useCallback, useEffect, useRef, useMemo, useState } from 'react';
import { dayOf } from '../../engine/dates';
import { formatInt } from '../../engine/format';
import { randomSeed } from '../../engine/rng';
import { streakOn } from '../../engine/streak';
import { getLang } from '../../i18n';
import { Info, InfoList } from '../../ui/Info';
import { aabn, aktuelAdresse, erstat, forladSession, gaaTil, underAf, useAdresse } from '../../ui/adresse';
import { Ramme, SPALTE, SPALTER } from '../../ui/Ramme';
import { NiveauKnapper } from '../../ui/NiveauKnapper';
import type { Niveau } from '../model/generator';
import { bedoemUdspil, hentDatasaet, lavFindUdspil, type Datasaet, type FindUdspilOpgave, type UdspilSvar } from '../model/findUdspil';
import { profilNavn } from '../model/metoder';
import { loadMsSaved, msExportDue, MS_STORAGE_KEY, saveMsSaved, type MsSaved } from '../storage';
import { udspilIOpgave } from '../training/findUdspil';
import type { Svar } from '../training/scoring';
import { ANTAL_OPGAVER, answerMsTask, answerUdspilTask, nextMsStep, profilAf, REPETITIONER, repetitionsKoe, startMsSession, type MsSession } from '../training/session';
import { FindUdspil } from './FindUdspil';
import type { AnalyseSvarVaerdi } from './Analysetrin';
import { lavAnalyse } from '../model/analyse';
import { Indstillinger } from './Indstillinger';
import { eksporterAlt } from '../../app/dineData';
import { DineDataLink } from '../../ui/DineDataLink';
import { Tandhjul } from '../../ui/Tandhjul';
import { TilbageKnap } from '../../ui/TilbageKnap';
import { Opgave } from './Opgave';
import { T } from './tekster';
import { Kortfoering, KortfoeringKort } from '../kortfoering/ui/Kortfoering';
import { NoedEksport } from '../../ui/NoedEksport';
import '../../farvebehandling/ui/tokens.css';
import './modspil.css';

type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void };

/** Browserens lagring under `modspil:v1`; er den spærret (fx privat vindue), bruges en midlertidig i hukommelsen. */
function browserStorage(): Storage {
  try {
    const storage = window.localStorage;
    storage.getItem(MS_STORAGE_KEY);
    return storage;
  } catch {
    const memory = new Map<string, string>();
    return { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => void memory.set(k, v) };
  }
}

type View = 'home' | 'session' | 'settings' | 'kortfoering';

/** Sporets adresse (#modspil); underskærmene er #modspil/session, #modspil/kortfoering og #modspil/indstillinger. */
const SPOR = 'modspil';

/** En ny session med den første opgave; intet gemmes, før brugeren svarer. */
function nySession(saved: MsSaved, valgt?: Niveau, kunUdspil?: boolean): MsSession {
  const now = Date.now();
  return nextMsStep(startMsSession(saved, now, randomSeed(), valgt, kunUdspil), saved, now).session;
}

/**
 * Modspil (SPEC-modspil.md, trin 2): sporets forside med dagens plan, sessionen med opgaverne fra trin 1 og status, og
 * Indstillinger med profil, metoder og data. `start`: skærmen begynder i dagens session (forsidens "Start dagens
 * session i …", SPEC-forside-spor.md). Adressen bestemmer skærmen (SPEC-navigation-og-layout.md, del 1): sporets
 * forside afslutter en session, og browserens Tilbage i sessionen gør det samme som ✕.
 */
export default function ModspilScreen({ start = false }: { start?: boolean }) {
  const storage = useMemo(browserStorage, []);
  // Intet skrives, før brugeren gør noget.
  const [saved, setSaved] = useState<MsSaved>(() => loadMsSaved(storage));
  const [failed, setFailed] = useState(false);
  // Med start står sessionen på sin adresse; App har lagt den, og ellers lægges den her.
  useState(() => {
    if (start && underAf(aktuelAdresse(), SPOR) !== 'session') aabn(`${SPOR}/session`);
  });
  const under = underAf(useAdresse(), SPOR);
  const [session, setSession] = useState<MsSession | null>(() => (start ? nySession(saved) : null));
  const view: View = under === 'indstillinger' ? 'settings' : under === 'kortfoering' ? 'kortfoering' : under === 'session' && session ? 'session' : 'home';
  // Indstillinger åbnet inde fra en session (opgavens mærke med profilen) står i sessionen: uden topbjælke og med den runde
  // ← tilbage til sessionen, der fortsætter (SPEC-navigation-og-layout.md, del 1, rådgiverens svar 5). En session findes
  // kun, mens adressen er sessionens eller dens underskærms, for sporets forside afslutter den.
  const fraSession = view === 'settings' && session !== null;
  const [resultat, setResultat] = useState<{ svar: Svar; xp: number } | null>(null);
  // Øvelse 8 (SPEC-modspil-v2.md, trin 3): datasættet hentes dovent første gang, øvelsen trækkes, og opgaven laves én
  // gang pr. opgave i sessionen med profilen fra det øjeblik (som v1's opgaver).
  const [udspilData, setUdspilData] = useState<Datasaet | null>(null);
  const [udspilFejl, setUdspilFejl] = useState(false);
  const [udspilOpgave, setUdspilOpgave] = useState<{ count: number; opgave: FindUdspilOpgave } | null>(null);
  const [udspilResultat, setUdspilResultat] = useState<{ svar: UdspilSvar; xp: number } | null>(null);
  const udspilRef = session && !session.done ? udspilIOpgave(session) : null;
  const venterPaaData = udspilRef !== null && udspilData === null;

  useEffect(() => {
    if (!venterPaaData) return;
    let aktiv = true;
    hentDatasaet().then(
      (data) => aktiv && setUdspilData(data),
      () => aktiv && setUdspilFejl(true),
    );
    return () => {
      aktiv = false;
    };
  }, [venterPaaData]);

  useEffect(() => {
    if (!session || !udspilRef || !udspilData || udspilOpgave?.count === session.count) return;
    setUdspilOpgave({ count: session.count, opgave: lavFindUdspil(udspilRef.niveau, udspilRef.seed, profilAf(saved), udspilData) });
  }, [session, udspilRef, udspilData, udspilOpgave, saved]);
  const aktuelUdspil = session && udspilRef && udspilOpgave?.count === session.count ? udspilOpgave.opgave : null;
  // Analysens svar hører til sessionens aktuelle opgave.
  const [analyse, setAnalyse] = useState<{ opgave: FindUdspilOpgave | null; svar: AnalyseSvarVaerdi[]; sprunget: boolean }>({ opgave: null, svar: [], sprunget: false });
  const analyseNu = analyse.opgave === aktuelUdspil ? analyse : { opgave: aktuelUdspil, svar: [], sprunget: false };
  // Svartiden på udspillet regnes fra det øjeblik, analysen slutter, så den ikke gør svaret langsomt.
  const analyseKoerer =
    aktuelUdspil !== null && !udspilResultat && saved.analysetrin !== false && !analyseNu.sprunget && analyseNu.svar.length < lavAnalyse(aktuelUdspil).trin.length;
  const koerte = useRef(false);
  useEffect(() => {
    if (koerte.current && !analyseKoerer) setSession((x) => (x ? { ...x, shownAt: Date.now() } : x));
    koerte.current = analyseKoerer;
  }, [analyseKoerer]);

  const update = useCallback(
    (next: MsSaved) => {
      setSaved(next);
      setFailed(!saveMsSaved(storage, next));
    },
    [storage],
  );
  // Sporets forside afslutter sessionen (✕, browserens Tilbage eller tekstlinket fra Indstillinger). Det sker, mens
  // skærmen tegnes, så et nyt tryk på Start ikke kan nå at blive nulstillet bagefter.
  const [forrigeUnder, setForrigeUnder] = useState(under);
  if (under !== forrigeUnder) {
    setForrigeUnder(under);
    if (under === '') {
      setSession(null);
      setResultat(null);
      setUdspilResultat(null);
    }
  }
  // En sessionsadresse uden en session (fx browserens Frem efter ✕) viser sporets forside.
  useEffect(() => {
    if (under === 'session' && !session) erstat(SPOR);
  }, [under, session]);

  const indstillinger = () => {
    aabn(`${SPOR}/indstillinger`);
    window.scrollTo(0, 0);
  };
  const kortfoering = () => {
    aabn(`${SPOR}/kortfoering`);
    window.scrollTo(0, 0);
  };
  /** ✕ og "Tilbage til Modspil": sessionen ender på sporets forside, som med browserens Tilbage. */
  const hjem = () => forladSession(SPOR);
  /** Vælg niveau: fire opgaver af det valgte niveau (SPEC-vaelg-niveau.md). */
  const startValgt = (niveau: Niveau, kunUdspil?: boolean) => {
    setSession(nySession(saved, niveau, kunUdspil));
    setUdspilFejl(false);
    setUdspilOpgave(null);
    setAnalyse({ opgave: null, svar: [], sprunget: false });
    setResultat(null);
    setUdspilResultat(null);
    if (underAf(aktuelAdresse(), SPOR) !== 'session') aabn(`${SPOR}/session`);
    window.scrollTo(0, 0);
  };
  const startSession = () => {
    setSession(nySession(saved));
    setUdspilFejl(false);
    setUdspilOpgave(null);
    setAnalyse({ opgave: null, svar: [], sprunget: false });
    setResultat(null);
    setUdspilResultat(null);
    aabn(`${SPOR}/session`);
    window.scrollTo(0, 0);
  };

  function svar(s: Svar) {
    if (!session) return;
    const r = answerMsTask(session, saved, s, Date.now());
    update(r.saved);
    setSession(r.session);
    setResultat({ svar: s, xp: r.xp });
  }

  /** Svar på øvelse 8: dommen kommer fra modellen, og sessionen registrerer den som v1's svar. */
  function svarUdspil(s: UdspilSvar) {
    if (!session || !aktuelUdspil) return;
    const r = answerUdspilTask(session, saved, bedoemUdspil(aktuelUdspil, s).rigtig, Date.now());
    update(r.saved);
    setSession(r.session);
    setUdspilResultat({ svar: s, xp: r.xp });
  }

  function svarAnalyse(v: AnalyseSvarVaerdi) {
    if (!aktuelUdspil) return;
    setAnalyse({ ...analyseNu, svar: [...analyseNu.svar, v] });
  }

  function naeste() {
    if (!session) return;
    const r = nextMsStep(session, saved, Date.now());
    if (r.saved !== saved) update(r.saved);
    setSession(r.session);
    setResultat(null);
    setUdspilResultat(null);
    window.scrollTo(0, 0);
  }

  const frame = view !== 'session' && !fraSession;
  let indhold;
  if (view === 'settings') {
    indhold = (
      <>
        {!fraSession && <TilbageKnap />}
        <header className="screen-head">
          {fraSession && (
            <button type="button" className="round" aria-label={T.tilbageTilSessionen} onClick={() => gaaTil(`${SPOR}/session`)}>
              ←
            </button>
          )}
          <h1>{T.indstillinger}</h1>
          <Info topic={T.indstillinger}>{T.hjaelp.indstillinger}</Info>
        </header>
        <Indstillinger saved={saved} update={update} />
        {!fraSession && <DineDataLink />}
      </>
    );
  } else if (view === 'kortfoering') {
    indhold = <Kortfoering saved={saved} update={update} onTilbage={() => gaaTil(SPOR)} />;
  } else if (view === 'session' && session) {
    indhold = session.done ? (
      <Status saved={saved} session={session} onExit={hjem} onIgen={session.valgt ? () => startValgt(session.valgt!, session.kunUdspil) : undefined} />
    ) : (
      <>
        <div className="session-bar">
          <span className="phase">
            {T.titel} · {T.faser[session.fase]}
          </span>
          <span className="session-meta">{session.valgt ? T.valgtMeta(session.valgt) : T.sessionMeta(session.xp)}</span>
          <button type="button" className="round" aria-label={T.afbryd} onClick={hjem}>
            ✕
          </button>
        </div>
        {session.opgave && (
          <Opgave
            key={session.count}
            opgave={session.opgave}
            nummer={session.count}
            antal={ANTAL_OPGAVER}
            svar={resultat?.svar}
            xp={resultat?.xp}
            iTraek={resultat ? session.iTraek : undefined}
            onSvar={svar}
            onNaeste={naeste}
            onIndstillinger={indstillinger}
          />
        )}
        {udspilRef &&
          (aktuelUdspil ? (
            <FindUdspil
              key={session.count}
              opgave={aktuelUdspil}
              nummer={session.count}
              antal={ANTAL_OPGAVER}
              svar={udspilResultat?.svar}
              xp={udspilResultat?.xp}
              iTraek={udspilResultat ? session.iTraek : undefined}
              onSvar={svarUdspil}
              onNaeste={naeste}
              onIndstillinger={indstillinger}
              analyse={{
                til: saved.analysetrin !== false,
                svar: analyseNu.svar,
                sprunget: analyseNu.sprunget,
                onSvar: svarAnalyse,
                onSpring: () => setAnalyse({ ...analyseNu, sprunget: true }),
                onTil: (til) => update({ ...saved, analysetrin: til }),
              }}
            />
          ) : udspilFejl ? (
            <section className="card">
              <p role="alert">{T.udspil.hentFejl}</p>
              <button type="button" className="btn primary wide" onClick={naeste}>
                {T.naeste}
              </button>
            </section>
          ) : (
            <p className="ms-note" role="status">
              {T.udspil.henter}
            </p>
          ))}
      </>
    );
  } else {
    indhold = <Forside saved={saved} update={update} onStart={startSession} onValg={startValgt} onSettings={indstillinger} onKortfoering={kortfoering} />;
  }

  return (
    <Ramme
      vis={frame}
      className={`screen ms-screen${view === 'home' ? ` ${SPALTER}` : view === 'kortfoering' ? ' sp-screen wide-screen' : ''}`}
      skabelon={view === 'settings' ? 'smal' : view === 'home' ? 'bred' : undefined}
    >
      {failed && (
        <>
          <p role="alert" className="ms-note">
            {T.gemFejl}
          </p>
          <NoedEksport aktuel={{ modspil: saved }} />
        </>
      )}
      {indhold}
    </Ramme>
  );
}

interface ForsideProps {
  saved: MsSaved;
  update(next: MsSaved): void;
  onStart(): void;
  onValg(niveau: Niveau, kunUdspil?: boolean): void;
  onSettings(): void;
  onKortfoering(): void;
}

/** Sporets forside: streak og XP, dagens plan, startknappen, profilen og Indstillinger. */
function Forside({ saved, update, onStart, onValg, onSettings, onKortfoering }: ForsideProps) {
  const today = dayOf(Date.now(), saved.settings.dayStartsAtHour);
  const streak = streakOn(saved.streak, today).current;
  const repetition = Math.min(REPETITIONER, repetitionsKoe(saved, today).length);
  const navn = profilNavn(saved.profil);
  return (
    <>
      <header className="screen-head med-tandhjul">
        <div className="with-info">
          <h1>{T.titel}</h1>
          {/* Forsidens eneste ⓘ: kortenes forklaringer står her som emner (Franks ønske 24. december 2026). */}
          <Info topic={T.titel}>
            <InfoList
              topics={[
                { id: 'modspil', title: T.titel, text: T.hjaelp.skaerm },
                { id: 'svarene', title: T.hjaelp.svareneTitel, text: T.hjaelp.svarene },
                { id: 'i-dag', title: T.iDag, text: T.hjaelp.iDag },
                { id: 'start', title: T.start, text: T.hjaelp.start },
                { id: 'vaelg-niveau', title: T.vaelgNiveau, text: T.hjaelp.vaelgNiveau },
                { id: 'find-udspil', title: T.udspil.navn, text: T.hjaelp.findUdspil },
                { id: 'niveauerne', title: T.hjaelp.niveauerneTitel, text: T.hjaelp.niveauerne },
                { id: 'kortfoering', title: T.hjaelp.kortfoeringTitel, text: T.hjaelp.kortfoering },
                { id: 'metoderne', title: T.metoder, text: T.hjaelp.metoder },
                { id: 'indstillinger', title: T.indstillinger, text: T.hjaelp.indstillinger },
              ]}
            />
          </Info>
        </div>
        <Tandhjul onClick={onSettings} />
      </header>
      <div className={`stats ${SPALTE.venstre}`}>
        <div className="stat">
          <span className="stat-value">{streak}</span>
          <span className="stat-label">{T.dageITraek(streak)}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{formatInt(saved.xp)}</span>
          <span className="stat-label">{T.xp}</span>
        </div>
      </div>
      <section className={`card ${SPALTE.venstre}`} aria-labelledby="ms-i-dag">
        <h2 id="ms-i-dag">{T.iDag}</h2>
        <p>{T.dagensPlan(repetition, ANTAL_OPGAVER, saved.level)}</p>
        <p className="ms-note">{T.dinProfil(getLang() === 'en' ? navn.tekstEn : navn.tekst)}</p>
        {saved.streak.lastDay === today && <p className="ms-note">{T.gennemfoertIDag}</p>}
        <button type="button" className="btn primary wide" onClick={onStart}>
          {T.start}
        </button>
        <NiveauKnapper text={T.vaelgNiveauTekst} label={T.niveauKnap} current={saved.level} currentTag={T.ditNiveau} onStart={onValg} />
        <p className="ms-note">{T.egetSpor}</p>
      </section>
      {msExportDue(saved, today) && (
        <section className={`card ${SPALTE.venstre}`} aria-label={T.data}>
          <p className="ms-note">{T.eksportPaamindelse}</p>
          <button type="button" className="btn small-btn" onClick={() => update({ ...saved, lastExport: eksporterAlt({ modspil: saved }) })}>
            {T.eksportNu}
          </button>
        </section>
      )}
      <div className={`${SPALTE.hoejreHele} ${SPALTE.gruppe}`}>
      <section className="card" aria-labelledby="ms-find-udspil">
        <h2 id="ms-find-udspil">{T.udspil.navn}</h2>
        <NiveauKnapper text={T.kunUdspilTekst} label={T.kunUdspilKnap} current={saved.level} currentTag={T.ditNiveau} onStart={(n) => onValg(n, true)} />
      </section>
      <KortfoeringKort saved={saved} onAabn={onKortfoering} />
      </div>
    </>
  );
}

/** Status efter sessionens sidste opgave: resultatet, streak, XP og niveauet. Sessionen er registreret. */
function Status({ saved, session, onExit, onIgen }: { saved: MsSaved; session: MsSession; onExit(): void; onIgen?(): void }) {
  const today = dayOf(Date.now(), saved.settings.dayStartsAtHour);
  if (session.valgt) {
    const titel = session.kunUdspil ? T.kunUdspilGennemfoert(session.valgt) : T.valgtGennemfoert(session.valgt);
    return (
      <section className="card" aria-labelledby="ms-status">
        <div className="with-info">
          <h1 id="ms-status">{titel}</h1>
          <Info topic={titel}>{T.hjaelp.status}</Info>
        </div>
        <p>{T.sessionScore(session.correct, session.total)}</p>
        <p className="ms-note">{session.kunUdspil ? T.kunUdspilNote(saved.level) : T.valgtNote(saved.level)}</p>
        {onIgen && (
          <button type="button" className="btn primary wide" onClick={onIgen}>
            {T.sammeNiveauIgen}
          </button>
        )}
        <button type="button" className="btn wide" onClick={onExit}>
          {T.tilbageTilSporet}
        </button>
      </section>
    );
  }
  return (
    <section className="card" aria-labelledby="ms-status">
      <div className="with-info">
        <h1 id="ms-status">{T.sessionGennemfoert}</h1>
        <Info topic={T.sessionGennemfoert}>{T.hjaelp.status}</Info>
      </div>
      <p>{T.sessionScore(session.correct, session.total)}</p>
      <p>{T.sessionXp(session.xp)}</p>
      <div className="stats">
        <div className="stat">
          <span className="stat-value">{streakOn(saved.streak, today).current}</span>
          <span className="stat-label">{T.streak}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{formatInt(saved.xp)}</span>
          <span className="stat-label">{T.xp}</span>
        </div>
      </div>
      <p>{T.niveauNu(saved.level, T.niveauNavne[saved.level])}</p>
      <button type="button" className="btn primary wide" onClick={onExit}>
        {T.tilbageTilSporet}
      </button>
    </section>
  );
}
