import { buildGame, END, LEAD, THIRD, type Game } from '../../farvebehandling/solver/game';
import { solveGame } from '../../farvebehandling/solver/solve';
import { garanteredeStik, hulAntal, sikreStik, type Valoerer } from './farve';
import { farveNoegle, type FarveFacit, type FarveMaal, type RegneValg } from './farver';
import { KILDE_GRAENSE } from './kilder';

/**
 * Regningen bag farver.json (SPEC-spilplan.md, trin 2): kun til `scripts/spilplan-facit.ts` og testene; appen henter
 * ikke modulet, fordi det bruger Farvebehandlings løser (`solveGame` og `buildGame` som bibliotek; løseren ændres ikke).
 *
 * For hvert mål: over den længste hånd er chancen 0 uden løseren; højst G er chancen 1; ellers regner løseren (CFR), og
 * typen af kilde følger af sidningerne, linjen vinder i (`FarveMaal.vinder`). G kontrolleres mod spiltræet for hver
 * farve, og regningen stopper ved en uenighed (accepttest 3).
 *
 * Dobbeltdummy som øvre grænse (`RegneValg.dobbeltdummy`, Franks svar på session 2a, punkt 4): i spiltræet ser
 * spilføreren alle kort, og løserens chance er højst dobbeltdummy-chancen. Er den under 20 % for +1, er farven ikke en
 * kilde, og løseren kaldes ikke; +2 regnes kun, når +1 er en kilde, og er dobbeltdummy-chancen for +2 0, er chancen 0.
 */

/**
 * En farvekombination med regnskabets stik i farven (`Regnskab.basis`) fra hver opgave, den står i. Målene er
 * basis + 1 og basis + 2 (en kilde har chancen pr. ekstra stik; v1 viser +1 og +2).
 */
export interface FarveBestilling {
  nord: number[];
  syd: number[];
  baser: number[];
}

const ned = (h: Valoerer) => [...h].sort((a, b) => b - a);
const laengst = (nord: Valoerer, syd: Valoerer) => Math.max(nord.length, syd.length);

/** Spiltræet for målet: Farvebehandlings `buildGame` med ubegrænsede forbindelser og sidningerne a priori. */
export function traeet(nord: Valoerer, syd: Valoerer, stik: number): Game {
  return buildGame(ned(nord), ned(syd), { objective: { kind: 'goal', goal: stik } });
}

/**
 * Er målet sikret i træet (løserens 100 %-mål)? Knuderne er det, alle kan se, og en knude har et barn for hvert træk, der
 * er muligt i mindst én sidning: målet er sikret, når spilføreren i hver af sine knuder har et træk, hvor alle
 * modspillets mulige svar fører til målet.
 */
export function sikret(g: Game): boolean {
  const memo = new Int8Array(g.kind.length).fill(-1);
  const rek = (node: number): boolean => {
    if (memo[node] >= 0) return memo[node] === 1;
    let svar: boolean;
    if (g.kind[node] === END) svar = g.payoff[node] === 1;
    else {
      const spilfoerer = g.kind[node] === LEAD || g.kind[node] === THIRD;
      svar = !spilfoerer;
      for (let x = 0; x < g.childCount[node]; x++) {
        const barn = g.children[g.childStart[node] + x];
        if (!spilfoerer && g.nodeItemCount[barn] === 0) continue;
        const v = rek(barn);
        if (spilfoerer && v) {
          svar = true;
          break;
        }
        if (!spilfoerer && !v) {
          svar = false;
          break;
        }
      }
    }
    memo[node] = svar ? 1 : 0;
    return svar;
  };
  return rek(g.root);
}

/** Mindst `stik` stik i alle sidninger ifølge spiltræet. */
function sikretMaal(nord: Valoerer, syd: Valoerer, stik: number): boolean {
  if (stik <= 0) return true;
  if (stik > laengst(nord, syd)) return false;
  return sikret(traeet(nord, syd, stik));
}

/** G kontrolleret mod Farvebehandlings spiltræ: G er sikret, G + 1 er ikke. Kaster ved en uenighed. */
export function kontrollerG(nord: Valoerer, syd: Valoerer, G: number): void {
  const gOk = sikretMaal(nord, syd, G);
  const naesteOk = sikretMaal(nord, syd, G + 1);
  if (!gOk || naesteOk) {
    const hvad = !gOk ? `${G} stik er ikke sikret i spiltræet` : `${G + 1} stik er sikret i spiltræet`;
    throw new Error(`${farveNoegle(nord, syd)}: G = ${G} er uenig med spiltræet (${hvad}).`);
  }
}

/**
 * Dobbeltdummy pr. sidning i træet: spilføreren ser alle kort og vælger i hver sidning for sig. Svaret er tælleren over
 * `game.denominator` for de sidninger, hvor målet nås. Items er nummereret, så et barn har højere nummer end sin
 * forælder, og de regnes derfor bagfra.
 */
export function dobbeltdummy(g: Game): bigint {
  const n = g.itemNode.length;
  const v = new Uint8Array(n);
  for (let i = n - 1; i >= 0; i--) {
    const node = g.itemNode[i];
    const art = g.kind[node];
    if (art === END) {
      v[i] = g.payoff[node] > 0 ? 1 : 0;
      continue;
    }
    const spilfoerer = art === LEAD || art === THIRD;
    let b = spilfoerer ? 0 : 1;
    const start = g.itemChildStart[i];
    for (let x = 0; x < g.childCount[node]; x++) {
      const c = g.itemChildren[start + x];
      if (c < 0) continue;
      if (spilfoerer && v[c] === 1) {
        b = 1;
        break;
      }
      if (!spilfoerer && v[c] === 0) {
        b = 0;
        break;
      }
    }
    v[i] = b;
  }
  let taeller = 0n;
  const start = g.nodeItemStart[g.root];
  for (let x = 0; x < g.nodeItemCount[g.root]; x++) if (v[start + x]) taeller += g.layouts[g.itemLayout[start + x]].weight;
  return taeller;
}

