import type { Rng } from './rng.js';

/**
 * A skin supplies nouns, art direction and story. It contains no logic whatsoever.
 * Swapping the skin must not change a single deduction. See ADR-0005.
 */
export interface Skin {
  readonly id: string;
  /** The problem's name under this guise, e.g. "The blue-eyed islanders". */
  readonly title: string;
  /** One line of framing. Kept short; the game shows rather than tells. See ADR-0004. */
  readonly premise: string;
}

/**
 * A logic core. Owns generation, verification and the canonical solution.
 * Pure: no UI imports, no DOM, no side effects beyond the supplied Rng.
 */
export interface PuzzleKind<Puzzle, Answer> {
  readonly id: string;
  /** Human-readable name of the reasoning pattern, e.g. "Common knowledge". */
  readonly label: string;
  /**
   * The structure, named neutrally. Shown by the Codex only after a merge, so it must
   * not give away which skins belong together before the player has earned it.
   */
  readonly structure: string;
  readonly skins: readonly Skin[];

  /** Deterministic given the same rng and difficulty. */
  generate(rng: Rng, difficulty: number): Puzzle;
  /** True when the answer is correct. Never throws on malformed input; returns false. */
  verify(puzzle: Puzzle, answer: Answer): boolean;
  /** The canonical correct answer. Used by tests, and by hints that reveal structure. */
  solve(puzzle: Puzzle): Answer;
  /**
   * Why the answer is the answer. This is the teaching payload and is allowed to use
   * words, unlike the puzzle premise itself.
   */
  explain(puzzle: Puzzle, skin: Skin): string;
}

export type AnyPuzzleKind = PuzzleKind<never, never>;
