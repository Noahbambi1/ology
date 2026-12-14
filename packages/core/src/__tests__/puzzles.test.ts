/**
 * Property tests.
 *
 * These are the reason the core is a separate package (ADR-0002). A puzzle with two
 * solutions, or none, teaches the player that the method does not work — which is worse
 * than shipping no puzzle at all. None of that is visible by looking at the UI, so it is
 * asserted here over many thousands of generated puzzles.
 */

import { describe, expect, it } from 'vitest';

import { mulberry32, rngFor, parity } from '../rng.js';
import { knaves, allSolutions, evaluate } from '../puzzles/knaves.js';
import { grid, solutionCount } from '../puzzles/grid.js';
import { induction, correctAction } from '../puzzles/induction.js';
import type { InductionAction } from '../puzzles/induction.js';
import { parityLine } from '../puzzles/parity.js';
import {
  MUD_LADDER, ISLE_LADDER, authoredInduction, ladderRule, playLadderRound,
} from '../puzzles/ladder.js';
import type { LadderVerb } from '../puzzles/ladder.js';
import {
  STAGES, LEVELS_PER_STAGE, LEVELS_TO_UNLOCK,
  isStageUnlocked, levelKey, planFor, solvedInStage,
} from '../progression.js';
import { buildLevel, KINDS } from '../index.js';

const DIFFICULTIES = [1, 2, 3, 4];
const SAMPLES = 1200;

/** A fresh deterministic stream per sample, so failures are reproducible. */
const streamFor = (tag: string, i: number) => mulberry32((i + 1) * 2654435761 + tag.length);

