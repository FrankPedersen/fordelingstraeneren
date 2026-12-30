import type { Haand, Valoerer } from './farve';

/**
 * Den uafhængige gennemregning af sikre stik og tabere (SPEC-spilplan.md, trin 2, accepttest 3), som `bruteforce.ts` i
 * Modspil: kun til testene. Filen henter kun typer fra modellen og bruger hverken Farvebehandlings løser og spiltræ eller
 * trin 1's kontrol (`src/spilplan/data/hjaelp.ts`). Alle sidninger af modpartens kort i farven gennemløbes, kort for kort.
 *
 * En farve er Nords og Syds valører (2–14, E = 14); modparten har resten af farvens 13 kort, og en sidning er Vests
 * delmængde af dem. Forbindelserne er ubegrænsede (spilføreren spiller ud fra den hånd, han vil), og modspillet spiller
 * aldrig farven: når en modspiller ikke kan bekende, kaster han af i en anden farve.
 *
 * - Sikre stik (definition 1): i hver sidning lægger modspillerne deres laveste kort, så deres højeste kort holder
 *   længst, og parret vælger kort fra begge hænder, så flest stik i træk er sikre fra starten. Et stik er sikkert, når
 *   parrets højeste kort slår det højeste kort hos hver modspiller, der stadig har kort i farven (så kan intet kort, de
 *   lægger, tage stikket). Den værste sidning giver tallet.
 * - Garanterede stik (G i definition 2): en linje ser kun de spillede kort. Mængden af sidninger, der stemmer med det
 *   spillede, føres med: et kort er muligt for en modspiller, når mindst én sidning i mængden giver ham kortet, og en
 *   renonce, når mindst én sidning ikke giver ham flere kort; mængden indskrænkes så til de sidninger. G ≥ k, når parret
 *   i hvert af sine træk har et valg, så alle mulige svar giver mindst k stik.
 *
 * Ligeværdige kort prøves én gang: parrets nabokort i samme hånd uden et uspillet modpartskort imellem, og modpartens
 * nabokort uden et af parrets kort imellem. De sidste er ens over for alle parrets kort, og en modspiller kan enten have
 * alle de uspillede kort eller ingen af dem i mængden, så det laveste kort i gruppen står for dem alle.
 */

