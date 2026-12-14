/**
 * The muddy children as it is actually played — the authored teaching ladder and the
 * two-verb round judge. See ADR-0006.
 *
 * The `induction` core models the general problem with three actions. The ladder plays
 * a stricter, smaller game: the announcement is public, the threshold is one, and the
 * player has exactly two verbs — stay put, or step out. A clean player never declares
 * anything; the level resolves around them, which is also what happens in the real
 * puzzle. Timing is the whole answer.
 *
 * The rule the game never states: stay put once for every marked face you can see, then
 * step out. Everything here exists so that the UI contains none of that logic.
 */

import type { InductionPuzzle } from './induction.js';

/** Build a public, at-least-one puzzle from an explicit set of marked participants. */
export function authoredInduction(n: number, marked: readonly number[]): InductionPuzzle {
  if (!Number.isInteger(n) || n < 1) throw new Error(`Bad participant count: ${n}`);
  const set = new Set(marked);
  if (set.size !== marked.length) throw new Error('Duplicate marked index');
  if (set.size < 1) throw new Error('The announcement must be true: mark at least one');
  for (const i of set) {
    if (!Number.isInteger(i) || i < 0 || i >= n) throw new Error(`Marked index out of range: ${i}`);
  }
  const states = Array.from({ length: n }, (_, i) => set.has(i));
  const k = set.size;
  const seen = states.slice(1).filter(Boolean).length;
  return {
    n, k, j: 1, mode: 'public', states, seen,
    breakRound: k,
    actRound: seen + 1,
    roundLimit: n + 1,
    requirePrediction: false,
  };
}

export interface LadderLevel {
  readonly puzzle: InductionPuzzle;
  /** The one idea this level adds. Design notes, never shown to the player. */
  readonly idea: string;
}

const rung = (n: number, marked: readonly number[], idea: string): LadderLevel => ({
  puzzle: authoredInduction(n, marked),
  idea,
});

/**
 * Twelve levels. Index 0 is always the player. Each level adds exactly one idea, and the
 * level before it is the proof. The crowd size is deliberately irrelevant.
 */
export const MUD_LADDER: readonly LadderLevel[] = [
  rung(1, [0], 'Alone: the announcement by itself tells you.'),
  rung(2, [1], 'They go at once, so they saw nobody.'),
  rung(2, [0, 1], 'Nobody goes, and that is the information.'),
  rung(3, [1], 'A bigger crowd, the same idea.'),
  rung(3, [0, 1], 'Silence again, with a bystander.'),
  rung(3, [0, 1, 2], 'The first two-round wait.'),
  rung(4, [1, 2], 'Two rounds, resolved around you.'),
  rung(4, [0, 1, 2], 'Two rounds, then you.'),
  rung(5, [0, 2, 3], 'The clean ones are noise.'),
  rung(5, [1, 2, 3, 4], 'Four rounds of nothing, and you never move.'),
  rung(6, [0, 1, 3, 4], 'Three faces: three waits, then go.'),
  rung(6, [0, 1, 2, 3, 4, 5], 'Everyone. The longest silence.'),
];

/**
 * The blue-eyed islanders: the same structure in different clothes (ADR-0005), played
 * after the muddy children. The player already owns the three ideas, so this ladder
 * does not start alone, climbs faster, and is staged without the round-number hints.
 * Whether the rule was learned or merely read off the scaffold is what it finds out.
 */
export const ISLE_LADDER: readonly LadderLevel[] = [
  rung(2, [1], 'New nouns, the oldest idea: they leave at once.'),
  rung(2, [0, 1], 'One quiet night is the information.'),
  rung(3, [0, 2], 'A bystander changes nothing.'),
  rung(4, [1, 2, 3], 'Three nights, and it was never about you.'),
  rung(4, [0, 1, 3], 'Two nights, then you.'),
  rung(5, [0, 1, 2, 3], 'Three nights, then you. No hints to count for you.'),
  rung(6, [2, 3, 5], 'A crowd of noise around a three-night wait.'),
  rung(7, [0, 2, 3, 5, 6], 'The long one.'),
];

export type LadderVerb = 'stay' | 'step';

export type LadderOutcome =
  /**
   * Nobody moved. `ruledOut` is 'unmarked' on the one round where that silence kills the
   * world in which the player is clean; otherwise the silence was already expected.
   */
  | { readonly kind: 'continue'; readonly ruledOut: 'unmarked' | null }
  /** `stepped`: the player went on exactly the right round. `resolved`: the others went and proved the player clean. */
  | { readonly kind: 'won'; readonly how: 'stepped' | 'resolved' }
  /**
   * `early`: stepped before anything had ruled anything out.
   * `unmarked`: stepped while clean.
   * `late`: marked, saw nobody, and still waited.
   * `left-behind`: the other marked ones went on the player's round, without them.
   */
  | { readonly kind: 'lost'; readonly why: 'early' | 'unmarked' | 'late' | 'left-behind' };

export interface LadderRound {
  /** Indices (never 0) of the others who step out on this round. */
  readonly movers: readonly number[];
  readonly outcome: LadderOutcome;
}

/** The verb the unstated rule prescribes for a round. */
export function ladderRule(p: InductionPuzzle, round: number): LadderVerb {
  return p.states[0] && round > p.seen ? 'step' : 'stay';
}

/**
 * Judge one round. Rounds are 1-based and must be played in order; once the outcome is
 * not `continue` the level is over.
 */
export function playLadderRound(p: InductionPuzzle, round: number, verb: LadderVerb): LadderRound {
  if (p.mode !== 'public' || p.j !== 1) {
    throw new Error('The ladder plays only the public, at-least-one form');
  }
  const meMarked = p.states[0];
  const otherMarked = p.states.flatMap((m, i) => (m && i !== 0 ? [i] : []));
  // The marked ones all go together on round k — the player among them, if marked.
  const breaks = round === p.k;

  if (verb === 'step') {
    if (!meMarked) return { movers: [], outcome: { kind: 'lost', why: 'unmarked' } };
    if (round < p.seen + 1) return { movers: [], outcome: { kind: 'lost', why: 'early' } };
    // round === seen + 1 === k: everyone marked goes together.
    return { movers: otherMarked, outcome: { kind: 'won', how: 'stepped' } };
  }

  if (breaks && otherMarked.length > 0) {
    return meMarked
      ? { movers: otherMarked, outcome: { kind: 'lost', why: 'left-behind' } }
      : { movers: otherMarked, outcome: { kind: 'won', how: 'resolved' } };
  }
  if (meMarked && round >= p.seen + 1) {
    return { movers: [], outcome: { kind: 'lost', why: 'late' } };
  }
  return {
    movers: [],
    outcome: { kind: 'continue', ruledOut: p.seen > 0 && round === p.seen ? 'unmarked' : null },
  };
}
