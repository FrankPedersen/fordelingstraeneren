// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../../../i18n';
import { defaultMsSaved, type MsSaved } from '../../storage';
import { erRigtig, OPGAVER, situationen, TEMAER } from '../kortfoering';
import { Kortfoering } from './Kortfoering';

afterEach(() => {
  cleanup();
  setLang('da');
});

let gemt: MsSaved;
function Ramme({ start }: { start: MsSaved }) {
  const [saved, setSaved] = useState(start);
  gemt = saved;
  return <Kortfoering saved={saved} update={setSaved} onTilbage={() => undefined} />;
}
const knap = (navn: string | RegExp) => screen.getByRole('button', { name: navn });
const aabn = (id: string) => fireEvent.click(document.querySelector<HTMLButtonElement>(`button[data-opgave="${id}"]`)!);
const kortknap = (o: (typeof OPGAVER)[number], rigtig: boolean) => {
  const i = situationen(o).lovlige.findIndex((k) => erRigtig(o, k) === rigtig);
  return within(screen.getByRole('group', { name: 'Dine kort' })).getAllByRole('button')[i];
};
const o = OPGAVER.find((x) => x.nej)!;

describe('Kortføring: oversigten', () => {
  it('har ét kort pr. tema, og fremgangen tæller kun kendte opgaver', () => {
    render(<Ramme start={{ ...defaultMsSaved(), kortfoering: [OPGAVER[0].id, 'findes-ikke'] }} />);
    expect(document.querySelectorAll('[data-tema]')).toHaveLength(TEMAER.length);
    expect(screen.getByText(`1 af ${OPGAVER.length} løst`)).toBeTruthy();
    expect(document.querySelectorAll('[data-loest="true"]')).toHaveLength(1);
    fireEvent.click(knap('Fortsæt med næste opgave'));
    expect(document.querySelector('.eyebrow')!.textContent).toContain('2 af');
  });
});

describe('Kortføring: opgaven', () => {
  it('skjuler makker og spilfører til svaret, giver 10 XP én gang og viser alle fire hænder i facit', () => {
    render(<Ramme start={defaultMsSaved()} />);
    aabn(o.id);
    expect(document.querySelectorAll('.sp-skjult')).toHaveLength(2);
    expect(screen.queryByText('Dine kort i tal')).toBeNull();
    expect(knap('Svar')).toHaveProperty('disabled', true);
    fireEvent.click(kortknap(o, true));
    fireEvent.click(knap('Svar'));
    expect(screen.getByRole('heading', { name: '✓ Rigtigt · +10 XP' })).toBeTruthy();
    expect(screen.getByText('Undtagelse fra reglen')).toBeTruthy();
    expect(document.querySelectorAll('.sp-skjult')).toHaveLength(0);
    expect(gemt.xp).toBe(10);
    expect(gemt.kortfoering).toEqual([o.id]);
    fireEvent.click(knap('Tilbage til temaerne'));
    aabn(o.id);
    fireEvent.click(kortknap(o, true));
    fireEvent.click(knap('Svar'));
    expect(screen.getByRole('heading', { name: '✓ Rigtigt' })).toBeTruthy();
    expect(gemt.xp).toBe(10);
  });

  it('giver intet for et forkert kort, viser det rigtige og kan prøves igen', () => {
    render(<Ramme start={defaultMsSaved()} />);
    aabn(o.id);
    fireEvent.click(kortknap(o, false));
    fireEvent.click(knap('Svar'));
    expect(document.querySelector('[data-rigtigt="false"]')!.textContent).toMatch(/^✗ .+ er bedre$/);
    expect(screen.getByText(/dit kort/)).toBeTruthy();
    expect(gemt).toEqual(defaultMsSaved());
    fireEvent.click(knap('Prøv igen'));
    expect(document.querySelectorAll('.sp-skjult')).toHaveLength(2);
  });

  it('alle opgaver kan vises på dansk og engelsk, og engelsk har ingen danske bogstaver', () => {
    for (const sprog of ['da', 'en'] as const) {
      setLang(sprog);
      render(<Ramme start={defaultMsSaved()} />);
      const tekster: string[] = [document.body.textContent!];
      for (const p of OPGAVER) {
        aabn(p.id);
        tekster.push(document.body.textContent!);
        fireEvent.click(document.querySelector('.sp-svarkort button')!);
        fireEvent.click(knap(sprog === 'da' ? 'Svar' : 'Answer'));
        tekster.push(document.body.textContent!);
        fireEvent.click(knap(sprog === 'da' ? 'Tilbage til temaerne' : 'Back to the themes'));
      }
      const alt = tekster.join('\n');
      expect(alt).not.toMatch(/undefined|NaN/);
      if (sprog === 'en') expect(alt).not.toMatch(/[æøå]/i);
      cleanup();
    }
  }, 30_000);
});
