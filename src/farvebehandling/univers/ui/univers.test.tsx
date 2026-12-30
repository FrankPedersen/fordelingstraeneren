// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '../../../i18n';
import { adresseAf, foraelderAf, navnAf } from '../../../ui/adresse';
import type { Rank } from '../../model/cards';
import { FB_STORAGE_KEY, loadFbSaved, saveFbSaved, type FbSaved } from '../../storage';
import { TEST_BANK } from '../../testBank';
import { nyRunde, resultatet, RUNDE, rundensLaengde, statusFor, svar } from '../fremgang';
import { PAKKER, SITUATIONER } from '../situationer';
import { tekst } from '../tekster';
import { Haand } from './Bord';
import { iUniverset, Univers } from './Univers';
import { mulberry32 } from '../../../engine/rng';
import { Træning } from '../../ui/Træning';

/** En lagring i hukommelsen. */
function lager(tekst?: string) {
  const m = new Map<string, string>(tekst === undefined ? [] : [[FB_STORAGE_KEY, tekst]]);
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}
const tom = () => loadFbSaved(lager());

let gemt: FbSaved;
function Vist({ under, saved = tom() }: { under: string; saved?: FbSaved }) {
  const [s, setS] = useState(saved);
  gemt = s;
  return <Univers under={under} saved={s} update={setS} />;
}
const knap = (navn: string | RegExp) => screen.getByRole('button', { name: navn });

beforeEach(() => {
  window.location.hash = '';
  // Nyere browsere svarer med et løfte; en effekt må ikke returnere det.
  window.scrollTo = vi.fn(() => Promise.resolve()) as unknown as typeof window.scrollTo;
});
afterEach(() => {
  cleanup();
  setLang('da');
});

describe('boksen på Træning', () => {
  it('står efter I dag og ændrer intet andet på fanen', () => {
    render(<Træning bank={TEST_BANK.slice(0, 5)} saved={tom()} update={() => {}} techniques={[]} />);
    const overskrifter = screen.getAllByRole('heading').map((h) => h.textContent);
    expect(overskrifter).toEqual(['I dag', 'De 10 hyppigste']);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['i', 'Start dagens session', 'Gå ind i universet', 'Paladset', 'Klubaften', 'Statistik', 'Dine data']);
    fireEvent.click(knap('Gå ind i universet'));
    expect(window.location.hash).toBe('#farvebehandling/hyppigste');
  });
});

describe('adresserne', () => {
  it('har forsiden, en gennemgang pr. situation og Spørg mig', () => {
    SITUATIONER.forEach((_, i) => expect(adresseAf(`#farvebehandling/situation-${i + 1}`)).toBe(`farvebehandling/situation-${i + 1}`));
    expect(adresseAf(`#farvebehandling/situation-${SITUATIONER.length + 1}`)).toBe('farvebehandling');
    expect(foraelderAf('farvebehandling/situation-3')).toBe('farvebehandling/hyppigste');
    expect(foraelderAf('farvebehandling/hyppigste')).toBe('farvebehandling');
    expect(navnAf('farvebehandling/situation-3')).toBe('Nr. 3');
    expect(['hyppigste', 'situation-1', 'spoerg-mig', '', 'palads', 'session'].map(iUniverset)).toEqual([true, true, true, false, false, false]);
  });
});

describe('forsiden', () => {
  it('viser de 10 situationer og de næste pakker med procent i rækkefølge', () => {
    render(<Vist under="hyppigste" />);
    const lister = screen.getAllByRole('list').map((l) => within(l).getAllByRole('button').map((b) => b.textContent!));
    expect(lister.map((l) => l.length)).toEqual([10, 5, 5, 5]);
    const raekker = lister.flat();
    raekker.forEach((r, i) => expect(r).toContain(SITUATIONER[i].navn.da));
    const tal = [...document.querySelectorAll('.un-liste .un-tal > span:first-child')].map((x) => Number(x.textContent!.replace(/\s?%/, '').replace(',', '.')));
    expect(tal).toEqual([...tal].sort((a, b) => b - a));
    expect(screen.getByRole('heading', { name: 'Nr. 11 til 15' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Nr. 16 til 20' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Nr. 21 til 25' })).toBeTruthy();
    expect(raekker[10]).toMatch(/^11/);
    expect(document.body.textContent).toContain('0 af 10 lært');
    expect(document.body.textContent).toContain('5 spørgsmål, først om det, du mangler.');
    fireEvent.click(knap('Begynd med nr. 1'));
    expect(window.location.hash).toBe('#farvebehandling/situation-1');
  });
});

