// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '../../i18n';
import { bydeform } from '../../sprog/bydeform';
import { danishTexts } from '../../sprog/danskTekst';
import { fund } from '../../sprog/fagord';
import type { Svar } from '../model/dom';
import { bogensOpgave, type SpilplanOpgave } from '../model/opgaver';
import SpilplanScreen from '../ui/SpilplanScreen';
import { BOG_TYPE, data, haandTekst, klik, opgaveFra, opgaveRef, sporNavn, taet, visOpgave } from './hjaelp';

/*
 * Accepttest 9 i SPEC-spilplan.md, trin 3: ingen dansk tekst på de engelske skærme; fagordstesten, bydeformstesten og
 * sprogtjekket er grønne.
 *
 * - De eksisterende sprogtjek (`src/sprog/sprog.test.ts` og `src/sprog/bydeform.test.ts`) læser al dansk tekst i
 *   kildekoden med `danishTexts()`; testen her sikrer, at Spilplans skærme er med, og kører de samme regler på den tekst,
 *   skærmene viser, også den, modellen sætter sammen (dommene, regnskabet, kilderne og opgave 0-linjen).
 * - Engelsk: ingen dansk tekst på skærmene, i ⓘ eller i aria-label, og kortene står med A K Q J (ikke E K D B).
 * - Stavekontrollen køres med hånden før udgivelsen (`node scripts/sprogtjek.ts`, repoets CLAUDE.md); session 3c.
 *
 * Grænsefladen står øverst i hjaelp.tsx. På engelsk hedder knapperne "Settings" og "Help: …".
 */

/** Danske ord, der ikke må stå på en engelsk skærm, med Spilplans egne ("chance" er også engelsk og er ikke med). */
const DANSK_ORD =
  /[æøåÆØÅ]|\b(og|af|til|med|ikke|eller|kort|bordet|hånden|ingen|hvor|hvad|næste|svar|dit|valg|stik|sikre|sikker|tabere|taber|kilde|kilden|kilder|kilderne|farve|farven|farver|sans|underskud|underskuddet|etablering|kipning|trumfning|trumfhånden|trumf|spar|hjerter|ruder|klør|rigtigt|halvt|forkert|fordelinger|chancen|mangler|kræver|råd|nord|syd|vest|bogens|regel|regnskabet|tempoet|pointe|tallene|dagens|opgave|vælg|selv|indstillinger|dine)\b/i;
/**
 * Danske honnører efter et farvesymbol (♠ ED5, ♦ D986, ♠ KD5): kortene står sorteret, så E, D eller B kommer efter de
 * honnører, sprogene deler. Uden i-flaget, så et ord som "♠ Establishment" i en tabelrække ikke tæller.
 */
const DANSK_KORT = /[♠♥♦♣]\s*[AKQJ]*[EDB](?![a-z])/;
const danskI = (t: string): RegExpMatchArray | null => t.match(DANSK_ORD) ?? t.match(DANSK_KORT);

const ingenting = () => {};

/** Opgaverne, skærmene vises med: bogens spil og datasættets eksempler fra specen, alle fire typer. */
function eksempler(): { navn: string; o: SpilplanOpgave; svar: Svar[] }[] {
  const d = data();
  const tal = (o: SpilplanOpgave): Svar[] => [{ tal: o.svar as number }, { tal: (o.svar as number) + 1 }];
  const farver = (o: SpilplanOpgave): Svar[] => [{ farver: o.svar as number[] }, { farver: (o.svar as number[]).slice(1) }, { farver: [] }, { farver: [0, 1, 2, 3] }];
  const ud: { navn: string; o: SpilplanOpgave }[] = [
    ...[5, 2, 1].map((spil) => ({ navn: `bogens spil ${spil}`, o: bogensOpgave(BOG_TYPE[spil], d) })),
    { navn: 'opgave 0, 3NT-opgave 1 ♦', o: opgaveFra(0, opgaveRef('3NT', 1), 2) },
    { navn: 'opgave 0, 4M-opgave 1 ♥', o: opgaveFra(0, opgaveRef('4M', 1), 1) },
    { navn: 'opgave 1, 3NT-opgave 1', o: opgaveFra(1, opgaveRef('3NT', 1)) },
    { navn: 'opgave 1, 3NT-opgave 2', o: opgaveFra(1, opgaveRef('3NT', 2)) },
    { navn: 'opgave 2, 4M-opgave 1', o: opgaveFra(2, opgaveRef('4M', 1)) },
    { navn: 'opgave 2, 4M-opgave 2', o: opgaveFra(2, opgaveRef('4M', 2)) },
    { navn: 'opgave 3, 3NT-opgave 10', o: opgaveFra(3, opgaveRef('3NT', 10)) },
    { navn: 'opgave 3, 4M-opgave 3', o: opgaveFra(3, opgaveRef('4M', 3)) },
  ];
  return ud.map((x) => ({ ...x, svar: x.o.nr === 3 ? farver(x.o) : tal(x.o) }));
}

const aabnHjaelp = () => {
  for (const b of screen.queryAllByRole('button', { name: /^(Hjælp|Help): / })) if (b.getAttribute('aria-expanded') !== 'true') fireEvent.click(b);
  for (const d of document.querySelectorAll('details')) d.open = true;
};

