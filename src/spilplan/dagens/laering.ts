/**
 * Dagens spils læringsmål (docs/specs/SPEC-dagens-spil.md). Målene før spillet bygger kun på det, spilføreren ser
 * (Nords og Syds hænder og udspillet), og er formuleret som spørgsmål, så de ikke røber løsningen. Tallene og de
 * skjulte honnørers plads vises først, når spillet er spillet.
 */
import type { Kort, Spiller } from '../dds/dds';
import type { Tekst } from '../model/forklaring';

const FARVER = ['S', 'H', 'D', 'C'] as const;
const TEGN = { S: '♠', H: '♥', D: '♦', C: '♣' } as const;
const RANG = '23456789TJQKA';
type Farve = (typeof FARVER)[number];
type Haender = Record<Spiller, Kort[]>;

const iFarven = (h: Haender, p: Spiller, f: Farve) => h[p].filter((k) => k[0] === f);
const vore = (h: Haender, f: Farve) => new Set([...iFarven(h, 'N', f), ...iFarven(h, 'S', f)].map((k) => k[1]));

/** Sikre stik pr. farve: højeste kort fra esset og ned, højst den længste hånds længde. */
export function sikreStikPrFarve(h: Haender): Record<Farve, number> {
  const ud = {} as Record<Farve, number>;
  for (const f of FARVER) {
    const v = vore(h, f);
    let top = 0;
    while (top < 13 && v.has(RANG[12 - top])) top += 1;
    ud[f] = Math.min(top, Math.max(iFarven(h, 'N', f).length, iFarven(h, 'S', f).length));
  }
  return ud;
}

/** Den honnør, en knibning går efter: D under E (uden K) eller K B uden D. */
function knibningsHonnoer(h: Haender, f: Farve): 'K' | 'Q' | null {
  const v = vore(h, f);
  if (v.has('A') && v.has('Q') && !v.has('K')) return 'K';
  if (v.has('K') && v.has('J') && !v.has('Q')) return 'Q';
  return null;
}

const holdUp = (h: Haender, f: Farve) => {
  const v = vore(h, f);
  return v.has('A') && !v.has('K') && iFarven(h, 'N', f).length + iFarven(h, 'S', f).length <= 6;
};

const liste = (farver: readonly Farve[], og: string) => {
  const t = farver.map((f) => TEGN[f]);
  return t.length < 2 ? t.join('') : `${t.slice(0, -1).join(', ')} ${og} ${t[t.length - 1]}`;
};

/** Målene, før spillet spilles. */
export function laeringsmaal(h: Haender, udspil: Kort): Tekst[] {
  const maal: Tekst[] = [{ da: 'Tælle de sikre stik, før næste kort spilles, og se, hvor mange der mangler til ni.', en: 'Count the sure tricks before playing the next card, and see how many are missing for nine.' }];
  const L = udspil[0] as Farve;
  if (holdUp(h, L)) maal.push({ da: `Vurdere, hvornår ${TEGN[L]}-stikket skal tages (hold-up).`, en: `Decide when to win the ${TEGN[L]} trick (hold-up).` });
  const lange = FARVER.filter((f) => f !== L && iFarven(h, 'N', f).length + iFarven(h, 'S', f).length >= 8);
  if (lange.length) maal.push({ da: `Undersøge, om der kan rejses ekstra stik i ${liste(lange, 'og')}.`, en: `See whether extra tricks can be set up in ${liste(lange, 'and')}.` });
  const knib = FARVER.filter((f) => knibningsHonnoer(h, f));
  if (knib.length) maal.push({ da: `Finde ud af, om og hvornår en knibning i ${liste(knib, 'eller')} skal tages.`, en: `Work out whether and when to finesse in ${liste(knib, 'or')}.` });
  maal.push({ da: 'Vælge, hvilken farve der skal spilles først, og holde forbindelsen mellem hånden og bordet.', en: 'Choose which suit to play first, and keep the entries between hand and dummy.' });
  return maal;
}

/** Svarene på målene, når spillet er spillet: de sikre stik og hvor de honnører, der kunne knibes efter, sad. */
export function facitPaaMaal(h: Haender): Tekst[] {
  const s = sikreStikPrFarve(h);
  const sum = FARVER.reduce((a, f) => a + s[f], 0);
  const dele = FARVER.filter((f) => s[f] > 0).map((f) => `${TEGN[f]} ${s[f]}`).join(', ');
  const ud: Tekst[] = [{ da: `Sikre stik: ${sum} (${dele}). Der manglede ${Math.max(0, 9 - sum)}.`, en: `Sure tricks: ${sum} (${dele}). ${Math.max(0, 9 - sum)} more were needed.` }];
  for (const f of FARVER) {
    const x = knibningsHonnoer(h, f);
    if (!x) continue;
    const kort = `${f}${x}` as Kort;
    const vest = h.W.includes(kort);
    const da = x === 'K' ? 'K' : 'D';
    ud.push({ da: `${TEGN[f]}${da} sad hos ${vest ? 'Vest' : 'Øst'}.`, en: `The ${TEGN[f]}${x} was with ${vest ? 'West' : 'East'}.` });
  }
  return ud;
}
