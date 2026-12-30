// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultSpSaved, type SpSaved } from '../../storage';
import { solveBoard } from '../../dds/dds';
import { ddsNode } from '../../dds/node';
import type { Loeser } from '../../spil/spil';
import { BridgeMentor } from './BridgeMentor';

afterEach(cleanup);

const loeser: Loeser = async (sp) => solveBoard(await ddsNode(), sp);
const kort = (navn: string) => screen.getByRole('button', { name: navn });
const spil = (navn: string) => {
  fireEvent.click(kort(navn));
  fireEvent.click(kort(navn));
};
const aktive = () => screen.queryAllByRole('button').filter((b) => b.className.includes('sp-spilkort') && !b.hasAttribute('disabled'));

describe('BridgeMentor: analysen', () => {
  const aabn = (n: number) => fireEvent.click(screen.getByRole('button', { name: `Spil ${n}` }));
  const udsagn = (tekst: string, svar: string) =>
    fireEvent.click(within(screen.getByRole('group', { name: tekst })).getByRole('button', { name: svar }));
  const tast = (tal: string) => {
    for (const c of tal) fireEvent.click(screen.getByRole('button', { name: c }));
    fireEvent.click(screen.getByRole('button', { name: 'Svar' }));
  };

  it('tre trin i rækkefølge, fejl spærrer ikke, og planen kommer efter trin 3', () => {
    render(<BridgeMentor saved={defaultSpSaved()} update={vi.fn()} onTilbage={() => undefined} loeser={loeser} />);
    aabn(1);
    expect(screen.getByText('Øst har meldt 2', { exact: false }).textContent).not.toContain('lang');
    expect(screen.queryByText('2. Point')).toBeNull();
    udsagn('Modparten har seks trumfer.', 'Nej');
    udsagn('Vest har ♣E.', 'Ja');
    udsagn('Øst har mindst fem spar.', 'Ja');
    expect(screen.getByText('2. Point')).toBeTruthy();
    expect(screen.queryByText('3. Regnskab')).toBeNull();
    expect((document.activeElement as HTMLElement).textContent).toBe('Hvor mange hp har modparten?');
    tast('14');
    expect(document.body.textContent).toContain('Dit svar: 14. Nord–Syd har 24 hp, så modparten har 16.');
    expect(screen.queryByRole('radio', { name: /straks/ })).toBeNull();
    tast('5');
    expect(screen.getByRole('radio', { name: /straks/ })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Spring til planen' })).toBeNull();
    expect(screen.getAllByRole('img', { name: 'Rigtigt' })).toHaveLength(3);
    expect(screen.getAllByRole('img', { name: 'Forkert' })).toHaveLength(2);
    expect(document.body.textContent).toContain('lang sparfarve');
    expect(document.body.textContent).not.toContain('KQJT5');
  });

  it('der kan springes over midt i analysen, og besvarede udsagn bliver stående', () => {
    render(<BridgeMentor saved={defaultSpSaved()} update={vi.fn()} onTilbage={() => undefined} loeser={loeser} />);
    aabn(5);
    udsagn('Modparten har seks hjerter.', 'Ja');
    fireEvent.click(screen.getByRole('button', { name: 'Spring til planen' }));
    expect(screen.getByRole('button', { name: 'Spil kortene' })).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Hjerterne sidder 3-3.' })).toBeNull();
    expect(screen.queryByText('2. Point')).toBeNull();
    expect(screen.getAllByRole('img')).toHaveLength(1);
  });
});

describe('BridgeMentor: skærmen', () => {
  it('plan før kort, stop med forklaring, hint i rækkefølge og ingen skjulte hænder', async () => {
    render(<BridgeMentor saved={defaultSpSaved()} update={vi.fn()} onTilbage={() => undefined} loeser={loeser} />);
    expect(screen.getByText('Min værktøjskasse')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Spil 3' }));
    expect(aktive()).toHaveLength(0);
    expect(screen.queryByRole('button', { name: 'Spil kortene' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Spring til planen' }));
    const start = screen.getByRole('button', { name: 'Spil kortene' }) as HTMLButtonElement;
    expect(start.disabled).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: /tredje runde/ }));
    fireEvent.click(start);
    await waitFor(() => expect(aktive().length).toBeGreaterThan(0), { timeout: 20000 });
    expect(screen.getByText('Zonen: alle')).toBeTruthy();
    fireEvent.click(kort('♠2'));
    expect(kort('♠2').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(kort('♠2'));
    await waitFor(() => expect((kort('♠E') as HTMLButtonElement).disabled).toBe(false), { timeout: 20000 });
    spil('♠E');
    expect(screen.getByRole('alert').textContent).toContain('ødelægger planen');
    expect(screen.queryByText('Alle fire hænder')).toBeNull();
    expect(document.body.textContent).not.toContain('KQJ93');
    expect(aktive().length).toBeGreaterThan(1);
    fireEvent.click(screen.getByRole('button', { name: 'Hint 1 af 3: Point' }));
    expect(screen.queryByText(/Hint 2 af 3: $/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Hint 2 af 3: Fordeling' }));
    expect(screen.getByText('Hint 2 af 3:')).toBeTruthy();
    spil('♠4');
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  }, 90000);

  it('spillet til ende uden hjælp viser facit og gemmer værktøjskassen', async () => {
    const update = vi.fn();
    render(<BridgeMentor saved={defaultSpSaved()} update={update} onTilbage={() => undefined} loeser={loeser} />);
    fireEvent.click(screen.getByRole('button', { name: 'Spil 3' }));
    fireEvent.click(screen.getByRole('button', { name: 'Spring til planen' }));
    fireEvent.click(screen.getByRole('radio', { name: /straks/ }));
    fireEvent.click(screen.getByRole('radio', { name: 'Uden hjælp' }));
    fireEvent.click(screen.getByRole('button', { name: 'Spil kortene' }));
    for (let i = 0; i < 40; i++) {
      await waitFor(() => expect(aktive().length > 0 || screen.queryByText('Alle fire hænder')).toBeTruthy(), { timeout: 20000 });
      if (screen.queryByText('Alle fire hænder')) break;
      const k = aktive()[0];
      fireEvent.click(k);
      fireEvent.click(k);
    }
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    const next = update.mock.calls[0][0] as SpSaved;
    expect(next.bridgementor?.set).toEqual(['b03']);
    expect(next.bridgementor?.vaerktoej).toContain('hold-up');
    expect(screen.getByText('Den vindende plan:')).toBeTruthy();
  }, 120000);
});
