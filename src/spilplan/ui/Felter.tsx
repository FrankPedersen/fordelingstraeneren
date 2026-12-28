import { tx } from '../../i18n';

interface FelterProps {
  antal: number;
  /** Feltets navn til skærmlæseren, fx "Stilling 3". */
  navn(i: number): string;
  /** Teknikkens navn, når feltet er løst; ellers undefined. */
  loest(i: number): string | undefined;
  data(i: number): Record<`data-${string}`, string>;
  onAabn(i: number): void;
  /** Få felter: tre pr. række i stedet for fem. */
  faa?: boolean;
}

/** Nummererede felter i et gitter på Spilplans forside. Et løst felt har ✓ under tallet, og teknikken står i navnet. */
export function Felter({ antal, navn, loest, data, onAabn, faa }: FelterProps) {
  return (
    <ol className={faa ? 'sp-felter sp-felter-faa' : 'sp-felter'}>
      {Array.from({ length: antal }, (_, i) => {
        const teknik = loest(i);
        const tekst = teknik === undefined ? navn(i) : tx(`${navn(i)}, løst: ${teknik}`, `${navn(i)}, solved: ${teknik}`);
        return (
          <li key={i}>
            <button type="button" className="sp-talfelt" aria-label={tekst} title={tekst} data-loest={teknik !== undefined} {...data(i)} onClick={() => onAabn(i)}>
              <span>{i + 1}</span>
              {teknik !== undefined && <span className="sp-felt-ok">✓</span>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
