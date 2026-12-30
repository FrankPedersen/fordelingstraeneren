import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { dayOf } from '../engine/dates';
import { addXp } from '../engine/xp';
import { XP_FOR_SPIL } from '../spilplan/spil/spil';
import { randomSeed } from '../engine/rng';
import { tx } from '../i18n';
import { Ramme } from '../ui/Ramme';
import { NoedEksport } from '../ui/NoedEksport';
import { loadHeSaved, modelOf, saveHeSaved, HE_STORAGE_KEY, type HeSaved } from '../haandevaluering/storage';
import { deckOrder } from '../haandevaluering/training/deck';
import { Session as HeSessionView } from '../haandevaluering/ui/Session';
import { loadPrSaved, savePrSaved, PR_STORAGE_KEY, type PrSaved } from '../pointregnskab/storage';
import { DECK_ORDER as PR_ORDER } from '../pointregnskab/training/deck';
import { Session as PrSessionView } from '../pointregnskab/ui/Session';
import { loadMsSaved, saveMsSaved, MS_STORAGE_KEY, type MsSaved } from '../modspil/storage';
import { answerMsTask, nextMsStep, startMsBlanding } from '../modspil/training/session';
import { Opgave as MsOpgave } from '../modspil/ui/Opgave';
import type { Svar as MsSvar } from '../modspil/training/scoring';
import { loadSpSaved, saveSpSaved, SP_STORAGE_KEY, type SpSaved } from '../spilplan/storage';
import { answerSpTask, nextSpStep, startSpBlanding } from '../spilplan/training/session';
import { Opgave as SpOpgave } from '../spilplan/ui/Opgave';
import { hentDatasaet, type Datasaet } from '../spilplan/model/datasaet';
import type { Svar as SpSvar } from '../spilplan/model/dom';
import { blandingKoe, gemPlan, klaret, laesPlan, naesteStop, type BlPlan, type BlStop, type StopId } from './plan';
import '../farvebehandling/ui/tokens.css';
import '../modspil/ui/modspil.css';
import '../spilplan/ui/spilplan.css';
import '../haandevaluering/ui/haandevaluering.css';
import '../pointregnskab/ui/pointregnskab.css';

type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void };

/** Browserens lagring; er den spærret, holdes svarene i hukommelsen, og passet kan ikke findes. */
function browserStorage(keys: string[]): Storage {
  try {
    const storage = window.localStorage;
    keys.forEach((k) => storage.getItem(k));
    return storage;
  } catch {
    const memory = new Map<string, string>();
    return { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => void memory.set(k, v) };
  }
}

const KONV_URL = '/konventionstraener/traener.html?k=fejl&blanding=1';

/** Forsiden på www.kontraktbridge.dk ligger uden for appen. */
const tilForsiden = () => window.location.assign('/');

const NAVN: Record<StopId, () => string> = {
  konv: () => tx('Konventionstræner', 'Convention trainer'),
  modspil: () => tx('Modspil', 'Defence'),
  spilplan: () => tx('Spilplan', 'Game plan'),
  haand: () => tx('Håndevaluering', 'Hand evaluation'),
  point: () => tx('Pointregnskab', 'Point count'),
};

/**
 * Dagens blanding (docs/specs/SPEC-dagens-blanding.md): stoppene i appen, et ad gangen, ud fra forsidens plan i
 * `blanding:v1`. Et stop i Konventionstræneren åbnes dér.
 */
