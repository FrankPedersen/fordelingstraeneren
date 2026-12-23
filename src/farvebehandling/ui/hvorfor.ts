/**
 * Hvorfor den bedste linje er bedst (SPEC-farvebehandling-hvorfor.md). Teksten regnes ud fra båndets sidninger: en
 * sætning om, hvornår en linje vinder, skrives kun, når den dækker præcis de sidninger; ellers vises de største med
 * procent. Intet skrives i hånden.
 */
import { formatDecimal } from '../../engine/format';
import { tx } from '../../i18n';
import type { BandField, LineView } from '../analysis';
import { rankText, type Rank } from '../model/cards';
import { NEAR_BEST } from '../model/shown';

const percent = (p: number) => `${formatDecimal(100 * p, 1)} %`;
const sum = (fields: readonly BandField[]) => fields.reduce((s, f) => s + f.probability, 0);

const NAMES: Record<number, [string, string]> = {
  14: ['esset', 'the ace'],
  13: ['kongen', 'the king'],
  12: ['damen', 'the queen'],
  11: ['knægten', 'the jack'],
  10: ['tieren', 'the ten'],
};

const ORDINALS: [string, string][] = [
  ['', ''],
  ['blank', 'singleton'],
  ['anden', 'doubleton'],
  ['tredje', 'third'],
  ['fjerde', 'fourth'],
  ['femte', 'fifth'],
  ['sjette', 'sixth'],
  ['syvende', 'seventh'],
  ['ottende', 'eighth'],
  ['niende', 'ninth'],
  ['tiende', 'tenth'],
];
const ordinal = (n: number) => tx(...ORDINALS[n]);

