import { createHash } from 'node:crypto';
import { mulberry32 } from '../../engine/rng';
import facitFile from '../content/p-model.facit.json';
import { deckTask } from '../training/deck';
import { facitOf } from '../training/scoring';
import { handFacit, pairFacit, pFacit, type FacitFile, type HandInput, type PairInput } from './facit';
import { EXERCISES, type Exercise, type HandTask, type Level } from './generator';

/*
 * Accepttest 6 i SPEC-modelvalg.md (P uændret). Kun til testene. `foer-modelvalg.json` er skrevet i den røde fase med
 * koden ved tagget `v52-foer-modelvalg` (main før ændringen) og rettes ikke bagefter. Ved tagget fandtes intet modelvalg,
 * så funktionerne kommer udefra: ved tagget `makeTask(e, s)`, `exercisesFor(l)` og `DECK_ORDER`, nu de samme med
 * `model: 'p'`.
 */

export const TAG = 'v52-foer-modelvalg';

/** Så mange seeds pr. opgave; opgave 1–9 med facit. */
export const SEEDS = 60;

export interface PKilde {
  makeTask: (exercise: Exercise, seed: number) => HandTask;
  exercisesFor: (level: Level) => Exercise[];
  deckOrder: readonly string[];
}

/** Alt, P-modellen giver: opgaverne med facit, niveauernes øvelser, kortene i bunken og facitfilens resultater. */
export function pSnapshot(k: PKilde): unknown {
  const file = facitFile as unknown as FacitFile;
  return {
    opgaver: EXERCISES.map((e) =>
      Array.from({ length: SEEDS }, (_, i) => {
        const task = k.makeTask(e, i + 1);
        return { task, facit: facitOf(task) };
      }),
    ),
    niveauer: ([1, 2, 3, 4, 5] as Level[]).map((l) => k.exercisesFor(l)),
    bunke: k.deckOrder,
    kort: k.deckOrder.map((key) => [1, 2, 3].map((seed) => deckTask(key, mulberry32(seed)))),
    facitfil: {
      haender: file.haender.map(({ facit: _, ...input }) => handFacit(input as HandInput)),
      par: file.par.map(({ facit: _, ...input }) => pairFacit(input as PairInput)),
      P: file.P.map((row) => pFacit(row.P)),
    },
  };
}

export const pHash = (k: PKilde): string => createHash('sha256').update(JSON.stringify(pSnapshot(k))).digest('hex');
