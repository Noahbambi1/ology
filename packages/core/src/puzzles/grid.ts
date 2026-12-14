/**
 * Elimination — the constraint grid.
 *
 * Three subjects, two categories, three values per category, everything in bijection.
 * Clues narrow a 36-row table down to one row.
 *
 * Generation picks the solution first, builds a pool of true clues about it, takes a
 * random subset that happens to be uniquely solvable, then *minimises* it: every clue
 * that can be removed while leaving the solution unique is removed. The result has no
 * redundancy, so every clue the player reads is load-bearing. A puzzle padded with
 * useless clues teaches the player to distrust clues, which is the opposite of the point.
 */

import type { Rng } from '../rng.js';
import { shuffle } from '../rng.js';
import type { PuzzleKind, Skin } from '../types.js';

export type ClueKind =
  | 'is'       // subject i has value v in category c
  | 'is-not'   // subject i does not have value v in category c
  | 'links'    // whoever has value a in category 0 also has value b in category 1
  | 'excludes'; // whoever has value a in category 0 does not have value b in category 1

export interface Clue {
  readonly kind: ClueKind;
  readonly subject?: number;
  readonly category?: 0 | 1;
  readonly value?: number;
  readonly a?: number;
  readonly b?: number;
}

export interface GridCategory {
  readonly label: string;
  readonly values: readonly string[];
}

export interface GridSkin extends Skin {
  readonly subjects: readonly string[];
  readonly categories: readonly [GridCategory, GridCategory];
}

export interface GridPuzzle {
  readonly size: 3;
  /** assignment[c][subject] = value index */
  readonly assignment: readonly [readonly number[], readonly number[]];
  readonly clues: readonly Clue[];
}

export type GridAnswer = readonly [readonly number[], readonly number[]];

const PERMS: readonly (readonly number[])[] = [
  [0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0],
];

const SKINS: readonly GridSkin[] = [
  {
    id: 'dinner',
    title: 'The dinner party',
    premise: 'Three guests. Nobody shares anything with anybody.',
    subjects: ['Mara', 'Ines', 'Otto'],
    categories: [
      { label: 'Drink', values: ['coffee', 'rooibos', 'water'] },
      { label: 'Pet', values: ['a cat', 'a terrier', 'a parrot'] },
    ],
  },
  {
    id: 'expedition',
    title: 'The expedition',
    premise: 'Three climbers split at dawn, each on a different route.',
    subjects: ['Rask', 'Juno', 'Pell'],
    categories: [
      { label: 'Route', values: ['the ridge', 'the gorge', 'the ice field'] },
      { label: 'Carries', values: ['the radio', 'the rope', 'the stove'] },
    ],
  },
  {
    id: 'farm',
    title: 'The server farm',
    premise: 'The inventory was lost. The logs were not.',
    subjects: ['node-01', 'node-02', 'node-03'],
    categories: [
      { label: 'Region', values: ['eu-west', 'us-east', 'ap-south'] },
      { label: 'Runs', values: ['the queue', 'the cache', 'the index'] },
    ],
  },
];

export function clueHolds(clue: Clue, a: readonly number[], b: readonly number[]): boolean {
  switch (clue.kind) {
    case 'is':
      return (clue.category === 0 ? a : b)[clue.subject as number] === clue.value;
    case 'is-not':
      return (clue.category === 0 ? a : b)[clue.subject as number] !== clue.value;
    case 'links':
      return b[a.indexOf(clue.a as number)] === clue.b;
    case 'excludes':
      return b[a.indexOf(clue.a as number)] !== clue.b;
  }
}

/** How many of the 36 arrangements satisfy every clue. */
export function solutionCount(clues: readonly Clue[]): number {
  let count = 0;
  for (const a of PERMS) for (const b of PERMS) {
    if (clues.every((c) => clueHolds(c, a, b))) count++;
  }
  return count;
}

