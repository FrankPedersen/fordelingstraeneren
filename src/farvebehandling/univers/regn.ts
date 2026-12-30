import { binomial } from '../../domain/combinatorics';
import { parseCards, type Rank } from '../model/cards';
import type { Fraction } from '../model/fraction';
import { buildGame } from '../solver/game';
import type { LineStep } from '../solver/lines';
import { goalResult } from '../solver/results';
import { solveGame, solveLine } from '../solver/solve';
import { linjen } from './plan';
import type { Farve } from './situationer';

/**
 * Tallene bag De 10 hyppigste (SPEC-de-10-hyppigste.md, Hyppigheden). Bruges kun af `scripts/univers.ts` og testene;
 * appen læser `tal.json`.
 */

/** Chancen for målet: den bedste linje og de nævnte planer. */
export function chancer({ nord, syd, maal }: Pick<Farve, 'nord' | 'syd' | 'maal'>, planer: readonly string[]): { bedst: number; planer: number[] } {
  const game = buildGame(parseCards(nord), parseCards(syd), { objective: { kind: 'goal', goal: maal } });
  const bedst = solveGame(game).value;
  return { bedst, planer: planer.map((p) => solveLine(game, { id: 'plan', text: '', steps: linjen(p) }).value) };
}

// ---------- Hyppigheden ----------

/** En klasse af farver: E K D B 10 fordelt på de to hænder og modparten og antallet af kort i hver hånd. */
export interface Klasse {
  n: Rank[];
  s: Rank[];
  hyppighed: Fraction;
}

const HOEJE = [14, 13, 12, 11, 10] as Rank[];

/** Alle klasser med 7–9 kort og mindst 2 i hver hånd; småkortene er de laveste, og de to hænder kan byttes om. */
export function klasser(): Klasse[] {
  const set = new Set<string>();
  const ud: Klasse[] = [];
  for (let kode = 0; kode < 3 ** 5; kode++) {
    const plads = HOEJE.map((_, i) => Math.floor(kode / 3 ** i) % 3);
    const hn = HOEJE.filter((_, i) => plads[i] === 1);
    const hs = HOEJE.filter((_, i) => plads[i] === 2);
    for (let a = Math.max(2, hn.length); a <= 7; a++) {
      for (let b = Math.max(2, hs.length); b <= 7; b++) {
        const xn = a - hn.length, xs = b - hs.length;
        if (a + b < 7 || a + b > 9 || xn + xs > 8) continue;
        const [k1, k2] = [`${hn}|${a}`, `${hs}|${b}`];
        const id = [k1, k2].sort().join('/');
        if (set.has(id)) continue;
        set.add(id);
        const smaa = Array.from({ length: xn + xs }, (_, i) => (xn + xs + 1 - i) as Rank);
        ud.push({
          n: [...hn, ...smaa.slice(xs)],
          s: [...hs, ...smaa.slice(0, xs)],
          hyppighed: {
            num: binomial(39, 13 - a) * binomial(26 + a, 13 - b) * binomial(8, xn) * binomial(8 - xn, xs) * 4n * (k1 === k2 ? 1n : 2n),
            den: binomial(52, 13) * binomial(39, 13),
          },
        });
      }
    }
  }
  return ud;
}

interface Familie {
  /** Honnørerne (E K D B) i hånden med målkortet og over for det, og kortet, der spilles mod; 0: farven toppes. */
  kort: Record<string, number>;
  /** Planen må begynde med småt fra begge hænder. */
  dyk?: boolean;
  /** Planen må begynde med esset eller kongen. */
  top?: boolean;
  /** Kortet løber selv fra hånden med de to honnører; dækkes det, tages det med det højeste. */
  loeb?: boolean;
  /** Hånden har også 10'eren, og topkortene i den anden hånd spilles først. */
  gem?: boolean;
  antal?: readonly [number, number];
}

/** Situationerne i pakken og dem, de er holdt op imod. */
export const FAMILIER: Record<string, Familie> = {
  'knib-konge': { kort: { 'AQ/': 12, 'AQJ/': 12, 'AQ/J': 12, 'AJ/Q': 11 }, top: true },
  'smaat-foerst': { kort: { 'K/': 13, 'Q/': 12, 'J/': 11 }, dyk: true },
  'op-mod-damen-to-gange': { kort: { 'QJ/': 12, 'Q/J': 12, 'J/Q': 11 } },
  'knib-dame': { kort: { 'AKJ/': 11, 'AJ/K': 11, 'KJ/A': 11 }, top: true, antal: [7, 8] },
  'op-mod-kongen': { kort: { 'KQ/': 13, 'KQJ/': 13 } },
  'es-saa-dame': { kort: { 'Q/A': 12, 'QJ/A': 12 }, top: true },
  'op-mod-knaegten': { kort: { 'KJ/': 11 } },
  'es-saa-knaegt': { kort: { 'J/A': 11 }, top: true },
  'giv-et-stik': { kort: { 'K/Q': 13, 'Q/K': 12 }, dyk: true },
  'to-knibninger': { kort: { 'AJ/': 11 }, top: true },
  'dyb-knibning': { kort: { 'AK/': 10, 'A/K': 10, 'K/A': 10 }, top: true },
  'op-mod-hver-sin': { kort: { 'K/J': 13, 'J/K': 11 } },
  'ni-kort': { kort: { 'AKJ/': 0, 'AJ/K': 0, 'KJ/A': 0, 'AK/J': 0 }, antal: [9, 9] },
  'damen-loeber': { kort: { 'QJ/A': 12 }, loeb: true },
  'dame-ti': { kort: { 'Q/': 10 } },
  'konge-ti': { kort: { 'K/': 10 } },
  'konge-ti-knaegt': { kort: { 'K/J': 10 } },
  'es-saa-ti': { kort: { 'Q/A': 10 }, top: true },
  'es-ti-knaegt': { kort: { 'A/J': 10 } },
  'es-dame-ti': { kort: { 'AQ/': 10 } },
  'gem-dame-ti': { kort: { 'Q/AK': 12, 'K/AQ': 13, 'A/KQ': 14 }, gem: true },
  'smaat-mod-ti': { kort: { '/Q': 10, '/J': 10 } },
  'es-knaegt-over-ti': { kort: { '/AJ': 10 }, top: true },
  'es-konge-over-knaegt': { kort: { 'J/AK': 11 }, top: true },
  'es-dame-over-ti': { kort: { '/AQ': 10 } },
};

