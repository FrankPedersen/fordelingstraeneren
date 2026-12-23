import { describe, expect, it } from 'vitest';
import { parseCards } from '../model/cards';
import { describeLine } from './describe';
import { buildGame } from './game';
import { validateLine } from './lines';
import { solveGame, solveLine } from './solve';

const goal = (n: number) => ({ kind: 'goal', goal: n }) as const;

/** Løserens bedste linje for et mål og dens beskrivelse. Bordet (Nord) først, så hånden (Syd). */
function bestLine(north: string, south: string, n: number) {
  const game = buildGame(parseCards(north), parseCards(south), { objective: goal(n) });
  const solution = solveGame(game);
  const lead = solution.leads[solution.best];
  return { game, lead, text: describeLine(game, lead.strategy, lead.slot) };
}

describe('Linjerne på dansk', { timeout: 120_000 }, () => {
  it('B432 / E 10 6 5, 3 stik: lille mod 10\'eren, derefter esset', () => {
    const game = buildGame(parseCards('J432'), parseCards('AT65'), { objective: goal(3) });
    const solution = solveGame(game);
    const best = solution.leads[solution.best];
    const text = describeLine(game, best.strategy, best.slot);
    expect(text.steps).toEqual(["Lille fra bordet mod 10'eren (knibning); lægger Øst en honnør, tages den med esset.", 'Mislykkes knibningen, toppes farven med esset.']);
    // Linjen i linjeformatet er gyldig og giver samme chance, når løseren spiller videre efter sidste trin.
    expect(validateLine(game, { ...text.line, id: 'A' })).toEqual([]);
    expect(solveLine(game, { ...text.line, id: 'A' }).value).toBeCloseTo(best.value, 6);
    // Esset først giver 6,8 %.
    const ace = solution.leads.find((l) => l.lead.hand === 'S' && l.lead.high === 14)!;
    expect(describeLine(game, ace.strategy, ace.slot).steps).toEqual(['Esset indkasseres.']);
  });

  it('E K B 3 2 / 7 6 5 4, 5 stik: farven toppes med esset og kongen for at fælde damen (SPEC-esset-slaas.md, D)', () => {
    const game = buildGame(parseCards('AKJ32'), parseCards('7654'), { objective: goal(5) });
    const solution = solveGame(game);
    const best = solution.leads[solution.best];
    expect(describeLine(game, best.strategy, best.slot).steps).toEqual(['Farven toppes med esset og kongen.']);
  });

  it('2 / E K B 5 4 3, 5 stik: det højeste kort i trin 2 og 3, så linjen kan spilles på alle grene (SPEC-linjeformat-39.md)', () => {
    const { game, lead, text } = bestLine('2', 'AKJ543', 5);
    expect(text.steps).toEqual(['Lille fra bordet mod knægten (knibning); lægger Øst en honnør, tages den med esset.', 'Mislykkes knibningen, indkasseres esset og kongen.']);
    expect(text.line.steps).toEqual([
      { leadFrom: 'N', card: 'low', third: { ifSecondPlays: 'low', play: 'J', else: 'A' } },
      { leadFrom: 'S', card: 'high' },
      { leadFrom: 'S', card: 'high' },
    ]);
    expect(validateLine(game, { ...text.line, id: 'A' })).toEqual([]);
    expect(solveLine(game, { ...text.line, id: 'A' }).value).toBeCloseTo(lead.value, 6);
  });

  it('B 3 2 / E K 9 4, 3 stik: linjen slutter før et trin, der ikke følger løserens plan, og beholder chancen (SPEC-linjeformat-39.md)', () => {
    const game = buildGame(parseCards('J32'), parseCards('AK94'), { objective: goal(3) });
    const lead = solveGame(game).leads[0];
    const text = describeLine(game, lead.strategy, lead.slot);
    // 10'eren er det eneste kort over 9'eren, der skal falde, så farven toppes (SPEC-esset-slaas.md, G).
    expect(text.steps).toEqual(['Knægten fra bordet; dækker Øst, tages stikket med esset, ellers løber den.', 'Farven toppes med esset og kongen.']);
    expect(text.line.steps).toEqual([
      { leadFrom: 'N', card: 'J', third: { ifSecondPlays: 'low', play: 'low', else: 'A' } },
      { leadFrom: 'S', card: 'high' },
    ]);
    expect(solveLine(game, { ...text.line, id: 'A' }).value).toBeCloseTo(lead.value, 6);
  });

  it('3 2 / B 10 5 4, 1 stik: linjen slutter før trinet, der ikke følger løserens plan, og giver 24,73 % (SPEC-linjeplan-23.md)', () => {
    const { game, lead, text } = bestLine('32', 'JT54', 1);
    expect(text.steps).toEqual(['Lille fra bordet mod knægten (knibning); lægger Øst en honnør, lægges der lille.', 'Mislykkes knibningen, spilles der lille fra begge hænder.']);
    expect(text.line.steps).toEqual([{ leadFrom: 'N', card: 'low', third: { ifSecondPlays: 'low', play: 'J', else: 'low' } }]);
    expect(solveLine(game, { ...text.line, id: 'A' }).value).toBeCloseTo(lead.value, 6);
    expect(lead.value).toBeCloseTo(0.2473, 4);
  });

  it('E D 6 5 / 4 3 2, 3 stik: mod damen (knibning), og den gemte linje giver løserens chance', () => {
    const { game, lead, text } = bestLine('432', 'AQ65', 3);
    // Efter knibningen følger teksten grenen, hvor målet ikke er afgjort (SPEC-esset-slaas.md, A og E).
    expect(text.steps).toEqual(['Lille fra bordet mod damen (knibning); lægger Øst en honnør, tages den med esset.', 'Lykkes knibningen, indkasseres esset.', 'Lille fra begge hænder.']);
    expect(text.line.steps).toEqual([{ leadFrom: 'N', card: 'low', third: { ifSecondPlays: 'low', play: 'Q', else: 'A' } }]);
    expect(validateLine(game, { ...text.line, id: 'A' })).toEqual([]);
    expect(solveLine(game, { ...text.line, id: 'A' }).value).toBeCloseTo(lead.value, 6);
  });

  it('E D 6 5 / 4 3 2, 2 stik: knibningen med damen står i tredje runde', () => {
    const { game, lead, text } = bestLine('432', 'AQ65', 2);
    expect(text.steps).toEqual([
      'Lille fra bordet til esset.',
      'Lille fra begge hænder.',
      'Lille fra bordet mod damen (knibning); lægger Øst en honnør, lægges der lille.',
    ]);
    expect(solveLine(game, { ...text.line, id: 'A' }).value).toBeCloseTo(lead.value, 6);
  });

  it("E D 10 / 3 2, 3 stik: 10'eren er ikke lille", () => {
    const { text } = bestLine('32', 'AQT', 3);
    expect(text.steps[0]).toBe("Lille fra bordet mod 10'eren (knibning); lægger Øst en honnør, tages den med esset.");
  });

  it("E K 4 3 2 / D 10, 5 stik: bordets 10'er er ikke lille", () => {
    const { text } = bestLine('QT', 'AK432', 5);
    expect(text.steps[0]).toBe("Lille fra hånden mod 10'eren (knibning); lægger Vest en honnør, tages den med damen.");
  });

  it('K D 8 7 6 5 / 4 3 2, 5 stik: den gemte linje giver løserens chance', () => {
    const { game, lead, text } = bestLine('432', 'KQ8765', 5);
    expect(text.line.steps.length).toBeGreaterThan(0);
    expect(solveLine(game, { ...text.line, id: 'A' }).value).toBeCloseTo(lead.value, 6);
  });

  it("E K D 9 4 / 3 2, 4 stik: B 10 alene er stadig en honnør", () => {
    const { text } = bestLine('32', 'AKQ94', 4);
    expect(text.steps).toEqual(["Lille fra bordet mod 9'eren (knibning); lægger Øst en honnør, tages den med esset.", 'Mislykkes knibningen, indkasseres esset.']);
  });

  it('nævner en gren, når 3. hånd skal reagere på en honnør', () => {
    const game = buildGame(parseCards('K2'), parseCards('AJ543'), { objective: goal(4) });
    const solution = solveGame(game);
    const texts = solution.leads.map((l) => describeLine(game, l.strategy, l.slot).steps.join(' '));
    expect(texts.some((t) => /lægger Øst en honnør, tages den med esset/.test(t))).toBe(true);
  });
});
