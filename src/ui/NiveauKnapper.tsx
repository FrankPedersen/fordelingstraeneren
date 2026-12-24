export interface NiveauKnapperProps {
  /** Teksten over knapperne: "Eller fire opgaver af et valgt niveau:". */
  text: string;
  /** Knappernes tilgængelige navn, fx "Niveau 3". */
  label(level: 1 | 2 | 3 | 4 | 5): string;
  /** Brugerens tilpassede niveau; markeret og med `currentTag` i navnet. */
  current: number;
  currentTag: string;
  onStart(level: 1 | 2 | 3 | 4 | 5): void;
}

/**
 * Vælg niveau (SPEC-vaelg-niveau.md): fem knapper på én linje i kortet I dag, lige under dagens session. Brugt af
 * trænerne med tilpassede niveauer. Niveauernes indhold står i sidetitlens ⓘ (`niveauListe`).
 */
export function NiveauKnapper({ text, label, current, currentTag, onStart }: NiveauKnapperProps) {
  return (
    <div className="niveauvalg" role="group" aria-label={text}>
      <p>{text}</p>
      <div className="niveauvalg-liste">
        {([1, 2, 3, 4, 5] as const).map((level) => (
          <button
            key={level}
            type="button"
            className="btn"
            data-level={level}
            aria-label={level === current ? `${label(level)} · ${currentTag}` : label(level)}
            aria-current={level === current || undefined}
            onClick={() => onStart(level)}
          >
            {level}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Niveauernes navne som én sætning til ⓘ: "1: …; 2: …; …". */
export function niveauListe(names: Readonly<Record<number, string>>): string {
  return `${([1, 2, 3, 4, 5] as const).map((level) => `${level}: ${names[level]}`).join('; ')}.`;
}
