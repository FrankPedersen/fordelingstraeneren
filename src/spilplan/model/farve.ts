/**
 * Én farve for sig (SPEC-spilplan.md, Bogens regel som facit, definition 1 og 2). En farve er Nords og Syds valører
 * (2–14, B = 11, D = 12, K = 13, E = 14); modparten har resten af farvens 13 kort. Forbindelserne er ubegrænsede (som i
 * Farvebehandlings bank), og modspillet spiller aldrig farven.
 *
 * Modulet bruger hverken Farvebehandlings løser eller spiltræ, så appen kan regne regnskabet i browseren. Den
 * uafhængige gennemregning i `bruteforce.ts` (alle sidninger) og spiltræet i `chancer.ts` kontrollerer det.
 */

/** Valørerne i én hånd i farven, i vilkårlig orden. */
export type Valoerer = readonly number[];
export type Haand = 'N' | 'S';

/** Modpartens valører i farven, faldende. */
function modpart(nord: Valoerer, syd: Valoerer): number[] {
  const parret = new Set([...nord, ...syd]);
  const ud: number[] = [];
  for (let v = 14; v >= 2; v--) if (!parret.has(v)) ud.push(v);
  return ud;
}

// ---------------------------------------------------------------- definition 1: sikre stik

/**
 * Definition 1 (sans): det antal stik, parret kan tage i træk fra toppen uden at afgive stikket, i den værste sidning.
 *
 * Den værste sidning er, at én modspiller har alle modpartens m kort: han lægger sine laveste først, så hans højeste kort
 * T er med i de første m runder, og i en anden sidning er intet kort over T med længere. En runde er derfor sikker, når
 * parret lægger et kort over T (en vinder), eller når runden er nr. m + 1 eller senere. Hver hånd med kort lægger ét kort
 * pr. runde; tilbage er at fordele vinderne og de små kort på runderne, så flest runder i træk er sikre.
 */
export function sikreStik(nord: Valoerer, syd: Valoerer): number {
  const ude = modpart(nord, syd);
  const m = ude.length;
  const top = m ? ude[0] : 0;
  const vindere = (h: Valoerer) => h.filter((v) => v > top).length;
  const memo = new Map<number, number>();
  // Antal sikre runder fra runde k med vN og sN vindere og lN og lS små kort tilbage.
  const flest = (vN: number, lN: number, vS: number, lS: number, k: number): number => {
    if (vN + lN + vS + lS === 0) return 0;
    const noegle = (((vN * 14 + lN) * 14 + vS) * 14 + lS) * 14 + k;
    const kendt = memo.get(noegle);
    if (kendt !== undefined) return kendt;
    // Hver hånd lægger en vinder (1), et lille kort (0) eller intet (−1, når hånden ikke har flere kort).
    const valg = (v: number, l: number) => (v + l === 0 ? [-1] : [...(v ? [1] : []), ...(l ? [0] : [])]);
    let bedst = 0;
    for (const a of valg(vN, lN)) {
      for (const b of valg(vS, lS)) {
        if (k < m && a !== 1 && b !== 1) continue;
        const r = 1 + flest(vN - (a === 1 ? 1 : 0), lN - (a === 0 ? 1 : 0), vS - (b === 1 ? 1 : 0), lS - (b === 0 ? 1 : 0), k + 1);
        if (r > bedst) bedst = r;
      }
    }
    memo.set(noegle, bedst);
    return bedst;
  };
  return flest(vindere(nord), nord.length - vindere(nord), vindere(syd), syd.length - vindere(syd), 0);
}

// ---------------------------------------------------------------- definition 2: garanterede stik

/*
 * G er værdien af et spil, hvor spilføreren kun ser de spillede kort, og modparten først afgør, hvem af dem der har et
 * kort, når det spilles (eller når en af dem ikke kan bekende). Det giver præcis den bedste linjes garanti mod alle
 * sidninger: en linje vinder i alle sidninger, når den vinder mod enhver måde at fordele kortene på undervejs.
 *
 * Stillingen er spilførerens kort fra det højeste (N eller S) og antallet af modpartskort i hvert hul: hul i ligger over
 * spilførerens kort i, og det sidste hul ligger under det laveste. Kort i samme hul er ligeværdige, og det samme er
 * nabokort i samme hånd uden modpartskort imellem.
 */

interface Stilling {
  /** Spilførerens kort fra det højeste: 'N' eller 'S' pr. kort. */
  kort: string;
  /** Modpartens antal kort i hvert hul (kort.length + 1 huller). */
  huller: readonly number[];
  /** Har Vest eller Øst vist renonce? */
  vestRenonce: boolean;
  oestRenonce: boolean;
}

const garantiMemo = new Map<string, number>();

/** Modspillerens kort i stikket: et hul eller renonce (null), med renoncerne bagefter. */
interface ModValg {
  hul: number | null;
  vestRenonce: boolean;
  oestRenonce: boolean;
}

