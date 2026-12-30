import { Fragment, useEffect, useState } from 'react';
import { dovent } from './dovent';
import { dayOf } from '../engine/dates';
import { setLang, startSprog, vaelgSprog, type Lang } from '../i18n';
import { aabn, aktuelAdresse, erSession, erstat, foraelderAf, forladSession, useAdresse } from '../ui/adresse';
import { Opdatering } from '../ui/Opdatering';
import { Ramme } from '../ui/Ramme';
import { SprogSkift } from '../ui/TopBar';
import { useLang } from '../ui/useLang';
import { ensureItems } from './progression';
import { AlbumScreen } from './screens/AlbumScreen';
import { CurvesScreen } from './screens/CurvesScreen';
import { DataScreen } from './screens/DataScreen';
import type { Grade } from '../domain/patterns';
import { DistributionScreen } from './screens/DistributionScreen';
import { GuideScreen } from './screens/GuideScreen';
import { HomeScreen } from './screens/HomeScreen';
import { KlubaftenScreen } from './screens/KlubaftenScreen';
import { PalaceScreen } from './screens/PalaceScreen';
import { SessionScreen } from './screens/SessionScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { useSaved } from './useSaved';

// Farvebehandling er et selvstændigt spor; det hentes først, når menupunktet bruges.
const FarvebehandlingScreen = dovent(() => import('../farvebehandling/ui/FarvebehandlingScreen'));
// Pointregnskab er også et selvstændigt spor (SPEC-pointregnskab.md).
const PointregnskabScreen = dovent(() => import('../pointregnskab/ui/PointregnskabScreen'));
// Håndevaluering er et selvstændigt spor i gruppen Vurdering (SPEC-haandevaluering.md); forsiden åbner det med onOpen.
const HaandevalueringScreen = dovent(() => import('../haandevaluering/ui/HaandevalueringScreen'));
// Modspil er et selvstændigt spor i gruppen Modspil (SPEC-modspil.md, trin 2); det hentes dovent som Pointregnskab.
const ModspilScreen = dovent(() => import('../modspil/ui/ModspilScreen'));
// Spilplan er et selvstændigt spor i gruppen Spilføring (SPEC-spilplan.md, trin 3); det hentes dovent som Modspil.
const SpilplanScreen = dovent(() => import('../spilplan/ui/SpilplanScreen'));
// Dagens blanding (docs/specs/SPEC-dagens-blanding.md): stoppene i appen; henter selv de fire spors øvelser.
const BlandingScreen = dovent(() => import('../blanding/BlandingScreen'));

/** Sporene og modulet Analyse; et sporskærm viser selv sine underskærme (sporets indstillinger, session …). */
const TRACKS = ['fordeling', 'pointregnskab', 'farvebehandling', 'haandevaluering', 'modspil', 'spilplan', 'analyse'] as const;
type Track = (typeof TRACKS)[number];
const isTrack = (s: string): s is Track => (TRACKS as readonly string[]).includes(s);

