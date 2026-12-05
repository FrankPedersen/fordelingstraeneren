import { lazy, Suspense, useEffect, useState } from 'react';
import { dayOf } from '../engine/dates';
import { setLang, type Lang } from '../i18n';
import { aabn, aktuelAdresse, erSession, erstat, foraelderAf, forladSession, gaaTil, useAdresse } from '../ui/adresse';
import { useLang } from '../ui/useLang';
import { ensureItems } from './progression';
import { AlbumScreen } from './screens/AlbumScreen';
import { CurvesScreen } from './screens/CurvesScreen';
import { DistributionScreen } from './screens/DistributionScreen';
import { GuideScreen } from './screens/GuideScreen';
import { HomeScreen } from './screens/HomeScreen';
import { KlubaftenScreen } from './screens/KlubaftenScreen';
import { PalaceScreen } from './screens/PalaceScreen';
import { SessionScreen } from './screens/SessionScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { useSaved } from './useSaved';

// Farvebehandling er et selvstændigt spor; det hentes først, når menupunktet bruges.
const FarvebehandlingScreen = lazy(() => import('../farvebehandling/ui/FarvebehandlingScreen'));
// Pointregnskab er også et selvstændigt spor (SPEC-pointregnskab.md).
const PointregnskabScreen = lazy(() => import('../pointregnskab/ui/PointregnskabScreen'));
// Håndevaluering er et selvstændigt spor i gruppen Vurdering (SPEC-haandevaluering.md); forsiden åbner det med onOpen.
const HaandevalueringScreen = lazy(() => import('../haandevaluering/ui/HaandevalueringScreen'));
// Modspil er et selvstændigt spor i gruppen Modspil (SPEC-modspil.md, trin 2); det hentes dovent som Pointregnskab.
const ModspilScreen = lazy(() => import('../modspil/ui/ModspilScreen'));
// Spilplan er et selvstændigt spor i gruppen Spilføring (SPEC-spilplan.md, trin 3); det hentes dovent som Modspil.
const SpilplanScreen = lazy(() => import('../spilplan/ui/SpilplanScreen'));

/** Sporene og modulet Analyse; et sporskærm viser selv sine underskærme (sporets indstillinger, session …). */
const TRACKS = ['fordeling', 'pointregnskab', 'farvebehandling', 'haandevaluering', 'modspil', 'spilplan', 'analyse'] as const;
type Track = (typeof TRACKS)[number];
const isTrack = (s: string): s is Track => (TRACKS as readonly string[]).includes(s);

/**
 * Adressen, når appen indlæses: en sessionsadresse åbner sporets forside, fordi en session ikke kan genoptages, og
 * adressen erstattes (SPEC-navigation-og-layout.md, del 1).
 */
function startAdresse(): string {
  const adresse = aktuelAdresse();
  if (erSession(adresse)) erstat(foraelderAf(adresse)!);
  return aktuelAdresse();
}

interface AppProps {
  /** En ny version af appen er hentet og venter. */
  updateReady?: boolean;
  onUpdate?: () => void;
}