const maske = (v: Valoerer) => v.reduce((m, r) => m | (1 << r), 0);
const FARVEN = maske([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
/** Valørerne i masken, faldende. */
function valoerer(m: number): number[] {
  const ud: number[] = [];
  for (let r = 14; r >= 2; r--) if (m & (1 << r)) ud.push(r);
  return ud;
}
const antal = (m: number) => valoerer(m).length;
/** Valørerne strengt mellem a og b (a < b). */
const mellem = (a: number, b: number) => ((1 << b) - 1) & ~((1 << (a + 1)) - 1);
const uden = (m: number, r: number) => (r ? m & ~(1 << r) : m);

// ---------------------------------------------------------------- sikre stik

/** Definition 1 med alle sidninger. */
export function sikreStikAlle(nord: Valoerer, syd: Valoerer): number {
  const n0 = maske(nord);
  const s0 = maske(syd);
  if (!n0 && !s0) return 0;
  const ude = valoerer(FARVEN & ~n0 & ~s0);
  let vaerst = Infinity;
  for (let v = 0; v < 1 << ude.length; v++) {
    // Modspillernes kort stigende: hver lægger sit laveste først.
    const vest = ude.filter((_, i) => v & (1 << i)).reverse();
    const oest = ude.filter((_, i) => !(v & (1 << i))).reverse();
    const memo = new Map<number, number>();
    const flest = (n: number, s: number, runde: number): number => {
      if (!n && !s) return 0;
      const noegle = n * 32768 + s;
      const kendt = memo.get(noegle);
      if (kendt !== undefined) return kendt;
      // Hver modspiller har lagt sine `runde` laveste kort; hans højeste er stadig ude, så længe han har kort.
      const modpart = Math.max(vest.length > runde ? vest[vest.length - 1] : 0, oest.length > runde ? oest[oest.length - 1] : 0);
      let bedst = 0;
      for (const a of n ? valoerer(n) : [0]) {
        for (const b of s ? valoerer(s) : [0]) {
          if (Math.max(a, b) > modpart) bedst = Math.max(bedst, 1 + flest(uden(n, a), uden(s, b), runde + 1));
        }
      }
      memo.set(noegle, bedst);
      return bedst;
    };
    vaerst = Math.min(vaerst, flest(n0, s0, 0));
  }
  return vaerst;
}

// ---------------------------------------------------------------- garanterede stik

interface Tilstand {
  n: number;
  s: number;
  /** Kortene, Vest og Øst har spillet. */
  vSp: number;
  oSp: number;
  /** Sidningerne (Vests kort), der stemmer med det spillede. */
  sidninger: number[];
}

/** Mindst k stik i farvens første `runder` runder i alle sidninger? */
export function sikrerAlle(nord: Valoerer, syd: Valoerer, k: number, runder = 13): boolean {
  const n0 = maske(nord);
  const s0 = maske(syd);
  if (k <= 0) return true;
  if (k > Math.max(antal(n0), antal(s0))) return false;
  const ude = FARVEN & ~n0 & ~s0;
  const udeListe = valoerer(ude);
  const alle: number[] = [];
  for (let v = 0; v < 1 << udeListe.length; v++) alle.push(udeListe.reduce((m, r, i) => (v & (1 << i) ? m | (1 << r) : m), 0));

  /** Parrets kort i hånden h, ét pr. gruppe af ligeværdige (ingen uspillede modpartskort imellem). */
  function parValg(h: number, uspillet: number): number[] {
    const ud: number[] = [];
    let forrige = 0;
    for (const r of valoerer(h)) {
      if (!(forrige && !(uspillet & mellem(r, forrige)))) ud.push(r);
      forrige = r;
    }
    return ud.length ? ud : [0];
  }

  /** Modspillerens valg: renonce (0) eller det laveste kort i hver gruppe af ligeværdige, med sidningerne, der giver valget. */
  function modValg(hvem: 'V' | 'Ø', sidninger: readonly number[], uspillet: number, parret: number) {
    const hans = (v: number) => (hvem === 'V' ? v : ude & ~v) & uspillet;
    const ud: { kort: number; sidninger: number[] }[] = [];
    const renonce = sidninger.filter((v) => hans(v) === 0);
    if (renonce.length) ud.push({ kort: 0, sidninger: renonce });
    let forrige = 0;
    for (const r of valoerer(uspillet).reverse()) {
      const sammeGruppe = forrige && !(parret & mellem(forrige, r));
      forrige = r;
      if (sammeGruppe) continue;
      const med = sidninger.filter((v) => hans(v) & (1 << r));
      if (med.length) ud.push({ kort: r, sidninger: med });
    }
    return ud;
  }

  const memo = new Map<string, boolean>();
  function kan(t: Tilstand, mangler: number, rest: number): boolean {
    if (mangler <= 0) return true;
    if (mangler > rest) return false;
    if (mangler > Math.max(antal(t.n), antal(t.s))) return false;
    // Sidningerne er bestemt af de spillede kort og af, hvem der har vist renonce. Efter en renonce er der én sidning
    // tilbage, ellers alle med de spillede kort, så antallet og den første sidning skiller dem ad.
    const noegle = `${t.n},${t.s},${t.vSp},${t.oSp},${t.sidninger.length},${t.sidninger[0]},${mangler},${rest}`;
    const kendt = memo.get(noegle);
    if (kendt !== undefined) return kendt;
    const parret = t.n | t.s;
    const uspillet = ude & ~t.vSp & ~t.oSp;
    let ok = false;
    for (const leder of ['N', 'S'] as const) {
      const fra = leder === 'N' ? t.n : t.s;
      const makker = leder === 'N' ? t.s : t.n;
      const anden = leder === 'N' ? 'Ø' : 'V';
      const fjerde = leder === 'N' ? 'V' : 'Ø';
      if (!fra) continue;
      for (const a of parValg(fra, uspillet)) {
        const alleSvar = modValg(anden, t.sidninger, uspillet, parret).every((b) =>
          // 2. håndens kort skiller stadig 3. håndens kort i stikket.
          parValg(makker, uspillet).some((c) =>
            modValg(fjerde, b.sidninger, uspillet & ~(b.kort ? 1 << b.kort : 0), parret).every((d) => {
              const vundet = Math.max(a, c) > Math.max(b.kort, d.kort) ? 1 : 0;
              const vest = anden === 'V' ? b.kort : d.kort;
              const oest = anden === 'Ø' ? b.kort : d.kort;
              const ny: Tilstand = {
                n: leder === 'N' ? uden(t.n, a) : uden(t.n, c),
                s: leder === 'S' ? uden(t.s, a) : uden(t.s, c),
                vSp: t.vSp | (vest ? 1 << vest : 0),
                oSp: t.oSp | (oest ? 1 << oest : 0),
                sidninger: d.sidninger,
              };
              return kan(ny, mangler - vundet, rest - 1);
            }),
          ),
        );
        if (alleSvar) {
          ok = true;
          break;
        }
      }
      if (ok) break;
    }
    memo.set(noegle, ok);
    return ok;
  }
  return kan({ n: n0, s: s0, vSp: 0, oSp: 0, sidninger: alle }, k, runder);
}

/** G med alle sidninger, højst `loft` og kun i farvens første `runder` runder. */
export function garantiAlle(nord: Valoerer, syd: Valoerer, loft = 13, runder = 13): number {
  let g = 0;
  while (g < loft && sikrerAlle(nord, syd, g + 1, runder)) g++;
  return g;
}

/** Tabere set fra trumfhånden (definition 2) med alle sidninger. */
export function tabereAlle(nord: Valoerer, syd: Valoerer, trumfhaand: Haand): number {
  const m = Math.min((trumfhaand === 'N' ? nord : syd).length, 3);
  return m - garantiAlle(nord, syd, m, m);
}
