import { useCallback, useEffect, useMemo, useState } from 'react';
import techniquesFile from '../content/techniques.json';
import { loadBank, type BankItem } from '../analysis';
import { FB_STORAGE_KEY, loadFbSaved, requestPersistence, saveFbSaved, type FbSaved } from '../storage';
import { ensureStations } from '../training/palace';
import { Analysevindue } from './Analysevindue';
import { Selvvalgt } from './Selvvalgt';
import { TEXT } from './texts';
import { Træning } from './Træning';
import './tokens.css';
import './farvebehandling.css';
import { getLang } from '../../i18n';
import { Info, InfoList } from '../../ui/Info';
import { aabn, gaaTil, underAf, useAdresse } from '../../ui/adresse';
import { Ramme } from '../../ui/Ramme';
import { Tandhjul } from '../../ui/Tandhjul';
import { parseCards, type Rank } from '../model/cards';
import { iUniverset, Univers } from '../univers/ui/Univers';
import { NoedEksport } from '../../ui/NoedEksport';

type Tab = 'training' | 'practice' | 'analysis';

interface FarvebehandlingScreenProps {
  /** Træningen begynder i dagens session (forsidens "Start dagens session i Farvebehandling", SPEC-forside-spor.md). */
  start?: boolean;
  /** Analyse alene som selvstændigt modul (#analyse, SPEC-analyse-modul.md): eget navn og ingen faner. */
  analysisOnly?: boolean;
}

type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void };

/** Browserens lagring; er den spærret (fx privat vindue), bruges en midlertidig i hukommelsen. */
function browserStorage(): Storage {
  try {
    const storage = window.localStorage;
    storage.getItem(FB_STORAGE_KEY);
    return storage;
  } catch {
    const memory = new Map<string, string>();
    return { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => void memory.set(k, v) };
  }
}

/** Banken ligger i én fil pr. side, så hver fil er lille nok til, at appen kan gemme den offline. */
const pageFiles = import.meta.glob<string>('../content/app/side-*.json', { query: '?raw', import: 'default' });

let loading: Promise<BankItem[]> | null = null;

/** Første gang brugeren gemmer noget, beder appen browseren om fast lagring (én gang pr. indlæsning). */
let persistenceRequested = false;

/** Henter banken én gang; mislykkes det, prøves der igen næste gang. */
function loadAppBank(): Promise<BankItem[]> {
  loading ??= Promise.all(Object.values(pageFiles).map((load) => load()))
    .then(loadBank)
    .catch((error: unknown) => {
      loading = null;
      throw error;
    });
  return loading;
}

/**
 * Farvebehandlingens skal: tilbage til forsiden og fanerne Træning, Selvvalgt og Analyse. Som modulet Analyse vises kun
 * Analyse, med samme bank og lagring som fanen.
 */
