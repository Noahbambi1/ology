/**
 * Deduction — knights and knaves.
 *
 * Each character always tells the truth or always lies, and makes one statement about
 * the others. Exactly one assignment of types is consistent with every statement.
 *
 * Generation works backwards: pick the types first, then pick a claim for each speaker
 * and flip it to its complement if its truth value disagrees with the speaker's nature.
 * That guarantees consistency; it does not guarantee uniqueness, so every candidate is
 * checked by brute force over all 2^n assignments and rejected unless exactly one
 * survives. See ADR-0002.
 */

import type { Rng } from '../rng.js';
import { pick } from '../rng.js';
import type { PuzzleKind, Skin } from '../types.js';

/** `true` in a types array means "always tells the truth". */
export type ClaimKind =
  | 'is-liar'        // "<t> is a liar."
  | 'is-truthful'    // "<t> is truthful."
  | 'same'           // "<t> and I are the same kind."
  | 'different'      // "<t> and I are not the same kind."
  | 'both-truthful'  // "<t> and <u> are both truthful."
  | 'one-lies';      // "At least one of <t> and <u> is a liar."

export interface Claim {
  readonly speaker: number;
  readonly kind: ClaimKind;
  readonly target: number;
  readonly other: number | null;
}

export interface KnavesSkin extends Skin {
  readonly truthful: string;
  readonly liar: string;
  readonly truthfulPlural: string;
  readonly names: readonly string[];
  /**
   * Token letters for the pictographic claims. Explicit rather than derived from
   * `names`, because names like "Module A" / "Module B" all share a first letter and
   * a derived initial would render every character identically.
   */
  readonly initials: readonly string[];
}

export interface KnavesPuzzle {
  readonly n: number;
  /** The unique consistent assignment. true = truthful. */
  readonly types: readonly boolean[];
  readonly claims: readonly Claim[];
}

export type KnavesAnswer = readonly boolean[];

const COMPLEMENT: Record<ClaimKind, ClaimKind> = {
  'is-liar': 'is-truthful',
  'is-truthful': 'is-liar',
  same: 'different',
  different: 'same',
  'both-truthful': 'one-lies',
  'one-lies': 'both-truthful',
};

const SKINS: readonly KnavesSkin[] = [
  {
    id: 'island',
    title: 'The island of knights and knaves',
    premise: 'Knights never lie. Knaves never tell the truth.',
    truthful: 'a knight', liar: 'a knave', truthfulPlural: 'knights',
    names: ['Ada', 'Boris', 'Cleo', 'Dmitri'],
    initials: ['A', 'B', 'C', 'D'],
  },
  {
    id: 'doors',
    title: 'The guarded doors',
    premise: 'Each guard always speaks truly, or always speaks falsely.',
    truthful: 'honest', liar: 'deceitful', truthfulPlural: 'honest',
    names: ['The left guard', 'The centre guard', 'The right guard', 'The far guard'],
    initials: ['L', 'C', 'R', 'F'],
  },
  {
    id: 'modules',
    title: 'The diagnostic array',
    premise: 'An accurate module reports reality. An inverting module reports its negation.',
    truthful: 'accurate', liar: 'inverting', truthfulPlural: 'accurate',
    names: ['Module A', 'Module B', 'Module C', 'Module D'],
    initials: ['A', 'B', 'C', 'D'],
  },
];

/** Truth value of a claim under a given assignment. */
export function evaluate(claim: Claim, types: readonly boolean[]): boolean {
  const { speaker: s, target: t, other: u } = claim;
  switch (claim.kind) {
    case 'is-liar': return !types[t];
    case 'is-truthful': return types[t];
    case 'same': return types[s] === types[t];
    case 'different': return types[s] !== types[t];
    case 'both-truthful': return types[t] && types[u as number];
    case 'one-lies': return !(types[t] && types[u as number]);
  }
}

function consistent(claims: readonly Claim[], types: readonly boolean[]): boolean {
  return claims.every((c) => evaluate(c, types) === types[c.speaker]);
}

