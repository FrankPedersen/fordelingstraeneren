import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { dayOf } from '../../engine/dates';
import { formatInt } from '../../engine/format';
import { isDue } from '../../engine/leitner';
import { randomSeed } from '../../engine/rng';
import { addXp } from '../../engine/xp';
import { XP_FOR_SPIL } from '../spil/spil';
import { streakOn } from '../../engine/streak';
import { Info } from '../../ui/Info';
import { SuitText } from '../../ui/SuitText';
import { aabn, aktuelAdresse, erstat, forladSession, gaaTil, underAf, useAdresse } from '../../ui/adresse';
import { Ramme, SPALTE, SPALTER } from '../../ui/Ramme';
import { hentDatasaet, type Datasaet } from '../model/datasaet';
import type { Svar } from '../model/dom';
import { BOGENS_SPIL, type OpgaveNr } from '../model/opgaver';
import { fraPostNoegle, loadSpSaved, parseSpImport, saveSpSaved, spExportDue, spExportFileName, SP_STORAGE_KEY, type SpSaved } from '../storage';
import { ANTAL_OPGAVER, answerSpTask, forfaldne, nextSpStep, startSpSession, type SpSession, type SpValg } from '../training/session';
import { Skvisskolen, SkvisKort } from '../skvis/ui/Skvisskolen';
import { Dagens } from '../dagens/ui/Dagens';
import { Travlt, TravltKort } from '../travlt/ui/Travlt';
import { Teknikker, TeknikKort } from '../teknikker/ui/Teknikker';
import { Blokade, BlokadeKort } from '../blokade/ui/Blokade';
import { Trumf, TrumfKort } from '../trumf/ui/Trumf';
import { BridgeMentor } from '../bridgementor/ui/BridgeMentor';
import { HeleSpil, HeleSpilKort } from '../helespil/ui/HeleSpil';
import { Optaelling, OptaellingKort } from '../optaelling/ui/Optaelling';
import { Opgave } from './Opgave';
import { T } from './tekster';
import '../../farvebehandling/ui/tokens.css';
import './spilplan.css';

type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void };

/** Browserens lagring under `spilplan:v1`; er den spærret (fx privat vindue), bruges en midlertidig i hukommelsen. */
function browserStorage(): Storage {
  try {
    const storage = window.localStorage;
    storage.getItem(SP_STORAGE_KEY);
    return storage;
  } catch {
    const memory = new Map<string, string>();
    return { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => void memory.set(k, v) };
  }
}

/** Datasættet hentes dovent én gang pr. indlæsning, så facit og puljer regnes én gang (de gemmes pr. datasæt). */
let datasaetLoefte: Promise<Datasaet> | null = null;
function hentEngang(): Promise<Datasaet> {
  datasaetLoefte ??= hentDatasaet().catch((e: unknown) => {
    datasaetLoefte = null;
    throw e;
  });
  return datasaetLoefte;
}

