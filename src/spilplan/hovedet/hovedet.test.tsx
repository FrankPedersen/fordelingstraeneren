// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { setLang } from '../../i18n';
import { haender } from '../dds/dds';
import { SVAR } from '../trumf/trumf';
import { SPIL as BLOKADER } from '../blokade/blokade';
import { defaultSpSaved, readSpSaved, type SpSaved } from '../storage';
import { SPIL as TRAVLT, alleHaender, hvorfor } from '../travlt/travlt';
import { SPIL as TRUMF } from '../trumf/trumf';
import { ALLE_SPIL, FARER, RUNDE, NYE, SPIL_EFTER_FARE, erFaren, fareFor, kendte, oplysning, vaelgRunde } from './hovedet';
import { Hovedet, opgaveFor } from './ui/Hovedet';

afterEach(() => {
  cleanup();
  setLang('da');
});

describe('Med hovedet ved bordet: faren pr. spil', () => {
  it('peger på spil, der findes, og intet spil har to farer', () => {
    const findes = [...TRUMF.map((p) => `trumf:${p.id}`), ...BLOKADER.map((p) => `blokade:${p.id}`), ...TRAVLT.map((p) => `travlt:${p.id}`), ...NYE.map((p) => `ny:${p.id}`)];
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

  it('lader de ekstra spil fylde omkring 30 % af pladserne', () => {
    const pladser = Array.from({ length: 1000 }, (_, i) => vaelgRunde([], i + 1)).flat();
    const andel = pladser.filter((s) => s.startsWith('ny:')).length / pladser.length;
    expect(andel).toBeGreaterThan(0.27);
    expect(andel).toBeLessThan(0.33);
  });

  it('forklarer hold-up med esset i den farve, der rejses', () => {
    for (const p of TRAVLT.filter((x) => x.type === 'holdup')) {
      const h = alleHaender(p);
      const tekster = hvorfor(p).map((t) => t.da).join(' ');
      for (const m of tekster.matchAll(/esset i ([♠♥♦♣])/g)) expect([...h.N, ...h.S], p.id).not.toContain(`${'SHDC'['♠♥♦♣'.indexOf(m[1])]}A`);
    }
  });
});

describe('Med hovedet ved bordet: de ekstra spil', () => {
  const rang = '23456789TJQKA';

  it('har 52 kort, udspillet hos Vest og tal, hvor planen holder mindst tre ud af fire og tydeligt oftere end fristelsen', () => {
    expect(new Set(NYE.map((p) => p.id)).size).toBe(NYE.length);
    expect(new Set(NYE.map((p) => `${p.nord}|${p.syd}`)).size).toBe(NYE.length);
    for (const p of NYE) {
      const h = haender(p.fordeling);
      expect(new Set([...h.N, ...h.E, ...h.S, ...h.W]).size, p.id).toBe(52);
      expect(h.W, p.id).toContain(p.udspil);
      const [, oest, , vest] = p.fordeling.split(' ');
      const ens = haender(`N:${p.nord} ${oest} ${p.syd} ${vest}`);
      expect([...h.N].sort(), p.id).toEqual([...ens.N].sort());
      expect([...h.S].sort(), p.id).toEqual([...ens.S].sort());
      expect(SVAR, p.id).toContain(p.svar);
      expect(SVAR, p.id).toContain(p.fristelse);
      expect(p.fristelse, p.id).not.toBe(p.svar);
      expect(p.tal.af, p.id).toBe(100);
      expect(p.tal.rigtig, p.id).toBeGreaterThanOrEqual(75);
      expect(100 - p.tal.anden, p.id).toBeGreaterThanOrEqual(2 * (100 - p.tal.rigtig));
    }
  });

  it('siger "ti topstik", hvor faren er ingen, kun når der er ti', () => {
    for (const p of NYE.filter((x) => x.fare === 'ingen')) {
      const [n, s] = [p.nord.split('.'), p.syd.split('.')];
      let stik = 0;
      n.forEach((farve, i) => {
        const faelles = farve + s[i];
        let top = 0;
        while (top < 13 && faelles.includes(rang[12 - top])) top++;
        const lang = Math.max(farve.length, s[i].length);
        stik += 'SHDC'[i] === p.kontrakt[1] && top >= 3 ? lang : Math.min(top, lang);
      });
      expect(stik, p.id).toBe(10);
    }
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
