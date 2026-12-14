/**
 * Knights and knaves as it is actually played. See ADR-0007.
 *
 * The puzzle is posed cold: three people, one statement each, and the player labels all
 * of them before committing. The only feedback is who they really were. Every attempt is
 * a fresh deal and the puzzle is cracked by a run of wins, so the dealer's job is to
 * make sure a run cannot be completed by anything other than working it out.
 */

import type { Rng } from '../rng.js';
import { evaluate, knaves, type Claim, type ClaimKind, type KnavesPuzzle } from './knaves.js';

/** Statements that accuse. A reader who has not understood tends to key on these. */
const ACCUSING: ReadonlySet<ClaimKind> = new Set(['is-liar', 'different', 'one-lies']);

/**
 * Ways of answering without reasoning. Each maps a puzzle to an answer by surface
 * features alone. The dealer never deals a puzzle that any of them gets right.
 */
export const KNAVES_HABITS: Readonly<Record<string, (p: KnavesPuzzle) => boolean[]>> = {
  'accusers are knaves': (p) => p.claims.map((c) => !ACCUSING.has(c.kind)),
  'accusers are knights': (p) => p.claims.map((c) => ACCUSING.has(c.kind)),
  'the accused are knaves': (p) =>
    p.types.map((_, i) => !p.claims.some((c) => c.kind === 'is-liar' && c.target === i)),
  'whoever is vouched for is a knight': (p) =>
    p.types.map((_, i) => p.claims.some((c) => c.kind === 'is-truthful' && c.target === i)),
};

const same = (a: readonly boolean[], b: readonly boolean[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

/**
 * The next puzzle for a player who has won the deals in `streak`.
 *
 * Always exactly one consistent answer (the generator checks all 2^n). On top of that:
 * the answer is never the one from the previous deal, so no fixed answer survives two
 * deals; nobody's nature can be read off a surface habit; and the three are never all
 * the same kind, so the answer is never a single guess repeated.
 */
export function dealKnaves(rng: Rng, n: 3 | 4, streak: readonly KnavesPuzzle[]): KnavesPuzzle {
  const last = streak[streak.length - 1];
  const difficulty = n === 3 ? 1 : 3;
  let fallback: KnavesPuzzle | null = null;
  for (let attempt = 0; attempt < 400; attempt++) {
    const p = knaves.generate(rng, difficulty);
    if (p.n !== n) continue;
    fallback ??= p;
    if (last && same(p.types, last.types)) continue;
    if (p.types.every((t) => t === p.types[0])) continue;
    if (Object.values(KNAVES_HABITS).some((habit) => same(habit(p), p.types))) continue;
    return p;
  }
  // Unreachable in practice (tested); a valid unique puzzle is still better than none.
  return fallback ?? knaves.generate(rng, difficulty);
}

export interface KnavesVerdict {
  /** Per person: was the player's label right? */
  readonly right: readonly boolean[];
  readonly won: boolean;
}

/** Judge a full labelling. `true` means "knight". */
export function judgeKnaves(p: KnavesPuzzle, answer: readonly boolean[]): KnavesVerdict {
  const right = p.types.map((t, i) => answer[i] === t);
  return { right, won: answer.length === p.n && right.every(Boolean) };
}

/**
 * The sandbox: could someone of this nature say this, in this world? A knight says only
 * true things and a knave only false ones, so a statement is sayable exactly when its
 * truth matches the speaker.
 */
export function couldSay(claim: Claim, types: readonly boolean[]): boolean {
  return evaluate(claim, types) === types[claim.speaker];
}