/** Sidningerne i træet skal være dem, `dele` opregner (testene og appen bruger `dele`). */
function tjekDele(g: Game, dele: readonly number[]): void {
  const ok = g.parts.length === dele.length && g.parts.every((p, i) => p.size === dele[i]) && g.layouts.length === dele.reduce((a, d) => a * (d + 1), 1);
  if (!ok) throw new Error(`Spiltræets sidninger passer ikke med delene ${dele.join(',')}.`);
}

/** Løserens tal for målet i træet (`solveGame`, CFR). */
export function loeserMaal(g: Game, stik: number, dele: readonly number[]): FarveMaal {
  tjekDele(g, dele);
  const s = solveGame(g);
  const best = s.leads[s.best];
  if (!best) throw new Error(`Målet ${stik} er afgjort fra start.`);
  return {
    stik,
    kilde: 'loeser',
    chance: s.value,
    taeller: best.exact.toString(),
    naevner: best.weight.toString(),
    certificeret: best.certified,
    vinder: Array.from(best.layoutValues, (x) => (x ? '1' : '0')).join(''),
    knuder: g.kind.length,
  };
}

/** Dobbeltdummy-chancen for målet og træets størrelse. */
export interface Graense {
  dd: number;
  knuder: number;
  items: number;
}

export function graenseFor(g: Game): Graense {
  return { dd: Number(dobbeltdummy(g)) / Number(g.denominator), knuder: g.kind.length, items: g.itemNode.length };
}

/** Regner ét mål over G (og højst den længste hånd): dobbeltdummy-grænsen og løserens tal. Scriptet gemmer dem undervejs. */
export interface MaalRegner {
  graense(stik: number): Graense;
  loeser(stik: number): FarveMaal;
}

/** Regneren i én proces: træet bygges én gang pr. mål og genbruges fra grænsen til løseren. */
export function traeRegner(nord: Valoerer, syd: Valoerer, dele: readonly number[]): MaalRegner {
  let sidste: { stik: number; g: Game } | null = null;
  const hent = (stik: number) => {
    if (sidste?.stik !== stik) sidste = { stik, g: traeet(nord, syd, stik) };
    return sidste.g;
  };
  return { graense: (stik) => graenseFor(hent(stik)), loeser: (stik) => loeserMaal(hent(stik), stik, dele) };
}

/** Et mål, der kan være en kilde: G (chancen 1) eller løserens chance på mindst 20 %. */
export const erKilde = (m: FarveMaal | undefined) => !!m && (m.kilde === 'G' || (m.kilde === 'loeser' && m.chance >= KILDE_GRAENSE));

/**
 * Målene, reglen kræver, stigende efter stik. For hver basis b er b + 1 et mål; b + 2 er et mål, når b + 1 er en kilde
 * (uden dobbeltdummy-grænsen altid). Et mål over den længste hånd er 'umulig', højst G er 'G', og ellers afgør
 * dobbeltdummy-grænsen, om løseren kaldes: under 20 %, når målet kun er +1, og 0, når det er +2 for en kilde.
 */
export function regnMaalene(b: FarveBestilling, G: number, valg: RegneValg, regner: MaalRegner): FarveMaal[] {
  const L = laengst(b.nord, b.syd);
  const maal = new Map<number, FarveMaal>();
  const kandidater = [...new Set(b.baser.flatMap((x) => [x + 1, x + 2]))].sort((x, y) => x - y);
  for (const stik of kandidater) {
    const somEt = b.baser.includes(stik - 1);
    const somTo = b.baser.includes(stik - 2) && (!valg.dobbeltdummy || erKilde(maal.get(stik - 1)));
    if (!somEt && !somTo) continue;
    if (stik > L) maal.set(stik, { stik, kilde: 'umulig', chance: 0 });
    else if (stik <= G) maal.set(stik, { stik, kilde: 'G', chance: 1 });
    else {
      if (valg.dobbeltdummy) {
        const { dd, knuder } = regner.graense(stik);
        if (dd === 0 || (!somTo && dd < KILDE_GRAENSE)) {
          maal.set(stik, { stik, kilde: 'dobbeltdummy', chance: dd, knuder });
          continue;
        }
      }
      maal.set(stik, regner.loeser(stik));
    }
  }
  return [...maal.values()].sort((x, y) => x.stik - y.stik);
}

/** Farvens faste tal: sikre stik, G (kontrolleret mod spiltræet) og delene. Kaster, når G er uenig med spiltræet. */
export function farveGrundlag(nord: Valoerer, syd: Valoerer): Omit<FarveFacit, 'maal'> {
  const G = garanteredeStik(nord, syd);
  kontrollerG(nord, syd, G);
  return { nord: ned(nord), syd: ned(syd), sikre: sikreStik(nord, syd), G, gKontrolleret: true, dele: hulAntal(nord, syd) };
}

/** Hele farvekombinationen i én proces: sikre stik, G (kontrolleret), delene og målene. */
export function regnFarve(b: FarveBestilling, valg: RegneValg = {}): FarveFacit {
  const grund = farveGrundlag(b.nord, b.syd);
  return { ...grund, maal: regnMaalene(b, grund.G, valg, traeRegner(b.nord, b.syd, grund.dele)) };
}
