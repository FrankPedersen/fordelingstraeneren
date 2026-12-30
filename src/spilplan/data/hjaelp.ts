import { existsSync, readFileSync } from 'node:fs';
import { suitLengths, type Card } from '../../domain/cards';
import type { Hands, Seat } from '../../domain/dealer';
import { mulberry32, shuffle } from '../../engine/rng';
import { buildGame, END, LEAD, THIRD } from '../../farvebehandling/solver/game';
import { ROOT } from '../../sprog/danskTekst';

/*
 * Fælles kode til accepttestene for Spilplan, trin 1 (SPEC-spilplan.md, Kontrollen). Kun til testene: hænderne genskabes
 * med appens deal og shuffle, og kravene kontrolleres med egen kode, uafhængigt af Pythons generator i tools/spilplan/:
 * sikre stik med en lukket regel (den værste sidning er, at én modspiller har alle modpartens kort) i stedet for
 * generatorens gennemløb af alle sidninger, og farvens garanterede stik i Farvebehandlings spiltræ i stedet for
 * generatorens eget.
 *
 * En prøvekørsel (generer.py --ud <mappe>) kan testes i hånden med SPILPLAN_PROEVE=<mappe> og SPILPLAN_ANTAL=<antal>.
 */

export type Type = '3NT' | '4M';
export const TYPER: readonly Type[] = ['3NT', '4M'];
export const FARVER = ['S', 'H', 'D', 'C'] as const;
export type Farve = (typeof FARVER)[number];
const SPAR = 0;
const HJERTER = 1;

export interface Opsaetning {
  version: number;
  kilde: string;
  opgaver: number;
  opgave3: number;
  fordelinger: number;
  kontrakter: { id: Type; seed: number }[];
  faste: { bog: number; type: Type; kontrakt: string; seed: number; pbn: string }[];
}

export interface DD {
  faktisk: number;
  fordelinger: number[];
}

/** Generatorens regnskab i 3NT (tools/spilplan/regnskab.py, `sans`). */
export interface RaaSans {
  sikre: number[];
  iAlt: number;
  underskud: number;
  kilder: Farve[] | null;
}

/** Generatorens regnskab i 4♥/4♠ (tools/spilplan/regnskab.py, `farvekontrakt`). */
export interface RaaFarve {
  trumf: 'S' | 'H';
  trumfhaand: 'N' | 'S';
  garanti: number[];
  tabere: number[];
  iAlt: number;
  underskud: number;
  trumfninger: number[];
  kilder: Farve[] | null;
}

export interface RaaOpgave {
  /** Seedets plads i kontrakttypens række (1, 2, …). */
  nr: number;
  seed: number;
  kontrakt: string;
  pbn: string;
  regnskab: RaaSans | RaaFarve;
  opgave3: boolean;
  fordelingsseeds: number[];
  dd: DD;
}

export interface RaaFast extends Omit<RaaOpgave, 'nr'> {
  bog: number;
}

export interface Raa {
  kontrakt: Type;
  generator: number;
  endplay: string;
  dato: string;
  seed: number;
  fordelinger: number;
  opgaver: RaaOpgave[];
  faste: RaaFast[];
}

export interface AppOpgave {
  seed: number;
  kontrakt: string;
  pbn: string;
  dd: DD;
}

export interface AppData extends Omit<Raa, 'opgaver' | 'faste'> {
  opgaver: AppOpgave[];
  faste: (AppOpgave & { bog: number })[];
}

/** Resultatet af tools/spilplan/kontrol.py. */
export interface Kontrol {
  dato: string;
  endplay: string;
  hver: number;
  kontrakter: Record<
    string,
    {
      opgaver: number;
      faste: number;
      afvigelser?: number;
      stikproeve: { noegle: string; seed: number; pbn: string; kontrakt: string; faktisk: number; fordelinger: number[]; ens: boolean }[];
    }
  >;
}

const PROEVE = process.env.SPILPLAN_PROEVE;
export const OPSAETNING = 'tools/spilplan/opsaetning.json';
export const opsaetning = (): Opsaetning => JSON.parse(readFileSync(ROOT + OPSAETNING, 'utf8'));
export const raaSti = (t: Type) => (PROEVE ? `${PROEVE}/raa/${t}.json` : `${ROOT}tools/spilplan/raa/${t}.json`);
export const appSti = (t: Type) => (PROEVE ? `${PROEVE}/app/${t}.json` : `${ROOT}src/spilplan/content/${t}.json`);
export const kontrolSti = () => (PROEVE ? `${PROEVE}/raa/kontrol.json` : `${ROOT}tools/spilplan/raa/kontrol.json`);

