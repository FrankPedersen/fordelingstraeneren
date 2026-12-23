// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { solveBoard } from '../../dds/dds';
import { ddsNode } from '../../dds/node';
import type { Loeser } from '../../spil/spil';
import { defaultSpSaved, readSpSaved, type SpSaved } from '../../storage';
import { SkvisKort, Skvisskolen, klarede } from './Skvisskolen';

afterEach(cleanup);

const loeser: Loeser = async (sp) => solveBoard(await ddsNode(), sp);

function brug(start: number, saved: SpSaved = defaultSpSaved()) {
  const update = vi.fn();
  const onStilling = vi.fn();
  render(<Skvisskolen saved={saved} update={update} start={start} onLektion={() => undefined} onStilling={onStilling} onTilbage={() => undefined} loeser={loeser} />);
  return { update, onStilling };
}
const knap = (navn: string | RegExp) => fireEvent.click(screen.getByRole('button', { name: navn }));
const vent = (t: RegExp) => waitFor(() => expect(document.body.textContent).toMatch(t), { timeout: 20000 });

describe('Skvisskolen: skærmene', () => {
  it('kortet viser fremgang og åbner den næste lektion', () => {
    const aabn = vi.fn();
    render(<SkvisKort saved={{ ...defaultSpSaved(), skvis: [1, 2] }} onAabn={aabn} />);
    expect(screen.getByText('2 af 5 lektioner')).toBeTruthy();
    knap('Fortsæt med lektion 3');
    expect(aabn).toHaveBeenCalledWith(3);
  });

  it('lektion 1 går fra tællingen til de fire spørgsmål og gemmes', async () => {
    const { update } = brug(1);
    knap('2');
    knap('Videre');
    knap('♠B');
    knap('♥K');
    knap('Videre');
    knap('Vest');
    knap('Videre');
    knap('♠K');
    await vent(/Du kaster ♠K\. Nord–Syd får 3 af 3 stik\./);
    expect(document.body.textContent).toContain('Der er andre kort at prøve.');
    knap('♥E');
    await vent(/Der findes intet godt kort/);
    expect(update).not.toHaveBeenCalled();
    knap('Videre');
    expect(document.body.textContent).toContain('Fire spørgsmål');
    expect((update.mock.calls[0][0] as SpSaved).skvis).toEqual([1]);
  }, 30000);

  it('lektion 2 dømmer gættet', async () => {
    brug(2);
    knap('Holdet er delt');
    knap('3 stik');
    await vent(/✗ Nej: 2 stik\./);
  }, 30000);

  it('lektion 3: ♦3 gennemfører lektionen', async () => {
    const { update } = brug(3);
    knap('♦3');
    await vent(/♦3 giver 3 stik\./);
    expect((update.mock.calls[0][0] as SpSaved).skvis).toEqual([3]);
  }, 30000);

  it('lektion 4 er gennemført, når begge sider er set', async () => {
    const { update } = brug(4);
    knap('Begge');
    await vent(/Nord–Syd får 3 af 3 stik/);
    expect(update).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole('group', { name: 'Holdet sidder hos' })).getByRole('button', { name: 'Øst' }));
    await vent(/hedder skvisen automatisk/);
    expect((update.mock.calls[0][0] as SpSaved).skvis).toEqual([4]);
  }, 30000);

  it('lektion 5 åbner teknikstillingerne og tæller de løste', () => {
    const { onStilling } = brug(5);
    knap('Stilling 4');
    expect(onStilling).toHaveBeenCalledWith(6); // t07 er nr. 7 i rækken
    expect(klarede({ ...defaultSpSaved(), teknikker: ['t01', 't02', 't03', 't07', 't08', 't09'] })).toEqual([5]);
  });

  it('feltet læses igen, og ugyldige numre sorteres fra', () => {
    expect(readSpSaved({ ...defaultSpSaved(), skvis: [1, 9, 1] }).saved.skvis).toEqual([1]);
    expect(readSpSaved(defaultSpSaved()).saved.skvis).toBeUndefined();
  });
});