describe('rng', () => {
  it('is deterministic for a given seed', () => {
    const a = Array.from({ length: 50 }, rngFor('same-seed'));
    const b = Array.from({ length: 50 }, rngFor('same-seed'));
    expect(a).toEqual(b);
  });

  it('produces different streams for different seeds', () => {
    const a = Array.from({ length: 20 }, rngFor('seed-a'));
    const b = Array.from({ length: 20 }, rngFor('seed-b'));
    expect(a).not.toEqual(b);
  });

  it('stays within [0, 1)', () => {
    const rng = rngFor('range');
    for (let i = 0; i < 10_000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('knaves', () => {
  it('generates exactly one consistent assignment', () => {
    for (const d of DIFFICULTIES) {
      for (let i = 0; i < SAMPLES; i++) {
        const p = knaves.generate(streamFor(`knaves-${d}`, i), d);
        const solutions = allSolutions(p);
        expect(solutions.length, `difficulty ${d}, sample ${i}`).toBe(1);
      }
    }
  });

  it('never falls back to the degenerate puzzle', () => {
    for (const d of DIFFICULTIES) {
      for (let i = 0; i < SAMPLES; i++) {
        const p = knaves.generate(streamFor(`knaves-fb-${d}`, i), d);
        expect(p.n).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('has every speaker consistent with their own statement', () => {
    for (let i = 0; i < SAMPLES; i++) {
      const p = knaves.generate(streamFor('knaves-consistency', i), 3);
      for (const claim of p.claims) {
        expect(evaluate(claim, p.types)).toBe(p.types[claim.speaker]);
      }
    }
  });

  it('accepts the canonical solution and rejects every perturbation', () => {
    for (let i = 0; i < 400; i++) {
      const p = knaves.generate(streamFor('knaves-verify', i), 3);
      expect(knaves.verify(p, knaves.solve(p))).toBe(true);
      for (let flip = 0; flip < p.n; flip++) {
        const wrong = p.types.slice();
        wrong[flip] = !wrong[flip];
        expect(knaves.verify(p, wrong)).toBe(false);
      }
    }
  });

  it('rejects malformed answers without throwing', () => {
    const p = knaves.generate(rngFor('malformed'), 2);
    expect(knaves.verify(p, [] as boolean[])).toBe(false);
    expect(knaves.verify(p, [true] as boolean[])).toBe(false);
  });
});

describe('grid', () => {
  it('generates exactly one satisfying arrangement', () => {
    for (const d of DIFFICULTIES) {
      for (let i = 0; i < 600; i++) {
        const p = grid.generate(streamFor(`grid-${d}`, i), d);
        expect(solutionCount(p.clues), `difficulty ${d}, sample ${i}`).toBe(1);
      }
    }
  });

  it('contains no redundant clue', () => {
    for (let i = 0; i < 400; i++) {
      const p = grid.generate(streamFor('grid-minimal', i), 2);
      for (let drop = 0; drop < p.clues.length; drop++) {
        const without = p.clues.filter((_, k) => k !== drop);
        expect(
          solutionCount(without),
          `clue ${drop} was not load-bearing (sample ${i})`,
        ).toBeGreaterThan(1);
      }
    }
  });

  it('accepts the canonical solution and rejects swaps', () => {
    for (let i = 0; i < 400; i++) {
      const p = grid.generate(streamFor('grid-verify', i), 2);
      expect(grid.verify(p, grid.solve(p))).toBe(true);
      const swapped: [number[], number[]] = [
        p.assignment[0].slice(),
        p.assignment[1].slice(),
      ];
      [swapped[0][0], swapped[0][1]] = [swapped[0][1], swapped[0][0]];
      expect(grid.verify(p, swapped)).toBe(false);
    }
  });

  it('rejects an answer that repeats a value', () => {
    const p = grid.generate(rngFor('dupe'), 1);
    expect(grid.verify(p, [[0, 0, 0], p.assignment[1].slice()])).toBe(false);
  });
});

describe('induction', () => {
  it('puts the player\'s move exactly where the two worlds separate', () => {
    for (const d of DIFFICULTIES) {
      for (let i = 0; i < SAMPLES * 2; i++) {
        const p = induction.generate(streamFor(`ind-${d}`, i), d);
        if (p.actRound === null) {
          expect(p.breakRound).toBeNull();
          expect(p.mode).not.toBe('public');
          continue;
        }
        // Marked: declares with the group. Unmarked: declares the round after.
        const expected = p.states[0]
          ? (p.breakRound as number)
          : (p.breakRound as number) + 1;
        expect(p.actRound, `difficulty ${d}, sample ${i}`).toBe(expected);
      }
    }
  });

  it('keeps every act round inside the playable window', () => {
    for (const d of DIFFICULTIES) {
      for (let i = 0; i < SAMPLES; i++) {
        const p = induction.generate(streamFor(`ind-window-${d}`, i), d);
        if (p.actRound === null) continue;
        expect(p.actRound).toBeGreaterThanOrEqual(1);
        expect(p.actRound).toBeLessThanOrEqual(p.roundLimit);
      }
    }
  });

  it('honours the announcement threshold', () => {
    for (let i = 0; i < SAMPLES; i++) {
      const p = induction.generate(streamFor('ind-threshold', i), 4);
      expect(p.k).toBeGreaterThanOrEqual(p.j);
      const marked = p.states.filter(Boolean).length;
      expect(marked).toBe(p.k);
      expect(p.seen).toBe(p.states.slice(1).filter(Boolean).length);
    }
  });

  it('accepts optimal play', () => {
    for (const d of DIFFICULTIES) {
      for (let i = 0; i < SAMPLES; i++) {
        const p = induction.generate(streamFor(`ind-optimal-${d}`, i), d);
        expect(induction.verify(p, induction.solve(p))).toBe(true);
      }
    }
  });

  it('rejects declaring one round early and passing one round late', () => {
    for (let i = 0; i < 600; i++) {
      const p = induction.generate(streamFor('ind-timing', i), 3);
      if (p.actRound === null || p.actRound < 2) continue;
      const optimal = induction.solve(p);

      const early = optimal.actions.slice(0, p.actRound - 1);
      early[early.length - 1] = p.states[0] ? 'declare-marked' : 'declare-unmarked';
      expect(induction.verify(p, { ...optimal, actions: early })).toBe(false);

      const late: InductionAction[] = optimal.actions.slice();
      late[late.length - 1] = 'pass';
      late.push(p.states[0] ? 'declare-marked' : 'declare-unmarked');
      expect(induction.verify(p, { ...optimal, actions: late })).toBe(false);
    }
  });

  it('rejects the right answer when the prediction was wrong', () => {
    for (let i = 0; i < 600; i++) {
      const p = induction.generate(streamFor('ind-predict', i), 3);
      if (!p.requirePrediction || p.actRound === null) continue;
      const optimal = induction.solve(p);
      expect(
        induction.verify(p, { ...optimal, prediction: p.actRound + 1 }),
      ).toBe(false);
    }
  });

  it('requires silence forever when the announcement was never public', () => {
    let seen = 0;
    for (let i = 0; i < 6000 && seen < 40; i++) {
      const p = induction.generate(streamFor('ind-silent', i), 4);
      if (p.mode === 'public') continue;
      seen++;
      expect(p.actRound).toBeNull();
      expect(induction.verify(p, induction.solve(p))).toBe(true);
      // Declaring at any point is wrong, however late.
      const actions: InductionAction[] = Array.from(
        { length: p.roundLimit },
        () => 'pass' as InductionAction,
      );
      actions[p.roundLimit - 1] = 'declare-marked';
      expect(induction.verify(p, { prediction: null, actions })).toBe(false);
    }
    expect(seen, 'adversarial variants should appear at difficulty 4').toBeGreaterThan(0);
  });

  it('has the declaring group match the marked set on the break round', () => {
    for (let i = 0; i < 600; i++) {
      const p = induction.generate(streamFor('ind-group', i), 3);
      if (p.breakRound === null) continue;
      for (let r = 1; r < p.breakRound; r++) {
        expect(correctAction(p, r)).toBe('pass');
      }
    }
  });
});

describe('parity', () => {
  it('lets every participant ahead of the back deduce exactly', () => {
    for (const d of DIFFICULTIES) {
      for (let i = 0; i < SAMPLES; i++) {
        const p = parityLine.generate(streamFor(`par-${d}`, i), d);
        for (let pos = 1; pos < p.n; pos++) {
          expect(p.calls[pos], `difficulty ${d}, sample ${i}, position ${pos}`)
            .toBe(p.hats[pos - 1]);
        }
      }
    }
  });

  it('matches the xor identity the player is meant to use', () => {
    for (let i = 0; i < SAMPLES; i++) {
      const p = parityLine.generate(streamFor('par-xor', i), 3);
      const ahead = parity(p.hats.slice(0, p.me - 1));
      const behind = parity(p.calls.slice(p.me + 1, p.n).map(Boolean));
      expect(!!(p.announced ^ ahead ^ behind)).toBe(p.hats[p.me - 1]);
    }
  });

  it('never puts the player at the back, where there is nothing to deduce', () => {
    for (const d of DIFFICULTIES) {
      for (let i = 0; i < SAMPLES; i++) {
        const p = parityLine.generate(streamFor(`par-pos-${d}`, i), d);
        expect(p.me).toBeGreaterThanOrEqual(1);
        expect(p.me).toBeLessThan(p.n);
      }
    }
  });

  it('accepts the canonical answer and rejects its negation', () => {
    for (let i = 0; i < 600; i++) {
      const p = parityLine.generate(streamFor('par-verify', i), 2);
      expect(parityLine.verify(p, parityLine.solve(p))).toBe(true);
      expect(parityLine.verify(p, !parityLine.solve(p))).toBe(false);
    }
  });
});

describe('progression', () => {
  it('gives every stage exactly ten levels of known kinds', () => {
    for (const stage of STAGES) {
      expect(stage.levels.length).toBe(LEVELS_PER_STAGE);
      for (const kindId of stage.levels) {
        expect(Object.keys(KINDS)).toContain(kindId);
      }
    }
  });

  it('requires eight of ten to unlock the next stage', () => {
    expect(LEVELS_TO_UNLOCK).toBe(8);
    const solved = new Set<string>();
    expect(isStageUnlocked(1, solved)).toBe(true);
    expect(isStageUnlocked(2, solved)).toBe(false);
    for (let i = 0; i < 7; i++) solved.add(levelKey(1, i));
    expect(solvedInStage(1, solved)).toBe(7);
    expect(isStageUnlocked(2, solved)).toBe(false);
    solved.add(levelKey(1, 7));
    expect(isStageUnlocked(2, solved)).toBe(true);
    expect(isStageUnlocked(3, solved)).toBe(false);
  });

  it('rejects out-of-range levels', () => {
    expect(() => planFor(1, -1)).toThrow();
    expect(() => planFor(1, LEVELS_PER_STAGE)).toThrow();
    expect(() => planFor(99, 0)).toThrow();
  });
});

describe('buildLevel', () => {
  it('is deterministic: the same level is always the same puzzle', () => {
    for (const stage of STAGES) {
      for (let i = 0; i < LEVELS_PER_STAGE; i++) {
        const a = buildLevel(stage.stage, i);
        const b = buildLevel(stage.stage, i);
        expect(JSON.stringify(a.puzzle)).toBe(JSON.stringify(b.puzzle));
        expect(a.skin.id).toBe(b.skin.id);
      }
    }
  });

  it('builds a solvable puzzle for every authored level', () => {
    for (const stage of STAGES) {
      for (let i = 0; i < LEVELS_PER_STAGE; i++) {
        const level = buildLevel(stage.stage, i);
        const kind = KINDS[level.kindId as keyof typeof KINDS];
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const k = kind as any;
        expect(
          k.verify(level.puzzle, k.solve(level.puzzle)),
          `stage ${stage.stage}, level ${i} (${level.kindId}) is not solvable`,
        ).toBe(true);
        expect(level.skin.title.length).toBeGreaterThan(0);
        expect(k.explain(level.puzzle, level.skin).length).toBeGreaterThan(20);
      }
    }
  });

  it('uses more than one skin across the authored levels of a core', () => {
    const skinsByKind = new Map<string, Set<string>>();
    for (const stage of STAGES) {
      for (let i = 0; i < LEVELS_PER_STAGE; i++) {
        const level = buildLevel(stage.stage, i);
        if (!skinsByKind.has(level.kindId)) skinsByKind.set(level.kindId, new Set());
        skinsByKind.get(level.kindId)!.add(level.skin.id);
      }
    }
    // Without rotation the Codex merge can never fire. See ADR-0005.
    for (const [kindId, skins] of skinsByKind) {
      expect(skins.size, `${kindId} only ever appears in one skin`).toBeGreaterThan(1);
    }
  });
});

describe('ladder', () => {
  /** Play a fixed script of verbs; returns the final outcome and how many rounds ran. */
  const play = (p: ReturnType<typeof authoredInduction>, verbAt: (round: number) => LadderVerb) => {
    for (let r = 1; r <= p.roundLimit + 2; r++) {
      const { outcome } = playLadderRound(p, r, verbAt(r));
      if (outcome.kind !== 'continue') return { outcome, rounds: r };
    }
    throw new Error('level never ended');
  };

  /** Every configuration up to seven participants: the rule must hold for all of them. */
  const everyPuzzle = () => {
    const out: ReturnType<typeof authoredInduction>[] = [];
    for (let n = 1; n <= 7; n++) {
      for (let mask = 1; mask < 1 << n; mask++) {
        out.push(authoredInduction(n, Array.from({ length: n }, (_, i) => i).filter((i) => mask & (1 << i))));
      }
    }
    return out;
  };

  it('has twelve levels that start alone and never shrink', () => {
    expect(MUD_LADDER).toHaveLength(12);
    expect(MUD_LADDER[0].puzzle.n).toBe(1);
    for (let i = 1; i < MUD_LADDER.length; i++) {
      expect(MUD_LADDER[i].puzzle.n).toBeGreaterThanOrEqual(MUD_LADDER[i - 1].puzzle.n);
    }
  });

  it('the second skin starts past the trivial case and uses both outcomes', () => {
    expect(ISLE_LADDER).toHaveLength(8);
    expect(ISLE_LADDER[0].puzzle.n).toBeGreaterThan(1);
    for (let i = 1; i < ISLE_LADDER.length; i++) {
      expect(ISLE_LADDER[i].puzzle.n).toBeGreaterThanOrEqual(ISLE_LADDER[i - 1].puzzle.n);
    }
    expect(ISLE_LADDER.some((l) => l.puzzle.states[0])).toBe(true);
    expect(ISLE_LADDER.some((l) => !l.puzzle.states[0])).toBe(true);
  });

  it('agrees with the induction core on every authored level', () => {
    for (const { puzzle: p } of [...MUD_LADDER, ...ISLE_LADDER]) {
      const canon = induction.solve(p);
      expect(induction.verify(p, canon)).toBe(true);
      // The core passes actRound - 1 times; the ladder stays put once per face seen.
      expect(canon.actions.filter((a) => a === 'pass')).toHaveLength(p.seen);
    }
  });

  it('the unstated rule wins every configuration, in exactly the predicted round', () => {
    for (const p of everyPuzzle()) {
      const { outcome, rounds } = play(p, (r) => ladderRule(p, r));
      expect(outcome.kind).toBe('won');
      if (outcome.kind !== 'won') continue;
      expect(outcome.how).toBe(p.states[0] ? 'stepped' : 'resolved');
      expect(rounds).toBe(p.states[0] ? p.seen + 1 : p.seen);
    }
  });

  it('every single deviation from the rule loses', () => {
    for (const p of everyPuzzle()) {
      const winRounds = p.states[0] ? p.seen + 1 : p.seen;
      for (let dev = 1; dev <= winRounds; dev++) {
        const flip = (v: LadderVerb): LadderVerb => (v === 'stay' ? 'step' : 'stay');
        const { outcome } = play(p, (r) => (r === dev ? flip(ladderRule(p, r)) : ladderRule(p, r)));
        expect(outcome.kind).toBe('lost');
      }
    }
  });

  it('silence rules out the clean world exactly once, on the round the faces would have gone', () => {
    for (const p of everyPuzzle()) {
      if (!p.states[0]) continue;
      let ruled = 0;
      for (let r = 1; r <= p.seen; r++) {
        const { outcome, movers } = playLadderRound(p, r, 'stay');
        expect(movers).toHaveLength(0);
        expect(outcome.kind).toBe('continue');
        if (outcome.kind === 'continue' && outcome.ruledOut) {
          ruled++;
          expect(r).toBe(p.seen);
        }
      }
      expect(ruled).toBe(p.seen > 0 ? 1 : 0);
    }
  });

  it('only marked participants ever move, and all of them together', () => {
    for (const p of everyPuzzle()) {
      for (let r = 1; r <= p.k; r++) {
        const { movers } = playLadderRound(p, r, ladderRule(p, r));
        for (const m of movers) expect(p.states[m]).toBe(true);
        if (movers.length) expect(movers).toHaveLength(p.k - (p.states[0] ? 1 : 0));
      }
    }
  });

  it('rejects impossible setups', () => {
    expect(() => authoredInduction(3, [])).toThrow();
    expect(() => authoredInduction(3, [3])).toThrow();
    expect(() => authoredInduction(3, [1, 1])).toThrow();
  });
});