/** Antal opgaver pr. kontrakttype: 300, eller SPILPLAN_ANTAL i en prøvekørsel. */
export const antalOpgaver = (o: Opsaetning) => Number(process.env.SPILPLAN_ANTAL ?? o.opgaver);
/** Mindste antal til opgave 3: 150 af 300, i en prøvekørsel samme andel (rundet som i generatoren). */
export const kvote = (o: Opsaetning) => Math.floor((antalOpgaver(o) * o.opgave3 + Math.floor(o.opgaver / 2)) / o.opgaver);

/** En datafil, eller en fejl, der siger, at generatoren ikke har kørt endnu. */
export function laes<T>(sti: string, kommando = 'python tools/spilplan/generer.py --alle'): T {
  if (!existsSync(sti)) throw new Error(`${sti} findes ikke endnu: ${kommando} har ikke kørt (tools/spilplan/README.md).`);
  return JSON.parse(readFileSync(sti, 'utf8')) as T;
}

// ---------------------------------------------------------------- hænder og fordelinger

const PLADSER: readonly Seat[] = ['N', 'E', 'S', 'W'];
const RANKS = '23456789TJQKA';

/** De fire hænder fra en PBN-linje som "N:AQ5.874.K98.AQ65 8762.QT.J42.KJ73 …" (Nord først, ♠.♥.♦.♣), stigende. */
export function fraPbn(linje: string): Hands {
  if (!linje.startsWith('N:')) throw new Error(`PBN-linjen skal starte med N: ${linje}`);
  const dele = linje.slice(2).split(' ');
  if (dele.length !== 4) throw new Error(`PBN-linjen skal have fire hænder: ${linje}`);
  const h = {} as Hands;
  dele.forEach((d, i) => {
    const farver = d.split('.');
    if (farver.length !== 4) throw new Error(`Ikke en PBN-hånd: ${d}`);
    h[PLADSER[i]] = farver.flatMap((f, s) => [...f].map((r) => s * 13 + RANKS.indexOf(r))).sort((a, b) => a - b);
  });
  return h;
}

export const sorteret = (h: Hands): Hands => ({
  N: [...h.N].sort((a, b) => a - b),
  E: [...h.E].sort((a, b) => a - b),
  S: [...h.S].sort((a, b) => a - b),
  W: [...h.W].sort((a, b) => a - b),
});

/** En fordeling af Øst–Vests 26 kort: kortene, Nord og Syd ikke har, i stigende orden blandes; 13 til Øst, 13 til Vest. */
export function oestVest(nord: readonly Card[], syd: readonly Card[], seed: number): Hands {
  const ns = new Set([...nord, ...syd]);
  const resten = shuffle(
    Array.from({ length: 52 }, (_, c) => c).filter((c) => !ns.has(c)),
    mulberry32(seed),
  );
  return { N: [...nord], E: resten.slice(0, 13), S: [...syd], W: resten.slice(13, 26) };
}

/** De første `antal` tal fra mulberry32(seed). */
export function seedRaekke(seed: number, antal: number): number[] {
  const r = mulberry32(seed);
  return Array.from({ length: antal }, () => r.uint32());
}

// ---------------------------------------------------------------- regnskabet med egen kode

/** Valørerne 2–14 i farven f (0–3 = ♠♥♦♣), stigende. */
export const valoerer = (haand: readonly Card[], f: number) =>
  haand.filter((c) => Math.floor(c / 13) === f).map((c) => (c % 13) + 2).sort((a, b) => a - b);

/** Honnørpoint: E 4, K 3, D 2, B 1. */
export const hp = (haand: readonly Card[]) => haand.reduce((s, c) => s + Math.max(0, (c % 13) + 2 - 10), 0);

/**
 * Sikre stik i farven (definition 1) med en lukket regel. Den værste sidning er, at én modspiller har alle modpartens m
 * kort: så holder modpartens højeste kort T i m runder, fordi han lægger sine laveste først, og ingen anden sidning holder
 * et kort længere. En runde er sikker, når parret lægger et kort over T, eller når modparten ikke har flere kort.
 * Tilbage er at fordele vinderne (kort over T) og de små kort på runderne; det gøres med en lille tabel over antal.
 */