export default function BlandingScreen() {
  const storage = useMemo(() => browserStorage([MS_STORAGE_KEY, SP_STORAGE_KEY, HE_STORAGE_KEY, PR_STORAGE_KEY]), []);
  const [plan, setPlan] = useState<BlPlan | null>(() => laesPlan(storage, Date.now()));
  const [index, setIndex] = useState(() => (plan ? naesteStop(plan) : -1));
  const [gemFejl, setGemFejl] = useState(false);
  const stop = plan && index >= 0 ? plan.stop[index] : undefined;

  useEffect(() => {
    if (stop?.id === 'konv') window.location.replace(KONV_URL);
  }, [stop?.id]);

  const slut = useCallback(
    (ok: number, total: number) => {
      // Planen læses igen, så et skifte af dag undervejs ikke skriver en gammel plan tilbage.
      const aktuel = laesPlan(storage, Date.now()) ?? plan;
      // Er dagen skiftet, eller er der lagt en anden plan, hører resultatet ikke til den.
      if (!aktuel || aktuel.dag !== plan?.dag || aktuel.stop[index]?.id !== plan.stop[index]?.id) return;
      const naeste = klaret(aktuel, index, ok, total);
      gemPlan(storage, naeste);
      setPlan(naeste);
    },
    [storage, plan, index],
  );

  const videre = () => {
    if (!plan) return tilForsiden();
    const n = naesteStop(plan);
    if (n < 0) return tilForsiden();
    setIndex(n);
    window.scrollTo(0, 0);
  };

  const slutkort = (ok: number, total: number) => <Slut plan={plan!} index={index} ok={ok} total={total} onSlut={slut} onVidere={videre} />;
  const props = { storage, stop: stop!, slutkort, onExit: tilForsiden, onGemFejl: setGemFejl };

  let indhold: ReactNode;
  if (!stop) {
    indhold = (
      <section className="card">
        <h1>{tx('Dagens blanding', "Today's mix")}</h1>
        <p>{plan ? tx('Blandingen er klaret for i dag.', 'The mix is done for today.') : tx('Dagens blanding startes på forsiden.', "Today's mix is started on the front page.")}</p>
        <button type="button" className="btn primary wide" onClick={tilForsiden}>
          {tx('Gå til forsiden', 'Go to the front page')}
        </button>
      </section>
    );
  } else if (stop.id === 'modspil') indhold = <ModspilStop key={index} {...props} />;
  else if (stop.id === 'spilplan') indhold = <SpilplanStop key={index} {...props} />;
  else if (stop.id === 'haand') indhold = <HaandStop key={index} {...props} />;
  else if (stop.id === 'point') indhold = <PointStop key={index} {...props} />;
  else indhold = <p role="status">{tx('Konventionstræneren åbnes …', 'Opening the convention trainer …')}</p>;

  const klasse = stop?.id === 'modspil' ? ' ms-screen' : stop?.id === 'spilplan' ? ' sp-screen' : stop?.id === 'haand' ? ' he-screen' : stop?.id === 'point' ? ' pr-screen' : '';
  return (
    <Ramme vis={false} className={`screen${klasse}${stop ? ' wide-screen' : ''}`}>
      {gemFejl && (
        <>
          <p role="alert">{tx('Svarene kan ikke gemmes i denne browser.', 'Answers cannot be saved in this browser.')}</p>
          <NoedEksport aktuel={{}} />
        </>
      )}
      {stop && plan && (
        <p className="eyebrow">{tx(`Dagens blanding · stop ${index + 1} af ${plan.stop.length}`, `Today's mix · stop ${index + 1} of ${plan.stop.length}`)}
          {(stop.id === 'haand' || stop.id === 'point') && ` · ${NAVN[stop.id]()}`}</p>
      )}
      {indhold}
    </Ramme>
  );
}

/** Kortet mellem stoppene. Resultatet gemmes, når kortet vises. */
function Slut({ plan, index, ok, total, onSlut, onVidere }: { plan: BlPlan; index: number; ok: number; total: number; onSlut(ok: number, total: number): void; onVidere(): void }) {
  const [gemt] = useState(() => ({ done: false }));
  useEffect(() => {
    if (gemt.done) return;
    gemt.done = true;
    onSlut(ok, total);
  }, [gemt, ok, total, onSlut]);
  const sidste = index === plan.stop.length - 1;
  const naeste = sidste ? undefined : plan.stop[index + 1];
  return (
    <section className="card" aria-labelledby="bl-slut">
      <h2 id="bl-slut">
        {sidste
          ? tx('Blandingen er klaret', 'The mix is done')
          : tx(`Du har klaret stop ${index + 1} af ${plan.stop.length}`, `Stop ${index + 1} of ${plan.stop.length} is done`)}
      </h2>
      <p>{total === 0 ? tx('Opgaverne her er allerede klaret.', 'The tasks here are already done.') : tx(`${ok} af ${total} rigtige`, `${ok} of ${total} correct`)}</p>
      {naeste && (
        <p>
          {tx(
            `Næste stop er ${NAVN[naeste.id]()} med ${naeste.n} ${naeste.n === 1 ? 'opgave' : 'opgaver'}.`,
            `The next stop is ${NAVN[naeste.id]()} with ${naeste.n} ${naeste.n === 1 ? 'task' : 'tasks'}.`,
          )}
        </p>
      )}
      <button type="button" className="btn primary wide" onClick={onVidere}>
        {naeste ? tx(`Videre til ${NAVN[naeste.id]()}\u00a0→`, `On to ${NAVN[naeste.id]()}\u00a0→`) : tx('Videre til forsiden\u00a0→', 'On to the front page\u00a0→')}
      </button>
      {naeste && (
        <button type="button" className="btn wide" onClick={tilForsiden}>
          {tx('Afbryd', 'Stop')}
        </button>
      )}
    </section>
  );
}

interface StopProps {
  storage: Storage;
  stop: BlStop;
  slutkort(ok: number, total: number): ReactNode;
  onExit(): void;
  onGemFejl(v: boolean): void;
}

function Linje({ titel, onExit }: { titel: string; onExit(): void }) {
  return (
    <div className="session-bar">
      <span className="phase">{titel}</span>
      <span className="session-meta" />
      <button type="button" className="round" aria-label={tx('Afbryd blandingen', 'Stop the mix')} onClick={onExit}>
        ✕
      </button>
    </div>
  );
}