const BOGSTAV: Record<number, string> = { 14: 'A', 13: 'K', 12: 'Q', 11: 'J', 10: 'T' };
const honnoerer = (h: readonly Rank[]) => h.filter((c) => c > 10).map((c) => BOGSTAV[c]).join('');
/** Målkortets navn i løserens linjer: planen er også løserens egen, når dens første knibning går mod kortet. */
const NAVN: Record<number, string> = { 13: 'kongen', 12: 'damen', 11: 'knægten', 10: "10'eren" };
const TILLADT = 0.03;
const GROV = { maxIterations: 1200, gapTolerance: 4e-3, tolerance: 3e-3 };

/** De familier, klassen hører til, og hvor planen højst koster 0,03 stik i forhold til den bedste linje. */
export function familierFor({ n, s }: Pick<Klasse, 'n' | 's'>): string[] {
  const hænder = [
    { h: 'N', o: 'S', mod: n, fra: s },
    { h: 'S', o: 'N', mod: s, fra: n },
  ] as const;
  const mulige = Object.entries(FAMILIER).flatMap(([navn, f]) => {
    const antal = n.length + s.length;
    if (f.antal && (antal < f.antal[0] || antal > f.antal[1])) return [];
    const ramt = hænder.flatMap((x) => {
      const kort = f.kort[`${honnoerer(x.mod)}/${honnoerer(x.fra)}`];
      return kort === undefined || (kort > 0 && !x.mod.includes(kort as Rank)) ? [] : [{ ...x, kort }];
    });
    return ramt.length ? [{ navn, f, ramt }] : [];
  });
  if (!mulige.length) return [];
  const game = buildGame(n, s, { objective: { kind: 'tricks' } });
  const loest = goalResult(solveGame(game, GROV));
  const bedste = loest.leads[loest.best];
  const foersteKnibning = /mod ([^ ]+) \(knibning\)/.exec(bedste.steps.find((x) => /\(knibning\)/.test(x)) ?? '')?.[1];
  const vaerdi = (steps: LineStep[]): number => {
    try {
      return solveLine(game, { id: 'plan', text: '', steps }, GROV).value;
    } catch {
      return -1; // Trinet kan ikke spilles med de kort, der er tilbage.
    }
  };
  const lav = { ifSecondPlays: 'low', play: 'low', else: 'low' };
  return mulige
    .filter(({ f, ramt }) =>
      ramt.some(({ h, o, mod, fra, kort }) => {
        const godt = (steps: LineStep[]) => loest.value - vaerdi(steps) <= TILLADT;
        const toppe = hænder.flatMap((x) => ([14, 13] as Rank[]).filter((c) => x.mod.includes(c)).map((c) => ({ leadFrom: x.h, card: BOGSTAV[c], third: lav })));
        const loeb = { leadFrom: h, card: BOGSTAV[kort], third: { ifSecondPlays: 'low', play: 'low', else: 'high' } };
        if (f.gem) return mod.includes(10) && fra.length > 2 && mod.length > 2 && godt([{ leadFrom: o, card: BOGSTAV[Math.max(...fra)], third: lav }]);
        if (f.loeb) return godt([loeb]) || toppe.some((x) => godt([x, loeb]));
        if (kort === 0) return toppe.some((x) => godt([x]));
        if (foersteKnibning === NAVN[kort]) return true;
        if (Math.min(...fra) >= 10) return false;
        const småt = (['low', 'high'] as const).map((e) => ({ leadFrom: o, card: 'low', third: { ifSecondPlays: 'low', play: BOGSTAV[kort], else: e } }));
        if (småt.some((x) => godt([x]))) return true;
        if (f.dyk && Math.min(...mod) < 10 && (godt([{ leadFrom: o, card: 'low', third: lav }]) || godt([{ leadFrom: h, card: 'low', third: lav }]))) return true;
        return !!f.top && toppe.some((x) => småt.some((y) => godt([x, y])));
      }),
    )
    .map((x) => x.navn);
}
