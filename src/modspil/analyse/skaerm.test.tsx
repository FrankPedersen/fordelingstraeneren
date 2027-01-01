// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { setLang } from '../../i18n';
import { lavAnalyse } from '../model/analyse';
import { hentDatasaet, lavFindUdspil, type Datasaet, type UdspilSvar } from '../model/findUdspil';
import { profil } from '../model/metoder';
import type { AnalyseSvarVaerdi } from '../ui/Analysetrin';
import { FindUdspil } from '../ui/FindUdspil';

let data: Datasaet;
beforeAll(async () => {
  data = await hentDatasaet();
});
afterEach(() => {
  cleanup();
  setLang('da');
});

function Skaerm({ seed }: { seed: number }) {
  const o = lavFindUdspil(3, seed, profil('standard'), data);
  const [svar, setSvar] = useState<AnalyseSvarVaerdi[]>([]);
  const [sprunget, setSprunget] = useState(false);
  const [til, setTil] = useState(true);
  const [udspil, setUdspil] = useState<UdspilSvar>();
  return (
    <FindUdspil
      opgave={o}
      nummer={1}
      antal={4}
      svar={udspil}
      onSvar={setUdspil}
      onNaeste={() => {}}
      onIndstillinger={() => {}}
      analyse={{ til, svar, sprunget, onSvar: (v) => setSvar([...svar, v]), onSpring: () => setSprunget(true), onTil: setTil }}
    />
  );
}

const svarPaaTrin = () => fireEvent.click(within(screen.getByRole('group', { name: 'Svar' })).getAllByRole('button')[0]);
const kortknap = () => document.querySelector<HTMLButtonElement>('.ms-kortknap');

describe('analysetrinene på skærmen', () => {
  it('stiller trinene ét ad gangen og viser så udspillet; facit tæller de rigtige', () => {
    const seed = 3;
    render(<Skaerm seed={seed} />);
    const n = lavAnalyse(lavFindUdspil(3, seed, profil('standard'), data)).trin.length;
    for (let i = 0; i < n; i++) {
      expect(kortknap()).toBeNull();
      expect(screen.getByText(`Før udspillet · ${i + 1} af ${n}`)).toBeTruthy();
      svarPaaTrin();
      expect(document.querySelectorAll('.ms-analyse-liste li')).toHaveLength(i + 1);
    }
    fireEvent.click(kortknap()!);
    const rigtige = document.querySelector('.ms-analyse-resultat')!.textContent!;
    expect(rigtige).toMatch(new RegExp(`^Analysen: [0-${n}] af ${n} rigtige`));
  });

  it('springes over uden linje i facit, og kontakten slår trinene fra', () => {
    render(<Skaerm seed={4} />);
    fireEvent.click(screen.getByRole('button', { name: 'Spring til udspillet' }));
    fireEvent.click(kortknap()!);
    expect(document.querySelector('.ms-analyse-resultat')).toBeNull();
    cleanup();
    render(<Skaerm seed={4} />);
    const kontakt = screen.getByRole('switch', { name: 'Analysetrin: til' });
    fireEvent.click(kontakt);
    expect(screen.getByRole('switch', { name: 'Analysetrin: fra' }).getAttribute('aria-checked')).toBe('false');
    expect(kortknap()).not.toBeNull();
  });

  it('har engelsk tekst', () => {
    setLang('en');
    render(<Skaerm seed={3} />);
    expect(screen.getByRole('button', { name: 'Skip to the lead' })).toBeTruthy();
    expect(screen.getByRole('switch', { name: 'Analysis steps: on' })).toBeTruthy();
  });
});
