// Kildernes chancer i Spilplan (SPEC-spilplan.md, trin 2): regner hver farvekombination i datasættet (src/spilplan/content/
// 3NT.json og 4M.json, bogens spil med) én gang med Farvebehandlings spiltræ og løser og skriver
//   src/spilplan/content/farver.json   sikre stik, G (kontrolleret mod spiltræet), delene og målene regnskabets stik + 1
//                                       og + 2 med chancen (0, 1, dobbeltdummy-grænsen eller løserens tal)
//
//   node scripts/spilplan-facit.ts                  regner det, der mangler i mellemlageret, og samler farver.json
//   node scripts/spilplan-facit.ts --shard 2/8      regner hver 8. farvekombination fra nr. 2 (flere processer samtidig)
//   node scripts/spilplan-facit.ts --saml           samler farver.json fra mellemlageret uden at regne
//
// Kørslen i PowerShell står i tools/spilplan/README.md. Hver proces regner først grænserne (G mod spiltræet og
// dobbeltdummy for hvert mål; minutter) og derefter løseren for de mål, der kan være kilder (timer). Den skriver
// fremdriften, den forventede tid og hukommelsen, og den kan afbrydes med Ctrl+C og startes igen: mellemlageret har én
// fil pr. farvekombination (FB_SPILPLAN_CACHE, ellers <tmp>/fordelingstraeneren-spilplan-facit), og den skrives efter
// hvert regnet mål. Er G uenig med spiltræet, stopper kørslen med kode 1 (accepttest 3).
//
// Flere valg:
//   --kun-graenser          kun grænserne (G mod spiltræet og dobbeltdummy), uden løseren; skriver, hvor meget løseren mangler
//   --uden-dobbeltdummy     løseren regner alle mål over G (forslaget i session 2a, punkt 3, er standard)
//   --kun NØGLE,NØGLE       kun disse farvekombinationer fra datasættet, fx "KJ8/AQ76" (Nord/Syd, AKQJT98765432)
//   --farve NØGLE:B+B       en farvekombination uden for datasættet med regnskabets stik B, fx "AKQ32/654:3"
//   --ud MAPPE              farver.json skrives i MAPPE (en prøvekørsel; testene: SPILPLAN_FARVER=MAPPE/farver.json)
//
// Ændres regningen (src/spilplan/model/chancer.ts, farve.ts eller Farvebehandlings løser), tælles MELLEMLAGER_VERSION op.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const MELLEMLAGER_VERSION = 1;
const FARVER_VERSION = 1;
/**
 * Løserens tid pr. item, før kørslen selv har målt: ca. 300 µs, når 8–10 processer regner samtidig (session 2b: 290 og 323
 * µs i to store kald); alene ca. 110 µs (session 2a: median 125).
 */
const SEK_PR_ITEM_FOER = 300e-6;

const root = fileURLToPath(new URL('..', import.meta.url));
const load = async <T>(path: string) => (await runnerImport<T>(`${root}${path}`, { configFile: false, logLevel: 'error' })).module;
const ch = await load<typeof import('../src/spilplan/model/chancer.ts')>('src/spilplan/model/chancer.ts');
const rs = await load<typeof import('../src/spilplan/model/regnskab.ts')>('src/spilplan/model/regnskab.ts');
const ds = await load<typeof import('../src/spilplan/model/datasaet.ts')>('src/spilplan/model/datasaet.ts');
const fv = await load<typeof import('../src/spilplan/model/farver.ts')>('src/spilplan/model/farver.ts');
const fa = await load<typeof import('../src/spilplan/model/farve.ts')>('src/spilplan/model/farve.ts');

type FarveMaal = import('../src/spilplan/model/farver.ts').FarveMaal;
type FarveFacit = import('../src/spilplan/model/farver.ts').FarveFacit;
type RegneValg = import('../src/spilplan/model/farver.ts').RegneValg;
type Graense = import('../src/spilplan/model/chancer.ts').Graense;
type MaalRegner = import('../src/spilplan/model/chancer.ts').MaalRegner;

// ---------------------------------------------------------------- argumenterne

