import type { ReactNode } from 'react';
import { Info } from './Info';

export interface VaelgNiveauProps {
  /** Overskriften, "Vælg niveau"; også ⓘ-emnet. */
  title: string;
  /** Underteksten: "En session med fire opgaver af ét niveau." */
  text: string;
  /** Niveauerne i rækkefølge, med navn. */
  levels: readonly { level: number; label: string; name: string }[];
  /** Brugerens tilpassede niveau; får mærket `currentTag`. */
  current: number;
  currentTag: string;
  /** Kortets ene ⓘ (ⓘ-reglen). */
  help: ReactNode;
  onStart(level: number): void;
  className?: string;
}

/**
 * Kortet "Vælg niveau" (SPEC-vaelg-niveau.md): én knap pr. niveau. Brugt af trænerne med tilpassede niveauer, så
 * mønstret kun findes ét sted. Kortet ændrer intet selv; `onStart` starter en session med fire opgaver af niveauet.
 */
export function VaelgNiveau({ title, text, levels, current, currentTag, help, onStart, className = '' }: VaelgNiveauProps) {
  return (
    <section className={`card vaelg-niveau ${className}`.trim()} aria-labelledby="vaelg-niveau-titel">
      <div className="with-info">
        <h2 id="vaelg-niveau-titel">{title}</h2>
        <Info topic={title}>{help}</Info>
      </div>
      <p className="vaelg-niveau-note">{text}</p>
      <div className="vaelg-niveau-liste">
        {levels.map((l) => (
          <button key={l.level} type="button" className="btn wide vaelg-niveau-knap" data-level={l.level} onClick={() => onStart(l.level)}>
            <span>
              {l.label}
              {l.level === current && <span className="vaelg-niveau-mark"> · {currentTag}</span>}
            </span>
            <small>{l.name}</small>
          </button>
        ))}
      </div>
    </section>
  );
}