/** Sider, der før kun havde data; de fører nu til Dine data. */
const FLYTTET_TIL_DINE_DATA = ['indstillinger', 'pointregnskab/indstillinger', 'spilplan/indstillinger', 'farvebehandling/data'];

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
  // Sproget (?lang=, lang eller lagringen) sættes, før noget tegnes; skifter det, tegnes hele appen igen.
  useState(() => setLang(startSprog(saved.settings.language)));
  const sprog = useLang();
  // Adressen bestemmer skærmen (SPEC-navigation-og-layout.md, del 1): browserens Tilbage, links og appen selv.
  useState(startAdresse);
  const adresse = useAdresse();
  const forste = adresse.split('/')[0];
  // Sporet, hvis session skal starte, når det åbnes (forsidens "Start dagens session i …").
  const [autoStart, setAutoStart] = useState<Track | null>(null);
  // Fordelings session er i gang. Forlader browserens Tilbage sessionens adresse, står sessionen med sin bekræftelse.
  const [session, setSession] = useState(false);
  // Vælg niveau: graden, hvis session er i gang (fire opgaver af ét niveau); ellers dagens session.
  const [sessionNr, setSessionNr] = useState(0);
  const [valgtGrad, setValgtGrad] = useState<Grade | undefined>(undefined);

  // Gamle adresser og bogmærker til de sider, der nu er samlet under Dine data.
  useEffect(() => {
    if (FLYTTET_TIL_DINE_DATA.includes(adresse)) erstat('dine-data');
  }, [adresse]);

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

  /** Sprogknappen i topbjælken: både `lang` og `settings.language` skrives. */
  function changeLanguage(language: Lang) {
    // Skærmen bygges forfra på det nye sprog, så en start af en session, der allerede er brugt, må ikke ske igen.
    setAutoStart(null);
    setSaved({ ...saved, settings: { ...saved.settings, language } });
    vaelgSprog(language);
  }

  function startSession(grade?: Grade) {
    setValgtGrad(grade);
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
    setValgtGrad(undefined);
    forladSession('fordeling');
  }

  // Skærmen bygges forfra ved et sprogskift (som en genindlæsning på resten af sitet), så intet bliver stående på det
  // gamle sprog.
  return (
    <SprogSkift value={changeLanguage}>
      <Opdatering value={updateReady ? () => onUpdate?.() : null}>
        <Fragment key={sprog}>{skaerm()}</Fragment>
      </Opdatering>
    </SprogSkift>
  );

  function skaerm() {
    // Fordelings session står, til den er afsluttet, også når browserens Tilbage har forladt dens adresse: så beder den om
    // bekræftelsen som Afbryd sessionen, og fortryder brugeren, lægges posten tilbage.
    if (session) {
      return (
        <SessionScreen
          saved={saved}
          onSave={setSaved}
          valgt={valgtGrad}
          onNyValgt={() => setSessionNr((n) => n + 1)}
          key={sessionNr}
          onExit={endSession}
          tilbage={adresse !== 'fordeling/session'}
          onFortsaet={() => aabn('fordeling/session')}
        />
      );
    }

    // Mens et spor hentes, står topbjælken og sidefoden allerede, så de ikke blinker væk; ikke på vej ind i en session.
    const venter =
      autoStart || erSession(adresse) ? (
        <main className="screen" aria-busy="true" />
      ) : (
        <Ramme className="screen" travl>
          <div style={{ minHeight: '100dvh' }} />
        </Ramme>
      );
    const screen = adresse === 'fordeling/session' ? 'fordeling' : adresse;
    switch (screen) {
      case 'fordeling/huskepalads':
        return <PalaceScreen saved={saved} onSave={setSaved} />;
      case 'fordeling/album':
        return <AlbumScreen saved={saved} onSave={setSaved} />;
      case 'fordeling/klubaften':
        return <KlubaftenScreen />;
      case 'klubaften':
        return <KlubaftenScreen />;
      case 'fordeling/kurver':
        return <CurvesScreen saved={saved} />;
      case 'dine-data':
        return <DataScreen saved={saved} onSave={setSaved} />;
      case 'fordeling/indstillinger':
        return <SettingsScreen saved={saved} onSave={setSaved} />;
      case 'vejledning':
        return <GuideScreen />;
      case 'fordeling':
        return (
          <DistributionScreen
            saved={saved}
            onStart={() => startSession()}
            onStartLevel={(grade) => startSession(grade)}
            onPalace={() => aabn('fordeling/huskepalads')}
            onAlbum={() => aabn('fordeling/album')}
            onClub={() => aabn('fordeling/klubaften')}
            onCurves={() => aabn('fordeling/kurver')}
            onSettings={() => aabn('fordeling/indstillinger')}
          />
        );
    }
    switch (forste) {
      case 'blanding':
        return <BlandingScreen venter={venter} />;
      case 'farvebehandling':
        return (
          <FarvebehandlingScreen key="farvebehandling" start={autoStart === 'farvebehandling'} venter={venter} />
        );
      case 'analyse':
        // Analyse som selvstændigt modul: samme skærm og data som fanen, uden fanerne Træning og Selvvalgt.
        return (
          <FarvebehandlingScreen key="analyse" analysisOnly venter={venter} />
        );
      case 'pointregnskab':
        return (
          <PointregnskabScreen start={autoStart === 'pointregnskab'} venter={venter} />
        );
      case 'haandevaluering':
        return (
          <HaandevalueringScreen start={autoStart === 'haandevaluering'} venter={venter} />
        );
      case 'modspil':
        return (
          <ModspilScreen start={autoStart === 'modspil'} venter={venter} />
        );
      case 'spilplan':
        return (
          <SpilplanScreen start={autoStart === 'spilplan'} venter={venter} />
        );
      default:
        return (
          <HomeScreen
            saved={saved}
            onStart={() => startSession()}
            onClub={() => aabn('klubaften')}
            onData={() => aabn('dine-data')}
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
}
