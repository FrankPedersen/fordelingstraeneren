// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultSpSaved, readSpSaved, type SpSaved } from '../../storage';
import { solveBoard } from '../../dds/dds';
import { ddsNode } from '../../dds/node';
import type { Loeser } from '../../spil/spil';
import { SPIL, TEKNIKNAVNE } from '../helespil';
import { HeleSpil, HeleSpilKort } from './HeleSpil';

afterEach(cleanup);

const loeser: Loeser = async (sp) => solveBoard(await ddsNode(), sp);
const aktive = () => screen.queryAllByRole('button').filter((b) => b.className.includes('sp-spilkort') && !b.hasAttribute('disabled'));
const tekniknavn = () => new RegExp(Object.values(TEKNIKNAVNE).map((t) => t.da).join('|'));

/** Spiller spillet færdigt: det første aktive kort på ønskelisten (dansk navn), ellers det første aktive kort. */
async function spil(oenske: string[]) {
  for (let i = 0; i < 40; i++) {
    await waitFor(() => expect(aktive().length > 0 || screen.queryByText(/Kontrakten (holdt|gik ned)/)).toBeTruthy(), { timeout: 20000 });
    if (screen.queryByText(/Kontrakten (holdt|gik ned)/)) return;
    // Navnet må ikke stå nogen steder, før spillet er slut.
    expect(document.body.textContent).not.toMatch(tekniknavn());
    const knapper = aktive();
    const oensket = oenske.map((k) => knapper.find((b) => b.getAttribute('aria-label') === k)).find(Boolean);
    fireEvent.click(oensket ?? aktive()[0]);
  }
}

describe('Hele spil: skærmene', () => {
  it('felterne hedder Spil 1 til Spil 6, og navnet står kun på et vundet spil', () => {
    const aabn = vi.fn();
    render(<HeleSpilKort saved={{ ...defaultSpSaved(), helespil: ['h2'] }} onAabn={aabn} />);
    expect(screen.getByRole('button', { name: 'Spil 1' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Spil 2, løst: Dyk, men …' }));
    expect(aabn).toHaveBeenCalledWith(1);
    expect(screen.getByText('1 af 6 vundet')).toBeTruthy();
    // Felterne og kortets ⓘ.
    expect(screen.getAllByRole('button')).toHaveLength(SPIL.length + 1);
  });

  it('tages esset straks i spil 1, går kontrakten ned, og vendepunktet vises til sidst', async () => {
    const update = vi.fn();
    render(<HeleSpil saved={defaultSpSaved()} update={update} start={0} onTilbage={() => undefined} loeser={loeser} />);
    expect(screen.queryByText(/QT9|Alle fire hænder/)).toBeNull();
    await spil(['♠4', '♠E']);
    await waitFor(() => expect(screen.getByText(/Vendepunktet var stik 1, dit kort:/)).toBeTruthy(), { timeout: 20000 });
    expect(screen.getByText('Hold-up')).toBeTruthy();
    expect(screen.getByText('Alle fire hænder')).toBeTruthy();
    expect(update).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Prøv igen' }));
    await waitFor(() => expect(aktive().length).toBeGreaterThan(0), { timeout: 20000 });
  }, 90000);

  it('et vundet spil giver 10 XP og gemmes', async () => {
    const update = vi.fn();
    render(<HeleSpil saved={defaultSpSaved()} update={update} start={3} onTilbage={() => undefined} loeser={loeser} />);
    // Sparesset tages straks; derefter fem ruder og tre klør (den lave fra Syd under esset og kongen).
    await spil(['♠4', '♠E', '♦6', '♦4', '♦2', '♦E', '♦K', '♦D', '♦B', '♦10', '♣4', '♣5', '♣E', '♣K', '♣D', '♣3']);
    await waitFor(() => expect(screen.getByText(/Kontrakten holdt/)).toBeTruthy(), { timeout: 20000 });
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
    const next = update.mock.calls[0][0] as SpSaved;
    expect(next.xp).toBe(10);
    expect(next.helespil).toEqual(['h4']);
  }, 90000);

  it('feltet læses og renses, og en gemt tilstand uden det er uændret', () => {
    expect(readSpSaved(defaultSpSaved()).saved.helespil).toBeUndefined();
    expect(readSpSaved({ ...defaultSpSaved(), helespil: ['h1', 'h1', 'x', 3] }).saved.helespil).toEqual(['h1']);
  });
});