export default function FarvebehandlingScreen({ start = false, analysisOnly = false }: FarvebehandlingScreenProps) {
  const [valgtFane, setValgtFane] = useState<Tab>(analysisOnly ? 'analysis' : 'training');
  // Trænings underskærme har adresser (#farvebehandling/palads …); fanerne har ingen og lægger ingen post
  // (SPEC-navigation-og-layout.md, del 1). På en underskærm er fanen Træning.
  const adresse = useAdresse();
  const under = analysisOnly ? '' : underAf(adresse, 'farvebehandling');
  // Trænings session og underskærme vælger fanen Træning, så "← Træning", ✕ og browserens Tilbage viser den, også når
  // skærmen er åbnet fra en anden fane (fx et bogmærke eller browserens Frem).
  if (under !== '' && valgtFane !== 'training') setValgtFane('training');
  const tab: Tab = under !== '' ? 'training' : valgtFane;
  /** Skifter fane; fra en af Trænings underskærme først tilbage til sporets forside uden en ny post. */
  const setTab = useCallback(
    (next: Tab) => {
      if (under !== '') gaaTil('farvebehandling');
      setValgtFane(next);
    },
    [under],
  );
  // Kombinationen, som Analyse åbner med, når den vælges i klubaftenen.
  const [analysisStart, setAnalysisStart] = useState<string | null>(null);
  // Kortene, som Analyse åbner med fra De 10 hyppigste; de behøver ikke være i banken.
  const [analysisCards, setAnalysisCards] = useState<{ north: Rank[]; south: Rank[] } | null>(null);
  // Tekniken, som Selvvalgt åbner med, når den vælges i statistikken.
  const [practiceStart, setPracticeStart] = useState<string | null>(null);
  const [bank, setBank] = useState<BankItem[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  // Træningens session er i gang; så vises topbjælken og sidefoden ikke (SPEC-forside-spor.md).
  // Åbnes skærmen med start, er sessionen i gang fra begyndelsen, så topbjælken ikke blinker frem.
  const [inSession, setInSession] = useState(start);
  // Teknikkernes navn, huskeregel og billede på det aktuelle sprog.
  const techniques = techniquesFile.techniques.map((t) => (getLang() === 'en' ? { ...t, ...t.en } : t));
  const storage = useMemo(browserStorage, []);
  // Intet skrives, før brugeren gør noget; et kig i Analyse rører ikke lagringen.
  const [saved, setSaved] = useState<FbSaved>(() => loadFbSaved(storage));
  const [failed, setFailed] = useState(false);
  const update = useCallback(
    (next: FbSaved) => {
      setSaved(next);
      setFailed(!saveFbSaved(storage, next));
      if (!persistenceRequested) {
        persistenceRequested = true;
        void requestPersistence();
      }
    },
    [storage],
  );

  const openAnalysis = useCallback(
    (id: string) => {
      setAnalysisStart(id);
      setAnalysisCards(null);
      setTab('analysis');
      window.scrollTo(0, 0);
    },
    [setTab],
  );
  const openCards = useCallback(
    (farve: { nord: string; syd: string }) => {
      setAnalysisStart(null);
      setAnalysisCards({ north: parseCards(farve.nord), south: parseCards(farve.syd) });
      setTab('analysis');
      window.scrollTo(0, 0);
    },
    [setTab],
  );
  const openPractice = useCallback(
    (technique: string) => {
      setPracticeStart(technique);
      setTab('practice');
      window.scrollTo(0, 0);
    },
    [setTab],
  );

  useEffect(() => {
    let alive = true;
    loadAppBank().then(
      (loaded) => {
        if (!alive) return;
        setBank(loaded);
        setSaved((current) => ensureStations(current, loaded));
      },
      () => alive && setLoadFailed(true),
    );
    return () => {
      alive = false;
    };
  }, []);

  // Guide står til højre i titellinjen; Analysevindue sætter knappen derop.
  const [guideSlot, setGuideSlot] = useState<HTMLDivElement | null>(null);
  const slot = <div ref={setGuideSlot} className="fb-guide-slot" />;

  // De 10 hyppigste er et univers for sig: uden titellinjen og fanerne, og det venter ikke på banken.
  if (iUniverset(under)) {
    return (
      <Ramme className="fb-screen" fbFod>
        {failed && (
          <>
            <p role="alert" className="fb-note">
              {TEXT.saveFailed}
            </p>
            <NoedEksport aktuel={{ farvebehandling: saved }} />
          </>
        )}
        <Univers under={under} saved={saved} update={update} onAnalyse={openCards} />
      </Ramme>
    );
  }

  const frame = !(tab === 'training' && inSession);
  return (
    <Ramme vis={frame} className="fb-screen" fbFod>
      <header className="fb-header">
        {analysisOnly ? (
          <div className="with-info fb-title">
            <h1>{TEXT.analysisModule}</h1>
            {slot}
          </div>
        ) : (
          <>
            {/* Titlens ⓘ står i titellinjen, ikke efter fanerne, med de tre faner som emner. På Trænings forside har den også
                menuens fire knapper (../SPEC-navigation-og-layout.md, del 4). I Analyse er Guide hjælpen til skærmen
                (SPEC-design-som-forsiden.md, Del 3). */}
            <div className={tab !== 'analysis' && under === '' ? 'med-tandhjul' : undefined}>
              <div className="with-info fb-title">
                <h1>{TEXT.title}</h1>
                {tab !== 'analysis' && (
                  <Info topic={TEXT.title}>
                    <InfoList
                      topics={[
                        { id: 'traening', title: TEXT.tabs.training, text: TEXT.help.tabs.training },
                        { id: 'selvvalgt', title: TEXT.tabs.practice, text: TEXT.help.tabs.practice },
                        { id: 'analyse', title: TEXT.tabs.analysis, text: TEXT.help.tabs.analysis },
                        ...(tab === 'training' && under === ''
                          ? [
                              { id: 'palads', title: TEXT.palace, text: TEXT.help.palace },
                              { id: 'klubaften', title: TEXT.club, text: TEXT.help.club },
                              { id: 'statistik', title: TEXT.stats, text: TEXT.help.stats },
                            ]
                          : []),
                      ]}
                    />
                  </Info>
                )}
                {tab === 'analysis' && slot}
              </div>
              {tab !== 'analysis' && under === '' && <Tandhjul onClick={() => aabn('farvebehandling/indstillinger')} />}
            </div>
            <nav className="fb-tabs" aria-label={TEXT.title}>
              {(['training', 'practice', 'analysis'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`fb-tab${tab === t ? ' fb-tab-current' : ''}`}
                  aria-current={tab === t ? 'page' : undefined}
                  onClick={() => {
                    setTab(t);
                    setAnalysisStart(null);
                    setAnalysisCards(null);
                    setPracticeStart(null);
                  }}
                >
                  {TEXT.tabs[t]}
                </button>
              ))}
            </nav>
          </>
        )}
      </header>
      {failed && (
        <>
          <p role="alert" className="fb-note">
            {TEXT.saveFailed}
          </p>
          <NoedEksport aktuel={{ farvebehandling: saved }} />
        </>
      )}
      {!bank ? (
        <p role="status" className="fb-note">
          {loadFailed ? TEXT.loadFailed : TEXT.loading}
        </p>
      ) : (
        <>
          {tab === 'training' && (
            <Træning bank={bank} saved={saved} update={update} techniques={techniques} onOpenAnalysis={openAnalysis} onOpenPractice={openPractice} onSession={setInSession} startSession={start} />
          )}
          {tab === 'practice' && (
            <Selvvalgt bank={bank} saved={saved} update={update} techniques={techniques} startTechnique={practiceStart ?? undefined} />
          )}
          {tab === 'analysis' && <Analysevindue bank={bank} start={analysisStart ?? undefined} cards={analysisCards ?? undefined} saved={saved} update={update} guideSlot={guideSlot} />}
        </>
      )}
    </Ramme>
  );
}
