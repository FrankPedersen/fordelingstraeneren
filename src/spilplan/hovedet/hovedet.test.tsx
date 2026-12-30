// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../../i18n';
import { SPIL as BLOKADER } from '../blokade/blokade';
import { defaultSpSaved, readSpSaved, type SpSaved } from '../storage';
import { SPIL as TRAVLT } from '../travlt/travlt';
import { SPIL as TRUMF } from '../trumf/trumf';
import { ALLE_SPIL, FARER, RUNDE, SPIL_EFTER_FARE, erFaren, fareFor, kendte, oplysning, vaelgRunde } from './hovedet';
import { Hovedet, opgaveFor } from './ui/Hovedet';

afterEach(() => {
  cleanup();
  setLang('da');
});

describe('Med hovedet ved bordet: faren pr. spil', () => {
  it('peger på spil, der findes, og intet spil har to farer', () => {
    const findes = [...TRUMF.map((p) => `trumf:${p.id}`), ...BLOKADER.map((p) => `blokade:${p.id}`), ...TRAVLT.map((p) => `travlt:${p.id}`)];
    for (const s of ALLE_SPIL) expect(findes, s).toContain(s);
    expect(new Set(ALLE_SPIL).size).toBe(ALLE_SPIL.length);
    for (const f of FARER) expect(SPIL_EFTER_FARE[f].length, f).toBeGreaterThanOrEqual(3);
  });

  it('følger øvelsernes egne data: hold-up "straks" og "lige meget" er ingen fare, "du har travlt" er ikke', () => {
    for (const p of TRAVLT) {
      const s = `travlt:${p.id}`;
      if (!ALLE_SPIL.includes(s)) continue;
      if (p.type === 'farlig') expect(fareFor(s), s).toBe(p.facit === 2 ? 'ingen' : 'farlig');
      if (p.type === 'tempo') expect([fareFor(s), p.facit], s).toEqual(['foerst', 0]);
    }
    for (const p of TRUMF) if (ALLE_SPIL.includes(`trumf:${p.id}`)) expect(p.svar, p.id).toBe({ trumf: 'trumf', foerst: 'afkast', ingen: 'traek' }[fareFor(`trumf:${p.id}`) as 'trumf']);
  });

  it('giver et spørgsmål og svar til hvert spil på begge sprog, og spørgsmålet røber ikke oplysningerne to gange', () => {
    for (const sprog of ['da', 'en'] as const) {
      setLang(sprog);
      for (const s of ALLE_SPIL) {
        const o = opgaveFor(s);
        expect(o.spoergsmaal.endsWith('?'), s).toBe(true);
        expect(o.svar.length, s).toBeGreaterThanOrEqual(2);
        expect(o.svar[o.rigtig], s).toBeTruthy();
      }
    }
    expect(oplysning('Vest har ♣E. Hvilken modspiller må ikke komme ind?')).toBe('Vest har ♣E.');
    expect(oplysning('Hvor mange gange?')).toBe('');
  });

  it('godtager begge svar, hvor begge kan forsvares, og regner øvelsernes løste spil som kendte', () => {
    expect(erFaren('travlt:h1', 'farlig') && erFaren('travlt:h1', 'foerst')).toBe(true);
    expect(erFaren('blokade:d04', 'ingen') && erFaren('blokade:d04', 'foerst')).toBe(true);
    expect(erFaren('trumf:v01', 'foerst')).toBe(false);
    expect(kendte({ hovedet: ['trumf:v01'], blokade: ['k01'] })).toEqual(['trumf:v01', 'blokade:k01']);
  });

  it('vælger fem forskellige spil, helst nye', () => {
    for (let seed = 1; seed < 50; seed++) expect(new Set(vaelgRunde([], seed)).size).toBe(RUNDE);
    const fundet = ALLE_SPIL.slice(0, ALLE_SPIL.length - 1);
    const sidste = ALLE_SPIL[ALLE_SPIL.length - 1];
    let set = false;
    for (let seed = 1; seed < 200 && !set; seed++) set = vaelgRunde(fundet, seed).includes(sidste);
    expect(set).toBe(true);
  });
});

describe('Med hovedet ved bordet: skærmen', () => {
  const vis = (runde: string[], saved: SpSaved = defaultSpSaved()) => {
    let nu = saved;
    const gemt: SpSaved[] = [];
    const tegn = () => <Hovedet saved={nu} update={(n) => ((nu = n), gemt.push(n), r.rerender(tegn()))} onTilbage={() => {}} runde={runde} />;
    const r = render(tegn());
    return { gemt, nu: () => nu };
  };
  const tryk = (selector: string) => fireEvent.click(document.querySelector(selector)!);

  it('spørger om faren først, viser begge domme efter trin 2 og gemmer den fundne fare', () => {
    const { nu } = vis(['trumf:v01']);
    expect(screen.queryByText('Hvad gør du først?')).toBeNull();
    tryk('[data-fare="trumf"]');
    expect(screen.getByText('Hvad gør du først?')).toBeTruthy();
    expect(document.querySelector('[data-ok]')).toBeNull();
    tryk(`[data-svar="${opgaveFor('trumf:v01').rigtig}"]`);
    expect(document.querySelectorAll('[data-ok="true"]')).toHaveLength(2);
    expect(nu().xp).toBe(5);
    expect(nu().hovedet).toEqual(['trumf:v01']);
    expect(nu().trumf).toBeUndefined();
    expect(readSpSaved(JSON.parse(JSON.stringify(nu()))).saved.hovedet).toEqual(['trumf:v01']);
    fireEvent.click(screen.getByRole('button', { name: 'Afslut runden' }));
    expect(screen.getByText('1 af 1 farer og 1 af 1 planer var rigtige.')).toBeTruthy();
  });

  it('giver ingen XP ved forkert fare eller en fare, der er fundet før', () => {
    const forkert = vis(['blokade:k01']);
    tryk('[data-fare="trumf"]');
    tryk('[data-svar="0"]');
    expect(document.querySelector('[data-ok="false"]')).toBeTruthy();
    expect(forkert.gemt).toEqual([]);
    cleanup();
    const igen = vis(['travlt:f1'], { ...defaultSpSaved(), hovedet: ['travlt:f1'] });
    tryk('[data-fare="farlig"]');
    tryk('[data-svar="1"]');
    expect(igen.gemt).toEqual([]);
  });

  it('skjuler modparternes hænder i "Hvem har travlt?", til begge trin er besvaret', () => {
    vis(['travlt:h1']);
    expect(document.querySelectorAll('.sp-skjult')).toHaveLength(2);
    tryk('[data-fare="farlig"]');
    expect(document.querySelectorAll('.sp-skjult')).toHaveLength(2);
    tryk('[data-svar="0"]');
    expect(document.querySelectorAll('.sp-skjult')).toHaveLength(0);
  });
});