describe('mærket på de sjældne', () => {
  const maerker = () => [...document.querySelectorAll('.un-sjaelden')].map((x) => x.textContent);

  it('står kun ved nr. 21 til 25 på listen, og teksten siger, hvor tit de kommer', () => {
    render(<Vist under="hyppigste" />);
    expect(maerker()).toEqual(['Sjældne']);
    const kort = screen.getByRole('heading', { name: 'Nr. 21 til 25' }).closest('section')!;
    expect(kort.querySelector('.un-sjaelden')).toBeTruthy();
    expect(kort.textContent).toContain('Hver af dem kommer kun i omkring 1 ud af 100 spil.');
  });

  it('står i gennemgangen, når situationen kommer i under 1,5 % af spillene', () => {
    SITUATIONER.forEach((_, i) => {
      render(<Vist under={`situation-${i + 1}`} />);
      expect(maerker(), `nr. ${i + 1}`).toEqual(i >= 20 ? [`Sjælden · 1 ud af ${[80, 80, 100, 100, 140][i - 20]} spil`] : []);
      cleanup();
    });
  });
});

describe('fremgangen', () => {
  it('går videre til den næste pakke, når de 10 er lært, og spørger ikke i den, før den er set', () => {
    const laert = PAKKER[0].reduce((s, x) => svar(svar(s, x.id, true), x.id, true), tom());
    render(<Vist under="hyppigste" saved={laert} />);
    expect(document.querySelector('.un-fremgangskort')!.textContent).toContain('Nr. 11 til 15: 0 af 5 lært · 0 i gang');
    fireEvent.click(knap('Begynd med nr. 11'));
    expect(window.location.hash).toBe('#farvebehandling/situation-11');
    const rng = mulberry32(5);
    for (let i = 0; i < 30; i++) for (const q of nyRunde(tom(), rng).spoergsmaal) expect(PAKKER[0]).toContain(q.situation);
  });
});