export function sikreStik(nord: readonly number[], syd: readonly number[]): number {
  const alle = new Set([...nord, ...syd]);
  const ude: number[] = [];
  for (let v = 2; v <= 14; v++) if (!alle.has(v)) ude.push(v);
  const top = ude.length ? Math.max(...ude) : 0;
  const m = ude.length;
  const memo = new Map<string, number>();
  const f = (wN: number, lN: number, wS: number, lS: number, k: number): number => {
    if (wN + lN + wS + lS === 0) return 0;
    const noegle = `${wN},${lN},${wS},${lS},${k}`;
    const kendt = memo.get(noegle);
    if (kendt !== undefined) return kendt;
    // Hver hånd med kort lægger en vinder ('w') eller et lille kort ('l').
    const valg = (w: number, l: number): ('w' | 'l' | null)[] => (w + l === 0 ? [null] : [...(w ? ['w' as const] : []), ...(l ? ['l' as const] : [])]);
    let bedst = 0;
    for (const a of valg(wN, lN)) {
      for (const b of valg(wS, lS)) {
        if (!(k >= m || a === 'w' || b === 'w')) continue;
        const v = 1 + f(wN - (a === 'w' ? 1 : 0), lN - (a === 'l' ? 1 : 0), wS - (b === 'w' ? 1 : 0), lS - (b === 'l' ? 1 : 0), k + 1);
        bedst = Math.max(bedst, v);
      }
    }
    memo.set(noegle, bedst);
    return bedst;
  };
  const w = (h: readonly number[]) => h.filter((v) => v > top).length;
  return f(w(nord), nord.length - w(nord), w(syd), syd.length - w(syd), 0);
}

/*
 * Farvens garanterede stik G (definition 2): flest stik, en linje giver i alle sidninger. Spilføreren ser kun de spillede
 * kort, og modspillet kender alt, så G er værdien af et spil, hvor modparten først afgør, hvem af dem der har et kort, når
 * kortet spilles (eller når en af dem ikke kan bekende). Stillingen er spilførerens kort fra det højeste (N eller S) og
 * antallet af modpartskort i hvert hul: over det højeste kort, mellem to kort og under det laveste. Kort i samme hul er
 * ligeværdige, og det samme er nabokort i samme hånd uden modpartskort imellem. Forbindelserne er ubegrænsede, og
 * modspillet spiller aldrig farven, så spilføreren spiller altid ud fra den hånd, han vil.
 */

interface Stilling {
  /** Spilførerens kort fra det højeste: N eller S. */
  haender: string;
  /** Modpartens kort i hullerne: huller[i] ligger over spilførerens kort i (huller[haender.length] under det laveste). */
  huller: number[];
  /** Har Vest og Øst vist renonce? */
  vest: boolean;
  oest: boolean;
}

const garantiMemo = new Map<string, number>();