/** Gemmer en kopi af dataene som fil og giver dagen tilbage, så den kan gemmes som `lastExport`. */
export function downloadSpExport(saved: SpSaved, now = Date.now()): string {
  const today = dayOf(now, saved.settings.dayStartsAtHour);
  const blob = new Blob([JSON.stringify(saved, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = spExportFileName(today);
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return today;
}

type View = 'home' | 'session' | 'settings' | 'teknikker' | 'helespil' | 'optaelling' | 'skvis' | 'trumf' | 'blokade' | 'travlt' | 'dagens' | 'bridgementor';

/** Sporets adresse (#spilplan); underskærmene er #spilplan/session og #spilplan/indstillinger. */
const SPOR = 'spilplan';

/**
 * Spilplan (SPEC-spilplan.md, trin 3): sporets forside med I dag, Vælg selv og Bogens regel, sessionen med fire
 * opgaver og status, og Indstillinger med Dine data. `start`: skærmen begynder i Dagens session (forsidens "Start
 * dagens session i …", SPEC-forside-spor.md). Intet skrives, før brugeren svarer. Adressen bestemmer skærmen
 * (SPEC-navigation-og-layout.md, del 1): sporets forside afslutter en session, og browserens Tilbage i sessionen gør det
 * samme som ✕.
 */
export default function SpilplanScreen({ start = false }: { start?: boolean }) {
  const storage = useMemo(browserStorage, []);
  const [saved, setSaved] = useState<SpSaved>(() => loadSpSaved(storage));
  const [failed, setFailed] = useState(false);
  // Med start står sessionen på sin adresse; App har lagt den, og ellers lægges den her.
  useState(() => {
    if (start && underAf(aktuelAdresse(), SPOR) !== 'session') aabn(`${SPOR}/session`);
  });
  const under = underAf(useAdresse(), SPOR);
  const [data, setData] = useState<Datasaet | null>(null);
  const [dataFejl, setDataFejl] = useState(false);
  /** Sessionen, der venter på datasættet (valget og seedet), før den første opgave kan laves. */
  const [venter, setVenter] = useState<{ valg: SpValg; seed: number } | null>(() => (start ? { valg: 'dagens', seed: randomSeed() } : null));
  const [session, setSession] = useState<SpSession | null>(null);
  const [svar, setSvar] = useState<Svar | null>(null);
  /** Opgaverne i sessionen, hvor et spil allerede har givet XP (Spil spillet selv). */
  const [spilXp, setSpilXp] = useState<number[]>([]);
  /** Stillingen, Avancerede teknikker åbner med (forsidens rækker og knap). */
  const [teknikStart, setTeknikStart] = useState(0);
  /** Spillet, Hele spil åbner med. */
  const [heltStart, setHeltStart] = useState(0);
  /** Spillet, Tæl modspillerne ud åbner med. */
  const [taelStart, setTaelStart] = useState(0);
  /** Spillet, Træk trumf eller vent? åbner med. */
  const [trumfStart, setTrumfStart] = useState(0);
  const [blokadeStart, setBlokadeStart] = useState(0);
  /** Lektionen, Skvisskolen står på. */
  const [lektion, setLektion] = useState(1);
  const view: View = under === 'indstillinger' ? 'settings' : under === 'teknikker' ? 'teknikker' : under === 'helespil' ? 'helespil' : under === 'optaelling' ? 'optaelling' : under === 'skvis' ? 'skvis' : under === 'trumf' ? 'trumf' : under === 'blokade' ? 'blokade' : under === 'travlt' ? 'travlt' : under === 'dagens' ? 'dagens' : under === 'bridgementor' ? 'bridgementor' : under === 'session' && (session || venter) ? 'session' : 'home';
  const savedRef = useRef(saved);
  savedRef.current = saved;

  useEffect(() => {
    let aktiv = true;
    hentEngang().then(
      (d) => aktiv && setData(d),
      () => aktiv && setDataFejl(true),
    );
    return () => {
      aktiv = false;
    };
  }, []);

  const update = useCallback(
    (next: SpSaved) => {
      setSaved(next);
      setFailed(!saveSpSaved(storage, next));
    },
    [storage],
  );

  // Den første opgave laves, når datasættet er hentet; intet gemmes, før brugeren svarer.
  useEffect(() => {
    if (!venter || !data) return;
    const now = Date.now();
    setSession(nextSpStep(startSpSession(venter.valg, now, venter.seed), savedRef.current, data, now).session);
    setVenter(null);
  }, [venter, data]);

  // Sporets forside afslutter sessionen (✕, browserens Tilbage eller tekstlinket). Det sker, mens skærmen tegnes, så et
  // nyt tryk på Start ikke kan nå at blive nulstillet bagefter.
  const [forrigeUnder, setForrigeUnder] = useState(under);
  if (under !== forrigeUnder) {
    setForrigeUnder(under);
    if (under === '') {
      setSession(null);
      setVenter(null);
      setSvar(null);
    }
  }
  // En sessionsadresse uden en session (fx browserens Frem efter ✕) viser sporets forside.
  useEffect(() => {
    if (under === 'session' && !session && !venter) erstat(SPOR);
  }, [under, session, venter]);

  /** ✕ og "Tilbage til Spilplan": sessionen ender på sporets forside, som med browserens Tilbage. */
  const hjem = () => forladSession(SPOR);
  const startSession = (valg: SpValg) => {
    setSession(null);
    setSvar(null);
    setSpilXp([]);
    setVenter({ valg, seed: randomSeed() });
    aabn(`${SPOR}/session`);
    window.scrollTo(0, 0);
  };

  function svarPaa(s: Svar) {
    if (!session) return;
    const r = answerSpTask(session, saved, s, Date.now());
    update(r.saved);
    setSession(r.session);
    setSvar(s);
  }

  /** Et spillet spil giver 5 XP, første gang pr. opgave i sessionen; ingen Leitner-post og ingen streak. */
  function spilFaerdig() {
    if (!session || spilXp.includes(session.count)) return;
    setSpilXp((x) => [...x, session.count]);
    update({ ...savedRef.current, xp: addXp(savedRef.current.xp, XP_FOR_SPIL) });
  }

  function naeste() {
    if (!session || !data) return;
    const r = nextSpStep(session, saved, data, Date.now());
    if (r.saved !== saved) update(r.saved);
    setSession(r.session);
    setSvar(null);
    window.scrollTo(0, 0);
  }

  const frame = view !== 'session';
  let indhold;
  if (view === 'settings') {
    indhold = <Indstillinger saved={saved} update={update} />;
  } else if (view === 'teknikker') {
    indhold = <Teknikker key={teknikStart} saved={saved} update={update} start={teknikStart} onTilbage={() => gaaTil(SPOR)} />;
  } else if (view === 'blokade') {
    indhold = <Blokade key={blokadeStart} saved={saved} update={update} start={blokadeStart} onTilbage={() => gaaTil(SPOR)} />;
  } else if (view === 'trumf') {
    indhold = <Trumf key={trumfStart} saved={saved} update={update} start={trumfStart} onTilbage={() => gaaTil(SPOR)} />;
  } else if (view === 'travlt') {
    indhold = <Travlt saved={saved} update={update} onTilbage={() => gaaTil(SPOR)} />;
  } else if (view === 'dagens') {
    indhold = <Dagens saved={saved} update={update} onTilbage={() => gaaTil(SPOR)} />;
  } else if (view === 'bridgementor') {
    indhold = <BridgeMentor saved={saved} update={update} onTilbage={() => gaaTil(SPOR)} />;
  } else if (view === 'skvis') {
    indhold = (
      <Skvisskolen
        saved={saved}
        update={update}
        start={lektion}
        onLektion={setLektion}
        onStilling={(i) => {
          setTeknikStart(i);
          aabn(`${SPOR}/teknikker`);
          window.scrollTo(0, 0);
        }}
        onTilbage={() => gaaTil(SPOR)}
      />
    );
  } else if (view === 'optaelling') {
    indhold = <Optaelling key={taelStart} saved={saved} update={update} start={taelStart} onTilbage={() => gaaTil(SPOR)} />;
  } else if (view === 'helespil') {
    indhold = <HeleSpil key={heltStart} saved={saved} update={update} start={heltStart} onTilbage={() => gaaTil(SPOR)} />;
  } else if (view === 'session') {
    indhold =
      session?.done ? (
        <Status saved={saved} session={session} onExit={hjem} />
      ) : (
        <>
          <div className="session-bar">
            <span className="phase">{T.titel}</span>
            <span className="session-meta">{T.sessionMeta(session?.xp ?? 0)}</span>
            <button type="button" className="round" aria-label={T.afbryd} onClick={hjem}>
              ✕
            </button>
          </div>
          {session?.opgave ? (
            <Opgave
              key={session.count}
              opgave={session.opgave}
              art={session.valg === 'dagens' ? 'dagens' : 'vaelg'}
              nummer={session.count}
              antal={ANTAL_OPGAVER}
              svar={svar ?? undefined}
              onSvar={svarPaa}
              onNaeste={naeste}
              spilXpGivet={spilXp.includes(session.count)}
              onSpilFaerdig={spilFaerdig}
            />
          ) : dataFejl ? (
            <section className="card">
              <p role="alert">{T.hentFejl}</p>
              <button type="button" className="btn wide" onClick={hjem}>
                {T.tilbageTilSporet}
              </button>
            </section>
          ) : (
            <p className="sp-note" role="status">
              {T.henter}
            </p>
          )}
        </>
      );
  } else {
    indhold = (
      <Forside
        saved={saved}
        update={update}
        onStart={startSession}
        onTeknikker={(i) => {
          setTeknikStart(i);
          aabn(`${SPOR}/teknikker`);
          window.scrollTo(0, 0);
        }}
        onBlokade={(i) => {
          setBlokadeStart(i);
          aabn(`${SPOR}/blokade`);
        }}
        onTrumf={(i) => {
          setTrumfStart(i);
          aabn(`${SPOR}/trumf`);
          window.scrollTo(0, 0);
        }}
        onSkvis={(n) => {
          setLektion(n);
          aabn(`${SPOR}/skvis`);
          window.scrollTo(0, 0);
        }}
        onTael={(i) => {
          setTaelStart(i);
          aabn(`${SPOR}/optaelling`);
        }}
        onHelt={(i) => {
          setHeltStart(i);
          aabn(`${SPOR}/helespil`);
          window.scrollTo(0, 0);
        }}
        onTravlt={() => {
          aabn(`${SPOR}/travlt`);
          window.scrollTo(0, 0);
        }}
        onSettings={() => {
          aabn(`${SPOR}/indstillinger`);
          window.scrollTo(0, 0);
        }}
      />
    );
  }

  return (
    <Ramme
      vis={frame}
      className={`screen sp-screen${view === 'session' || view === 'teknikker' || view === 'helespil' || view === 'optaelling' || view === 'skvis' || view === 'trumf' || view === 'blokade' || view === 'travlt' || view === 'dagens' || view === 'bridgementor' ? ' wide-screen' : ''}`}
      skabelon={view === 'settings' ? 'smal' : view === 'home' ? 'bred' : undefined}
    >
      {failed && (
        <p role="alert" className="sp-note">
          {T.gemFejl}
        </p>
      )}
      {indhold}
    </Ramme>
  );
}

/** Pladserne i Dagens session, der bliver repetition: typer uden bogens spil til gode og med en forfalden post. */
function repetitionIDag(saved: SpSaved, today: string): number {
  const typer = new Set<OpgaveNr>();
  for (const [key, item] of Object.entries(saved.items)) {
    const p = fraPostNoegle(key);
    if (!p || !isDue(item, today)) continue;
    if (p.nr !== 0 && !saved.bogensSpil.includes(BOGENS_SPIL[p.nr])) continue;
    typer.add(p.nr);
  }
  return typer.size;
}

interface ForsideProps {
  saved: SpSaved;
  update(next: SpSaved): void;
  onStart(valg: SpValg): void;
  onTeknikker(index: number): void;
  onHelt(index: number): void;
  onTael(index: number): void;
  onSettings(): void;
  onSkvis(lektion: number): void;
  onTrumf(index: number): void;
  onBlokade(index: number): void;
  onTravlt(): void;
}

/** Sporets forside (board 1 og 13): hovedet, streak, XP og repetition, I dag, Vælg selv, Bogens regel og Indstillinger. */
function Forside({ saved, update, onStart, onTeknikker, onHelt, onTael, onSkvis, onTrumf, onBlokade, onTravlt, onSettings }: ForsideProps) {
  const today = dayOf(Date.now(), saved.settings.dayStartsAtHour);
  const streak = streakOn(saved.streak, today).current;
  const tilRepetition = forfaldne(saved, today);
  return (
    <div className={`sp-forside ${SPALTER}`}>
      <header className="sp-forside-hoved">
        <div className="screen-head">
          <h1>{T.titel}</h1>
          <Info topic={T.titel}>{T.hjaelp.skaerm}</Info>
        </div>
        <p className="sp-intro">{T.intro}</p>
      </header>
      <div className={`stats sp-stats ${SPALTE.venstre}`}>
        <div className="stat">
          <span className="stat-value">{streak}</span> <span className="stat-label">{T.dageITraek(streak)}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{formatInt(saved.xp)}</span> <span className="stat-label">{T.xp}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{tilRepetition}</span> <span className="stat-label">{T.tilRepetition}</span>
        </div>
      </div>
      <section className={`card sp-idag ${SPALTE.venstre}`} aria-labelledby="sp-i-dag">
        <div className="with-info">
          <h2 id="sp-i-dag">{T.iDag}</h2>
          <Info topic={T.iDag}>{T.hjaelp.iDag}</Info>
        </div>
        <p className="sp-fed">{T.dagensSession}</p>
        <p>{T.dagensPlan(repetitionIDag(saved, today))}</p>
        {saved.streak.lastDay === today && <p className="sp-note">{T.gennemfoertIDag}</p>}
        <button type="button" className="btn primary wide" onClick={() => onStart('dagens')}>
          {T.start}
        </button>
        <p className="sp-note">{T.egetSpor}</p>
      </section>
      {spExportDue(saved, today) && (
        <section className={`card sp-paamindelse ${SPALTE.venstre}`} aria-label={T.data}>
          <p className="sp-note">{T.eksportPaamindelse}</p>
          <button type="button" className="btn small-btn" onClick={() => update({ ...saved, lastExport: downloadSpExport(saved) })}>
            {T.eksportNu}
          </button>
        </section>
      )}
      <section className={`card sp-vaelg ${SPALTE.venstre}`} aria-labelledby="sp-vaelg-selv">
        <div className="with-info">
          <h2 id="sp-vaelg-selv">{T.vaelgSelv}</h2>
          <Info topic={T.vaelgSelv}>{T.hjaelp.vaelgSelv}</Info>
        </div>
        <p>{T.vaelgSelvTekst}</p>
        <div className="sp-typer">
          {([0, 1, 2, 3] as OpgaveNr[]).map((nr) => (
            <button key={nr} type="button" className="sp-typeknap" data-vaelg={nr} onClick={() => onStart(nr)}>
              <span className="sp-typenavn">{T.typer[nr]}</span>{' '}
              <span className="sp-typetekst">
                <SuitText text={T.typeTekst[nr]} />
              </span>
            </button>
          ))}
        </div>
      </section>
      <div className={SPALTE.venstre}>
        <TrumfKort saved={saved} onAabn={onTrumf} />
      </div>
      {/* Fra 1000 px: de øvrige øvelser i højre spalte for sig; resten står til venstre, så spalterne er omtrent lige lange. */}
      <div className={`${SPALTE.hoejreHele} ${SPALTE.gruppe}`}>
        <BlokadeKort saved={saved} onAabn={onBlokade} />
        <TravltKort saved={saved} onAabn={onTravlt} />
        <SkvisKort saved={saved} onAabn={onSkvis} />
        <TeknikKort saved={saved} onAabn={onTeknikker} />
        <HeleSpilKort saved={saved} onAabn={onHelt} />
        <OptaellingKort saved={saved} onAabn={onTael} />
      </div>
      <section className={`card sp-regel ${SPALTE.venstre}`} aria-labelledby="sp-bogens-regel">
        <div className="with-info">
          <h2 id="sp-bogens-regel">{T.bogensRegel}</h2>
          <Info topic={T.bogensRegel}>{T.hjaelp.bogensRegel}</Info>
        </div>
        {T.regler.map((r) => (
          <p key={r.navn}>
            <strong>{r.navn}:</strong> {r.tekst}
          </p>
        ))}
      </section>
      <div className={`sp-indstillinger ${SPALTE.venstre}`}>
        <button type="button" className="btn wide" onClick={onSettings}>
          {T.indstillinger}
        </button>
      </div>
    </div>
  );
}

/** Status efter sessionens sidste opgave: resultatet, streak og XP. Sessionen er registreret. */
function Status({ saved, session, onExit }: { saved: SpSaved; session: SpSession; onExit(): void }) {
  const today = dayOf(Date.now(), saved.settings.dayStartsAtHour);
  const streak = streakOn(saved.streak, today).current;
  return (
    <section className="card sp-status" aria-labelledby="sp-status">
      <div className="with-info">
        <h1 id="sp-status">{T.sessionGennemfoert}</h1>
        <Info topic={T.sessionGennemfoert}>{T.hjaelp.status}</Info>
      </div>
      <p>{T.sessionScore(session.correct, session.half, session.total)}</p>
      <p>{T.sessionXp(session.xp)}</p>
      <div className="stats">
        <div className="stat">
          <span className="stat-value">{streak}</span> <span className="stat-label">{T.dageITraek(streak)}</span>
        </div>
        <div className="stat">
          <span className="stat-value">{formatInt(saved.xp)}</span> <span className="stat-label">{T.xp}</span>
        </div>
      </div>
      <button type="button" className="btn primary wide" onClick={onExit}>
        {T.tilbageTilSporet}
      </button>
    </section>
  );
}

/** Indstillinger (board 2): kun Dine data med eksport og import (resumé før erstatning) som Modspil. Intet niveauvalg. */
function Indstillinger({ saved, update }: { saved: SpSaved; update(next: SpSaved): void }) {
  const fil = useRef<HTMLInputElement>(null);
  const [besked, setBesked] = useState('');
  const [indkommende, setIndkommende] = useState<SpSaved | null>(null);

  function eksporter() {
    update({ ...saved, lastExport: downloadSpExport(saved) });
    setBesked(T.eksporteret);
  }

  async function laesFil(f: File | undefined) {
    if (!f) return;
    const r = parseSpImport(await f.text());
    if (r.ok) {
      setIndkommende(r.saved);
      setBesked('');
    } else {
      setIndkommende(null);
      setBesked(T.importFejl[r.error]);
    }
  }

  return (
    <>
      <header className="screen-head">
        <h1>{T.indstillinger}</h1>
      </header>
      <section className="card" aria-labelledby="sp-data">
        <div className="with-info">
          <h2 id="sp-data">{T.data}</h2>
          <Info topic={T.data}>{T.hjaelp.data}</Info>
        </div>
        <p className="sp-note">{T.dataHjaelp}</p>
        <div className="eksport-import">
          <button type="button" className="btn" onClick={eksporter}>
            {T.eksporter}
          </button>
          <button type="button" className="btn" onClick={() => fil.current?.click()}>
            {T.importer}
          </button>
        </div>
        <input
          ref={fil}
          type="file"
          accept="application/json,.json"
          aria-label={T.importFil}
          hidden
          onChange={(e) => {
            void laesFil(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        {besked && (
          <p role="status" className="sp-note">
            {besked}
          </p>
        )}
        <p className="sp-note">{saved.lastExport ? T.senesteEksport(T.datoTekst(saved.lastExport)) : T.aldrigEksporteret}</p>
      </section>
      {indkommende && (
        <section className="card" aria-label={T.importer}>
          <p>{T.importResume(indkommende.xp, Object.keys(indkommende.items).length, indkommende.sessions.length, indkommende.streak.current)}</p>
          <div className="sp-handlinger">
            <button type="button" className="btn small-btn" onClick={() => setIndkommende(null)}>
              {T.annuller}
            </button>
            <button
              type="button"
              className="btn small-btn primary"
              onClick={() => {
                update(indkommende);
                setIndkommende(null);
                setBesked(T.importeret);
              }}
            >
              {T.erstat}
            </button>
          </div>
        </section>
      )}
      <p className="sp-note">{T.andreSpor}</p>
    </>
  );
}
