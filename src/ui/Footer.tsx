import { getLang, tx } from '../i18n';
import DATA from './topbjaelke.json';

/**
 * Sidefoden (SPEC-sidefod.md): ens med forsidens kompakte sidefod på www.kontraktbridge.dk, efter målene under Afklaret
 * i SPEC-ny-forside.md. Logo og "Om mig og kontakt", trænerne efter emne, Opslag og analyse og ©-linjen; Om mig og Kontakt står på
 * om-mig-siden. Den står nederst på appens skærme, ikke i en session og ikke i dialoger. Listerne er de fælles fra
 * `topbjaelke.json` (../SPEC-navigation-og-layout.md, del 2c) med de samme adresser som topbjælken: appens egne skærme
 * er `/fordelingstraeneren/#…`, som i den udgivne app kun skifter # og derfor også virker offline. Links ud af appen
 * åbnes i samme vindue og virker kun online.
 */
export function Footer() {
  const column = (id: string, heading: string, links: { id: string; navn: { da: string; en: string }; href: string }[]) => (
    <nav className="site-footer-col" aria-labelledby={id} key={id}>
      <h2 id={id}>{heading}</h2>
      <ul>
        {links.map((l) => (
          <li key={l.id}>
            <a href={l.href}>{l.navn[getLang()]}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
  return (
    <footer className="site-footer">
      <div className="site-footer-top">
        {/* "Om mig og kontakt" brydes ikke: på en smal telefon står knappen på sin egen linje. */}
        <div className="site-footer-about" style={{ flexWrap: 'wrap' }}>
          <a className="site-footer-name" href="https://www.kontraktbridge.dk/">
            <span className="kb-logo" aria-hidden="true">
              7NT
            </span>
            Kontraktbridge
          </a>
          <p>{tx('Gratis bridgetræning i browseren. Lavet af Frank Pedersen.', 'Free bridge training in the browser. Made by Frank Pedersen.')}</p>
          <a className="site-footer-cta" href="/om-mig/" style={{ whiteSpace: 'nowrap' }}>
            {tx('Om mig og kontakt', 'About me and contact')} <span className="site-footer-arrow" aria-hidden="true">→</span>
          </a>
        </div>
        <div className="site-footer-cols">
          {DATA.omraader.map((o) =>
            column(`site-footer-${o.id}`, o.navn[getLang()], DATA.traenere.filter((p) => p.omraade === o.id)),
          )}
          {column('site-footer-reference', DATA.grupper.opslag.fod[getLang()], DATA.opslag)}
        </div>
      </div>
      <p className="site-footer-legal">
        © 2026 Frank Pedersen
        <span className="site-footer-legal-extra"> · {tx('Gratis bridgetræning i browseren', 'Free bridge training in the browser')}</span>
      </p>
    </footer>
  );
}