function vaerdi(st: Stilling, runder: number): number {
  const iN = [...st.haender].filter((h) => h === 'N').length;
  const iS = st.haender.length - iN;
  const ude = st.huller.reduce((a, b) => a + b, 0);
  if (iN + iS === 0 || runder === 0) return 0;
  if (ude === 0) return Math.min(Math.max(iN, iS), runder);
  const noegle = `${st.haender}|${st.huller.join(',')}|${st.vest ? 1 : 0}${st.oest ? 1 : 0}|${runder}`;
  const kendt = garantiMemo.get(noegle);
  if (kendt !== undefined) return kendt;

  // Ét kort pr. gruppe af ligeværdige kort i hånden: indeks i st.haender.
  const grupper = (h: string) => [...st.haender].flatMap((x, i) => (x === h && !(i > 0 && st.haender[i - 1] === h && st.huller[i] === 0) ? [i] : []));
  // Modspillerens valg: et hul med kort tilbage (efter stikkets kort), eller renonce (null), når makkeren ikke har vist renonce.
  type Valg = { hul: number | null; vest: boolean; oest: boolean };
  const forsvar = (hvem: 'V' | 'Ø', brugt: number[], vest: boolean, oest: boolean): Valg[] => {
    const renonce = hvem === 'V' ? vest : oest;
    const makker = hvem === 'V' ? oest : vest;
    if (renonce) return [{ hul: null, vest, oest }];
    const huller = st.huller.flatMap((n, i) => (n - brugt.filter((b) => b === i).length > 0 ? [i] : []));
    if (huller.length === 0) return [{ hul: null, vest, oest }];
    const ud: Valg[] = huller.map((hul) => ({ hul, vest, oest }));
    if (!makker) ud.push({ hul: null, vest: hvem === 'V' ? true : vest, oest: hvem === 'Ø' ? true : oest });
    return ud;
  };

  let bedst = 0;
  for (const [leder, makker, anden, fjerde] of [['N', 'S', 'Ø', 'V'], ['S', 'N', 'V', 'Ø']] as const) {
    for (const a of grupper(leder)) {
      let v2 = Infinity;
      for (const b of forsvar(anden, [], st.vest, st.oest)) {
        let v3 = -1;
        const egne = grupper(makker);
        for (const c of egne.length ? egne : [null]) {
          let v4 = Infinity;
          for (const d of forsvar(fjerde, b.hul === null ? [] : [b.hul], b.vest, b.oest)) {
            const spillet = c === null ? [a] : [a, c];
            const modpart = [b.hul, d.hul].filter((x): x is number => x !== null);
            // Spilførerens bedste kort (laveste indeks) vinder over et modpartskort i hul i, når indekset er under i.
            const vundet = modpart.length === 0 || Math.min(...spillet) < Math.min(...modpart) ? 1 : 0;
            const huller = [...st.huller];
            for (const m of modpart) huller[m]--;
            // Spillede kort fjernes, og hullerne på hver side af dem lægges sammen.
            let haender = '';
            const nye: number[] = [huller[0]];
            for (let i = 0; i < st.haender.length; i++) {
              if (spillet.includes(i)) nye[nye.length - 1] += huller[i + 1];
              else {
                haender += st.haender[i];
                nye.push(huller[i + 1]);
              }
            }
            const tom = nye.every((n) => n === 0);
            v4 = Math.min(v4, vundet + vaerdi({ haender, huller: nye, vest: d.vest && !tom, oest: d.oest && !tom }, runder - 1));
          }
          v3 = Math.max(v3, v4);
        }
        v2 = Math.min(v2, v3);
      }
      bedst = Math.max(bedst, v2);
    }
  }
  garantiMemo.set(noegle, bedst);
  return bedst;
}

/** Farvens garanterede stik G med Nords og Syds valører; `runder` tæller kun stikkene i farvens første runder. */
export function garanti(nord: readonly number[], syd: readonly number[], runder = 13): number {
  const n = new Set(nord);
  const s = new Set(syd);
  let haender = '';
  const huller = [0];
  for (let v = 14; v >= 2; v--) {
    if (n.has(v) || s.has(v)) {
      haender += n.has(v) ? 'N' : 'S';
      huller.push(0);
    } else huller[huller.length - 1]++;
  }
  return vaerdi({ haender, huller, vest: false, oest: false }, runder);
}

export const garantiMindst = (nord: readonly number[], syd: readonly number[], k: number) => garanti(nord, syd) >= k;

/**
 * Krydstjek af `garanti` i Farvebehandlings spiltræ (`buildGame`), hvor knuderne er det, alle kan se, og en knude har et
 * barn for hvert træk, der er muligt i mindst én sidning: målet k er sikret (løserens 100 %-mål), når spilføreren i hver
 * af sine knuder har et træk, hvor alle modspillets mulige svar fører til målet. Træet lægger ikke ens stillinger
 * sammen, så store farver tager sekunder; derfor kun til bogens spil og specens faste farver.
 */