export const grid: PuzzleKind<GridPuzzle, GridAnswer> = {
  id: 'grid',
  label: 'Elimination',
  structure: 'Constraint propagation over a bijection',
  skins: SKINS,

  generate(rng: Rng, difficulty: number): GridPuzzle {
    const a = shuffle(rng, [0, 1, 2]);
    const b = shuffle(rng, [0, 1, 2]);

    const pool: Clue[] = [];
    for (let i = 0; i < 3; i++) {
      pool.push({ kind: 'is', subject: i, category: 0, value: a[i] });
      pool.push({ kind: 'is', subject: i, category: 1, value: b[i] });
      for (let v = 0; v < 3; v++) {
        if (v !== a[i]) pool.push({ kind: 'is-not', subject: i, category: 0, value: v });
        if (v !== b[i]) pool.push({ kind: 'is-not', subject: i, category: 1, value: v });
      }
      pool.push({ kind: 'links', a: a[i], b: b[i] });
      for (let v = 0; v < 3; v++) {
        if (v !== b[i]) pool.push({ kind: 'excludes', a: a[i], b: v });
      }
    }

    // Harder puzzles prefer indirect clues: direct "X has Y" statements do the player's
    // work for them, so they are cheap at difficulty 1 and costly later.
    const cost = (c: Clue) => (c.kind === 'is' ? 0 : c.kind === 'links' ? 1 : 2);
    const take = difficulty <= 1 ? 7 : difficulty === 2 ? 8 : 9;

    let best: { clues: Clue[]; score: number } | null = null;
    for (let attempt = 0; attempt < 48; attempt++) {
      let set = shuffle(rng, pool).slice(0, take);
      if (solutionCount(set) !== 1) continue;

      // Minimise: drop every clue that is not load-bearing.
      let i = 0;
      while (i < set.length) {
        const without = set.slice(0, i).concat(set.slice(i + 1));
        if (solutionCount(without) === 1) set = without;
        else i++;
      }

      const score = set.reduce((sum, c) => sum + cost(c), 0);
      const better =
        best === null || (difficulty >= 2 ? score > best.score : score < best.score);
      if (better) best = { clues: set, score };
    }

    const clues = best ? best.clues : pool.filter((c) => c.kind === 'is');
    return { size: 3, assignment: [a, b], clues: shuffle(rng, clues) };
  },

  solve(p: GridPuzzle): GridAnswer {
    return p.assignment;
  },

  verify(p: GridPuzzle, answer: GridAnswer): boolean {
    if (!Array.isArray(answer) || answer.length !== 2) return false;
    for (const row of answer) {
      if (!Array.isArray(row) || row.length !== 3) return false;
      if (new Set(row).size !== 3) return false;
    }
    return (
      answer[0].every((v, i) => v === p.assignment[0][i]) &&
      answer[1].every((v, i) => v === p.assignment[1][i])
    );
  },

  explain(p: GridPuzzle, skin: Skin): string {
    const s = skin as GridSkin;
    const lines = s.subjects.map(
      (name, i) =>
        `${name}: ${s.categories[0].values[p.assignment[0][i]]}, ${s.categories[1].values[p.assignment[1][i]]}`,
    );
    return `${lines.join(' · ')}. Thirty-six arrangements were possible; these ${p.clues.length} clues leave exactly one, and none of them is redundant.`;
  },
};

export function clueText(clue: Clue, skin: GridSkin): string {
  const subject = (i: number) => skin.subjects[i];
  const value = (c: 0 | 1, v: number) => skin.categories[c].values[v];
  switch (clue.kind) {
    case 'is':
      return `${subject(clue.subject as number)} has ${value(clue.category as 0 | 1, clue.value as number)}.`;
    case 'is-not':
      return `${subject(clue.subject as number)} does not have ${value(clue.category as 0 | 1, clue.value as number)}.`;
    case 'links':
      return `Whoever has ${value(0, clue.a as number)} also has ${value(1, clue.b as number)}.`;
    case 'excludes':
      return `Whoever has ${value(0, clue.a as number)} does not have ${value(1, clue.b as number)}.`;
  }
}
