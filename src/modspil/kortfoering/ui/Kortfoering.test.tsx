// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../../../i18n';
import { defaultMsSaved, type MsSaved } from '../../storage';
import { erRigtig, OPGAVER, opgaverI, situationen, TEMAER, valgene } from '../kortfoering';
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
/** Går de første trin igennem i stik 1 og optællingen, så kortet eller nøglekortet kan vælges. */
function forbiTrin(p: (typeof OPGAVER)[number]) {
  const foerste = () => document.querySelector<HTMLButtonElement>('.ms-svar.ms-tal button')!;
  if (p.tema === 'stik1') {
    fireEvent.click(foerste());
    fireEvent.click(foerste());
  }
  if (p.optael) {
    vaelgLaengder(p.optael.form);
    fireEvent.click(document.querySelector('.sp-sektion .primary')!);
    fireEvent.click(foerste());
  }
}
/** De tre første farver; den fjerde udfyldes af sig selv. Et tryk på − fra tomt giver 3. */
function vaelgLaengder(form: readonly number[]) {
  form.slice(0, 3).forEach((n, i) => {
    const [ned, op] = [...document.querySelectorAll('.kf-laengde')[i].querySelectorAll('button')];
    fireEvent.click(ned);
    for (let k = 3; k !== n; k += Math.sign(n - 3)) fireEvent.click(n > 3 ? op : ned);
  });
}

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
        forbiTrin(p);
        tekster.push(document.body.textContent!);
        if (p.optael) fireEvent.click(document.querySelector('[data-hos="S"]')!);
        else for (let i = 0; i < valgene(p).length; i++) {
          fireEvent.click(document.querySelector('.sp-svarkort button')!);
          fireEvent.click(knap(sprog === 'da' ? 'Svar' : 'Answer'));
        }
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

describe('Kortføring: Planlægning i stik 1', () => {
  const p = OPGAVER.find((x) => x.id === 'pl1')!;

  it('regner makkers hp og bordets sikre stik før kortet, og kun kortet giver XP', () => {
    render(<Ramme start={defaultMsSaved()} />);
    aabn(p.id);
    expect(screen.queryByRole('group', { name: 'Dine kort' })).toBeNull();
    fireEvent.click(within(screen.getByRole('group', { name: 'Hvor mange hp kan makker højst have?' })).getByRole('button', { name: '7' }));
    expect(screen.getByText('✓ Makker har højst 7 hp: 40 minus dine 8, bordets 8 og Syds mindst 17.')).toBeTruthy();
    fireEvent.click(knap('3'));
    expect(screen.getByText('✗ Bordet har ingen sikre stik. Modspillet skal have 4 stik for at sætte kontrakten.')).toBeTruthy();
    expect(gemt.xp).toBe(0);
    fireEvent.click(kortknap(p, true));
    fireEvent.click(knap('Svar'));
    expect(gemt.xp).toBe(10);
  });
});

describe('Kortføring: Tæl spilføreren ned', () => {
  const p = OPGAVER.find((x) => x.id === 'tc1')!;

  it('udfylder den fjerde farve, afleverer kun 13 kort og giver XP for nøglekortet', () => {
    render(<Ramme start={defaultMsSaved()} />);
    aabn(p.id);
    expect(knap('Svar')).toHaveProperty('disabled', true);
    vaelgLaengder(p.optael!.form);
    expect(document.querySelectorAll('.kf-laengde output')[3].textContent).toBe('5');
    expect(screen.getByText('13 af 13 kort')).toBeTruthy();
    fireEvent.click(knap('Flere klør'));
    expect(knap('Svar')).toHaveProperty('disabled', true);
    fireEvent.click(knap('Færre klør'));
    fireEvent.click(knap('Svar'));
    expect(document.querySelector('.kf-trin')!.textContent).toBe('✓ Syd har 3=2=3=5 (♠=♥=♦=♣).');
    fireEvent.click(knap('7'));
    expect(screen.getByText('✓ Syd har vist 7 hp og har 15–17 i alt efter meldingerne.')).toBeTruthy();
    fireEvent.click(knap('Hos Syd'));
    expect(screen.getByRole('heading', { name: '✓ Rigtigt · +10 XP' })).toBeTruthy();
    expect(document.querySelectorAll('.sp-skjult')).toHaveLength(0);
    expect(gemt.kortfoering).toEqual(['tc1']);
  });

  it('siger, hvor nøglekortet sidder, når svaret er forkert', () => {
    render(<Ramme start={defaultMsSaved()} />);
    aabn(p.id);
    forbiTrin(p);
    fireEvent.click(knap('Kan ikke afgøres'));
    expect(screen.getByRole('heading', { name: '✗ ♠E er hos Syd' })).toBeTruthy();
    expect(gemt).toEqual(defaultMsSaved());
    fireEvent.click(knap('Prøv igen'));
    expect(document.querySelectorAll('.kf-laengde')).toHaveLength(4);
  });
});