function ModspilStop({ storage, stop, slutkort, onExit, onGemFejl }: StopProps) {
  const [saved, setSaved] = useState<MsSaved>(() => loadMsSaved(storage));
  const [session, setSession] = useState(() => nextMsStep(startMsBlanding(loadMsSaved(storage), Date.now(), randomSeed(), stop.n), loadMsSaved(storage), Date.now()).session);
  const [resultat, setResultat] = useState<{ svar: MsSvar; xp: number } | null>(null);
  const update = (next: MsSaved) => {
    setSaved(next);
    onGemFejl(!saveMsSaved(storage, next));
  };
  if (session.done) return <>{slutkort(session.correct, session.total)}</>;
  return (
    <>
      <Linje titel={NAVN.modspil()} onExit={onExit} />
      {session.opgave && (
        <MsOpgave
          key={session.count}
          opgave={session.opgave}
          nummer={session.count}
          antal={session.antal ?? stop.n}
          svar={resultat?.svar}
          xp={resultat?.xp}
          iTraek={resultat ? session.iTraek : undefined}
          onSvar={(s) => {
            const r = answerMsTask(session, saved, s, Date.now());
            update(r.saved);
            setSession(r.session);
            setResultat({ svar: s, xp: r.xp });
          }}
          onNaeste={() => {
            const r = nextMsStep(session, saved, Date.now());
            if (r.saved !== saved) update(r.saved);
            setSession(r.session);
            setResultat(null);
            window.scrollTo(0, 0);
          }}
        />
      )}
    </>
  );
}

function SpilplanStop({ storage, stop, slutkort, onExit, onGemFejl }: StopProps) {
  const [saved, setSaved] = useState<SpSaved>(() => loadSpSaved(storage));
  const [data, setData] = useState<Datasaet | null>(null);
  const [fejl, setFejl] = useState(false);
  const [session, setSession] = useState<ReturnType<typeof startSpBlanding> | null>(null);
  const [svar, setSvar] = useState<SpSvar | null>(null);
  const [spilXp, setSpilXp] = useState(false);

  useEffect(() => {
    let aktiv = true;
    hentDatasaet().then(
      (d) => {
        if (!aktiv) return;
        const s = loadSpSaved(storage);
        setData(d);
        setSession(nextSpStep(startSpBlanding(s, Date.now(), randomSeed(), stop.n), s, d, Date.now()).session);
      },
      () => aktiv && setFejl(true),
    );
    return () => {
      aktiv = false;
    };
  }, [storage, stop.n]);

  const update = (next: SpSaved) => {
    setSaved(next);
    onGemFejl(!saveSpSaved(storage, next));
  };
  if (session?.done) return <>{slutkort(session.correct, session.total)}</>;
  return (
    <>
      <Linje titel={NAVN.spilplan()} onExit={onExit} />
      {session?.opgave ? (
        <SpOpgave
          key={session.count}
          opgave={session.opgave}
          art="dagens"
          nummer={session.count}
          antal={session.antal ?? stop.n}
          svar={svar ?? undefined}
          onSvar={(s) => {
            const r = answerSpTask(session, saved, s, Date.now());
            update(r.saved);
            setSession(r.session);
            setSvar(s);
          }}
          onNaeste={() => {
            const r = nextSpStep(session, saved, data!, Date.now());
            if (r.saved !== saved) update(r.saved);
            setSession(r.session);
            setSvar(null);
            setSpilXp(false);
            window.scrollTo(0, 0);
          }}
          spilXpGivet={spilXp}
          onSpilFaerdig={() => {
            if (spilXp) return;
            setSpilXp(true);
            update({ ...saved, xp: addXp(saved.xp, XP_FOR_SPIL) });
          }}
        />
      ) : fejl ? (
        <p role="alert">{tx('Opgaverne kunne ikke hentes.', 'The tasks could not be loaded.')}</p>
      ) : (
        <p role="status">{tx('Henter opgaver …', 'Loading tasks …')}</p>
      )}
    </>
  );
}

function HaandStop({ storage, stop, slutkort, onExit, onGemFejl }: StopProps) {
  const [saved, setSaved] = useState<HeSaved>(() => loadHeSaved(storage));
  const [koe] = useState(() => blandingKoe(saved.items, deckOrder(modelOf(saved)), stop.n, dayOf(Date.now(), saved.settings.dayStartsAtHour)));
  return (
    <HeSessionView
      saved={saved}
      update={(next) => {
        setSaved(next);
        onGemFejl(!saveHeSaved(storage, next));
      }}
      onExit={onExit}
      hidden={false}
      onModel={() => window.location.assign('#haandevaluering/hvilken-model')}
      blanding={{ koe, slut: slutkort }}
    />
  );
}

function PointStop({ storage, stop, slutkort, onExit, onGemFejl }: StopProps) {
  const [saved, setSaved] = useState<PrSaved>(() => loadPrSaved(storage));
  const [koe] = useState(() => blandingKoe(saved.items, PR_ORDER, stop.n, dayOf(Date.now(), saved.settings.dayStartsAtHour)));
  return (
    <PrSessionView
      saved={saved}
      update={(next) => {
        setSaved(next);
        onGemFejl(!savePrSaved(storage, next));
      }}
      onExit={onExit}
      blanding={{ koe, slut: slutkort }}
    />
  );
}
