import { describe, expect, it } from 'vitest';
import { suitLengths } from '../../domain/cards';
import { mulberry32 } from '../../engine/rng';
import { chooseCall } from '../../system/interpreter';
import { deckOrder, deckTask, RULE_CHOICES } from '../training/deck';
import foer from './foer-modelvalg.json';
import { exercisesFor, makeTaskFor, type Exercise, type HandTask, type Level } from './generator';
import { parseHand } from './hand';
import {
  modelComparison,
  NORMAL_LIMITS,
  normalChance,
  normalContract,
  normalPoints,
  normalRightDecisions,
  type NormalBreakdown,
} from './normalmodel';
import { ALL_CONTROLS, controlsOf, majorFit, type Controls } from './pmodel';
import { pHash, SEEDS, TAG } from './pUaendret';

/*
 * Accepttest 1–3, 5 og 6 i SPEC-modelvalg.md (den normale model, sp_bord3 fra opgave E). Test 4, 7 og 8 står i
 * ../ui/modelvalg.test.tsx, test 9 er `node scripts/tjek-bred-layout.mjs --modelvalg`, og test 3's friske kørsel og md5
 * står i ../../../../bridge-model/scripts/normal_model_test.py (test 11–13), fordi GitHub Actions har hverken py eller
 * bridge-model. Syd er dig, Nord er makker.
 */

const TUNG = { timeout: 120_000 };
const H = parseHand;
const SPADES = 0;
const HEARTS = 1;

describe('Accepttest 1: regningen på faste hænder', () => {
  it('begge har 5 trumf: Syd er bordet (renonce ♦ 5 mod Nords singleton ♣ 3) og giver 14 + 5 = 19', () => {
    const b = normalPoints(H('JT64.AQT93.962.5'), H('Q985.K8742..QT63'), HEARTS);
    expect(b).toMatchObject<Partial<NormalBreakdown>>({
      N: { hp: 7, trumps: 5, shortness: 3 },
      S: { hp: 7, trumps: 5, shortness: 5 },
      dummy: 'S',
      counts: true,
      support: 5,
      total: 19,
      you: 12,
    });
  });

  it('Nord er bordet (4 trumf mod 6) og tæller doubleton ♠ 1: 15 + 1 = 16; Syds singleton ♣ tæller ikke', () => {
    const b = normalPoints(H('T6.A985.K962.AT8'), H('842.KJT762.T53.6'), HEARTS);
    expect(b).toMatchObject<Partial<NormalBreakdown>>({
      N: { hp: 11, trumps: 4, shortness: 1 },
      S: { hp: 4, trumps: 6, shortness: 3 },
      dummy: 'N',
      counts: true,
      support: 1,
      total: 16,
      you: 4,
    });
  });

  it('♠ trumf: Syd er bordet med kun 2 trumf, så singleton ♣ tæller ikke: 17 + 10 = 27, og beslutningen er udgang', () => {
    const N = H('AKJ985.K32.Q4.A2');
    const S = H('43.AQ654.KJ762.5');
    const b = normalPoints(N, S, SPADES);
    // Nords to doubletons tæller ikke, fordi Nord er den lange hånd.
    expect(b).toMatchObject<Partial<NormalBreakdown>>({
      N: { hp: 17, trumps: 6, shortness: 2 },
      S: { hp: 10, trumps: 2, shortness: 3 },
      dummy: 'S',
      counts: false,
      support: 0,
      total: 27,
      you: 10,
    });
    const controls = controlsOf(S, N, SPADES);
    expect(normalContract(b.total, controls)).toBe('game');
    expect(normalRightDecisions(b.total, controls)).toEqual(['game']);
  });
});