describe('gennemgangen', () => {
  it.each(SITUATIONER.map((s, i) => [s.navn.da, i] as const))('%s spilles kort for kort i hvert sit', (_, i) => {
    const s = SITUATIONER[i];
    render(<Vist under={`situation-${i + 1}`} />);
    expect(statusFor(gemt, s.id)).toBe('i-gang');
    expect(gemt.xp).toBe(0);
    expect(gemt.sessions).toEqual([]);
    for (const sit of s.sits) {
      const chip = knap(new RegExp(`^[✓✗] ${tekst(sit.navn).replace(/[().]/g, '\\$&')}$`));
      fireEvent.click(chip);
      expect(chip.getAttribute('aria-pressed')).toBe('true');
      expect(document.querySelectorAll('[data-kort]')).toHaveLength(13);
      let tryk = 0;
      while (!(knap('Næste') as HTMLButtonElement).disabled) {
        fireEvent.click(knap('Næste'));
        tryk++;
        // Kun det aktuelle stik ligger på feltet, og de spillede kort bliver stående i hånden.
        expect(document.querySelectorAll('.un-felt > [data-felt]').length).toBeLessThanOrEqual(4);
        expect(document.querySelectorAll('.un-spillet')).toHaveLength(tryk);
      }
      const linje = screen.getByRole('status').textContent!;
      expect(linje).toContain(chip.textContent![0] === '✓' ? '✓' : '✗');
      fireEvent.click(knap('Forrige'));
      expect(document.querySelectorAll('.un-spillet')).toHaveLength(tryk - 1);
    }
  });

  it('afspiller farven af sig selv og standser til sidst', () => {
    vi.useFakeTimers();
    try {
      render(<Vist under="situation-1" />);
      fireEvent.click(knap('Afspil'));
      expect(knap('Pause')).toBeTruthy();
      for (let i = 0; i < 20; i++) act(() => void vi.advanceTimersByTime(1500));
      expect(screen.getByRole('status').textContent).toContain('✓ 4 stik.');
      fireEvent.click(knap('Forfra'));
      expect(document.querySelectorAll('.un-spillet')).toHaveLength(0);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('vejen øverst', () => {
  it('har den næste situation øverst ved siden af tilbagelinket og ikke nederst', () => {
    render(<Vist under="situation-1" />);
    const naeste = knap('Nr. 2 →');
    expect(naeste.closest('.un-vej')?.textContent).toBe('← De 10 hyppigsteNr. 2 →');
    expect(screen.getAllByRole('button', { name: /^(← )?Nr\. \d+/ })).toEqual([naeste]);
    fireEvent.click(naeste);
    expect(window.location.hash).toBe('#farvebehandling/situation-2');
    cleanup();
    render(<Vist under="situation-10" />);
    expect(screen.getAllByRole('button', { name: /Nr\. \d+/ }).map((b) => b.textContent)).toEqual(['← Nr. 9', 'Nr. 11 →']);
    cleanup();
    render(<Vist under="situation-25" />);
    expect(screen.getAllByRole('button', { name: /Nr\. \d+/ }).map((b) => b.textContent)).toEqual(['← Nr. 24']);
  });
});

describe('Spil selv', () => {
  const kan = () => [...document.querySelectorAll<HTMLButtonElement>('.un-spilbar button[aria-disabled="false"]')];

  it('skjuler Vest og Øst, til farven er spillet, og siger så, om planen blev fulgt', () => {
    render(<Vist under="situation-1" />);
    fireEvent.click(knap('Spil selv'));
    const modpart = () => ['W', 'E'].map((p) => document.querySelector(`[data-haand="${p}"]`)!);
    expect(modpart().map((x) => x.textContent)).toEqual(['♠?', '♠?']);
    expect(screen.queryByRole('button', { name: 'Afspil' })).toBeNull();
    expect(kan()).toHaveLength(8);
    fireEvent.click(knap('Bordet: 2'));
    // Kun hånden kan lægge nu, og et tryk på et andet af bordets kort gør intet.
    expect(kan().every((b) => b.closest('[data-haand]')!.getAttribute('data-haand') === 'S')).toBe(true);
    fireEvent.click(knap('Bordet: 3'));
    expect(knap('Bordet: 3').getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(knap('Hånden: D'));
    expect(knap('Hånden: D, spillet')).toBeTruthy();
    let tryk = 0;
    while (kan().length && tryk++ < 12) fireEvent.click(kan()[0]);
    expect(screen.getByRole('status').textContent).toMatch(/Du fulgte planen|Planen blev ikke fulgt til ende/);
    expect(modpart().map((x) => x.querySelectorAll('[data-kort]').length).reduce((a, b) => a + b)).toBe(5);
    expect(modpart().some((x) => x.textContent!.includes('?'))).toBe(false);
    fireEvent.click(knap('Spil igen med nye kort'));
    expect(kan()).toHaveLength(8);
    expect(gemt.univers).toEqual({ [SITUATIONER[0].id]: { raek: 0 } });
    expect(gemt.xp).toBe(0);
  });

  it('kan spilles til ende i alle ti, og et sit viser afspilningen igen', () => {
    SITUATIONER.forEach((s, i) => {
      render(<Vist under={`situation-${i + 1}`} />);
      fireEvent.click(knap('Spil selv'));
      let tryk = 0;
      while (kan().length && tryk++ < 20) fireEvent.click(kan().at(-1)!);
      expect(knap('Spil igen med nye kort')).toBeTruthy();
      expect(document.querySelectorAll('[data-kort]')).toHaveLength(13);
      const chip = knap(new RegExp(`^[✓✗] ${tekst(s.sits[1].navn).replace(/[().]/g, '\\$&')}$`));
      expect(chip.getAttribute('aria-pressed')).toBe('false');
      fireEvent.click(chip);
      expect(chip.getAttribute('aria-pressed')).toBe('true');
      expect(knap('Afspil')).toBeTruthy();
      cleanup();
    });
  });

  it('åbner Analyse med situationens kort', () => {
    const onAnalyse = vi.fn();
    render(<Univers under="situation-5" saved={tom()} update={() => {}} onAnalyse={onAnalyse} />);
    fireEvent.click(knap('Spil selv'));
    fireEvent.click(knap('Alle linjer i Analyse →'));
    expect(onAnalyse).toHaveBeenCalledWith(SITUATIONER[4].eksempel);
  });
});

describe('lange hænder', () => {
  it('har fem og seks kort tættere, så Vest og Øst ikke rører feltet', () => {
    const lang = (kort: Rank[]) => render(<Haand plads="W" kort={kort} spillet={new Set()} />).container.querySelector('.un-haand')?.getAttribute('data-lang');
    expect(lang([12, 10, 9, 8])).toBeNull();
    expect(lang([12, 10, 9, 8, 7])).toBe('5');
    expect(lang([12, 11, 10, 9, 8, 7])).toBe('6');
  });
});

describe('Spørg mig', () => {
  const rigtig = () => {
    const svarene = SITUATIONER.flatMap((s) => s.spoergsmaal.map((q) => ({ s, tekst: (q.rigtig ?? s.rigtig).da })));
    const { s, tekst } = svarene.find((x) => screen.queryByRole('button', { name: x.tekst }))!;
    return { s, b: knap(tekst) };
  };

  it('bedømmer svaret, viser chancerne og bordet, og giver hverken XP eller dage i træk', () => {
    render(<Vist under="spoerg-mig" />);
    expect(screen.queryByRole('button', { name: 'Afspil' })).toBeNull();
    const { s, b } = rigtig();
    fireEvent.click(b);
    expect(document.body.textContent).toContain('✓ Rigtigt.');
    expect(document.querySelectorAll('.un-plan .un-tal')).toHaveLength(3);
    expect(knap('Afspil')).toBeTruthy();
    expect(gemt.univers).toEqual({ [s.id]: { raek: 1 } });
    expect(gemt.xp).toBe(0);
    expect(gemt.streak).toEqual(tom().streak);
    expect(document.body.textContent).toContain('Spørgsmål 1 af 5');
    fireEvent.click(knap('Næste spørgsmål'));
    expect(document.body.textContent).toContain('Spørgsmål 2 af 5');
    expect(document.querySelectorAll('.un-plan .un-tal')).toHaveLength(0);
  });

  it('slutter efter 5 spørgsmål med det, der sidder, og det, der er værd at se igen', () => {
    render(<Vist under="spoerg-mig" />);
    let forkert = '';
    for (let i = 0; i < RUNDE; i++) {
      const { s, b } = rigtig();
      if (i === 2) forkert = s.navn.da;
      fireEvent.click(i === 2 ? [...document.querySelectorAll('.un-plan')].find((x) => x !== b)! : b);
      fireEvent.click(knap(i < RUNDE - 1 ? 'Næste spørgsmål' : 'Se resultatet'));
    }
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('4 af 5 rigtige');
    const igen = within(screen.getByRole('list', { name: 'Værd at se igen' })).getAllByRole('button');
    expect(igen).toHaveLength(1);
    expect(igen[0].textContent).toContain(forkert);
    const sidder = within(screen.getByRole('list', { name: 'Det sidder' })).getAllByRole('button');
    expect(sidder).toHaveLength(4);
    sidder.forEach((b) => expect(b.textContent).toContain('Næsten lært'));
    // Den nye runde begynder med det forkerte.
    fireEvent.click(knap('Ny runde'));
    expect(document.body.textContent).toContain('Spørgsmål 1 af 5');
    expect(rigtig().s.navn.da).toBe(forkert);
  });

  it('fortsætter runden efter et kig i gennemgangen', () => {
    const { rerender } = render(<Vist under="spoerg-mig" />);
    fireEvent.click(rigtig().b);
    fireEvent.click(knap('Næste spørgsmål'));
    fireEvent.click(rigtig().b);
    const plan = document.querySelector('.un-plan.right')!.textContent;
    rerender(<Vist under="situation-1" />);
    rerender(<Vist under="hyppigste" />);
    fireEvent.click(knap('Fortsæt runden'));
    rerender(<Vist under="spoerg-mig" />);
    expect(document.body.textContent).toContain('Spørgsmål 2 af 5');
    expect(document.querySelector('.un-plan.right')!.textContent).toBe(plan);
  });

  it('spørger kun om situationen, når der spørges fra gennemgangen', () => {
    const { rerender } = render(<Vist under="situation-4" />);
    fireEvent.click(knap('Spørg mig om den'));
    rerender(<Vist under="spoerg-mig" />);
    const antal = SITUATIONER[3].spoergsmaal.length;
    for (let i = 0; i < antal; i++) {
      expect(document.body.textContent).toContain(`Spørgsmål ${i + 1} af ${antal}`);
      const { s, b } = rigtig();
      expect(s).toBe(SITUATIONER[3]);
      fireEvent.click(b);
      fireEvent.click(knap(i < antal - 1 ? 'Næste spørgsmål' : 'Se resultatet'));
    }
    expect(document.body.textContent).toContain('Alle svar var rigtige.');
    expect(screen.queryByRole('list', { name: 'Værd at se igen' })).toBeNull();
    expect(screen.getByRole('list', { name: 'Det sidder' }).textContent).toContain('✓ Lært');
  });

  it('gør en situation lært efter to rigtige i træk, og en lært situation bliver ved med at være det', () => {
    const id = SITUATIONER[0].id;
    let s = svar(tom(), id, true);
    s = svar(s, id, false);
    expect(statusFor(s, id)).toBe('i-gang');
    s = svar(svar(s, id, true), id, true);
    expect(statusFor(s, id)).toBe('laert');
    expect(statusFor(svar(s, id, false), id)).toBe('laert');
  });

  it('har kun sete situationer, det manglende først og intet spørgsmål to gange', () => {
    const rng = mulberry32(1);
    const laer = (s: FbSaved, id: string) => svar(svar(s, id, true), id, true);
    let s = tom();
    for (const x of SITUATIONER.slice(0, 6)) s = laer(s, x.id);
    s = svar(s, SITUATIONER[6].id, true);
    s = svar(s, SITUATIONER[7].id, false);
    for (let i = 0; i < 50; i++) {
      const r = nyRunde(s, rng);
      expect(r.spoergsmaal.map((q) => SITUATIONER.indexOf(q.situation)).slice(0, 2)).toEqual([7, 6]);
      expect(new Set(r.spoergsmaal.map((q) => q.situation)).size).toBe(RUNDE);
      expect(r.spoergsmaal.every((q) => SITUATIONER.indexOf(q.situation) < 8)).toBe(true);
      r.spoergsmaal.forEach((q) => expect([...q.orden].sort()).toEqual([0, 1, 2]));
    }
    // En lært situation med et forkert svar kommer først i den næste runde med et andet spørgsmål.
    const foer = nyRunde(s, rng);
    const efter = nyRunde(s, rng, { foer: { ...foer, svar: foer.spoergsmaal.map((_, i) => ({ plan: i === 4 ? 1 : 0, laert: false })) } });
    expect(efter.spoergsmaal[0].situation).toBe(foer.spoergsmaal[4].situation);
    expect(efter.spoergsmaal[0].nummer).not.toBe(foer.spoergsmaal[4].nummer);
  });

  it('er kortere, når kun få situationer er set, og stiller ikke den samme situation to gange i træk', () => {
    const rng = mulberry32(2);
    const en = svar(tom(), SITUATIONER[0].id, false);
    expect(rundensLaengde(en)).toBe(3);
    expect(new Set(nyRunde(en, rng).spoergsmaal.map((q) => q.nummer)).size).toBe(3);
    const to = svar(en, SITUATIONER[1].id, false);
    for (let i = 0; i < 20; i++) {
      const r = nyRunde(to, rng).spoergsmaal;
      expect(r).toHaveLength(rundensLaengde(to));
      expect(new Set(r.map((q) => `${q.situation.id}${q.nummer}`)).size).toBe(RUNDE);
      for (let k = 1; k < r.length; k++) expect(r[k].situation).not.toBe(r[k - 1].situation);
    }
    expect(resultatet({ spoergsmaal: nyRunde(to, rng).spoergsmaal, svar: [], nr: 0 })).toEqual({ rigtige: 0, igen: [], sidder: [] });
  });
});

describe('de gemte data', () => {
  it('læses igen, og data uden feltet er uændrede', () => {
    const l = lager();
    saveFbSaved(l, svar(tom(), SITUATIONER[0].id, true));
    expect(loadFbSaved(l).univers).toEqual({ [SITUATIONER[0].id]: { raek: 1 } });
    expect(tom().univers).toBeUndefined();
  });
});

describe('på engelsk', () => {
  const DANSK = /[æøåÆØÅ]|\b(og|af|til|med|ikke|eller|kort|stik|bordet|fra|mod|knibning|ingen|hvor|svar|spilles)\b/i;
  it('har intet dansk på nogen skærm', () => {
    setLang('en');
    for (const under of ['hyppigste', 'spoerg-mig', ...SITUATIONER.map((_, i) => `situation-${i + 1}`)]) {
      render(<Vist under={under} />);
      while (screen.queryByRole('button', { name: 'Whole trick' }) && !(knap('Whole trick') as HTMLButtonElement).disabled) {
        fireEvent.click(knap('Whole trick'));
        expect(document.body.textContent!.match(DANSK)?.[0], under).toBeUndefined();
      }
      if (under === 'spoerg-mig')
        while (document.querySelector('.un-plan')) {
          fireEvent.click(document.querySelector('.un-plan')!);
          expect(document.body.textContent!.match(DANSK)?.[0], under).toBeUndefined();
          fireEvent.click(knap(/^(Next question|See the result)$/));
        }
      if (under.startsWith('situation')) {
        fireEvent.click(knap('Play it yourself'));
        let kort: Element | null;
        while ((kort = document.querySelector('.un-spilbar button[aria-disabled="false"]'))) {
          expect(document.body.textContent!.match(DANSK)?.[0], under).toBeUndefined();
          fireEvent.click(kort);
        }
      }
      expect(document.body.textContent!.match(DANSK)?.[0], under).toBeUndefined();
      cleanup();
    }
  });
});
