// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { solveBoard } from '../../dds/dds';
import { ddsNode } from '../../dds/node';
import type { Loeser } from '../../spil/spil';
import { defaultSpSaved, readSpSaved, type SpSaved } from '../../storage';
import { SPIL } from '../blokade';
import { Blokade, BlokadeKort } from './Blokade';

afterEach(cleanup);

const loeser: Loeser = async (sp) => solveBoard(await ddsNode(), sp);

function brug(saved: SpSaved, start = 0) {
  const update = vi.fn();
  const view = render(<Blokade saved={saved} update={update} start={start} onTilbage={() => undefined} loeser={loeser} />);
  return { update, ...view };
}
const svarknap = (i: number) => document.querySelector<HTMLButtonElement>(`[data-svar="${i}"]`)!;

describe('Indgange og blokader: skærmen', () => {
  it('kortet viser fremgang og åbner det første uløste spil', () => {
    const aabn = vi.fn();
    render(<BlokadeKort saved={{ ...defaultSpSaved(), blokade: [SPIL[0].id] }} onAabn={aabn} />);
    expect(screen.getByText('1 af 27 løst')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fortsæt med spil 2' }));
    expect(aabn).toHaveBeenCalledWith(1);
  });

  it('viser 3NT og udspillet og skjuler modpartens kort', () => {
    const { container } = brug(defaultSpSaved());
    expect(container.querySelector('.sp-k-midte')!.textContent).toBe('3NTUdspil ♠D');
    expect(container.querySelector('.sp-vest')!.textContent).toContain('13 kort');
  });

  it('det rigtige svar giver 10 XP og gemmes', () => {
    const p = SPIL[0];
    const { update } = brug(defaultSpSaved());
    fireEvent.click(svarknap(p.svar));
    expect(screen.getByText('✓ Rigtigt · +10 XP')).toBeTruthy();
    const next = update.mock.calls[0][0] as SpSaved;
    expect(next.xp).toBe(10);
    expect(next.blokade).toEqual([p.id]);
  });

  it('et forkert svar giver intet, viser begge tal og kan prøves igen', () => {
    const p = SPIL[0];
    const { update, container } = brug(defaultSpSaved());
    fireEvent.click(svarknap((p.svar + 1) % 3));
    expect(container.textContent).toContain('✗ Ikke her.');
    expect(container.querySelectorAll('.wide-right .sp-note')).toHaveLength(2);
    expect(update).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Prøv igen' }));
    expect(svarknap(p.svar)).toBeTruthy();
  });

  it('et sikkerhedsspil viser tallene for alle tre planer, også ved rigtigt svar', () => {
    const start = SPIL.findIndex((p) => p.id === 's01');
    const { container } = brug(defaultSpSaved(), start);
    fireEvent.click(svarknap(SPIL[start].svar));
    expect(container.querySelectorAll('.wide-right .sp-note')).toHaveLength(3);
  });

  it('trumfkup viser de stik, der er spillet, og kun de kort, der er tilbage', () => {
    const start = SPIL.findIndex((p) => p.id === 't01');
    const { container } = brug(defaultSpSaved(), start);
    expect(container.textContent).toContain('Øst har ♠B og én ♠ mere tilbage.');
    expect(screen.getByText('Hvordan fortsættes der?')).toBeTruthy();
    expect(container.querySelector('.sp-vest')!.textContent).toContain('7 kort');
    fireEvent.click(svarknap(SPIL[start].svar));
    fireEvent.click(screen.getByRole('button', { name: 'Spil spillet selv' }));
    expect(screen.getByText('Syd skal spille et kort')).toBeTruthy();
    expect(container.querySelectorAll('.sp-syd button')).toHaveLength(7);
  });

  it('spillet kan spilles selv', async () => {
    const p = SPIL[0];
    const { container } = brug(defaultSpSaved());
    fireEvent.click(svarknap(p.svar));
    fireEvent.click(screen.getByRole('button', { name: 'Spil spillet selv' }));
    expect(screen.getByText('Nord skal spille et kort')).toBeTruthy();
    fireEvent.click(container.querySelector<HTMLButtonElement>('.sp-nord button:not([disabled])')!);
    await waitFor(() => expect(screen.getByText('Syd skal spille et kort')).toBeTruthy(), { timeout: 20000 });
  }, 30000);

  it('løste spil overlever en indlæsning', () => {
    const { saved, problems } = readSpSaved({ ...defaultSpSaved(), blokade: ['k01', 'x', 'v03', 'd04', 's03', 't01', 'm03'] });
    expect(saved.blokade).toEqual(['k01', 'v03', 'd04', 's03', 't01', 'm03']);
    expect(problems.length).toBeGreaterThan(0);
  });
});