const args = process.argv.slice(2);
const arg = (navn: string) => {
  const i = args.indexOf(navn);
  return i >= 0 ? args[i + 1] : undefined;
};
const alle = (navn: string) => args.flatMap((a, i) => (a === navn && args[i + 1] ? [args[i + 1]] : []));
const [shard, shards] = (arg('--shard') ?? '0/1').split('/').map(Number);
if (!(shards >= 1 && shard >= 0 && shard < shards)) throw new Error('--shard skal være i/n med 0 ≤ i < n, fx 2/10.');
const kunSaml = args.includes('--saml');
const kunGraenser = args.includes('--kun-graenser');
const valg: RegneValg = { dobbeltdummy: !args.includes('--uden-dobbeltdummy') };
const kun = arg('--kun')?.split(',').filter(Boolean);
const ud = arg('--ud') ?? `${root}src/spilplan/content`;
const mellemlager = process.env.FB_SPILPLAN_CACHE ?? join(tmpdir(), 'fordelingstraeneren-spilplan-facit');
mkdirSync(mellemlager, { recursive: true });

// ---------------------------------------------------------------- bestillingerne

interface Bestilling {
  noegle: string;
  nord: number[];
  syd: number[];
  baser: number[];
}

const NAVN = '..23456789TJQKA';
const fraTekst = (t: string) => (t === '-' ? [] : [...t].map((c) => NAVN.indexOf(c)).sort((a, b) => b - a));

/** Hver farvekombination i datasættet én gang med regnskabets stik fra hver opgave (modellens regnskab). */
function bestillinger(): Bestilling[] {
  const ud = new Map<string, Bestilling>();
  for (const type of ['3NT', '4M']) {
    const fil = JSON.parse(readFileSync(`${root}src/spilplan/content/${type}.json`, 'utf8'));
    for (const o of [...fil.opgaver, ...fil.faste]) {
      const h = ds.haender(o.pbn);
      const r = rs.regnskab(o.kontrakt, h.nord, h.syd);
      for (let f = 0; f < 4; f++) {
        const nord = rs.farvensValoerer(h.nord, f);
        const syd = rs.farvensValoerer(h.syd, f);
        const noegle = fv.farveNoegle(nord, syd);
        const b = ud.get(noegle) ?? { noegle, nord, syd, baser: [] };
        if (!b.baser.includes(r.basis[f])) b.baser.push(r.basis[f]);
        ud.set(noegle, b);
      }
    }
  }
  let liste = [...ud.values()];
  if (kun) {
    const mangler = kun.filter((k) => !ud.has(k));
    if (mangler.length) throw new Error(`--kun: ${mangler.join(', ')} står ikke i datasættet.`);
    liste = liste.filter((b) => kun.includes(b.noegle));
  }
  for (const f of alle('--farve')) {
    const [noegle, baser] = f.split(':');
    const [n, s] = noegle.split('/');
    if (!baser || s === undefined) throw new Error(`--farve ${f}: skrives NORD/SYD:B+B, fx AKQ32/654:3.`);
    liste = liste.filter((b) => b.noegle !== noegle);
    liste.push({ noegle, nord: fraTekst(n), syd: fraTekst(s), baser: baser.split('+').map(Number) });
  }
  for (const b of liste) b.baser.sort((x, y) => x - y);
  // Tunge farver (lange, med mange sidninger) fordeles jævnt på processerne.
  const sidninger = (b: Bestilling) => fa.hulAntal(b.nord, b.syd).reduce((a, d) => a * (d + 1), 1);
  return liste.sort((a, b) => b.nord.length + b.syd.length - (a.nord.length + a.syd.length) || sidninger(b) - sidninger(a) || (a.noegle < b.noegle ? -1 : 1));
}

// ---------------------------------------------------------------- mellemlageret

interface Lager {
  version: number;
  noegle: string;
  grund?: Omit<FarveFacit, 'maal'> & { sek: number };
  graenser: Record<string, Graense & { sek: number }>;
  loeser: Record<string, { maal: FarveMaal; sek: number; items: number }>;
}

const filFor = (noegle: string) => join(mellemlager, `${noegle.replace('/', '_')}.json`);

