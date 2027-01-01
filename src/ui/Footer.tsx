import { getLang, tx } from '../i18n';
import { useFold } from './fold';
import DATA from './topbjaelke.json';

// ©-linjens år: udgivelsesåret 2026 til og med i år, så linjen ikke skal rettes ved nytår.
const NU = new Date().getFullYear();
const AAR = NU > 2026 ? `2026–${NU}` : '2026';

/**
 * Sidefoden: ens på alle sider på www.kontraktbridge.dk (kilden er assets/footer.js i Forside); under 1000 px åbnes
 * grupperne med et tryk. Logo og "Om mig og kontakt", trænerne efter emne, Analyse og opslag og ©-linjen; Om mig og Kontakt står på
 * om-mig-siden. Den står nederst på appens skærme, ikke i en session og ikke i dialoger. Listerne er de fælles fra
 * `topbjaelke.json` (../SPEC-navigation-og-layout.md, del 2c) med de samme adresser som topbjælken: appens egne skærme
 * er `/fordelingstraeneren/#…`, som i den udgivne app kun skifter # og derfor også virker offline. Links ud af appen
 * åbnes i samme vindue og virker kun online.
 */
export function Footer() {
  const fod = useFold<HTMLElement>();
  const column = (id: string, heading: string, links: { id: string; navn: { da: string; en: string }; href: string }[]) => (
    <nav className="site-footer-col" aria-labelledby={id} key={id}>
      <details open>
        <summary>
          <h2 id={id}>{heading}</h2>
        </summary>
        <ul>
          {links.map((l) => (
            <li key={l.id}>
              <a href={l.href}>{l.navn[getLang()]}</a>
            </li>
          ))}
        </ul>
      </details>
    </nav>
  );
  return (
    <footer className="site-footer" ref={fod}>
      <div className="site-footer-top">
        {/* "Om mig og kontakt" brydes ikke: på en smal telefon står knappen på sin egen linje. */}
        <div className="site-footer-about">
          <a className="site-footer-name" href="https://www.kontraktbridge.dk/">
            <span className="kb-logo" aria-hidden="true">
              7NT
            </span>
            Kontraktbridge
          </a>
          <a className="site-footer-cta" href="/om-mig/">
            {tx('Om mig og kontakt', 'About me and contact')}
          </a>
        </div>
        <div className="site-footer-cols">
          {DATA.omraader.map((o) =>
            column(`site-footer-${o.id}`, o.navn[getLang()], DATA.traenere.filter((p) => p.omraade === o.id)),
          )}
          {column('site-footer-reference', DATA.grupper.opslag.fod[getLang()], DATA.opslag)}
        </div>
      </div>
      <p className="site-footer-legal">© {AAR} Frank Pedersen. {tx('Alle rettigheder forbeholdes', 'All rights reserved')}</p>
    </footer>
  );
}