describe('Accepttest 2: grænserne 25 – 31 – 35 og nabovalget lige under grænsen', () => {
  const missingAces = (n: number): Controls => ({ aces: 4 - n, trumpKing: true });
  const twoMissing: Controls = { aces: 3, trumpKing: false };
  const oneMissing: Controls = { aces: 3, trumpKing: true };

  it('grænserne er 25, 31 og 35', () => {
    expect(NORMAL_LIMITS).toEqual({ game: 25, slam: 31, grand: 35 });
  });

  it('23 kun delkontrakt; 24 delkontrakt og udgang; 25 og 29 kun udgang', () => {
    expect(normalRightDecisions(23, ALL_CONTROLS)).toEqual(['partscore']);
    expect(normalRightDecisions(24, ALL_CONTROLS)).toEqual(['partscore', 'game']);
    expect(normalRightDecisions(25, ALL_CONTROLS)).toEqual(['game']);
    expect(normalRightDecisions(29, ALL_CONTROLS)).toEqual(['game']);
  });

  it('30: udgang og lilleslem, når højst ét nøglekort mangler, ellers kun udgang', () => {
    expect(normalRightDecisions(30, ALL_CONTROLS)).toEqual(['game', 'slam']);
    expect(normalRightDecisions(30, oneMissing)).toEqual(['game', 'slam']);
    expect(normalRightDecisions(30, twoMissing)).toEqual(['game']);
    expect(normalRightDecisions(30, missingAces(2))).toEqual(['game']);
  });

  it('31 med to manglende nøglekort kun udgang; med højst ét manglende kun lilleslem', () => {
    expect(normalContract(31, twoMissing)).toBe('game');
    expect(normalRightDecisions(31, twoMissing)).toEqual(['game']);
    expect(normalRightDecisions(31, oneMissing)).toEqual(['slam']);
    expect(normalRightDecisions(31, ALL_CONTROLS)).toEqual(['slam']);
    for (const p of [32, 33]) expect(normalRightDecisions(p, oneMissing), String(p)).toEqual(['slam']);
  });
});

describe('Accepttest 3: tallene i normal-model.json (Vitest-delen)', () => {
  it('4M ved 25 er 62,8 % (702 fordelinger), lilleslem ved 31 er 68,0 % (147)', () => {
    const game = normalChance(25, 'game')!;
    expect(game).toMatchObject({ value: 25, n: 702 });
    expect(game.percent.toFixed(1).replace('.', ',')).toBe('62,8');
    const slam = normalChance(31, 'slam')!;
    expect(slam).toMatchObject({ value: 31, n: 147 });
    expect(slam.percent.toFixed(1).replace('.', ',')).toBe('68,0');
  });

  it('over tabellens højeste værdi med mindst 50 fordelinger bruges sidste række; ingen chance ved storeslem', () => {
    expect(normalChance(33, 'game')).toMatchObject({ value: 30 });
    expect(normalChance(33, 'slam')).toMatchObject({ value: 33 });
    expect(normalChance(34, 'slam')).toMatchObject({ value: 33 });
    expect(normalChance(35, 'grand')).toBeNull();
  });

  it('appens afrundede tal til skærmen er præcis de otte værdier, samt 25 af 34 og 31 af 47', () => {
    const c = modelComparison();
    const t = (x: number) => x.toFixed(1).replace('.', ',');
    expect([c.game.normal, c.game.p].map((s) => t(s.percent))).toEqual(['83,0', '87,5']);
    expect([c.game.normal.limit, c.game.p.limit]).toEqual([25, 28.5]);
    expect([c.slamPrecision.normal, c.slamPrecision.p].map((s) => t(s.percent))).toEqual(['73,9', '72,9']);
    expect([c.slamPrecision.normal.limit, c.slamPrecision.p.limit]).toEqual([31, 35]);
    expect([c.slamCoverage.normal, c.slamCoverage.p].map((s) => t(s.percent))).toEqual(['32,9', '57,1']);
    expect([c.grand.normal, c.grand.p].map((s) => [s.k, s.n, t(s.percent)])).toEqual([
      [25, 34, '73,5'],
      [31, 47, '66,0'],
    ]);
    expect([c.grand.normal.limit, c.grand.p.limit]).toEqual([35, 41]);
  });
});

// --- Accepttest 5: opgaverne med den normale model ---

const SEEDS_1000 = Array.from({ length: 1000 }, (_, i) => i + 1);
const LEVELS: Level[] = [1, 2, 3, 4, 5];
const normalTasks = <E extends Exercise>(exercise: E, seeds = SEEDS_1000) =>
  seeds.map((seed) => makeTaskFor('normal', exercise, seed) as Extract<HandTask, { exercise: E }>);
const pairPoints = (t: { hands: HandTask['hands']; trump: number }) => normalPoints(t.hands.N, t.hands.S, t.trump);