function laesLager(noegle: string): Lager {
  const fil = filFor(noegle);
  if (existsSync(fil)) {
    const l = JSON.parse(readFileSync(fil, 'utf8')) as Lager;
    if (l.version === MELLEMLAGER_VERSION && l.noegle === noegle) return l;
  }
  return { version: MELLEMLAGER_VERSION, noegle, graenser: {}, loeser: {} };
}

/** Skriver filen helt eller slet ikke (Ctrl+C midt i en skrivning efterlader den gamle fil). */
function gemLager(l: Lager): void {
  const fil = filFor(l.noegle);
  const tmp = `${fil}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(l));
  for (let forsoeg = 0; ; forsoeg++) {
    try {
      renameSync(tmp, fil);
      return;
    } catch (e) {
      // Windows kan nægte, mens en anden proces læser filen (fx --saml); prøv igen i op til 10 s.
      if (forsoeg >= 100) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
    }
  }
}

class Mangler extends Error {}

/** Regneren med mellemlageret: grænser og løserens tal gemmes, så snart de er regnet. `regn: false` læser kun. */
function lagerRegner(b: Bestilling, l: Lager, regn: boolean, efterLoeser?: (stik: number, m: FarveMaal, sek: number, items: number) => void): MaalRegner {
  return {
    graense(stik) {
      const k = String(stik);
      if (!l.graenser[k]) {
        if (!regn) throw new Mangler(`${b.noegle}: grænsen for ${stik} stik`);
        const t0 = performance.now();
        const g = ch.graenseFor(ch.traeet(b.nord, b.syd, stik));
        l.graenser[k] = { ...g, sek: (performance.now() - t0) / 1000 };
        gemLager(l);
      }
      return l.graenser[k];
    },
    loeser(stik) {
      const k = String(stik);
      if (!l.loeser[k]) {
        if (!regn) throw new Mangler(`${b.noegle}: løseren for ${stik} stik`);
        const t0 = performance.now();
        const g = ch.traeet(b.nord, b.syd, stik);
        const maal = ch.loeserMaal(g, stik, l.grund!.dele);
        const sek = (performance.now() - t0) / 1000;
        l.loeser[k] = { maal, sek, items: g.itemNode.length };
        gemLager(l);
        efterLoeser?.(stik, maal, sek, g.itemNode.length);
      }
      return l.loeser[k].maal;
    },
  };
}

// ---------------------------------------------------------------- udskriften

const tid = (sek: number) => {
  if (!Number.isFinite(sek)) return '?';
  const m = Math.round(sek / 60);
  return m < 1 ? `${Math.max(1, Math.round(sek))} s` : m < 60 ? `${m} min` : `${Math.floor(m / 60)} t ${String(m % 60).padStart(2, '0')} min`;
};
const gb = (bytes: number) => `${(bytes / 2 ** 30).toFixed(1).replace('.', ',')} GB`;
const hukommelse = () => `hukommelse ${gb(process.memoryUsage().rss)}, højst ${gb(process.resourceUsage().maxRSS * 1024)}`;
const tal = (n: number) => n.toLocaleString('da-DK');
const procent = (c: number) => `${(100 * c).toFixed(2).replace('.', ',')} %`;

// ---------------------------------------------------------------- kørslen

const BESTILLINGER = bestillinger();
const start = Date.now();
const mine = BESTILLINGER.filter((_, i) => i % shards === shard);
const navn = `[${shard}/${shards}]`;

/** Målene, der kan få brug for løseren (højst): +1 med dobbeltdummy ≥ 20 %, +2 for en mulig kilde med dobbeltdummy > 0. */
function muligeLoesermaal(b: Bestilling, l: Lager): number[] {
  const G = l.grund!.G;
  const L = Math.max(b.nord.length, b.syd.length);
  const dd = (t: number) => l.graenser[String(t)]?.dd;
  const kandidater = [...new Set(b.baser.flatMap((x) => [x + 1, x + 2]))].sort((x, y) => x - y);
  return kandidater.filter((t) => {
    if (t > L || t <= G) return false;
    const somEt = b.baser.includes(t - 1);
    // +1 er en (mulig) kilde: højst G, løserens chance på mindst 20 %, eller dobbeltdummy på mindst 20 %, før løseren har regnet.
    const loest = l.loeser[String(t - 1)]?.maal;
    const muligKilde = t - 1 <= G || (loest ? loest.chance >= 0.2 : !valg.dobbeltdummy || (dd(t - 1) ?? 1) >= 0.2);
    const somTo = b.baser.includes(t - 2) && muligKilde;
    if (!valg.dobbeltdummy) return somEt || somTo;
    const d = dd(t) ?? 1;
    return (somEt && d >= 0.2) || (somTo && d > 0);
  });
}

if (!kunSaml) {
  console.log(`${navn} ${mine.length} af ${BESTILLINGER.length} farvekombinationer; mellemlager ${mellemlager}; dobbeltdummy som grænse: ${valg.dobbeltdummy ? 'ja' : 'nej'}`);

  // Del 1: grænserne (G kontrolleret mod spiltræet, delene og dobbeltdummy for hvert mål, der kan blive brug for).
  let t1 = Date.now();
  let regnet = 0;
  const lagre = new Map<string, Lager>();
  for (const [i, b] of mine.entries()) {
    const l = laesLager(b.noegle);
    lagre.set(b.noegle, l);
    let nyt = false;
    try {
      if (!l.grund) {
        const t0 = performance.now();
        const grund = ch.farveGrundlag(b.nord, b.syd);
        l.grund = { ...grund, sek: (performance.now() - t0) / 1000 };
        gemLager(l);
        nyt = true;
      }
      const G = l.grund.G;
      const L = Math.max(b.nord.length, b.syd.length);
      const regner = lagerRegner(b, l, true);
      for (const t of [...new Set(b.baser.flatMap((x) => [x + 1, x + 2]))].sort((x, y) => x - y)) {
        if (t > L || t <= G) continue;
        const somEt = b.baser.includes(t - 1);
        const muligKilde = t - 1 <= G || (l.graenser[String(t - 1)]?.dd ?? 0) >= 0.2;
        if (!somEt && !(b.baser.includes(t - 2) && muligKilde)) continue;
        if (!l.graenser[String(t)]) nyt = true;
        regner.graense(t);
      }
    } catch (e) {
      console.error(`${navn} ${b.noegle}: ${(e as Error).message}`);
      console.error(`${navn} Kørslen stopper (SPEC-spilplan.md, accepttest 3).`);
      process.exit(1);
    }
    if (nyt) regnet++;
    if (nyt && (Date.now() - t1 > 10_000 || i === mine.length - 1)) {
      t1 = Date.now();
      const sek = (Date.now() - start) / 1000;
      console.log(`${navn} grænserne ${i + 1}/${mine.length} ${b.noegle} · tilbage ca. ${tid((sek / (i + 1)) * (mine.length - i - 1))} · ${hukommelse()}`);
    }
  }
  const ventende = mine.flatMap((b) => muligeLoesermaal(b, lagre.get(b.noegle)!).filter((t) => !lagre.get(b.noegle)!.loeser[String(t)]).map((t) => ({ b, t })));
  const itemsFor = (b: Bestilling, t: number) => lagre.get(b.noegle)!.graenser[String(t)]?.items ?? 0;
  console.log(
    `${navn} Grænserne er regnet (${regnet} nye) på ${tid((Date.now() - start) / 1000)}. Løseren mangler højst ${ventende.length} mål med ${tal(ventende.reduce((a, v) => a + itemsFor(v.b, v.t), 0))} items.`,
  );

  if (kunGraenser) {
    const n = ventende.length;
    const items = ventende.reduce((a, v) => a + itemsFor(v.b, v.t), 0);
    console.log(`${navn} Kun grænserne: løseren mangler højst ${n} mål (${tal(items)} items, skønnet ${tid(items * SEK_PR_ITEM_FOER)} med ${SEK_PR_ITEM_FOER * 1e6} µs pr. item).`);
    process.exit(0);
  }

  // Del 2: løseren, de tungeste farvekombinationer først (så hukommelsen og tiden ses tidligt).
  const tung = (b: Bestilling) => muligeLoesermaal(b, lagre.get(b.noegle)!).reduce((a, t) => a + itemsFor(b, t), 0);
  const raekke = [...mine].sort((a, b) => tung(b) - tung(a));
  let gjortSek = 0;
  let gjortItems = 0;
  let kald = 0;
  const resterende = () =>
    raekke.reduce((a, b) => {
      const l = lagre.get(b.noegle)!;
      return a + muligeLoesermaal(b, l).filter((t) => !l.loeser[String(t)]).reduce((s, t) => s + itemsFor(b, t), 0);
    }, 0);
  for (const b of raekke) {
    const l = lagre.get(b.noegle)!;
    const regner = lagerRegner(b, l, true, (stik, m, sek, items) => {
      kald++;
      gjortSek += sek;
      gjortItems += items;
      const pr = gjortSek > 60 && gjortItems > 0 ? gjortSek / gjortItems : SEK_PR_ITEM_FOER;
      const cert = m.certificeret ? 'certificeret' : 'ikke certificeret';
      console.log(
        `${navn} løseren ${kald}/${ventende.length} ${b.noegle} ${stik} stik: ${procent(m.chance)} (${cert}) ${sek.toFixed(1).replace('.', ',')} s, ${tal(items)} items · tilbage højst ca. ${tid(resterende() * pr)} · ${hukommelse()}`,
      );
    });
    ch.regnMaalene(b, l.grund!.G, valg, regner);
  }
  console.log(`${navn} færdig på ${tid((Date.now() - start) / 1000)}; ${kald} kald til løseren · ${hukommelse()}`);
  if (shards > 1) process.exit(0);
}

// ---------------------------------------------------------------- saml farver.json

const farver: Record<string, FarveFacit> = {};
const mangler: string[] = [];
for (const b of BESTILLINGER) {
  const l = laesLager(b.noegle);
  if (!l.grund) {
    mangler.push(`${b.noegle}: G og grænserne`);
    continue;
  }
  try {
    const { sek: _sek, ...grund } = l.grund;
    farver[b.noegle] = { ...grund, maal: ch.regnMaalene(b, grund.G, valg, lagerRegner(b, l, false)) };
  } catch (e) {
    if (!(e instanceof Mangler)) throw e;
    mangler.push(e.message);
  }
}
if (mangler.length) {
  console.error(`${mangler.length} af ${BESTILLINGER.length} farvekombinationer mangler i mellemlageret, fx:\n  ${mangler.slice(0, 10).join('\n  ')}`);
  console.error('Kør processerne færdige (tools/spilplan/README.md), og saml igen.');
  process.exit(1);
}
const fil = {
  version: FARVER_VERSION,
  kilde: 'node scripts/spilplan-facit.ts: Farvebehandlings spiltræ og løser (src/farvebehandling/solver/), SPEC-spilplan.md trin 2',
  dato: new Date().toISOString().slice(0, 10),
  valg,
  farver: Object.fromEntries(Object.entries(farver).sort(([a], [b]) => (a < b ? -1 : 1))),
};
// Én linje pr. farvekombination, så ændringer kan ses i git.
const linjer = Object.entries(fil.farver).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`);
const tekst = `{"version":${fil.version},"kilde":${JSON.stringify(fil.kilde)},"dato":${JSON.stringify(fil.dato)},"valg":${JSON.stringify(fil.valg)},"farver":{\n${linjer.join(',\n')}\n}}\n`;
mkdirSync(ud, { recursive: true });
writeFileSync(join(ud, 'farver.json'), tekst);
const alleMaal = Object.values(farver).flatMap((f) => f.maal);
const antal = (k: string) => alleMaal.filter((m) => m.kilde === k).length;
console.log(
  `farver.json: ${Object.keys(farver).length} farvekombinationer, ${alleMaal.length} mål (umulig ${antal('umulig')}, G ${antal('G')}, dobbeltdummy ${antal('dobbeltdummy')}, løseren ${antal('loeser')}) i ${join(ud, 'farver.json')}`,
);
