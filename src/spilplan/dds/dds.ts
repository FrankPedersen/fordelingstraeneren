/**
 * Dobbeltdummy i browseren (SPEC-spilplan-v2.md, trin 1): en tynd indpakning om DDS's SolveBoard, som wasm.
 * Filen er ren TypeScript uden DOM og uden at hente wasm selv: `Instans` er emscripten-modulen, som arbejderen
 * (`dds.worker.ts`) og testene (`node.ts`) hver henter på deres måde.
 */

export type Spiller = 'N' | 'E' | 'S' | 'W';
export type Farve = 'S' | 'H' | 'D' | 'C';
export type Trumf = Farve | 'NT';
/** Et kort som farve + kortets tegn, fx "SA", "HT", "C2". */
export type Kort = string;

export interface SolveBoardSpoergsmaal {
  /** De resterende kort i PBN som DDS: "N:S.H.D.C E S W" (nord først, så med uret; spillede kort er væk, også stikkets). */
  pbn: string;
  trumf: Trumf;
  /** Hvem der skal spille ud til det igangværende stik (første kort i `stik`, eller den næste at spille, hvis stikket er tomt). */
  udspiller: Spiller;
  /** De 0–3 kort, der allerede ligger i det igangværende stik, i spillerrækkefølge fra `udspiller`. */
  stik: Kort[];
}

/** Stik, som den side, der skal spille næste kort, kan få i resten af spillet ved at spille kortet. */
export interface KortVaerdi {
  kort: Kort;
  stik: number;
}

/** Den del af emscripten-modulen, der bruges (`dds_solve_board` er pakkens egen C-funktion). */
export interface Instans {
  _malloc(bytes: number): number;
  _free(pointer: number): void;
  allocateUTF8(text: string): number;
  getValue(pointer: number, type: 'i32'): number;
  setValue(pointer: number, value: number, type: 'i32'): void;
  _dds_solve_board(
    trump: number, direction: number,
    c0suit: number, c0rank: number, c1suit: number, c1rank: number, c2suit: number, c2rank: number,
    deal: number, out: number,
  ): number;
}

const FARVE = ['S', 'H', 'D', 'C'] as const;
const SPILLER = ['N', 'E', 'S', 'W'] as const;
const RANG = '23456789TJQKA';
const MAKS_KORT = 13;
const INT = 4;
const INTS_PR_KORT = 3;

export function ddsKort(kort: Kort): { suit: number; rank: number } {
  const suit = FARVE.indexOf(kort[0] as Farve);
  const rank = RANG.indexOf(kort[1]) + 2;
  if (kort.length !== 2 || suit < 0 || rank < 2) throw new Error(`Ukendt kort: ${kort}`);
  return { suit, rank };
}

/** Kortene i PBN-hånden som ["SA","S5",…] (farverækkefølge S H D C; en tom farve er tom). */
export function haandKort(haand: string): Kort[] {
  return haand.split('.').flatMap((tegn, i) => [...tegn].map((r) => FARVE[i] + r));
}

/** De fire hænder fra PBN: "N:…" med uret fra den, der står først. */
export function haender(pbn: string): Record<Spiller, Kort[]> {
  const m = /^([NESW]):(\S*) (\S*) (\S*) (\S*)$/.exec(pbn.trim());
  if (!m) throw new Error(`Ukendt PBN: ${pbn}`);
  const start = SPILLER.indexOf(m[1] as Spiller);
  const ud = {} as Record<Spiller, Kort[]>;
  for (let i = 0; i < 4; i++) ud[SPILLER[(start + i) % 4]] = haandKort(m[2 + i]);
  return ud;
}

/**
 * DDS giver kun det højeste kort i hver gruppe af ligeværdige kort. Lavere kort i spillerens hånd har samme værdi, så
 * længe intet andet kort i farven (hos nogen, der stadig har kort) ligger imellem; spillede kort tæller ikke.
 */
function udvid(top: Kort, haand: Set<Kort>, andre: Set<Kort>): Kort[] {
  const ud = [top];
  for (let r = RANG.indexOf(top[1]) - 1; r >= 0; r--) {
    const k = top[0] + RANG[r];
    if (haand.has(k)) ud.push(k);
    else if (andre.has(k)) break;
  }
  return ud;
}

/**
 * Værdien af hvert lovligt kort for den, der skal spille.
 */
export function solveBoard(instans: Instans, sp: SolveBoardSpoergsmaal): KortVaerdi[] {
  if (sp.stik.length > 3) throw new Error('Stikket er fuldt');
  const alle = haender(sp.pbn);
  const tur = SPILLER[(SPILLER.indexOf(sp.udspiller) + sp.stik.length) % 4];
  const haand = new Set(alle[tur]);
  // Kortene i det igangværende stik står også i vejen: ♥D over ♥B, hvor ♥10 er spillet, er ikke ligeværdig med ♥9.
  const andre = new Set([...SPILLER.filter((p) => p !== tur).flatMap((p) => alle[p]), ...sp.stik]);
  const trumf = sp.trumf === 'NT' ? 4 : FARVE.indexOf(sp.trumf);
  const k = [0, 1, 2].map((i) => (sp.stik[i] ? ddsKort(sp.stik[i]) : { suit: 0, rank: 0 }));
  const pbn = instans.allocateUTF8(sp.pbn);
  const ud = instans._malloc(MAKS_KORT * INTS_PR_KORT * INT);
  try {
    for (let i = 0; i < MAKS_KORT; i++) instans.setValue(ud + i * INT * INTS_PR_KORT, -1, 'i32');
    const status = instans._dds_solve_board(
      trumf, SPILLER.indexOf(sp.udspiller),
      k[0].suit, k[0].rank, k[1].suit, k[1].rank, k[2].suit, k[2].rank, pbn, ud,
    );
    if (status < 0) throw new Error(`DDS fejlede (${status})`);
    const resultat: KortVaerdi[] = [];
    for (let i = 0; i < MAKS_KORT; i++) {
      const p = ud + i * INT * INTS_PR_KORT;
      const rank = instans.getValue(p, 'i32');
      const suit = instans.getValue(p + INT, 'i32');
      const stik = instans.getValue(p + 2 * INT, 'i32');
      if (rank <= 0) break;
      for (const kort of udvid(FARVE[suit] + RANG[rank - 2], haand, andre)) resultat.push({ kort, stik });
    }
    return resultat;
  } finally {
    instans._free(ud);
    instans._free(pbn);
  }
}

/** Syds stik i den faktiske fordeling (opgavens `dd.faktisk`): Vest spiller ud, og Syds stik er 13 minus Vests bedste. */
export function sydsStik(instans: Instans, pbn: string, trumf: Trumf): number {
  const vest = solveBoard(instans, { pbn, trumf, udspiller: 'W', stik: [] });
  return 13 - Math.max(...vest.map((v) => v.stik));
}