export default function App({ updateReady = false, onUpdate }: AppProps) {
  const [saved, setSaved] = useSaved();
  // Sproget fra lagringen sættes, før noget tegnes; skifter det, tegnes hele appen igen.
  useState(() => setLang(saved.settings.language ?? 'da'));
  useLang();
  // Adressen bestemmer skærmen (SPEC-navigation-og-layout.md, del 1): browserens Tilbage, links og appen selv.
  useState(startAdresse);
  const adresse = useAdresse();
  const forste = adresse.split('/')[0];
  // Sporet, hvis session skal starte, når det åbnes (forsidens "Start dagens session i …").
  const [autoStart, setAutoStart] = useState<Track | null>(null);
  // Fordelings session er i gang. Forlader browserens Tilbage sessionens adresse, står sessionen med sin bekræftelse.
  const [session, setSession] = useState(false);

  useEffect(() => {
    // Ingen returværdi: scrollTo giver et promise i nyere browsere, og React ville kalde det som oprydning.
    window.scrollTo(0, 0);
  }, [adresse]);

  // En ny adresse uden for sporet, der skulle starte, glemmer starten (fx browserens Tilbage til forsiden).
  useEffect(() => {
    if (autoStart && forste !== autoStart) setAutoStart(null);
  }, [autoStart, forste]);

  // En sessionsadresse uden en session i gang (fx browserens Frem efter Afbryd) viser Fordeling i stedet.
  useEffect(() => {
    if (adresse === 'fordeling/session' && !session) erstat('fordeling');
  }, [adresse, session]);

  /** Åbner et spor; med start også dets session, så Tilbage og Afslut fører til sporets forside. */
  function openTrack(track: Track, start = false) {
    setAutoStart(start ? track : null);
    aabn(track);
    if (start && track !== 'analyse') aabn(`${track}/session`);
  }

  function changeLanguage(language: Lang) {
    setSaved({ ...saved, settings: { ...saved.settings, language } });
    setLang(language);
  }

  function startSession() {
    // Mønstre fra før en ny færdighed kom til, får deres manglende emner.
    const ensured = ensureItems(saved, dayOf(Date.now(), saved.settings.dayStartsAtHour));
    if (ensured !== saved) setSaved(ensured);
    setSession(true);
    // Sessionen ender på Fordeling, også når den startes fra Trænere, så Fordeling lægges først som i de andre spor.
    if (aktuelAdresse() !== 'fordeling') aabn('fordeling');
    aabn('fordeling/session');
  }

  /** Sessionen slutter (Afbryd eller Luk) på Fordeling, medmindre browserens Tilbage allerede har vist den. */
  function endSession() {
    setSession(false);
    forladSession('fordeling');
  }

  // Fordelings session står, til den er afsluttet, også når browserens Tilbage har forladt dens adresse: så beder den om
  // bekræftelsen som Afbryd sessionen, og fortryder brugeren, lægges posten tilbage.
  if (session) {
    return (
      <SessionScreen
        saved={saved}
        onSave={setSaved}
        onExit={endSession}
        tilbage={adresse !== 'fordeling/session'}
        onFortsaet={() => aabn('fordeling/session')}
      />
    );
  }

  const tilForsiden = () => gaaTil('');
  const screen = adresse === 'fordeling/session' ? 'fordeling' : adresse;
  switch (screen) {
    case 'fordeling/huskepalads':
      return <PalaceScreen saved={saved} onSave={setSaved} />;
    case 'fordeling/album':
      return <AlbumScreen saved={saved} onSave={setSaved} />;
    case 'fordeling/klubaften':
      return <KlubaftenScreen til="fordeling" />;
    case 'klubaften':
      return <KlubaftenScreen til="" />;
    case 'fordeling/kurver':
      return <CurvesScreen saved={saved} />;
    case 'indstillinger':
      return <SettingsScreen saved={saved} onSave={setSaved} />;
    case 'vejledning':
      return <GuideScreen />;
    case 'fordeling':
      return (
        <DistributionScreen
          saved={saved}
          onStart={startSession}
          onPalace={() => aabn('fordeling/huskepalads')}
          onAlbum={() => aabn('fordeling/album')}
          onClub={() => aabn('fordeling/klubaften')}
          onCurves={() => aabn('fordeling/kurver')}
          onBack={tilForsiden}
        />
      );
  }
  switch (forste) {
    case 'farvebehandling':
      return (
        <Suspense fallback={<main className="screen" aria-busy="true" />}>
          <FarvebehandlingScreen onBack={tilForsiden} start={autoStart === 'farvebehandling'} />
        </Suspense>
      );
    case 'analyse':
      // Analyse som selvstændigt modul: samme skærm og data som fanen, uden fanerne Træning og Selvvalgt.
      return (
        <Suspense fallback={<main className="screen" aria-busy="true" />}>
          <FarvebehandlingScreen onBack={tilForsiden} analysisOnly />
        </Suspense>
      );
    case 'pointregnskab':
      return (
        <Suspense fallback={<main className="screen" aria-busy="true" />}>
          <PointregnskabScreen onBack={tilForsiden} start={autoStart === 'pointregnskab'} />
        </Suspense>
      );
    case 'haandevaluering':
      return (
        <Suspense fallback={<main className="screen" aria-busy="true" />}>
          <HaandevalueringScreen onBack={tilForsiden} start={autoStart === 'haandevaluering'} />
        </Suspense>
      );
    case 'modspil':
      return (
        <Suspense fallback={<main className="screen" aria-busy="true" />}>
          <ModspilScreen onBack={tilForsiden} start={autoStart === 'modspil'} />
        </Suspense>
      );
    case 'spilplan':
      return (
        <Suspense fallback={<main className="screen" aria-busy="true" />}>
          <SpilplanScreen onBack={tilForsiden} start={autoStart === 'spilplan'} />
        </Suspense>
      );
    default:
      return (
        <HomeScreen
          saved={saved}
          updateReady={updateReady}
          onUpdate={onUpdate}
          onStart={startSession}
          onClub={() => aabn('klubaften')}
          onSettings={() => aabn('indstillinger')}
          onLanguage={changeLanguage}
          onGuide={() => aabn('vejledning')}
          onOpen={(target) => {
            if (isTrack(target)) openTrack(target);
          }}
          onStartTrack={(target) => {
            if (isTrack(target)) openTrack(target, true);
          }}
        />
      );
  }
}