const list = (items: string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} ${tx('og', 'and')} ${items[items.length - 1]}`;

type Side = 'west' | 'east';
interface Hand {
  honors: readonly Rank[];
  count: number;
}

/** Modpartens antal kort i farven og deres honnører (10 og højere), udledt af sidningerne. */
function missing(fields: readonly BandField[]): { total: number; honors: Rank[] } {
  const found = new Set<Rank>();
  let total = 0;
  for (const f of fields) {
    const east = f.east === '–' ? [] : f.east.split(' ');
    total = f.westCount + east.length;
    f.westHonors.forEach((r) => found.add(r));
    for (const r of [14, 13, 12, 11, 10] as Rank[]) if (east.includes(rankText(r))) found.add(r);
  }
  return { total, honors: [...found].sort((a, b) => b - a) };
}

interface Atom {
  text: string;
  /** Lavere er en enklere sætning. */
  cost: number;
  split?: string;
  /** Hvem sætningen handler om, hvad de har, og hvilke kort; bruges til at slå to led sammen. */
  who?: string;
  has?: string;
  cards?: string;
  test(f: BandField): boolean;
}

function subsets(items: readonly Rank[]): Rank[][] {
  return items.reduce<Rank[][]>((acc, r) => [...acc, ...acc.map((s) => [...s, r])], [[]]).filter((s) => s.length >= 1 && s.length <= 3);
}

function atoms(fields: readonly BandField[]): Atom[] {
  const { total, honors } = missing(fields);
  const hand = (f: BandField, side: Side): Hand =>
    side === 'west'
      ? { honors: f.westHonors, count: f.westCount }
      : { honors: honors.filter((r) => !f.westHonors.includes(r)), count: total - f.westCount };
  const out: Atom[] = [];
  for (let low = 0; low <= Math.floor(total / 2); low++) {
    const split = `${total - low}-${low}`;
    out.push({
      text: tx(`farven sidder ${split}`, `the suit splits ${split}`),
      cost: 0,
      split,
      test: (f) => Math.min(f.westCount, total - f.westCount) === low,
    });
  }
  for (const side of ['east', 'west'] as const) {
    const who = side === 'west' ? tx('Vest', 'West') : tx('Øst', 'East');
    for (const set of subsets(honors)) {
      const n = set.length;
      const named = n === 1 ? tx(...NAMES[set[0]]) : list(set.map(rankText));
      const compact = n === 1 ? named : set.map(rankText).join(' ');
      const holds = (f: BandField) => set.every((r) => hand(f, side).honors.includes(r));
      const cost = 1 + 3 * (n - 1);
      const clause = (has: string, extra: number, test: Atom['test']) =>
        out.push({ text: `${who} ${tx('har', 'has')} ${has}`, who, has, cards: compact, cost: cost + extra, test });
      clause(named, 0, holds);
      for (let len = n; len <= total; len++) {
        clause(`${compact} ${ordinal(len)}`, 1, (f) => holds(f) && hand(f, side).count === len);
        if (len > n && len < total) {
          clause(`${compact} ${tx('højst', 'at most')} ${ordinal(len)}`, 2, (f) => holds(f) && hand(f, side).count <= len);
          clause(`${compact} ${tx('mindst', 'at least')} ${ordinal(len)}`, 2, (f) => holds(f) && hand(f, side).count >= len);
        }
      }
    }
  }
  return out;
}

/** Højst to led, der tilsammen dækker præcis `target`; ellers `null`. */
function condition(fields: readonly BandField[], all: readonly Atom[], target: ReadonlySet<BandField>): Atom[] | null {
  const usable = all
    .map((a) => ({ a, hits: fields.filter((f) => a.test(f)) }))
    .filter((x) => x.hits.length > 0 && x.hits.every((f) => target.has(f)))
    .sort((x, y) => x.a.cost - y.a.cost);
  const single = usable.find((x) => x.hits.length === target.size);
  if (single) return [single.a];
  let best: Atom[] | null = null;
  let cost = Infinity;
  for (let i = 0; i < usable.length; i++) {
    for (let j = i + 1; j < usable.length; j++) {
      const c = usable[i].a.cost + usable[j].a.cost;
      if (c >= cost) continue;
      const covered = new Set(usable[i].hits);
      usable[j].hits.forEach((f) => covered.add(f));
      if (covered.size === target.size) {
        best = [usable[i].a, usable[j].a];
        cost = c;
      }
    }
  }
  return best;
}

/** To led om det samme slås sammen: "farven sidder 4-1 eller 3-2", "Øst har esset anden eller tredje". */
function when(c: readonly Atom[]): string {
  const [a, b] = c;
  if (!b) return a.text;
  const or = tx('eller', 'or');
  if (a.split && b.split) return `${a.text} ${or} ${b.split}`;
  if (a.who && a.who === b.who) {
    const repeated = a.cards === b.cards && b.has!.startsWith(`${a.cards} `) && a.has!.startsWith(`${a.cards} `);
    return `${a.text} ${or} ${repeated ? b.has!.slice(b.cards!.length + 1) : b.has}`;
  }
  if (a.has && a.has === b.has) return `${tx('Øst eller Vest har', 'East or West has')} ${a.has}`;
  return `${a.text}, ${tx('eller når', 'or when')} ${b.text}`;
}

/** Vests kort i en sidning i ord: "K D tredje", "to små", "K, D og 10". */
function holding(honors: readonly Rank[], count: number): string {
  const small = count - honors.length;
  if (!honors.length) {
    const words: [string, string][] = [
      ['ingen', 'none'],
      ['en lille', 'one small card'],
      ['to små', 'two small cards'],
      ['tre små', 'three small cards'],
      ['fire små', 'four small cards'],
      ['fem små', 'five small cards'],
      ['seks små', 'six small cards'],
      ['syv små', 'seven small cards'],
      ['otte små', 'eight small cards'],
      ['ni små', 'nine small cards'],
      ['ti små', 'ten small cards'],
    ];
    return tx(...words[count]);
  }
  if (honors.length === 1) {
    return `${tx(...NAMES[honors[0]])} ${ordinal(count)}`;
  }
  return small === 0 ? list(honors.map(rankText)) : `${honors.map(rankText).join(' ')} ${ordinal(count)}`;
}

/**
 * De største sidninger, hvor kun linjen vinder. Kun hold, der vinder i alle deres sidninger, kan nævnes; springes et
 * større over, er de nævnte eksempler (`examples`) og ikke de største.
 */
function largest(fields: readonly BandField[], target: ReadonlySet<BandField>) {
  const classes = new Map<string, { field: BandField; probability: number; whole: boolean }>();
  for (const f of fields) {
    const key = `${f.westHonors.join(',')}:${f.westCount}`;
    const c = classes.get(key) ?? { field: f, probability: 0, whole: true };
    if (target.has(f)) c.probability += f.probability;
    else c.whole = false;
    classes.set(key, c);
  }
  const found = [...classes.values()].filter((c) => c.probability > 0).sort((a, b) => b.probability - a.probability);
  const top = found.filter((c) => c.whole).slice(0, 3);
  return { top, more: found.length > top.length, examples: top.some((c, i) => c !== found[i]) };
}

/**
 * Sætningen om sidningerne, hvor `letter` vinder og `loser` ikke gør. "Kun linje A" skrives kun, når ingen anden vist
 * linje vinder dér; ellers nævnes den linje, der sammenlignes med. Uden `figure` er procenten den samme størrelse som
 * forskellen i første sætning og udelades, så samme tal ikke står to gange med hver sin afrunding.
 */
function onlySentence(
  letter: string,
  loser: string,
  alone: boolean,
  fields: readonly BandField[],
  all: readonly Atom[],
  target: ReadonlySet<BandField>,
  figure: boolean,
): string {
  const who = alone
    ? tx(`Kun linje ${letter} vinder`, `Only line ${letter} wins`)
    : tx(`Linje ${letter} vinder, men ikke linje ${loser},`, `Line ${letter} wins, but line ${loser} does not,`);
  const p = percent(sum([...target]));
  const c = condition(fields, all, target);
  // "Men ikke linje B," slutter allerede med komma.
  const comma = alone ? tx(',', '') : '';
  if (c) return `${who}${comma} ${tx('når', 'when')} ${when(c)}${figure ? ` (${p})` : ''}.`;
  const lead = figure ? `${who} ${tx(`i ${p} af sidningerne`, `in ${p} of the layouts`)}` : who;
  const { top, more, examples } = largest(fields, target);
  if (!top.length) return figure ? `${lead}.` : '';
  const rows = top.map((t) => `${holding(t.field.westHonors, t.field.westCount)} (${percent(t.probability)})`);
  const joined = rows.length < 2 ? rows[0] : `${rows.slice(0, -1).join(', ')} ${tx('eller', 'or')} ${rows[rows.length - 1]}`;
  const how = examples ? tx('blandt andet ', 'among others ') : more ? tx('mest ', 'mostly ') : '';
  return `${lead}${figure || alone ? ',' : ''} ${how}${tx('når Vest har', 'when West has')} ${joined}.`;
}

function equalText(lines: readonly LineView[]): string {
  const letters = list(lines.map((l) => l.letter));
  const values = lines.map((l) => percent(l.value));
  const same = values.every((v) => v === values[0]);
  const figure = same ? `${lines.length === 2 ? tx('begge', 'both') : tx('alle', 'all')} ${values[0]}` : list(values);
  return same
    ? tx(`Linje ${letters} er lige gode (${figure}).`, `Lines ${letters} are equally good (${figure}).`)
    : tx(`Linje ${letters} er næsten lige gode (${figure}).`, `Lines ${letters} are almost equally good (${figure}).`);
}

/**
 * Forklaringen over "Linjerne er uenige i …". `fields` er båndets sidninger (kun mulige), og `lines` de viste linjer i
 * samme rækkefølge som sidningernes `outcomes`. `null`, når der ikke er noget at sammenligne.
 */
export function whyText(lines: readonly LineView[], fields: readonly BandField[]): string | null {
  if (lines.length < 2 || !fields.length) return null;
  const best = lines.reduce((a, b) => (b.value > a.value ? b : a), lines.find((l) => l.best) ?? lines[0]);
  const worse = lines.filter((l) => best.value - l.value > NEAR_BEST);
  if (!worse.length) return equalText(lines);
  const other = worse.reduce((a, b) => (b.value > a.value ? b : a));
  const points = formatDecimal((Math.round(1000 * best.value) - Math.round(1000 * other.value)) / 10, 1);
  const first = tx(
    `Linje ${best.letter} er ${points} procentpoint bedre end linje ${other.letter}.`,
    `Line ${best.letter} is ${points} percentage points better than line ${other.letter}.`,
  );
  // Kræver en linje blandet spil, viser sidningerne kun den ene spillemåde, og chancen passer ikke med dem.
  const mixed = [best, other].filter((l) => l.mixed);
  if (mixed.length) {
    const letters = list(mixed.map((l) => l.letter));
    return `${first} ${tx(
      `Chancen for linje ${letters} kræver blandet spil, så sidningerne kan ikke forklare forskellen.`,
      `The chance for line${mixed.length > 1 ? 's' : ''} ${letters} requires mixed play, so the layouts cannot explain the difference.`,
    )}`;
  }
  const i = lines.indexOf(best);
  const j = lines.indexOf(other);
  // Blander modspillet, vinder en linje kun en del af gangene i en sidning, og så kan "vinder, når" ikke siges.
  if (fields.some((f) => [f.outcomes[i], f.outcomes[j]].some((o) => o !== 0 && o !== 1))) return first;

  const set = (keep: (f: BandField) => boolean) => new Set(fields.filter(keep));
  const onlyBest = set((f) => f.outcomes[i] === 1 && f.outcomes[j] === 0);
  const onlyOther = set((f) => f.outcomes[j] === 1 && f.outcomes[i] === 0);
  const all = atoms(fields);
  const only = (winner: number, loser: LineView, target: ReadonlySet<BandField>) =>
    onlySentence(
      lines[winner].letter,
      loser.letter,
      [...target].every((f) => f.outcomes.every((o, k) => k === winner || (o === 0 && !lines[k].mixed))),
      fields,
      all,
      target,
      onlyOther.size > 0,
    );
  if (!onlyOther.size) {
    if (!onlyBest.size) return first;
    const bestSet = set((f) => f.outcomes[i] === 1);
    const always = bestSet.size === fields.length;
    const winsBest = always ? [] : condition(fields, all, bestSet);
    const winsOther = condition(fields, all, set((f) => f.outcomes[j] === 1));
    if (winsBest && winsOther) {
      const head = always
        ? tx('Den vinder i alle sidninger.', 'It wins in every layout.')
        : tx(`Den vinder, når ${when(winsBest)}.`, `It wins when ${when(winsBest)}.`);
      const onlySplit = winsOther.every((a) => a.split) ? winsOther.map((a) => a.split).join(tx(' eller ', ' or ')) : undefined;
      const tail = onlySplit
        ? tx(`Linje ${other.letter} vinder kun ved ${onlySplit}.`, `Line ${other.letter} wins only on a ${onlySplit} split.`)
        : tx(`Linje ${other.letter} vinder kun, når ${when(winsOther)}.`, `Line ${other.letter} wins only when ${when(winsOther)}.`);
      return `${first} ${head} ${tail}`;
    }
    return [first, only(i, other, onlyBest)].filter(Boolean).join(' ');
  }
  const sentences = [first];
  if (onlyBest.size) sentences.push(only(i, other, onlyBest));
  sentences.push(only(j, best, onlyOther));
  return sentences.join(' ');
}
