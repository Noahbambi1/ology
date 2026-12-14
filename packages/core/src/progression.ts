/**
 * Metagame — stages of ten levels, 80% to advance. See ADR-0003.
 *
 * A level is a stable object, not a roll of a die: `(stage, index)` derives a seed, and
 * that seed derives the puzzle. Level 4 of stage 2 is the same puzzle on every device,
 * every replay, forever. That is what makes "attempt any level in the stage" coherent,
 * and it makes a bug report reproducible from a level number alone.
 */

export const LEVELS_PER_STAGE = 10;
export const UNLOCK_RATIO = 0.8;
export const LEVELS_TO_UNLOCK = Math.ceil(LEVELS_PER_STAGE * UNLOCK_RATIO); // 8

export interface StagePlan {
  readonly stage: number;
  readonly name: string;
  /** What this stage is for, in one line. */
  readonly teaches: string;
  readonly difficulty: number;
  /** Which core each of the ten levels uses. Authored, not random, so stages can be tuned. */
  readonly levels: readonly string[];
}

export const STAGES: readonly StagePlan[] = [
  {
    stage: 1,
    name: 'Deduction',
    teaches: 'Statements narrow the worlds. Find the one that survives.',
    difficulty: 1,
    levels: [
      'knaves', 'knaves', 'grid', 'knaves', 'grid',
      'knaves', 'grid', 'knaves', 'grid', 'knaves',
    ],
  },
  {
    stage: 2,
    name: 'Elimination',
    teaches: 'Rule out, then rule out again, until one case is left standing.',
    difficulty: 2,
    levels: [
      'grid', 'grid', 'knaves', 'grid', 'induction',
      'grid', 'knaves', 'grid', 'induction', 'grid',
    ],
  },
  {
    stage: 3,
    name: 'Common knowledge',
    teaches: 'Nobody speaks. That is the information.',
    difficulty: 3,
    levels: [
      'induction', 'induction', 'grid', 'induction', 'knaves',
      'induction', 'induction', 'parity', 'induction', 'induction',
    ],
  },
  {
    stage: 4,
    name: 'Strategy',
    teaches: 'Agree the protocol before you are allowed to know anything.',
    difficulty: 4,
    levels: [
      'parity', 'parity', 'induction', 'parity', 'knaves',
      'parity', 'induction', 'parity', 'grid', 'parity',
    ],
  },
];

export interface LevelPlan {
  readonly stage: number;
  /** 0-based within the stage. */
  readonly index: number;
  readonly kindId: string;
  readonly difficulty: number;
  readonly seed: string;
}

export function levelKey(stage: number, index: number): string {
  return `${stage}:${index}`;
}

export function levelSeed(stage: number, index: number): string {
  return `ology/v1/stage-${stage}/level-${index}`;
}

export function planFor(stage: number, index: number): LevelPlan {
  const plan = STAGES.find((s) => s.stage === stage);
  if (!plan) throw new Error(`No such stage: ${stage}`);
  if (index < 0 || index >= LEVELS_PER_STAGE) {
    throw new Error(`Level index out of range: ${index}`);
  }
  return {
    stage,
    index,
    kindId: plan.levels[index],
    difficulty: plan.difficulty,
    seed: levelSeed(stage, index),
  };
}

export function solvedInStage(stage: number, solved: ReadonlySet<string>): number {
  let count = 0;
  for (let i = 0; i < LEVELS_PER_STAGE; i++) {
    if (solved.has(levelKey(stage, i))) count++;
  }
  return count;
}

/** The first stage is always open; each later one needs 80% of the stage above it. */
export function isStageUnlocked(stage: number, solved: ReadonlySet<string>): boolean {
  if (stage <= 1) return true;
  return solvedInStage(stage - 1, solved) >= LEVELS_TO_UNLOCK;
}

export function highestUnlockedStage(solved: ReadonlySet<string>): number {
  let highest = 1;
  for (const s of STAGES) {
    if (isStageUnlocked(s.stage, solved)) highest = s.stage;
  }
  return highest;
}
