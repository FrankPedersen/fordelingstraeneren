// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import tokens from '../../design/tokens.json';
import { defaultSaved, STORAGE_KEY } from '../engine/storage';
import { setLang } from '../i18n';
import App from './App';

// SPEC-forside-bred.md, del 2: forsiden fra 1000 px. Selve layoutet ses i en rigtig browser (skærmbillederne ved 390,
// 900, 1024 og 1440 px); her låses markuppen, som CSS'en bygger på, og at det brede layout kun gælder fra 1000 px.
// Modspil (SPEC-modspil.md, trin 2) er den fjerde gruppe med det sjette kort; rettet fra tre grupper og fem kort med
// Franks godkendelse 18. nov. 2026, og fra tre til to kolonner, så de fire grupper står 2 × 2 (Franks svar 2, 18. nov.).

// Vitest tømmer .css-filer ved import, så styles.css læses fra disken (som i tokens.test.ts). I jsdom er import.meta.url
// ikke en fil, så stien regnes fra repoets rod, hvor testene køres.
const nodeFs = 'node:fs';
const fs = (await import(/* @vite-ignore */ nodeFs)) as { readFileSync(path: string, encoding: 'utf8'): string };
const cwd = (globalThis as unknown as { process: { cwd(): string } }).process.cwd();
// Afstande og hjørner står som variabler fra tokens.css; de slås op, så testen stadig låser målene i px.
const faelles = new Map([...fs.readFileSync(`${cwd}/src/tokens.css`, 'utf8').matchAll(/(--sg-(?:space|radius)-[\w-]+):([^;]+);/g)].map((m) => [m[1], m[2]]));
const css = fs
  .readFileSync(`${cwd}/src/ui/styles.css`, 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/var\((--sg-(?:space|radius)-[\w-]+)\)/g, (hele, navn: string) => faelles.get(navn) ?? hele);

/** Reglerne i en CSS-tekst som [selektor, erklæringer]; en @media-blok springes over og står i `media`. */
function rules(text: string): { rules: [string, string][]; media: Map<string, string> } {
  const out: [string, string][] = [];
  const media = new Map<string, string>();
  let i = 0;
  while (i < text.length) {
    const open = text.indexOf('{', i);
    if (open < 0) break;
    const head = text.slice(i, open).trim();
    let depth = 1;
    let j = open + 1;
    while (depth > 0 && j < text.length) {
      if (text[j] === '{') depth++;
      else if (text[j] === '}') depth--;
      j++;
    }
    const body = text.slice(open + 1, j - 1);
    if (head.startsWith('@media')) media.set(head, (media.get(head) ?? '') + body);
    else out.push([head, body.trim()]);
    i = j;
  }
  return { rules: out, media };
}

const top = rules(css);
const wideHead = [...top.media.keys()].find((h) => /min-width:\s*1000px/.test(h));
const wide = wideHead ? rules(top.media.get(wideHead)!).rules : [];
/** Erklæringerne for en selektor i det brede layout (alle regler, hvor selektoren står i listen). */
const wideDecl = (selector: string) =>
  wide
    .filter(([s]) => s.split(',').map((x) => x.trim()).includes(selector))
    .map(([, d]) => d)
    .join(';');
/** Den nye klasse .home (ikke .home-group, .home-head osv.) og beholderen .home-groups. */
const mentionsWide = (selector: string) => /\.home(?![\w-])|\.home-groups/.test(selector);

beforeEach(() => {
  window.scrollTo = vi.fn();
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  // Fordeling har en session, så forsiden viser I dag (ikke Velkomst).
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({ ...defaultSaved(), sessions: [{ day: '2026-10-29', ms: 300000, correct: 10, total: 12, cpm: 20 }] }),
  );
});
afterEach(() => {
  cleanup();
  setLang('da');
});

