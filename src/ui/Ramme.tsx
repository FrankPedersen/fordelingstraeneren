import type { ReactNode } from 'react';
import { Footer } from './Footer';
import { OpdateringsBesked } from './Opdatering';
import { TopBar } from './TopBar';

/**
 * Skabelonerne fra 1000 px (../SPEC-navigation-og-layout.md, Layout fra 1000 px):
 *
 * - **bred** (sporenes forsider): rammen er som på appens forside (`--sg-side-bred` med 24 px sidemargen, 1152 px ved
 *   1280 px), så kortenes yderkanter flugter med sidefoden. Indholdet står i et grid (`SPALTER`) med
 *   `minmax(0, 1fr) minmax(0, 1.4fr)` og 24 px mellemrum. Et element står over begge spalter, medmindre det har en af
 *   klasserne i `SPALTE`.
 * - **smal** (Indstillinger og "Hvilken model?"): én spalte på højst 70ch, centreret, og kortene stables med 16 px
 *   mellemrum som i `.screen`.
 *
 * Under 1000 px er skabelonerne og klasserne uden virkning, og alt er én spalte på 480 px som før. Al stilen står i
 * `styles.css` under "Rammen og de to skabeloner".
 */
export type Skabelon = 'bred' | 'smal';

/**
 * Gridet med de to spalter i den brede skabelon: main selv eller, i Spilplan, forsidens egen beholder (`.sp-forside`),
 * fordi den har sit eget mellemrum under 1000 px.
 */
export const SPALTER = 'spalter';

/**
 * Klasserne til elementerne i gridet. HTML'en flyttes ikke: elementerne placeres med klasser og grid, så skærmlæseren
 * og tab-rækkefølgen er som under 1000 px.
 */
export const SPALTE = {
  /** Venstre spalte, én række: talfelterne, I dag, påmindelsen om eksport og Indstillinger. */
  venstre: 'spalte-venstre',
  /** Højre spalte, i samme række som venstre spaltes element ved siden af (Fordeling). */
  hoejre: 'spalte-hoejre',
  /** Højre spalte for sig: elementet spænder over alle venstre spaltes rækker og følger ikke deres højde. */
  hoejreHele: 'spalte-hoejre spalte-hele',
  /** Flere elementer, der står efter hinanden i HTML'en og i samme spalte, som ét element med 16 px imellem. */
  gruppe: 'spalte-gruppe',
} as const;

interface RammeProps {
  /** Topbjælken (med beskeden om en ny version) og sidefoden. I en session er rammen usynlig, og main står alene som før. */
  vis?: boolean;
  /** Klasserne på main. */
  className: string;
  skabelon?: Skabelon;
  /** Farvebehandling og Analyse: under 1000 px står sidefoden i skærmens bredde (højst `--analysis-width`) som før. */
  fbFod?: boolean;
  /** Skærmen hentes endnu (`aria-busy`). */
  travl?: boolean;
  children?: ReactNode;
}

/**
 * Rammen (../SPEC-navigation-og-layout.md, del 3): topbjælken, main og sidefoden i en flex-kolonne, der er mindst lige
 * så høj som vinduet, så sidefoden står nederst på en kort side. Sidefoden står i samme bredde på alle skærme med
 * ramme: under 1000 px i kolonnen på 480 px som før og fra 1000 px som på appens forside.
 *
 * main står altid som rammens andet barn, også når topbjælken og sidefoden ikke vises (i en session), så React beholder
 * skærmens tilstand, når en session starter eller slutter.
 */
export function Ramme({ vis = true, className, skabelon, fbFod = false, travl = false, children }: RammeProps) {
  const klasse = skabelon ? `${className} skabelon-${skabelon}` : className;
  return (
    <div className={vis ? 'ramme' : 'ramme-skjult'}>
      {vis && (
        <>
          <TopBar />
          <OpdateringsBesked />
        </>
      )}
      <main className={klasse} aria-busy={travl || undefined}>
        {children}
      </main>
      {vis && (
        <div className={fbFod ? 'ramme-fod ramme-fod-fb' : 'ramme-fod'}>
          <Footer />
        </div>
      )}
    </div>
  );
}