/** Every assignment consistent with the claims. Used for uniqueness checking. */
export function allSolutions(p: {
  n: number;
  claims: readonly Claim[];
}): boolean[][] {
  const out: boolean[][] = [];
  for (let mask = 0; mask < 1 << p.n; mask++) {
    const types = Array.from({ length: p.n }, (_, i) => !!((mask >> i) & 1));
    if (consistent(p.claims, types)) out.push(types);
  }
  return out;
}

export const knaves: PuzzleKind<KnavesPuzzle, KnavesAnswer> = {
  id: 'knaves',
  label: 'Deduction',
  structure: 'Self-referential constraint satisfaction over truth assignments',
  skins: SKINS,

  generate(rng: Rng, difficulty: number): KnavesPuzzle {
    const n = difficulty <= 1 ? 3 : difficulty === 2 ? 3 : 4;

    for (let attempt = 0; attempt < 500; attempt++) {
      const types = Array.from({ length: n }, () => rng() < 0.5);
      const kinds: ClaimKind[] =
        n >= 3
          ? ['is-liar', 'is-truthful', 'same', 'different', 'both-truthful', 'one-lies']
          : ['is-liar', 'is-truthful', 'same', 'different'];

      const claims: Claim[] = [];
      for (let s = 0; s < n; s++) {
        const others = Array.from({ length: n }, (_, i) => i).filter((i) => i !== s);
        let kind = pick(rng, kinds);
        const target = pick(rng, others);
        let other: number | null = null;

        if (kind === 'both-truthful' || kind === 'one-lies') {
          const rest = others.filter((i) => i !== target);
          if (rest.length === 0) kind = 'is-liar';
          else other = pick(rng, rest);
        }

        const candidate: Claim = { speaker: s, kind, target, other };
        const holds = evaluate(candidate, types);
        claims.push(
          holds === types[s] ? candidate : { ...candidate, kind: COMPLEMENT[kind] },
        );
      }

      const solutions = allSolutions({ n, claims });
      if (solutions.length === 1) return { n, types: solutions[0], claims };
    }

    // Deterministic fallback. Both must be liars; verified unique.
    return {
      n: 2,
      types: [false, false],
      claims: [
        { speaker: 0, kind: 'different', target: 1, other: null },
        { speaker: 1, kind: 'different', target: 0, other: null },
      ],
    };
  },

  solve(p: KnavesPuzzle): KnavesAnswer {
    return p.types;
  },

  verify(p: KnavesPuzzle, answer: KnavesAnswer): boolean {
    if (!Array.isArray(answer) || answer.length !== p.n) return false;
    return answer.every((v, i) => v === p.types[i]);
  },

  explain(p: KnavesPuzzle, skin: Skin): string {
    const s = skin as KnavesSkin;
    const names = p.types
      .map((t, i) => `${s.names[i]} is ${t ? s.truthful : s.liar}`)
      .join(', ');
    return `${names}. Of the ${1 << p.n} possible assignments, this is the only one where every speaker's nature matches the truth of what they said.`;
  },
};

/** Renders a claim as a sentence. The game prefers pictograms (ADR-0004); this is the
 *  accessible text alternative and the fallback when a premise resists symbols. */
export function claimText(claim: Claim, skin: KnavesSkin): string {
  const name = (i: number) => skin.names[i];
  switch (claim.kind) {
    case 'is-liar': return `${name(claim.target)} is ${skin.liar}.`;
    case 'is-truthful': return `${name(claim.target)} is ${skin.truthful}.`;
    case 'same': return `${name(claim.target)} and I are the same kind.`;
    case 'different': return `${name(claim.target)} and I are not the same kind.`;
    case 'both-truthful':
      return `${name(claim.target)} and ${name(claim.other as number)} are both ${skin.truthfulPlural}.`;
    case 'one-lies':
      return `At least one of ${name(claim.target)} and ${name(claim.other as number)} is ${skin.liar}.`;
  }
}
