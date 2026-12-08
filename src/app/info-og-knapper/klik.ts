import { fireEvent, screen, within } from '@testing-library/react';

/**
 * Knappen med navnet, eller (når der ingen knap er) sporkortet med navnet i main. Sporkortene på Trænere er links i hele
 * deres flade fra del 4 af ../SPEC-navigation-og-layout.md; sidefoden har links med samme navne, så der ledes kun i main.
 */
export function knapEllerSporkort(name: string | RegExp): HTMLElement {
  return screen.queryByRole('button', { name }) ?? within(document.querySelector('main')!).getByRole('link', { name });
}

/** Teksten i emnet med overskriften i en åben samlet ⓘ (`InfoList`), eller null, når emnet ikke står dér. */
export function emneTekst(rod: Element, titel: string): string | null {
  const emne = [...rod.querySelectorAll('.info-item')].find((e) => e.querySelector('strong')?.textContent === titel);
  return emne?.querySelector('span')?.textContent ?? null;
}

/**
 * Emnerne i skærmens ⓘ: hver ⓘ's emne (navnet uden "Hjælp: " eller "Help: ") og overskrifterne i de samlede ⓘ, som
 * fra del 4 af ../SPEC-navigation-og-layout.md har de forklaringer, der før havde deres egen ⓘ. Alle ⓘ åbnes.
 */
export function hjaelpeemnerPaaSkaermen(): Set<string> {
  const emner = new Set<string>();
  for (const b of screen.queryAllByRole('button', { name: /^(Hjælp|Help): / })) {
    emner.add((b.getAttribute('aria-label') ?? '').replace(/^(Hjælp|Help): /, ''));
    if (b.getAttribute('aria-expanded') !== 'true') fireEvent.click(b);
    const boks = document.getElementById(b.getAttribute('aria-controls') ?? '');
    for (const t of boks?.querySelectorAll('.info-item > strong') ?? []) emner.add(t.textContent ?? '');
  }
  return emner;
}