function garantiVaerdi(st: Stilling, runder: number): number {
  const iNord = [...st.kort].filter((h) => h === 'N').length;
  const iSyd = st.kort.length - iNord;
  const ude = st.huller.reduce((a, b) => a + b, 0);
  if (iNord + iSyd === 0 || runder === 0) return 0;
  if (ude === 0) return Math.min(Math.max(iNord, iSyd), runder);
  const noegle = `${st.kort}|${st.huller.join(',')}|${st.vestRenonce ? 1 : 0}${st.oestRenonce ? 1 : 0}|${runder}`;
  const kendt = garantiMemo.get(noegle);
  if (kendt !== undefined) return kendt;

  // Ét kort pr. gruppe af ligeværdige kort i hånden (indeks i st.kort).
  const grupper = (h: Haand) => [...st.kort].flatMap((x, i) => (x === h && !(i > 0 && st.kort[i - 1] === h && st.huller[i] === 0) ? [i] : []));
  const modspil = (hvem: 'V' | 'Ø', brugt: number | null, vestRenonce: boolean, oestRenonce: boolean): ModValg[] => {
    const renonce = hvem === 'V' ? vestRenonce : oestRenonce;
    const makkerRenonce = hvem === 'V' ? oestRenonce : vestRenonce;
    const samme = { hul: null, vestRenonce, oestRenonce };
    if (renonce) return [samme];
    const huller = st.huller.flatMap((n, i) => (n - (brugt === i ? 1 : 0) > 0 ? [i] : []));
    if (huller.length === 0) return [samme];
    const ud: ModValg[] = huller.map((hul) => ({ hul, vestRenonce, oestRenonce }));
    // Renonce kan kun vises, når makkeren kan have resten af kortene.
    if (!makkerRenonce) ud.push({ hul: null, vestRenonce: vestRenonce || hvem === 'V', oestRenonce: oestRenonce || hvem === 'Ø' });
    return ud;
  };

  let bedst = 0;
  const raekkefoelger = [
    ['N', 'S', 'Ø', 'V'],
    ['S', 'N', 'V', 'Ø'],
  ] as const;
  for (const [udspil, makker, anden, fjerde] of raekkefoelger) {
    for (const a of grupper(udspil)) {
      let v2 = Infinity;
      for (const b of modspil(anden, null, st.vestRenonce, st.oestRenonce)) {
        let v3 = -1;
        const egne = grupper(makker);
        for (const c of egne.length ? egne : [null]) {
          let v4 = Infinity;
          for (const d of modspil(fjerde, b.hul, b.vestRenonce, b.oestRenonce)) {
            const spillet = c === null ? [a] : [a, c];
            const modkort = [b.hul, d.hul].filter((x): x is number => x !== null);
            // Spilførerens kort i (indeks) slår et modpartskort i hul j, når i < j.
            const vundet = modkort.length === 0 || Math.min(...spillet) < Math.min(...modkort) ? 1 : 0;
            const huller = [...st.huller];
            for (const j of modkort) huller[j]--;
            // De spillede kort fjernes, og hullerne på hver side af dem lægges sammen.
            let kort = '';
            const nye = [huller[0]];
            for (let i = 0; i < st.kort.length; i++) {
              if (spillet.includes(i)) nye[nye.length - 1] += huller[i + 1];
              else {
                kort += st.kort[i];
                nye.push(huller[i + 1]);
              }
            }
            const tom = nye.every((n) => n === 0);
            const v = vundet + garantiVaerdi({ kort, huller: nye, vestRenonce: d.vestRenonce && !tom, oestRenonce: d.oestRenonce && !tom }, runder - 1);
            if (v < v4) v4 = v;
          }
          if (v4 > v3) v3 = v4;
        }
        if (v3 < v2) v2 = v3;
      }
      if (v2 > bedst) bedst = v2;
    }
  }
  garantiMemo.set(noegle, bedst);
  return bedst;
}

/**
 * G i definition 2: det højeste antal stik, en linje giver i alle sidninger (100 %-målet i Farvebehandlings løser, med
 * den anden hånds kort som dækning). Uden loft: kilderne bruger hele G (et mål ≤ G har chancen 100 %).
 */
export function garanteredeStik(nord: Valoerer, syd: Valoerer, runder = 13): number {
  const n = new Set(nord);
  const s = new Set(syd);
  let kort = '';
  const huller = [0];
  for (let v = 14; v >= 2; v--) {
    if (n.has(v) || s.has(v)) {
      kort += n.has(v) ? 'N' : 'S';
      huller.push(0);
    } else huller[huller.length - 1]++;
  }
  return garantiVaerdi({ kort, huller, vestRenonce: false, oestRenonce: false }, runder);
}

/**
 * Definition 2: tabere i farven set fra trumfhånden, m − G_m, hvor m = min(L, 3), L er trumfhåndens længde og G_m er de
 * garanterede stik i farvens første m runder. Stik senere i farven (den anden hånds længde) dækker ikke en taber.
 */
export function tabere(nord: Valoerer, syd: Valoerer, trumfhaand: Haand): number {
  const m = Math.min((trumfhaand === 'N' ? nord : syd).length, 3);
  return m === 0 ? 0 : m - garanteredeStik(nord, syd, m);
}

/** Antal modpartskort i hvert hul fra toppen (over det højeste kort, mellem kortene og under det laveste). */
export function hulAntal(nord: Valoerer, syd: Valoerer): number[] {
  const parret = new Set([...nord, ...syd]);
  const huller = [0];
  for (let v = 14; v >= 2; v--) {
    if (parret.has(v)) huller.push(0);
    else huller[huller.length - 1]++;
  }
  return huller;
}