/** Spilplans skærme én ad gangen på sproget: sporets forside, Indstillinger og hver eksempelopgave før og efter svaret. */
async function hverSkaerm(sprog: 'da' | 'en', tjek: (hvor: string) => void): Promise<number> {
  let n = 0;
  setLang(sprog);
  render(<SpilplanScreen onBack={ingenting} />);
  await screen.findByRole('heading', { name: sporNavn(), level: 1 }, { timeout: 10_000 });
  aabnHjaelp();
  tjek('sporets forside');
  klik(sprog === 'da' ? 'Indstillinger' : 'Settings');
  aabnHjaelp();
  tjek('Indstillinger');
  n += 2;
  cleanup();
  for (const { navn, o, svar } of eksempler()) {
    visOpgave(o, { art: 'dagens', nummer: 2 });
    aabnHjaelp();
    tjek(`${navn}: opgaven`);
    cleanup();
    for (const s of svar) {
      visOpgave(o, { svar: s });
      aabnHjaelp();
      tjek(`${navn}: facit med ${JSON.stringify(s)}`);
      cleanup();
      n++;
    }
    n++;
  }
  setLang('da');
  return n;
}

function engelsk(hvor: string) {
  // Appens navn står på dansk på begge sprog (som i src/app/i18n.test.tsx).
  const tekst = (document.body.textContent ?? '').replace(/Fordelingstræneren/g, '');
  const fundet = danskI(tekst);
  expect(fundet?.[0], `${hvor}: ${fundet ? tekst.slice(Math.max(0, (fundet.index ?? 0) - 60), (fundet.index ?? 0) + 60) : ''}`).toBeUndefined();
  for (const el of document.body.querySelectorAll('[aria-label]')) {
    const label = el.getAttribute('aria-label') ?? '';
    expect(danskI(label.replace(/Fordelingstræneren/g, ''))?.[0], `${hvor}: aria-label "${label}"`).toBeUndefined();
  }
}

function dansk(hvor: string) {
  const tekst = document.body.textContent ?? '';
  expect(fund(tekst).map((f) => `"${f.word}" (husets ord: ${f.house})`), `${hvor}: husets ord`).toEqual([]);
  for (const p of document.body.querySelectorAll('p, li')) {
    expect(bydeform((p.textContent ?? '').trim()), `${hvor}: beskrivende form i "${p.textContent}"`).toEqual([]);
  }
}

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  window.scrollTo = vi.fn();
  localStorage.clear();
});
afterEach(() => {
  cleanup();
  setLang('da');
});

describe('Sproget på Spilplans skærme (accepttest 9, trin 3)', () => {
  it('de eksisterende sprogtjek læser Spilplans skærme', () => {
    const filer = danishTexts().map((t) => t.file);
    expect(filer).toContain('src/spilplan/ui/SpilplanScreen.tsx');
    expect(filer).toContain('src/spilplan/ui/Opgave.tsx');
  }, 30_000);

  it('dansk: husets ord og beskrivende form i den tekst, alle skærme viser, også i ⓘ og Om tallene', async () => {
    expect(await hverSkaerm('da', dansk)).toBeGreaterThan(30);
  }, 120_000);

  it('engelsk: ingen dansk tekst på skærmene, i ⓘ eller i aria-label', async () => {
    expect(await hverSkaerm('en', engelsk)).toBeGreaterThan(30);
  }, 120_000);

  it('engelsk: kortene står med A K Q J, også i facits tabel og i alle fire hænder', () => {
    setLang('en');
    const o = bogensOpgave(3, data());
    visOpgave(o, { svar: { farver: [3] } });
    const tekst = taet(document.body.textContent);
    for (const h of [o.haender.nord, o.haender.syd, o.haender.vest, o.haender.oest]) {
      expect(tekst).toContain(haandTekst(h, 'en'));
      expect(tekst).not.toContain(haandTekst(h, 'da'));
    }
  });

  it('testen kan se forskel', () => {
    document.body.innerHTML = '<p>The trump hand has 4 tabere.</p>';
    expect(() => engelsk('engelsk')).toThrow();
    document.body.innerHTML = '<table><tr><td>♠</td><td>ED5</td></tr></table>';
    expect(() => engelsk('kortene')).toThrow();
    document.body.innerHTML = '<p>The trump hand has 4 losers; ♠ AQ5.</p>';
    expect(() => engelsk('engelsk')).not.toThrow();
    document.body.innerHTML = '<table><tr><td>♠</td><td>Establishment</td><td>sure</td></tr></table><p>The chance is 95.16%.</p>';
    expect(() => engelsk('engelsk tabel')).not.toThrow();
    document.body.innerHTML = '<p>Tæl de sikre stik.</p>';
    expect(() => dansk('bydeform')).toThrow();
    document.body.innerHTML = '<p>Spilføreren tager et snit mod kongen.</p>';
    expect(() => dansk('husets ord')).toThrow();
    document.body.innerHTML = '<p>Du har 8 sikre stik og skal bruge 9.</p>';
    expect(() => dansk('dansk')).not.toThrow();
  });
});
