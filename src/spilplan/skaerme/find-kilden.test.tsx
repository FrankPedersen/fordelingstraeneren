// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { bedoem } from '../model/dom';
import { bogensOpgave } from '../model/opgaver';
import { celler, data, dom, domElement, farveKnapper, klik, raekker, svarPaa, vaelg, visOpgave } from './hjaelp';

/*
 * Accepttest 7 i SPEC-spilplan.md, trin 3: Find kilden giver rigtigt, halvt og forkert med farvernes fire tilstande;
 * Svar uden valg giver forkert (Franks valg).
 *
 * Eksemplet er bogens spil 1 (board 10–11C): kilderne er ♣ og ♦, ♠ og ♥ er ikke kilder.
 *
 * Grænsefladen står øverst i hjaelp.tsx: fire farveknapper ♠ ♥ ♦ ♣ med `aria-pressed`, knappen "Svar" (aktiv også
 * uden valg), dommen med `data-dom` og ✓, ½ eller ✕, "Dit valg: …", farvernes `data-tilstand` med teksten ("✓ kilde",
 * "kilde · mangler", "ikke kilde", "ikke kilde · valgt") og markeringen "✓ dit valg" / "ikke valgt" i tabellen over
 * kilderne. Dommens farver (ok, `fb-hit`, `fb-miss`) og kanterne tjekkes i Chrome (`tjek-bred-layout.mjs --spilplan`).
 */

afterEach(() => cleanup());

const spil1 = () => bogensOpgave(3, data());
const TILSTAND = { kilde: '✓ kilde', mangler: 'kilde · mangler', 'ikke-kilde': 'ikke kilde', 'valgt-ikke-kilde': 'ikke kilde · valgt' } as const;

/** Farveknappernes tilstand og tekst efter svaret. */
function tilstande(): { tilstand: string; tekst: string }[] {
  return farveKnapper().map((b) => ({ tilstand: b.dataset.tilstand ?? '', tekst: (b.textContent ?? '').replace(/\s+/g, ' ').trim() }));
}

function facitMed(farver: number[]) {
  const o = spil1();
  const svar = svarPaa(o, () => vaelg(farver));
  expect(svar).toEqual({ farver: [...farver].sort((a, b) => a - b) });
  cleanup();
  visOpgave(o, { svar });
  return { o, svar };
}

describe('Find kilden: dommen og farvernes tilstande (accepttest 7, trin 3)', () => {
  it('opgaven: fire farveknapper med aria-pressed, der slås til og fra; Svar er aktiv uden valg', () => {
    visOpgave(spil1());
    const k = farveKnapper();
    for (const b of k) expect(b.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(k[3]);
    expect(farveKnapper()[3].getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(farveKnapper()[3]);
    expect(farveKnapper()[3].getAttribute('aria-pressed')).toBe('false');
    const svar = screen.getByRole('button', { name: 'Svar' }) as HTMLButtonElement;
    expect(svar.disabled).toBe(false);
    expect(domElement()).toBeNull();
  });

  it('rigtigt: ♦ og ♣ valgt; ✓ og "Rigtigt: kilderne er ♦ og ♣."', () => {
    const { o, svar } = facitMed([2, 3]);
    expect(dom()).toBe('rigtigt');
    expect(domElement()!.textContent).toContain('✓');
    expect(screen.getByRole('heading', { name: bedoem(o, svar).tekst.da })).toBeTruthy();
    expect(bedoem(o, svar).tekst.da).toBe('Rigtigt: kilderne er ♦ og ♣.');
    expect(tilstande()).toEqual([
      { tilstand: 'ikke-kilde', tekst: `♠ ${TILSTAND['ikke-kilde']}` },
      { tilstand: 'ikke-kilde', tekst: `♥ ${TILSTAND['ikke-kilde']}` },
      { tilstand: 'kilde', tekst: `♦ ${TILSTAND.kilde}` },
      { tilstand: 'kilde', tekst: `♣ ${TILSTAND.kilde}` },
    ]);
  });

  it('halvt: kun ♣ valgt; ½, "Dit valg: ♣", ♦ "kilde · mangler" og "✓ dit valg" / "ikke valgt" i tabellen (board 11C)', () => {
    const { o, svar } = facitMed([3]);
    expect(dom()).toBe('halvt');
    expect(domElement()!.textContent).toContain('½');
    expect(screen.getByRole('heading', { name: 'Halvt rigtigt: ♣ er en kilde, men ♦ mangler.' })).toBeTruthy();
    expect(bedoem(o, svar).dom).toBe('halvt');
    expect(document.body.textContent).toContain('Dit valg: ♣');
    expect(tilstande().map((t) => t.tilstand)).toEqual(['ikke-kilde', 'ikke-kilde', 'mangler', 'kilde']);
    expect(tilstande()[2].tekst).toBe(`♦ ${TILSTAND.mangler}`);
    const tabel = screen.getAllByRole('table')[1];
    const [klor, ruder] = raekker(tabel);
    expect(celler(klor)[0]).toBe('♣');
    expect(celler(klor)[1]).toContain('✓ditvalg');
    expect(celler(ruder)[0]).toBe('♦');
    expect(celler(ruder)[1]).toContain('ikkevalgt');
  });

  it('forkert: ♠ og ♣ valgt; ✕, "Forkert: ♠ er ikke en kilde. Kilderne er ♦ og ♣." og ♠ "ikke kilde · valgt"', () => {
    facitMed([0, 3]);
    expect(dom()).toBe('forkert');
    expect(domElement()!.textContent).toContain('✕');
    expect(screen.getByRole('heading', { name: 'Forkert: ♠ er ikke en kilde. Kilderne er ♦ og ♣.' })).toBeTruthy();
    expect(tilstande().map((t) => t.tilstand)).toEqual(['valgt-ikke-kilde', 'ikke-kilde', 'mangler', 'kilde']);
    expect(tilstande()[0].tekst).toBe(`♠ ${TILSTAND['valgt-ikke-kilde']}`);
  });

  it('Svar uden valg giver forkert: "Forkert: ingen farve er valgt. Kilderne er ♦ og ♣."', () => {
    const o = spil1();
    const svar = svarPaa(o, () => klik('Svar'));
    expect(svar).toEqual({ farver: [] });
    cleanup();
    visOpgave(o, { svar });
    expect(dom()).toBe('forkert');
    expect(screen.getByRole('heading', { name: 'Forkert: ingen farve er valgt. Kilderne er ♦ og ♣.' })).toBeTruthy();
    expect(tilstande().map((t) => t.tilstand)).toEqual(['ikke-kilde', 'ikke-kilde', 'mangler', 'mangler']);
  });
});
