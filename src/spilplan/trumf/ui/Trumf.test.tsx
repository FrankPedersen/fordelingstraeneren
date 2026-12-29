// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { solveBoard } from '../../dds/dds';
import { ddsNode } from '../../dds/node';
import type { Loeser } from '../../spil/spil';
import { defaultSpSaved, readSpSaved, type SpSaved } from '../../storage';
import { SPIL } from '../trumf';
import { TT } from './tekster';
import { Trumf, TrumfKort } from './Trumf';

afterEach(cleanup);

const loeser: Loeser = async (sp) => solveBoard(await ddsNode(), sp);

function brug(saved: SpSaved, start = 0) {
  const update = vi.fn();
  const view = render(<Trumf saved={saved} update={update} start={start} onTilbage={() => undefined} loeser={loeser} />);
  return { update, ...view };
}
const svarknap = (s: string) => document.querySelector<HTMLButtonElement>(`[data-svar="${s}"]`)!;

describe('Træk trumf eller vent?: skærmen', () => {
  it('kortet viser fremgang og åbner det første uløste spil', () => {
    const aabn = vi.fn();
    render(<TrumfKort saved={{ ...defaultSpSaved(), trumf: [SPIL[0].id] }} onAabn={aabn} />);
    expect(screen.getByText('1 af 24 løst')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fortsæt med spil 2' }));
    expect(aabn).toHaveBeenCalledWith(1);
  });

  it('viser udspillet og skjuler modpartens kort', () => {
    const { container } = brug(defaultSpSaved());
    expect(container.querySelector('.sp-k-midte')!.textContent).toBe('4♠Udspil ♣K');
    expect(container.querySelector('.sp-vest')!.textContent).toContain('13 kort');
    expect(container.querySelector('.sp-oest')!.textContent).toContain('13 kort');
  });

  it('det rigtige svar giver 10 XP og gemmes', () => {
    const p = SPIL[0];
    const { update } = brug(defaultSpSaved());
    fireEvent.click(svarknap(p.svar));
    expect(screen.getByText('✓ Rigtigt · +10 XP')).toBeTruthy();
    const next = update.mock.calls[0][0] as SpSaved;
    expect(next.xp).toBe(10);
    expect(next.trumf).toEqual([p.id]);
  });

  it('et forkert svar giver intet og kan prøves igen', () => {
    const p = SPIL[0];
    const { update } = brug(defaultSpSaved());
    fireEvent.click(svarknap(p.fristelse));
    expect(screen.getByText(TT.forkert(TT.svar(p.svar)))).toBeTruthy();
    expect(update).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Prøv igen' }));
    expect(svarknap(p.svar)).toBeTruthy();
  });

  it('spillet kan spilles selv: bordet spiller først efter udspillet', async () => {
    const p = SPIL[0];
    const { container } = brug(defaultSpSaved());
    fireEvent.click(svarknap(p.svar));
    fireEvent.click(screen.getByRole('button', { name: 'Spil spillet selv' }));
    expect(screen.getByText('Nord skal spille et kort')).toBeTruthy();
    const kort = container.querySelector<HTMLButtonElement>('.sp-nord button:not([disabled])')!;
    fireEvent.click(kort);
    await waitFor(() => expect(screen.getByText('Syd skal spille et kort')).toBeTruthy(), { timeout: 20000 });
  }, 30000);

  it('trumfkontrol viser, at Vest fortsætter i farven, også ved modeksemplet', () => {
    for (const [id, linje] of [['t01', 'Vest fortsætter med ♦ i andet og tredje stik.'], ['t04', 'Vest fortsætter med ♥ i andet og tredje stik.']]) {
      const { container, unmount } = brug(defaultSpSaved(), SPIL.findIndex((p) => p.id === id));
      expect(container.querySelector('.sp-sektion')!.textContent).toContain(linje);
      unmount();
    }
  });

  it('løste spil overlever en indlæsning', () => {
    const { saved, problems } = readSpSaved({ ...defaultSpSaved(), trumf: ['v01', 'x', 'r03', 't04'] });
    expect(saved.trumf).toEqual(['v01', 'r03', 't04']);
    expect(problems.length).toBeGreaterThan(0);
  });
});
