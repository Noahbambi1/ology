export * from './rng.js';
export * from './types.js';
export * from './progression.js';

export * from './puzzles/knaves.js';
export * from './puzzles/grid.js';
export * from './puzzles/induction.js';
export * from './puzzles/play.js';
export * from './puzzles/knavesPlay.js';
export * from './puzzles/guards.js';
export * from './puzzles/river.js';
export * from './puzzles/jugs.js';
export * from './puzzles/hanoi.js';
export * from './puzzles/coins.js';
export * from './puzzles/torch.js';
export * from './puzzles/flock.js';
export * from './puzzles/queens.js';
export * from './puzzles/ropes.js';
export * from './puzzles/ask.js';
export * from './puzzles/glasses.js';
export * from './puzzles/horses.js';
export * from './puzzles/bridges.js';
export * from './puzzles/lockers.js';
export * from './puzzles/eggs.js';
export * from './puzzles/wine.js';
export * from './puzzles/hatLine.js';
export * from './puzzles/hatPlan.js';
export * from './puzzles/pirates.js';
export * from './puzzles/knight.js';
export * from './puzzles/birthday.js';
export * from './puzzles/wizards.js';
export * from './puzzles/house.js';
export * from './puzzles/zebra.js';
export * from './puzzles/sumProduct.js';
export * from './puzzles/boxes.js';
export * from './puzzles/batchA.js';
export * from './puzzles/batchB.js';
export * from './puzzles/parity.js';

import { knaves } from './puzzles/knaves.js';
import { grid } from './puzzles/grid.js';
import { induction } from './puzzles/induction.js';
import { parityLine } from './puzzles/parity.js';
import { pick, rngFor } from './rng.js';
import type { Skin } from './types.js';
import { planFor, type LevelPlan } from './progression.js';

/** Every logic core, keyed by id. */
export const KINDS = {
  knaves,
  grid,
  induction,
  parity: parityLine,
} as const;

export type KindId = keyof typeof KINDS;

export function kindById(id: string) {
  const kind = (KINDS as Record<string, (typeof KINDS)[KindId]>)[id];
  if (!kind) throw new Error(`Unknown puzzle kind: ${id}`);
  return kind;
}

export interface BuiltLevel {
  readonly plan: LevelPlan;
  readonly kindId: string;
  readonly label: string;
  readonly skin: Skin;
  readonly puzzle: unknown;
}

/**
 * Build the puzzle for a level. Deterministic: the same (stage, index) always yields the
 * same puzzle and the same skin.
 *
 * The skin is drawn from the same seeded stream as the puzzle, so a level has a fixed
 * identity — but which skin a given structure wears varies across levels, which is what
 * stops the player pattern-matching on surface features. See ADR-0005.
 */
export function buildLevel(stage: number, index: number): BuiltLevel {
  const plan = planFor(stage, index);
  const kind = kindById(plan.kindId);
  const rng = rngFor(plan.seed);
  const skin = pick(rng, kind.skins);
  const puzzle = kind.generate(rng, plan.difficulty);
  return { plan, kindId: plan.kindId, label: kind.label, skin, puzzle };
}
export * from './save.js';