describe('Kortføring: åbne kort', () => {
  const p = OPGAVER.find((x) => x.id === 'ku2')!;

  it('viser alle fire hænder og stikket i gang uden meldinger, og facit har modspillets stik uden bet', () => {
    render(<Ramme start={defaultMsSaved()} />);
    aabn(p.id);
    expect(document.querySelectorAll('.sp-skjult')).toHaveLength(0);
    expect(document.querySelector('.ms-meldeskema')).toBeNull();
    expect(screen.getByText('Alle fire hænder er åbne, og der er ingen trumf. Modspillet kan tage 2 af de sidste 3 stik.')).toBeTruthy();
    fireEvent.click(kortknap(p, true));
    fireEvent.click(knap('Svar'));
    expect(screen.getByRole('heading', { name: '✓ Rigtigt · +10 XP' })).toBeTruthy();
    expect(screen.getAllByRole('columnheader').map((x) => x.textContent)).toEqual(['Kort', 'Modspillets stik']);
    expect(screen.getByText('Regnet med bedste spil fra alle fire hænder.')).toBeTruthy();
    expect(gemt.kortfoering).toEqual(['ku2']);
  });
});

describe('Kortføring: flere valg i samme spil', () => {
  const p = opgaverI('flere')[0];
  const valg = valgene(p);
  const vaelg = (i: number, rigtigt: boolean) => {
    fireEvent.click(kortknap(valg[i], rigtigt));
    fireEvent.click(knap('Svar'));
  };

  it('spiller videre efter hvert valg uden tal, og XP gives for alle rigtige i første forsøg', () => {
    render(<Ramme start={defaultMsSaved()} />);
    aabn(p.id);
    expect(screen.getByText(`Valg 1 af ${valg.length}`)).toBeTruthy();
    vaelg(0, true);
    expect(screen.getByText(`Valg 2 af ${valg.length}`)).toBeTruthy();
    expect(document.querySelector('.kf-trin')!.textContent).toMatch(/^✓ .+ var rigtigt\./);
    expect(document.querySelectorAll('.sp-skjult')).toHaveLength(2);
    expect(document.querySelector('.kf-tal')).toBeNull();
    expect(gemt.xp).toBe(0);
    expect(gemt.kortfoeringForsoegt).toEqual([p.id]);
    for (let i = 1; i < valg.length; i++) vaelg(i, true);
    expect(screen.getByRole('heading', { name: '✓ Alle valg var rigtige · +10 XP' })).toBeTruthy();
    expect(document.querySelectorAll('.sp-skjult')).toHaveLength(0);
    expect(document.querySelectorAll('.kf-tal')).toHaveLength(valg.length);
    expect(screen.getByRole('heading', { name: 'Hele linjen' })).toBeTruthy();
    expect(gemt.xp).toBe(10);
    expect(gemt.kortfoering).toEqual([p.id]);
  });

  it('lægger det rigtige kort efter et forkert valg og giver ingen XP, heller ikke ved et nyt forsøg', () => {
    render(<Ramme start={defaultMsSaved()} />);
    aabn(p.id);
    vaelg(0, false);
    expect(document.querySelector('.kf-trin')!.textContent).toMatch(/^✗ .+ var bedre\./);
    for (let i = 1; i < valg.length; i++) vaelg(i, true);
    expect(screen.getByRole('heading', { name: `✗ ${valg.length - 1} af ${valg.length} valg var rigtige` })).toBeTruthy();
    fireEvent.click(knap('Prøv igen'));
    for (let i = 0; i < valg.length; i++) vaelg(i, true);
    expect(screen.getByRole('heading', { name: '✓ Alle valg var rigtige' })).toBeTruthy();
    expect(gemt.xp).toBe(0);
    expect(gemt.kortfoering).toEqual([p.id]);
  });

  it('giver ingen XP, når forsøget blev afbrudt og begyndt forfra', () => {
    render(<Ramme start={{ ...defaultMsSaved(), kortfoeringForsoegt: [p.id] }} />);
    aabn(p.id);
    for (let i = 0; i < valg.length; i++) vaelg(i, true);
    expect(gemt.xp).toBe(0);
  });
});
