// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultSpSaved, readSpSaved, type SpSaved } from '../../storage';
import { solveBoard } from '../../dds/dds';
import { ddsNode } from '../../dds/node';
import type { Loeser } from '../../spil/spil';
import { STILLINGER } from '../teknikker';
import { TeknikKort, Teknikker } from './Teknikker';

afterEach(cleanup);

const loeser: Loeser = async (sp) => solveBoard(await ddsNode(), sp);

function brug(saved: SpSaved, start = 0) {
  const update = vi.fn();
  const view = render(<Teknikker saved={saved} update={update} start={start} onTilbage={() => undefined} loeser={loeser} />);
  return { update, ...view };
}

describe('Avancerede teknikker: skærmene', () => {
  it('kortet viser fremgang og åbner den næste uløste stilling', () => {
    const saved = { ...defaultSpSaved(), teknikker: ['t01', 't02', 't03'] };
    const aabn = vi.fn();
    render(<TeknikKort saved={saved} onAabn={aabn} />);
    expect(screen.getByText('3 af 22 løst')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fortsæt med stilling 4' }));
    expect(aabn).toHaveBeenCalledWith(3);
    expect(screen.getAllByRole('button').filter((b) => b.getAttribute('data-stilling'))).toHaveLength(22);
    // Teknikken står kun i navnet på et løst felt.
    expect(screen.getAllByRole('button', { name: /^Stilling \d+, løst: / })).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Stilling 4' })).toBeTruthy();
  });

  it('Syds hånd står på bordet som de andres, og kortene vælges under spørgsmålet', () => {
    const { container } = brug(defaultSpSaved());
    const syd = container.querySelector('.sp-bord .sp-syd')!;
    expect(syd.querySelector('button')).toBeNull();
    expect(syd.querySelectorAll('.sp-farvelinje')).toHaveLength(4);
    expect(screen.getByRole('group', { name: 'Syds kort' }).querySelectorAll('button')).toHaveLength(3);
    expect(container.textContent).toContain('Sans. Nord–Syd skal have alle 3 stik.');
  });

  it('et nøglekort giver 10 XP og gemmer stillingen som løst', async () => {
    const { update } = brug(defaultSpSaved());
    const p = STILLINGER[0];
    expect(screen.getByText('Syd er inde')).toBeTruthy();
    const noegle = p.noegle[0];
    const knap = screen.getAllByRole('button').find((b) => b.className.includes('sp-spilkort') && !b.hasAttribute('disabled') && b.getAttribute('aria-label')?.includes(noegle[1] === 'A' ? 'E' : noegle[1]));
    expect(knap).toBeTruthy();
    fireEvent.click(knap!);
    fireEvent.click(screen.getByRole('button', { name: 'Svar' }));
    await waitFor(() => expect(screen.getByText(/Rigtigt · \+10 XP/)).toBeTruthy(), { timeout: 20000 });
    expect(update).toHaveBeenCalledTimes(1);
    const next = update.mock.calls[0][0] as SpSaved;
    expect(next.xp).toBe(10);
    expect(next.teknikker).toEqual(['t01']);
    expect(screen.getByText('Simpel skvis')).toBeTruthy();
  }, 30000);

  it('et forkert kort giver ingen XP og kan prøves igen', async () => {
    const { update } = brug(defaultSpSaved());
    const knapper = screen.getAllByRole('button').filter((b) => b.className.includes('sp-spilkort') && !b.hasAttribute('disabled'));
    const forkert = knapper.find((b) => !b.getAttribute('aria-label')!.includes('E'));
    fireEvent.click(forkert!);
    fireEvent.click(screen.getByRole('button', { name: 'Svar' }));
    await waitFor(() => expect(screen.getByText(/Ikke nøglekortet/)).toBeTruthy(), { timeout: 20000 });
    expect(update).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Prøv igen' }));
    expect(screen.getByRole('button', { name: 'Svar' })).toBeTruthy();
  }, 30000);

  it('en løst stilling giver ikke XP igen', async () => {
    const { update } = brug({ ...defaultSpSaved(), xp: 10, teknikker: ['t01'] });
    const knap = screen.getAllByRole('button').find((b) => b.className.includes('sp-spilkort') && b.getAttribute('aria-label')!.includes('E'));
    fireEvent.click(knap!);
    fireEvent.click(screen.getByRole('button', { name: 'Svar' }));
    await waitFor(() => expect(screen.getByText(/✓ Rigtigt/)).toBeTruthy(), { timeout: 20000 });
    expect(screen.queryByText(/XP/)).toBeNull();
    expect(update).not.toHaveBeenCalled();
  }, 30000);

  it('stillingen kan spilles færdig', async () => {
    brug(defaultSpSaved());
    const knap = screen.getAllByRole('button').find((b) => b.className.includes('sp-spilkort') && b.getAttribute('aria-label')!.includes('E'));
    fireEvent.click(knap!);
    fireEvent.click(screen.getByRole('button', { name: 'Svar' }));
    const spil = await screen.findByRole('button', { name: 'Spil stillingen færdig' }, { timeout: 20000 });
    fireEvent.click(spil);
    const aktivt = () => screen.queryAllByRole('button').find((b) => b.className.includes('sp-spilkort') && !b.hasAttribute('disabled'));
    for (let i = 0; i < 12 && !screen.queryByText(/Nord–Syd tog/); i++) {
      await waitFor(() => expect(aktivt() || screen.queryByRole('button', { name: 'Spil videre' }) || screen.queryByText(/Nord–Syd tog/)).toBeTruthy(), { timeout: 20000 });
      const videre = screen.queryByRole('button', { name: 'Spil videre' });
      const k = videre ?? aktivt();
      if (k) fireEvent.click(k);
    }
    await waitFor(() => expect(screen.getByText(/Nord–Syd tog \d af de 3 stik/)).toBeTruthy(), { timeout: 20000 });
  }, 60000);

  it('en gemt tilstand uden feltet er uændret, og feltet læses og renses', () => {
    expect(readSpSaved(defaultSpSaved()).saved.teknikker).toBeUndefined();
    const r = readSpSaved({ ...defaultSpSaved(), teknikker: ['t02', 't02', 'x', 7] });
    expect(r.saved.teknikker).toEqual(['t02']);
  });
});
