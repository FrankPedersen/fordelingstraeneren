import { createContext, Fragment, useContext, useEffect, useRef, useState, type FocusEvent, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { getLang, vaelgSprog, type Lang } from '../i18n';
import { foraelderAf, gaaTil, navnAf, useAdresse } from './adresse';
import DATA from './topbjaelke.json';
import './topbjaelke.css';
import { useLang } from './useLang';

type Gruppe = 'traenere' | 'opslag';
type Sektion = keyof typeof DATA.sektioner;
type Punkt = { id: string; navn: { da: string; en: string }; under?: { da: string; en: string }; href: string };

/** Sprogknappens handling. App skriver også `settings.language`; en skærm uden App skriver kun `lang`. */
export const SprogSkift = createContext<(lang: Lang) => void>(vaelgSprog);

/** Linkene til appens forside åbnes i appen uden en ny post i historikken. */
const FORSIDEN = DATA.sektioner.traenere.href;

/** Sektionen efter skærmen: sporets navn, og Trænere på appens forside og dens underskærme. */
function sektionAf(adresse: string): Sektion {
  const foerste = adresse.split('/')[0];
  return foerste in DATA.sektioner ? (foerste as Sektion) : 'traenere';
}

/** Som tekstlinket "← <forælder>": til skærmen uden en ny post (`gaaTil`); med en ændringstast er det et link. */
function iAppen(adresse: string, foer?: () => void) {
  return (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    foer?.();
    gaaTil(adresse);
  };
}

function Brand() {
  return (
    <a className="tb-brand" href="/" aria-label="7NT Kontraktbridge">
      <span className="tb-logo" aria-hidden="true">
        7NT
      </span>{' '}
      <span className="tb-navn">Kontraktbridge</span>
    </a>
  );
}

/**
 * Flaget på sprogknappen viser det sprog, der skiftes til: et delt amerikansk og britisk flag ved English og Dannebrog
 * ved Dansk. Samme tegning som i Forsides assets/topbjaelke.js.
 */
function Flag({ id, dansk }: { id: string; dansk: boolean }) {
  return (
    <svg className="tb-flag" viewBox="0 0 60 40" width="24" height="16" aria-hidden="true" focusable="false">
      {dansk ? (
        <>
          <rect width="60" height="40" fill="#C8102E"/><path d="M22 0V40M0 20H60" stroke="#fff" strokeWidth="7"/>
        </>
      ) : (
        <>
          <rect width="60" height="40" fill="#fff"/><path fill="#B22234" d="M0 0.00h60v3.08H0zM0 6.15h60v3.08H0zM0 12.31h60v3.08H0zM0 18.46h60v3.08H0zM0 24.62h60v3.08H0zM0 30.77h60v3.08H0zM0 36.92h60v3.08H0z"/><rect width="30" height="21.54" fill="#3C3B6E"/><path stroke="#fff" strokeWidth="2.6" strokeLinecap="round" d="M3 3h0M9 3h0M15 3h0M21 3h0M27 3h0M6 8.2h0M12 8.2h0M18 8.2h0M24 8.2h0M30 8.2h0M3 13.4h0M9 13.4h0M15 13.4h0M21 13.4h0M27 13.4h0M6 18.6h0M12 18.6h0M18 18.6h0M24 18.6h0M30 18.6h0"/>
          <clipPath id={`${id}-uk`}>
            <path d="M60 0V40H0z" />
          </clipPath>
          <g clipPath={`url(#${id}-uk)`}>
            <rect width="60" height="40" fill="#012169"/><path d="M0 0L60 40M60 0L0 40" stroke="#fff" strokeWidth="8"/><path d="M0 0L60 40M60 0L0 40" stroke="#C8102E" strokeWidth="3"/><path d="M30 0V40M0 20H60" stroke="#fff" strokeWidth="13"/><path d="M30 0V40M0 20H60" stroke="#C8102E" strokeWidth="8"/>
          </g>
          <path d="M60 0L0 40" stroke="#fff" strokeWidth="2" />
        </>
      )}
    </svg>
  );
}

/**
 * Den fælles topbjælke på www.kontraktbridge.dk (../SPEC-navigation-og-layout.md, del 2c): samme markup, klasser og
 * opførsel som Forsides assets/topbjaelke.js. Stilen og listerne er kopier af Forsides (`topbjaelke.css` og
 * `topbjaelke.json`) og rettes kun dér. Brødkrummen følger skærmens adresse: logoet, nærmeste forælder som link (til
 * forælderen i adressetabellen, uden en ny post i historikken) og den aktuelle side. Bjælken står ikke i en session.
 */
export function TopBar() {
  const adresse = useAdresse();
  const lang = useLang();
  const skiftSprog = useContext(SprogSkift);
  const [panel, setPanel] = useState<Gruppe | null>(null);
  const [menu, setMenu] = useState(false);
  const rod = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const knap = (g: Gruppe) => rod.current?.querySelector<HTMLButtonElement>(`[aria-controls="tb-panel-${g}"]`);

  const noegle = sektionAf(adresse);
  const sektion = DATA.sektioner[noegle];
  // En underskærm: alt andet end appens forside, et spors forside og Analyse.
  const under = adresse !== '' && adresse !== noegle;
  // Brødkrummen: nærmeste forælder som link (forsiden har ingen) og den aktuelle side.
  const foraelder = foraelderAf(adresse);
  const t = (o: { da: string; en: string }) => o[getLang()];

  const lukPanel = (fokus: boolean) => {
    if (fokus && panel) knap(panel)?.focus();
    setPanel(null);
  };
  const lukMenu = () => {
    setMenu(false);
    burger.current?.focus();
  };

  // Et klik uden for lukker panelet; rammer klikket intet, der selv kan få fokus, går fokus tilbage til knappen.
  useEffect(() => {
    if (!panel) return;
    const klik = (e: globalThis.MouseEvent) => {
      const maal = e.target as Element;
      if (knap(panel)?.contains(maal) || document.getElementById(`tb-panel-${panel}`)?.contains(maal)) return;
      lukPanel(!maal.closest?.('a, button, input, select, textarea, summary, [tabindex]'));
    };
    const tast = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      lukPanel(true);
    };
    document.addEventListener('click', klik);
    document.addEventListener('keydown', tast);
    return () => {
      document.removeEventListener('click', klik);
      document.removeEventListener('keydown', tast);
    };
  });

  // Menu-dialogen: fokus flytter til ✕ og bliver i dialogen, Esc og et tryk uden for lukker, og siden bagved står stille.
  useEffect(() => {
    if (!menu) return;
    document.documentElement.style.overflow = 'hidden';
    dialog.current?.querySelector<HTMLElement>('.tb-luk')?.focus();
    const tast = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        lukMenu();
        return;
      }
      if (e.key !== 'Tab' || !dialog.current) return;
      const alle = [...dialog.current.querySelectorAll<HTMLElement>('a, button')];
      const foerst = alle[0];
      const sidst = alle[alle.length - 1];
      if (!dialog.current.contains(document.activeElement)) {
        e.preventDefault();
        foerst.focus();
      } else if (e.shiftKey && document.activeElement === foerst) {
        e.preventDefault();
        sidst.focus();
      } else if (!e.shiftKey && document.activeElement === sidst) {
        e.preventDefault();
        foerst.focus();
      }
    };
    const klik = (e: globalThis.MouseEvent) => {
      if ((e.target as Element).classList.contains('tb-bag')) lukMenu();
    };
    document.addEventListener('keydown', tast);
    document.addEventListener('click', klik);
    return () => {
      document.documentElement.style.overflow = '';
      document.removeEventListener('click', klik);
      document.removeEventListener('keydown', tast);
    };
  }, [menu]);

  // Bliver vinduet bredt, er der ingen menu-dialog, og bliver det smalt, intet panel.
  useEffect(() => {
    const bred = window.matchMedia?.('(min-width: 1000px)');
    if (!bred?.addEventListener) return;
    const skift = (m: MediaQueryListEvent) => (m.matches ? setMenu(false) : setPanel(null));
    bred.addEventListener('change', skift);
    return () => bred.removeEventListener('change', skift);
  }, []);

  /** Et punkt; `valg` lukker panelet eller menu-dialogen. */
  const link = (p: Punkt, valg: (() => void) | undefined, klasse?: string) => (
    <a
      key={p.id}
      className={klasse}
      href={p.href}
      aria-current={p.id === sektion.punkt ? 'page' : undefined}
      onClick={p.href === FORSIDEN ? iAppen('', valg) : valg}
    >
      {t(p.navn)}
    </a>
  );
  const valgIPanel = () => lukPanel(true);
  // Et valg i menu-dialogen til en adresse med # lukker den (appen bliver stående), og det gør Oversigt også.
  const valgIMenu = (p: Punkt) => (p.href.includes('#') || p.href === FORSIDEN ? lukMenu : undefined);

  const liste = (punkter: Punkt[], klasse: string) => (
    <ul className={klasse}>
      {punkter.map((p) => (
        <li key={p.id}>{link(p, valgIPanel)}</li>
      ))}
    </ul>
  );
  const gruppe = (id: Gruppe, indhold: ReactNode) => (
    <div
      className="tb-gruppe"
      onBlur={(e: FocusEvent) => {
        if (panel === id && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setPanel(null);
      }}
    >
      <button
        className="tb-knap"
        type="button"
        aria-expanded={panel === id}
        aria-controls={`tb-panel-${id}`}
        aria-current={sektion.gruppe === id ? 'true' : undefined}
        onClick={() => setPanel(panel === id ? null : id)}
      >
        {t(DATA.grupper[id])}
        <span className="tb-pil" aria-hidden="true">
          ▾
        </span>
      </button>
      <div className={`tb-panel tb-panel-${id}`} id={`tb-panel-${id}`} hidden={panel !== id}>
        {indhold}
      </div>
    </div>
  );
  const sprogknap = (id: string) => (
    <button className="tb-lang" id={id} type="button" lang={lang === 'en' ? 'da' : 'en'} onClick={() => skiftSprog(lang === 'en' ? 'da' : 'en')}>
      <Flag id={id} dansk={lang === 'en'} />
      <span>{t(DATA.tekster.sprog)}</span>
    </button>
  );
  const menuGruppe = (id: Gruppe, klasse: string, indhold: ReactNode) => (
    <nav className={klasse} aria-labelledby={`tb-menu-${id}`}>
      <div className="tb-menu-titel" id={`tb-menu-${id}`}>
        {t(DATA.grupper[id])}
      </div>
      {indhold}
    </nav>
  );

  return (
    <div id="topbjaelke" data-sektion={noegle} data-under={under ? '' : undefined} data-sprog="" ref={rod}>
      <nav className="tb-bar" aria-label={t(DATA.tekster.hovedmenu)}>
        <nav className="tb-venstre" aria-label={t(DATA.tekster.braedkrumme)}>
          <ol className="tb-krumme">
            <li className="tb-led">
              <Brand />
            </li>
            {foraelder !== null && (
              <li className="tb-led tb-led-foraelder">
                <span className="tb-skille" aria-hidden="true">
                  /
                </span>
                <a className="tb-sektion" href={FORSIDEN + (foraelder ? `#${foraelder}` : '')} onClick={iAppen(foraelder)}>
                  {navnAf(foraelder)}
                </a>
              </li>
            )}
            <li className="tb-led tb-led-nu">
              <span className="tb-skille" aria-hidden="true">
                /
              </span>
              <span className="tb-sektion" aria-current="page">
                {navnAf(adresse)}
              </span>
            </li>
          </ol>
        </nav>
        <div className="tb-hoejre">
          {gruppe(
            'traenere',
            <>
              {DATA.omraader.map((o) => (
                <Fragment key={o.id}>
                  <div className="tb-omraade" id={`tb-omraade-${o.id}`}>
                    {t(o.navn)}
                  </div>
                  <ul className="tb-liste" aria-labelledby={`tb-omraade-${o.id}`}>
                    {DATA.traenere
                      .filter((p) => p.omraade === o.id)
                      .map((p) => (
                        <li key={p.id}>{link(p, valgIPanel)}</li>
                      ))}
                  </ul>
                </Fragment>
              ))}
              <div className="tb-panel-fod">{link(DATA.oversigt, valgIPanel, 'tb-oversigt')}</div>
            </>,
          )}
          {gruppe('opslag', liste(DATA.opslag, 'tb-liste tb-lille'))}
          {link(DATA.omMig, undefined, 'tb-om')}
          {sprogknap('langBtn')}
          <button
            className="tb-burger"
            type="button"
            ref={burger}
            aria-label={t(DATA.tekster.aabnMenu)}
            aria-expanded={menu}
            aria-controls="tb-menu"
            onClick={() => {
              setPanel(null);
              setMenu(true);
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f2f3f4" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </nav>
      {createPortal(
        <>
          <div className="tb-bag" hidden={!menu} />
          <div className="tb-menu" id="tb-menu" ref={dialog} hidden={!menu} role="dialog" aria-modal="true" aria-label={t(DATA.tekster.menu)}>
            <div className="tb-menu-top">
              <Brand />
              <div className="tb-menu-knapper">
                {sprogknap('langBtnMenu')}
                <button className="tb-luk" id="tb-luk" type="button" aria-label={t(DATA.tekster.lukMenu)} onClick={lukMenu}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1a1a1a" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>
            </div>
            {menuGruppe(
              'traenere',
              'tb-menu-gruppe',
              <>
                {DATA.omraader.map((o) => (
                  <Fragment key={o.id}>
                    <div className="tb-omraade">{t(o.navn)}</div>
                    {DATA.traenere.filter((p) => p.omraade === o.id).map((p) => link(p, valgIMenu(p)))}
                  </Fragment>
                ))}
                {link(DATA.oversigt, valgIMenu(DATA.oversigt), 'tb-oversigt')}
              </>,
            )}
            {menuGruppe('opslag', 'tb-menu-gruppe tb-lille', DATA.opslag.map((p) => link(p, valgIMenu(p))))}
            <div className="tb-menu-bund">{link(DATA.omMig, undefined, 'tb-menu-om')}</div>
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}
