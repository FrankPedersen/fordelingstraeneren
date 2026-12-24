/**
 * Det valgte kort flyver fra hånden til sin plads på det grønne felt (docs/DESIGN.md, "Bevægelse"). Kun pynt: kopien
 * ligger oven på siden, kan ikke trykkes og fjernes igen, så spillet venter aldrig på den.
 */
export const FLYVETID_MS = 350;

export function flyvKort(fra: HTMLElement, tekst: string, plads: 'N' | 'S'): void {
  if (!window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) return;
  const til = fra.closest('.sp-bord')?.querySelector(plads === 'N' ? '.sp-k-n' : '.sp-k-s');
  if (!til) return;
  const a = fra.getBoundingClientRect();
  const b = til.getBoundingClientRect();
  const kort = document.createElement('span');
  if (typeof kort.animate !== 'function') return;
  kort.className = /^[♥♦]/.test(tekst) ? 'kb-flyver kb-roed' : 'kb-flyver';
  kort.setAttribute('aria-hidden', 'true');
  kort.textContent = tekst;
  document.body.append(kort);
  const midt = (r: DOMRect) => [r.left + r.width / 2 - kort.offsetWidth / 2, r.top + r.height / 2 - kort.offsetHeight / 2];
  const [x0, y0] = midt(a);
  const [x1, y1] = midt(b);
  const slut = () => kort.remove();
  const bevaegelse = kort.animate(
    [{ transform: `translate(${x0}px, ${y0}px) scale(1.3)` }, { transform: `translate(${x1}px, ${y1}px) scale(1)` }],
    { duration: FLYVETID_MS, easing: 'ease-in-out', fill: 'forwards' },
  );
  bevaegelse.onfinish = slut;
  bevaegelse.oncancel = slut;
}