export function sikretITraeet(nord: readonly number[], syd: readonly number[], k: number): boolean {
  if (k <= 0) return true;
  if (k > Math.max(nord.length, syd.length)) return false;
  const g = buildGame(ned(nord), ned(syd), { objective: { kind: 'goal', goal: k } });
  const memo = new Int8Array(g.kind.length).fill(-1);
  const sikret = (node: number): boolean => {
    if (memo[node] >= 0) return memo[node] === 1;
    let svar: boolean;
    if (g.kind[node] === END) svar = g.payoff[node] === 1;
    else {
      const spilfoerer = g.kind[node] === LEAD || g.kind[node] === THIRD;
      svar = !spilfoerer;
      for (let x = 0; x < g.childCount[node]; x++) {
        const barn = g.children[g.childStart[node] + x];
        if (!spilfoerer && g.nodeItemCount[barn] === 0) continue;
        const v = sikret(barn);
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
  return sikret(g.root);
}

const ned = (h: readonly number[]) => [...h].sort((a, b) => b - a);

/** Tabere i farven set fra trumfhånden (definition 2): min(L, 3) − min(min(L, 3), G). */
export function tabere(trumfhaand: readonly number[], nord: readonly number[], syd: readonly number[]): number {
  const m = Math.min(trumfhaand.length, 3);
  return m - garanti(nord, syd, m);
}

export interface Sans {
  sikre: number[];
  iAlt: number;
}

export function sans(nord: readonly Card[], syd: readonly Card[]): Sans {
  const sikre = [0, 1, 2, 3].map((f) => sikreStik(valoerer(nord, f), valoerer(syd, f)));
  return { sikre, iAlt: sikre.reduce((a, b) => a + b, 0) };
}

/** Trumfen: den major med flest kort i parret (ved lige ♠), når den har mindst 8 kort; ellers null. */
export function trumf(nord: readonly Card[], syd: readonly Card[]): 0 | 1 | null {
  const ln = suitLengths(nord);
  const ls = suitLengths(syd);
  const t = ln[SPAR] + ls[SPAR] >= ln[HJERTER] + ls[HJERTER] ? SPAR : HJERTER;
  return ln[t] + ls[t] >= 8 ? t : null;
}

export interface Farvekontrakt {
  trumf: 'S' | 'H';
  trumfhaand: 'N' | 'S';
  tabere: number[];
  iAlt: number;
}

export function farvekontrakt(nord: readonly Card[], syd: readonly Card[], t: 0 | 1): Farvekontrakt {
  const nordHar = suitLengths(nord)[t] > suitLengths(syd)[t];
  const lang = nordHar ? nord : syd;
  const pr = [0, 1, 2, 3].map((f) => tabere(valoerer(lang, f), valoerer(nord, f), valoerer(syd, f)));
  return { trumf: FARVER[t] as 'S' | 'H', trumfhaand: nordHar ? 'N' : 'S', tabere: pr, iAlt: pr.reduce((a, b) => a + b, 0) };
}

/** Kravene til en 3NT-opgave (trin 1, Generatoren); svaret er regnskabet eller grunden til, at hånden ikke kan bruges. */
export function kravSans(nord: readonly Card[], syd: readonly Card[]): Sans | string {
  const ln = suitLengths(nord);
  const ls = suitLengths(syd);
  const p = hp(nord) + hp(syd);
  if (p < 24 || p > 28) return `${p} hp`;
  if (ln[SPAR] + ls[SPAR] >= 8 || ln[HJERTER] + ls[HJERTER] >= 8) return '8-korts majorfit';
  if (Math.min(...ln) < 2 || Math.min(...ls) < 2) return 'singleton eller renonce';
  const r = sans(nord, syd);
  return r.iAlt >= 6 && r.iAlt <= 9 ? r : `${r.iAlt} sikre stik`;
}

/** Kravene til en 4♥/4♠-opgave (trin 1, Generatoren); svaret er regnskabet eller grunden. */
export function kravFarve(nord: readonly Card[], syd: readonly Card[]): Farvekontrakt | string {
  const p = hp(nord) + hp(syd);
  if (p < 22 || p > 28) return `${p} hp`;
  const t = trumf(nord, syd);
  if (t === null) return 'ingen 8-korts majorfit';
  const r = farvekontrakt(nord, syd, t);
  // Datasættets hænder blev valgt med den tidligere taberregel (G i hele farven), som regnskabet ikke længere bruger.
  // Hænderne er beholdt, så bunkens nøgler passer (SPEC-spilplan.md, Rettelse af taberreglen).
  const lang = r.trumfhaand === 'N' ? nord : syd;
  const foer = [0, 1, 2, 3].reduce((a, f) => {
    const m = Math.min(valoerer(lang, f).length, 3);
    return a + m - Math.min(m, garanti(valoerer(nord, f), valoerer(syd, f)));
  }, 0);
  return foer >= 3 && foer <= 6 ? r : `${foer} tabere med den tidligere regel`;
}

export const KRAV = { '3NT': kravSans, '4M': kravFarve } as const;

/** Kontrakten, regnskabet giver: 3NT, 4H eller 4S. */
export const kontraktAf = (r: Sans | Farvekontrakt) => ('trumf' in r ? `4${r.trumf}` : '3NT');

/** Underskuddet: 9 − sikre stik i 3NT, tabere − 3 i 4♥/4♠. */
export const underskud = (r: Sans | Farvekontrakt) => ('trumf' in r ? r.iAlt - 3 : 9 - r.iAlt);