describe('Accepttest 5: opgaverne med den normale model', () => {
  it('opgave 7 og 9 trækkes aldrig (1000 seeds pr. niveau); niveau 3 er kun opgave 4, niveau 5 er blandede uden 7 og 9', () => {
    for (const level of LEVELS) {
      const choices = exercisesFor(level, 'normal');
      expect(choices.length, `niveau ${level}`).toBeGreaterThan(0);
      for (const seed of SEEDS_1000) {
        const drawn = choices[mulberry32(seed).int(choices.length)];
        expect(['wasted', 'form'], `niveau ${level}, seed ${seed}`).not.toContain(drawn);
      }
    }
    expect(exercisesFor(3, 'normal')).toEqual(['decision']);
    expect(exercisesFor(5, 'normal')).toEqual(['honors', 'distribution', 'add', 'decision', 'partner', 'strain', 'compare', 'invite']);
    expect(() => makeTaskFor('normal', 'wasted', 1)).toThrow();
    expect(() => makeTaskFor('normal', 'form', 1)).toThrow();
  });

  it('alle opgaver med den normale model er markeret med modellen, og samme seed giver samme opgave', () => {
    for (const exercise of exercisesFor(5, 'normal')) {
      const t = makeTaskFor('normal', exercise, 7);
      expect(t.model, exercise).toBe('normal');
      expect(makeTaskFor('normal', exercise, 7)).toEqual(t);
    }
  });

  it('opgave 4 holder sig til 23–33 point, inden for ±2 af den valgte grænse (25 eller 31 lige ofte)', TUNG, () => {
    const limits = new Map<number, number>();
    for (const t of normalTasks('decision')) {
      const p = pairPoints(t).total;
      expect(p, `seed ${t.seed}`).toBeGreaterThanOrEqual(23);
      expect(p, `seed ${t.seed}`).toBeLessThanOrEqual(33);
      expect(Math.abs(p - t.limit), `seed ${t.seed}`).toBeLessThanOrEqual(2);
      expect(normalRightDecisions(p, controlsOf(t.hands.S, t.hands.N, t.trump)), `seed ${t.seed}`).not.toContain('grand');
      limits.set(t.limit, (limits.get(t.limit) ?? 0) + 1);
    }
    expect([...limits.keys()].sort((a, b) => a - b)).toEqual([25, 31]);
    for (const n of limits.values()) expect(n).toBeGreaterThan(400);
  });

  it('farvehænderne i opgave 6 har 25 ≤ point < 31; sanshænderne har intet majorfit', TUNG, () => {
    let major = 0;
    for (const t of normalTasks('strain')) {
      if (t.trump === null) {
        expect(majorFit(t.hands.S, t.hands.N), `seed ${t.seed}`).toBeNull();
        continue;
      }
      major++;
      const p = pairPoints({ hands: t.hands, trump: t.trump }).total;
      expect(p, `seed ${t.seed}`).toBeGreaterThanOrEqual(25);
      expect(p, `seed ${t.seed}`).toBeLessThan(31);
    }
    expect(major).toBeGreaterThan(400);
    expect(major).toBeLessThan(600);
  });

  it('opgave 2 har aldrig lige mange trumf og giver "du har færrest" og "du har flest" hver 40–60 %; 6-2 er med', TUNG, () => {
    let fewest = 0;
    let sixTwo = 0;
    for (const t of normalTasks('distribution')) {
      const [you, partner] = [suitLengths(t.hands.S)[t.trump], suitLengths(t.hands.N)[t.trump]];
      expect(you, `seed ${t.seed}`).not.toBe(partner);
      expect(you + partner, `seed ${t.seed}`).toBeGreaterThanOrEqual(8);
      if (you < partner) fewest++;
      if (you === 2) sixTwo++;
      // Har du færrest trumf og mindst 3, er du bordet, og dine point er hp + støttepoint; ellers hp.
      const b = pairPoints(t);
      expect(b.dummy === 'S', `seed ${t.seed}`).toBe(you < partner);
      expect(b.you, `seed ${t.seed}`).toBe(b.S.hp + (you < partner && you >= 3 ? b.S.shortness : 0));
    }
    expect(fewest).toBeGreaterThanOrEqual(400);
    expect(fewest).toBeLessThanOrEqual(600);
    expect(sixTwo).toBeGreaterThan(0);
  });

  it('situationen fit i opgave 3 har 3–4 kort hos dig i makkers åbnede major (makker har 5+)', TUNG, () => {
    let fits = 0;
    for (const t of normalTasks('add')) {
      if (t.scenario !== 'fit') continue;
      fits++;
      const major = t.opening === '1S' ? 0 : 1;
      expect(['1S', '1H'], `seed ${t.seed}`).toContain(t.opening);
      expect(chooseCall('opening', t.hands.N)?.call).toBe(t.opening);
      expect(suitLengths(t.hands.S)[major], `seed ${t.seed}`).toBeGreaterThanOrEqual(3);
      expect(suitLengths(t.hands.S)[major], `seed ${t.seed}`).toBeLessThanOrEqual(4);
      expect(suitLengths(t.hands.N)[major], `seed ${t.seed}`).toBeGreaterThanOrEqual(5);
    }
    expect(fits).toBeGreaterThan(250);
  });

  it('opgave 5 har 10–24 point (din del af parrets point)', TUNG, () => {
    for (const t of normalTasks('partner')) {
      const you = pairPoints(t).you;
      expect(you, `seed ${t.seed}`).toBeGreaterThanOrEqual(10);
      expect(you, `seed ${t.seed}`).toBeLessThanOrEqual(24);
    }
  });

  it('Leitner-kortet normal:regel har fire valg med det tredje ("kun bordet med mindst 3 trumf") som rigtigt', () => {
    expect(RULE_CHOICES).toEqual(['both', 'dummy', 'dummy3', 'none']);
    for (const seed of [1, 2, 3]) {
      const task = deckTask('normal:regel', mulberry32(seed));
      expect(task.kind).toBe('choice');
      if (task.kind !== 'choice') continue;
      expect(task.options).toHaveLength(4);
      expect(task.options.indexOf(task.answer)).toBe(2);
      expect(RULE_CHOICES[task.answer]).toBe('dummy3');
    }
  });

  it('den normale models bunke: ankrene 25 – 31 – 35, reglen, korthed 5-3-1, mønstrene og makkers krav 25 − X', () => {
    const order = deckOrder('normal');
    const answer = (key: string) => deckTask(key, mulberry32(1)).answer;
    expect(['game', 'slam', 'grand'].map((a) => answer(`normal:anker:${a}`))).toEqual([25, 31, 35]);
    expect([12, 14, 16, 18, 21, 24].map((x) => answer(`normal:makker:${x}`))).toEqual([13, 11, 9, 7, 4, 1]);
    expect(order).toContain('normal:regel');
    expect(order.filter((k) => k.startsWith('korthed:'))).toEqual(['korthed:0', 'korthed:1', 'korthed:2']);
    expect(order.filter((k) => k.startsWith('moenster:'))).toEqual(deckOrder('p').filter((k) => k.startsWith('moenster:')));
    // Genvejen og stikformlen er kun med P-modellen; P's egne ankre og makkerkort står ikke i den normale bunke.
    expect(order.some((k) => /^(genvej:|stik$|anker:|makker:)/.test(k))).toBe(false);
    expect(order.filter((k) => !k.startsWith('korthed:') && !k.startsWith('moenster:')).every((k) => k.startsWith('normal:'))).toBe(true);
    expect(new Set(order).size).toBe(order.length);
  });
});

describe('Accepttest 6: P-modellen er uændret', () => {
  it(`med model 'p' giver opgaverne, facit, niveauerne, bunken og p-model.facit.json det samme som ved ${TAG}`, TUNG, () => {
    expect(foer).toMatchObject({ tag: TAG, seeds: SEEDS });
    const hash = pHash({
      makeTask: (e, s) => makeTaskFor('p', e, s),
      exercisesFor: (l) => exercisesFor(l, 'p'),
      deckOrder: deckOrder('p'),
    });
    expect(hash).toBe(foer.sha256);
  });

  it("P-opgaverne har intet modelfelt, så gemte opgaver og svar er de samme som før", () => {
    for (const exercise of exercisesFor(5, 'p')) expect('model' in makeTaskFor('p', exercise, 3), exercise).toBe(false);
  });
});