describe('Forsiden fra 1000 px (SPEC-forside-bred.md, del 2)', () => {
  it('forsidens rod har klassen home, og grupperne står i én omsluttende div i samme rækkefølge som før', () => {
    render(<App />);
    const main = document.querySelector('main')!;
    expect([...main.classList]).toEqual(['screen', 'home']);
    const groups = main.querySelector(':scope > .home-groups')!;
    expect(groups).toBeTruthy();
    expect([...groups.children].map((c) => `${c.tagName}.${c.className}`)).toEqual(['SECTION.home-group', 'SECTION.home-group', 'SECTION.home-group', 'SECTION.home-group']);
    expect([...groups.querySelectorAll(':scope > section > .with-info > h2')].map((h) => h.textContent)).toEqual(['Optælling', 'Spilføring', 'Modspil', 'Vurdering']);
    // I dag står før grupperne, Vejledning og Indstillinger efter.
    const today = main.querySelector('[aria-labelledby="today"]')!;
    expect(today.compareDocumentPosition(groups) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(groups.nextElementSibling?.querySelector('h2')?.textContent).toBe('Vejledning');
  });

  // Fra del 4 af ../SPEC-navigation-og-layout.md er sporkortene links uden ⓘ, og sporets hjælp er et emne i gruppens ⓘ
  // (før: kortet, dets ⓘ og forklaringen under kortet).
  it('sporkortene står som links efter gruppens overskrift, og gruppens ⓘ forklarer gruppen og dens spor', () => {
    render(<App />);
    const cards = [...document.querySelectorAll('.home-groups section.home-group > .track-card')];
    expect(cards.length).toBe(7);
    for (const card of cards) {
      expect(card.matches('a.track-card')).toBe(true);
      expect(card.querySelector('.info-btn')).toBeNull();
      const head = card.parentElement!.firstElementChild!;
      expect(head.matches('.with-info') && !!head.querySelector('h2')).toBe(true);
      const button = head.querySelector('button.info-btn') as HTMLButtonElement;
      fireEvent.click(button);
      const titler = [...head.querySelectorAll('.info-item > strong')].map((s) => s.textContent);
      // Modspil: gruppen og sporet hedder det samme, så gruppens ⓘ har kun sporets tekst uden overskrift
      // (../SPEC-navigation-og-layout.md, del 4, rådgiverens svar 3).
      if (card.getAttribute('aria-label') === 'Modspil') {
        expect(titler).toEqual([]);
        expect(document.getElementById(button.getAttribute('aria-controls')!)!.textContent).toMatch(/^Et selvstændigt spor om at tælle og aflæse som modspiller/);
      } else expect(titler).toContain(card.getAttribute('aria-label'));
      fireEvent.click(button);
    }
  });

  it('siden har sitets brede mål, og indholdet er 1152px (docs/DESIGN.md, Sidebredder)', () => {
    expect(fs.readFileSync(`${cwd}/src/tokens.css`, 'utf8')).toMatch(/--sg-side-bred:\s*1200px;/);
    expect(tokens.size.tokens.find((t) => t.name === 'wide-width')?.value).toBe('1152px');
  });

  it('under 1000 px er forsiden som i dag: uden for @media (min-width: 1000px) er home-groups kun display: contents', () => {
    expect(wideHead).toBeTruthy();
    const outside = top.rules.filter(([s]) => mentionsWide(s));
    expect(outside).toEqual([['.home-groups', 'display: contents;']]);
    for (const [head, body] of top.media) {
      if (head === wideHead) continue;
      expect(rules(body).rules.filter(([s]) => mentionsWide(s)), head).toEqual([]);
    }
  });

  it('fra 1000 px: højst 1200 px med 24 px sidemargen, to lige brede kolonner med 24 px imellem (de fire grupper 2 × 2), og knappen i I dag mindst 280 px', () => {
    expect(wideDecl('.screen.home')).toMatch(/max-width:\s*var\(--sg-side-bred\)/);
    expect(wideDecl('.screen.home')).toMatch(/padding-left:\s*24px/);
    expect(wideDecl('.screen.home')).toMatch(/padding-right:\s*24px/);
    expect(wideDecl('.home-groups')).toMatch(/display:\s*flex/);
    expect(wideDecl('.home-groups')).toMatch(/flex-wrap:\s*wrap/);
    expect(wideDecl('.home-groups')).toMatch(/gap:\s*24px/);
    // To kolonner (Franks svar 2, 18. nov. 2026; før tre med 1 1 280px): halvdelen minus halvdelen af mellemrummet, så
    // præcis to grupper står pr. række fra 1000 px, og ikke 3 + 1.
    expect(wideDecl('.home .home-group')).toMatch(/flex:\s*1 1 calc\(50% - 12px\)/);
    expect(wideDecl('.home .home-group')).not.toMatch(/280px/);
    expect(wideDecl('.home .home-group')).toMatch(/min-width:\s*0/);
    expect(wide.some(([s, d]) => /\[aria-labelledby='today'\]\s*>\s*\.btn/.test(s) && /min-width:\s*280px/.test(d))).toBe(true);
  });

  it('fra 1000 px står Vejledning og Indstillinger i tre kolonner, og Velkomsts og Vejlednings knapper har naturlig bredde, mindst 280 px (Afklaret 13 og 21)', () => {
    expect(wideDecl('.screen.home')).toMatch(/display:\s*grid/);
    // Tre lige brede kolonner med 24 px imellem, som grupperne havde før 2 × 2; Vejledning og Indstillinger beholder dem.
    expect(wideDecl('.screen.home')).toMatch(/grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
    expect(wideDecl('.screen.home')).toMatch(/column-gap:\s*24px/);
    expect(wideDecl('.screen.home > *')).toMatch(/grid-column:\s*1 \/ -1/);
    expect(wideDecl('.home > section.card:not([aria-labelledby])')).toMatch(/grid-column:\s*span 2/);
    expect(wideDecl('.home > section.card:not([aria-labelledby])')).not.toMatch(/grid-column:\s*auto/);
    expect(wideDecl('.home > .two')).toMatch(/grid-column:\s*auto/);
    for (const selector of [".home > [aria-labelledby='welcome'] > .btn", '.home > section.card:not([aria-labelledby]) > .btn']) {
      expect(wideDecl(selector), selector).toMatch(/min-width:\s*280px/);
    }
    // Indstillinger fylder den tredje kolonne. Fra del 4 af ../SPEC-navigation-og-layout.md har knappen ingen ⓘ (hjælpen
    // står i titlens ⓘ), så reglerne for en ⓘ inde i knappen er væk.
    expect(wideDecl('.home > .two .btn')).not.toMatch(/flex:\s*0 0 auto/);
    expect(wideDecl('.home > .two .info-btn')).toBe('');
    expect(wideDecl('.home > .two .info-btn::after')).toBe('');
  });

  it('sidefoden er ens på alle skærme, så forsiden har ingen særregel for den (SPEC-sidefod.md)', () => {
    expect(wide.filter(([s]) => s.includes('.home') && s.includes('site-footer'))).toEqual([]);
  });

  // Før del 4 af ../SPEC-navigation-og-layout.md stod sporets ⓘ i kortet fra 1000 px; nu har kortet ingen ⓘ og ingen særregel.
  it('fra 1000 px har sporkortene ingen ⓘ og derfor ingen regel for en ⓘ i kortet', () => {
    expect(wide.filter(([s]) => /\.home-group\s*>\s*\.with-info:not\(:first-child\)/.test(s))).toEqual([]);
  });
});
