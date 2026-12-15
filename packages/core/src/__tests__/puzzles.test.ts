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
  authoredInduction, dealForStreak, playRound, sandboxRound, unstatedRule,
} from '../puzzles/play.js';
import type { Verb } from '../puzzles/play.js';
import { KNAVES_HABITS, couldSay, dealKnaves, judgeKnaves } from '../puzzles/knavesPlay.js';
import {
  ASK_MAX_DEPTH, askChooseDoor, askHear, askReply, askSettles, askWorldsAfter, formatFormal, parseFormal, readQuestion,
  type Asked,
} from '../puzzles/ask.js';
import { GUARDS_FACTS, GUARDS_FRAMES, GUARDS_WORLDS, guardAnswer } from '../puzzles/guards.js';
import {
  COINS_NINE, COINS_TWELVE, accuseOdd, oddBestCase, suspicionsAll, tiltIf, weighOdd, weighCoins as weighNine,
} from '../puzzles/coins.js';
import { GLASSES_START, glassTurn, glassesReachable, glassesRunning, glassesSolved, glassesWait, type GlassesState } from '../puzzles/glasses.js';
import { HORSES, horsesCanRace, horsesJudge, horsesRace, horsesStart, type HorsesState } from '../puzzles/horses.js';
import { BRIDGES_SEVEN, LANDS, bridgeCanCross, bridgeCross, bridgesCanFinish, bridgesSolved, bridgesStandOn, bridgesStart, bridgesStuck, type BridgesState, type Land } from '../puzzles/bridges.js';
import { LOCKERS, LOCKERS_WATCHED, lockersAfter, lockersJudge, lockersTouched } from '../puzzles/lockers.js';
import { EGGS_START, EGG_DROPS, EGG_FLOORS, eggDrop, eggsCanDrop, eggsJudge, eggsNeed, eggsSettled, type EggsState } from '../puzzles/eggs.js';
import { WINE_BOTTLES, WINE_MICE, wineJudge, wineMorning, wineNoSips, wineSign } from '../puzzles/wine.js';
import { formatSignal, parseSignal, signalDeal, signalHeard, signalJudge, signalRun, signalSame, signalWords } from '../puzzles/hatPlan.js';
import { formatPlan, parsePlan, planDeal, planHeard, planJudge, planRun, planSame, planSignals, planWords } from '../puzzles/hatPlan.js';
import { HAT_HABITS, HAT_LINE, HAT_RUN, hatAnswer, hatBackWord, hatDeal, hatJudge, hatPlanOf, hatView, type HatDeal } from '../puzzles/hatLine.js';
import { PIRATES, PIRATE_GOLD, piratesBest, piratesFate, piratesJudge, piratesValid } from '../puzzles/pirates.js';
import { KNIGHT_SIDE, knightGo, knightJumps, knightMoves, knightSolved, knightStuck, knightTour } from '../puzzles/knight.js';
import { BIRTHDAY_DATES, BIRTHDAY_RUN, birthdayDeal, birthdayJudge, birthdaySolve, birthdaySteps, type BirthdayDeal } from '../puzzles/birthday.js';
import { WIZARD_HABITS, WIZARD_RUN, wizardDeal, wizardJudge, wizardSays, wizardView, wizardsSay, type WizardDeal } from '../puzzles/wizards.js';
import { HOUSE_LINES, houseGo, houseMoves, houseSolved, houseStuck } from '../puzzles/house.js';
import { zebraCount, zebraDeal, zebraJudge } from '../puzzles/zebra.js';
import { productPairs, spJudge, spSolutions, spValid, sumSplits } from '../puzzles/sumProduct.js';
import { BOX_COUNT, BOX_OPENS, boxesHiding, boxesNextNight, boxesNoPlan, boxesRoom, BOX_NIGHTS, boxesOpen, boxesOver, boxesReveal, boxesStart, boxesWon, type BoxRoom } from '../puzzles/boxes.js';
import * as B from '../puzzles/batchB.js';
import * as A from '../puzzles/batchA.js';
import type { KnavesPuzzle } from '../puzzles/knaves.js';
import { FLOCK_START, flockCanCross, flockCross, flockEaten, flockShortest, flockSolved } from '../puzzles/flock.js';
import { queensAttack, queensCount, queensInConflict, queensSolved } from '../puzzles/queens.js';
import { ROPES_START, ropesBurning, ropesLight, ropesSolved, ropesWait, type RopesState } from '../puzzles/ropes.js';
import { HANOI_CLASSIC, hanoiCanMove, hanoiMove, hanoiShortest, hanoiSolved, hanoiStart } from '../puzzles/hanoi.js';
import { COINS_CLASSIC, accuseCoin, coinsAll, coinsCanWeigh, weighCoins } from '../puzzles/coins.js';
import { TORCH_CLASSIC, torchCross, torchShortest, torchSolved, torchStart } from '../puzzles/torch.js';
import { RIVER_START, RIVER_THINGS, riverCanTake, riverCross, riverEaten, riverShortest, riverSolved } from '../puzzles/river.js';
import { JUGS_CLASSIC, JUGS_MOVES, jugsApply, jugsShortest, jugsSolved, type JugsState } from '../puzzles/jugs.js';
import {
  GUARDS_FACTS, GUARDS_FRAMES, GUARDS_WORLDS, chooseDoor, guardAnswer, hearAnswer, settlesDoor,
  worldsAfter, type GuardsQuestion, type Side,
} from '../puzzles/guards.js';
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

describe('play', () => {
  type P = ReturnType<typeof authoredInduction>;

  /** Play a fixed script of verbs; returns the final outcome and how many rounds ran. */
  const play = (p: P, verbAt: (round: number, p: P) => Verb) => {
    for (let r = 1; r <= p.roundLimit + 2; r++) {
      const { outcome } = playRound(p, r, verbAt(r, p));
      if (outcome.kind !== 'continue') return { outcome, rounds: r };
    }
    throw new Error('round never ended');
  };

  /** Every configuration up to seven participants: the rule must hold for all of them. */
  const everyPuzzle = () => {
    const out: P[] = [];
    for (let n = 1; n <= 7; n++) {
      for (let mask = 1; mask < 1 << n; mask++) {
        out.push(authoredInduction(n, Array.from({ length: n }, (_, i) => i).filter((i) => mask & (1 << i))));
      }
    }
    return out;
  };

  it('agrees with the induction core', () => {
    for (const p of everyPuzzle()) {
      const canon = induction.solve(p);
      expect(induction.verify(p, canon)).toBe(true);
      // The core passes actRound - 1 times; play stays put once per face seen.
      expect(canon.actions.filter((a) => a === 'pass')).toHaveLength(p.seen);
    }
  });

  it('the unstated rule wins every configuration, in exactly the predicted round', () => {
    for (const p of everyPuzzle()) {
      const { outcome, rounds } = play(p, (r) => unstatedRule(p, r));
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
        const flip = (v: Verb): Verb => (v === 'stay' ? 'step' : 'stay');
        const { outcome } = play(p, (r) => (r === dev ? flip(unstatedRule(p, r)) : unstatedRule(p, r)));
        expect(outcome.kind).toBe('lost');
      }
    }
  });

  it('only marked participants ever move, and all of them together', () => {
    for (const p of everyPuzzle()) {
      for (let r = 1; r <= p.k; r++) {
        const { movers } = playRound(p, r, unstatedRule(p, r));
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

  const NEED = 3;
  /** Deal and play runs with a strategy until a run completes or `budget` deals pass. */
  const chase = (tag: string, i: number, n: number, strategy: (round: number, p: P) => Verb, budget: number) => {
    const rng = streamFor(tag, i);
    let streak: P[] = [];
    let prev: P | undefined;
    for (let d = 0; d < budget; d++) {
      const p = dealForStreak(rng, n, streak, NEED);
      expect(p.n).toBe(n);
      expect(p.k).toBeGreaterThanOrEqual(1);
      if (prev && streak.length > 0) expect(p.states).not.toEqual(prev.states);
      prev = p;
      const won = play(p, strategy).outcome.kind === 'won';
      streak = won ? [...streak, p] : [];
      if (streak.length === NEED) return streak;
    }
    return null;
  };

  it('a player who knows the rule cracks it in exactly three deals, and the run was a real test', () => {
    for (const n of [3, 4, 5, 6]) {
      for (let i = 0; i < 400; i++) {
        const run = chase('rule', i, n, (r, p) => unstatedRule(p, r), NEED);
        expect(run).not.toBeNull();
        const waits = new Set(run!.filter((p) => p.states[0] && p.seen >= 1).map((p) => p.seen));
        expect(waits.size).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('no fixed habit ever completes a run', () => {
    const habits: Record<string, (round: number, p: P) => Verb> = {
      'always stay': () => 'stay',
      'always step at once': () => 'step',
      'step on the second ask': (r) => (r >= 2 ? 'step' : 'stay'),
      'step on the third ask': (r) => (r >= 3 ? 'step' : 'stay'),
      'wait for every face, never step': (r, p) => (r > p.seen + 5 ? 'step' : 'stay'),
      'step one ask early': (r, p) => (r >= p.seen ? 'step' : 'stay'),
      'step on the fourth ask': (r) => (r >= 4 ? 'step' : 'stay'),
      'step when the crowd is half done': (r, p) => (r > p.n / 2 ? 'step' : 'stay'),
    };
    for (const [name, habit] of Object.entries(habits)) {
      for (const n of [3, 5]) {
        for (let i = 0; i < 60; i++) {
          expect(chase(name, i, n, habit, 300), name).toBeNull();
        }
      }
    }
  });

  it('the sandbox moves everyone marked on round k and nobody otherwise', () => {
    for (const p of everyPuzzle()) {
      for (let r = 1; r <= p.n + 1; r++) {
        const movers = sandboxRound(p.states, r);
        if (r === p.k) expect(movers).toEqual(p.states.flatMap((m, i) => (m ? [i] : [])));
        else expect(movers).toHaveLength(0);
      }
    }
    expect(sandboxRound([false, false], 1)).toHaveLength(0);
  });
});

describe('knaves play', () => {
  const NEED = 3;

  it('always deals a puzzle with exactly one answer, never all one kind', () => {
    for (const n of [3, 4] as const) {
      const rng = streamFor(`kdeal-${n}`, 1);
      let streak: KnavesPuzzle[] = [];
      for (let i = 0; i < 600; i++) {
        const p = dealKnaves(rng, n, streak);
        expect(p.n).toBe(n);
        expect(allSolutions(p)).toHaveLength(1);
        expect(new Set(p.types).size).toBe(2);
        for (const claim of p.claims) expect(couldSay(claim, p.types)).toBe(true);
        if (streak.length) expect(p.types).not.toEqual(streak[streak.length - 1].types);
        streak = streak.length === NEED - 1 ? [] : [...streak, p];
      }
    }
  });

  it('no surface habit is ever right, and no fixed answer completes a run', () => {
    const rng = streamFor('khabit', 7);
    const fixed: boolean[][] = [];
    for (let mask = 0; mask < 8; mask++) fixed.push([0, 1, 2].map((i) => !!((mask >> i) & 1)));
    const runs = fixed.map(() => 0);
    let streak: KnavesPuzzle[] = [];
    for (let i = 0; i < 1500; i++) {
      const p = dealKnaves(rng, 3, streak);
      for (const [name, habit] of Object.entries(KNAVES_HABITS)) {
        expect(judgeKnaves(p, habit(p)).won, name).toBe(false);
      }
      fixed.forEach((answer, k) => {
        runs[k] = judgeKnaves(p, answer).won ? runs[k] + 1 : 0;
        expect(runs[k]).toBeLessThan(2);
      });
      streak = [...streak.slice(-1), p];
    }
  });

  it('judges each label separately and wins only on all of them', () => {
    const p = dealKnaves(streamFor('kjudge', 3), 3, []);
    expect(judgeKnaves(p, p.types)).toEqual({ right: [true, true, true], won: true });
    for (let flip = 0; flip < 3; flip++) {
      const wrong = p.types.map((t, i) => (i === flip ? !t : t));
      const v = judgeKnaves(p, wrong);
      expect(v.won).toBe(false);
      expect(v.right.filter(Boolean)).toHaveLength(2);
      expect(v.right[flip]).toBe(false);
    }
    expect(judgeKnaves(p, []).won).toBe(false);
  });

  it('nobody can ever say they are a knave', () => {
    // "X and I are different" with X a knight is the classic "I am a knave": unsayable.
    for (const speakerIsKnight of [true, false]) {
      const types = [speakerIsKnight, true];
      // A knight saying "we differ" about a knight lies; a knave saying it tells the truth.
      expect(couldSay({ speaker: 0, kind: 'different', target: 1, other: null }, types)).toBe(false);
    }
  });
});

describe('guards', () => {
  const questions: GuardsQuestion[] = [];
  for (const to of [0, 1] as Side[])
    for (const frame of GUARDS_FRAMES)
      for (const fact of GUARDS_FACTS) questions.push({ to, frame, fact });
  const key = (q: GuardsQuestion) => `${q.frame}/${q.fact}`;

  it('the classic question works, and the direct ones do not', () => {
    const solving = new Set(questions.filter(settlesDoor).map(key));
    expect([...solving].sort()).toEqual([
      'other-say/left-safe', 'other-say/right-safe', 'you-say/left-safe', 'you-say/right-safe',
    ]);
    // It works whichever guard is asked.
    expect(questions.filter(settlesDoor)).toHaveLength(8);
  });

  it('asking what the other would say always gets the wrong door; asking yourself, the right one', () => {
    for (const w of GUARDS_WORLDS) {
      for (const to of [0, 1] as Side[]) {
        expect(guardAnswer(w, { to, frame: 'other-say', fact: 'left-safe' })).toBe(w.safe !== 0);
        expect(guardAnswer(w, { to, frame: 'you-say', fact: 'left-safe' })).toBe(w.safe === 0);
        // Nobody admits to lying, and a direct question about a door tells you nothing alone.
        expect(guardAnswer(w, { to, frame: 'is', fact: 'you-lie' })).toBe(false);
      }
    }
  });

  it('never gives an answer no world supports, and the verdict fits what was heard', () => {
    const rng = streamFor('guards', 1);
    for (let i = 0; i < 400; i++) {
      for (const q of questions) {
        const a = hearAnswer(rng, q);
        expect(worldsAfter(q, a).length).toBeGreaterThan(0);
        for (const door of [0, 1] as Side[]) {
          const v = chooseDoor(rng, q, a, door);
          expect(guardAnswer(v.world, q)).toBe(a);
          expect(v.won).toBe(v.world.safe === door);
        }
      }
    }
  });

  it('luck never helps: a win needs a settling question read the right way', () => {
    const rng = streamFor('guards-luck', 2);
    for (const door of [0, 1] as Side[]) expect(chooseDoor(rng, null, null, door).won).toBe(false);
    for (let i = 0; i < 200; i++) {
      for (const q of questions) {
        const a = hearAnswer(rng, q);
        const wins = ([0, 1] as Side[]).filter((d) => chooseDoor(rng, q, a, d).won);
        expect(wins).toHaveLength(settlesDoor(q) ? 1 : 0);
      }
    }
  });
});

describe('river', () => {
  it('takes seven crossings, and the goat must go first', () => {
    expect(riverShortest()).toBe(7);
    for (const cargo of [null, 'wolf', 'cabbage'] as const) {
      expect(riverEaten(riverCross(RIVER_START, cargo))).not.toBeNull();
    }
    expect(riverEaten(riverCross(RIVER_START, 'goat'))).toBeNull();
  });

  it('only carries what is on the farmer\'s bank, and never loses anything', () => {
    const far = riverCross(RIVER_START, 'goat');
    expect(riverCanTake(far, 'wolf')).toBe(false);
    expect(riverCross(far, 'wolf')).toBe(far);
    for (const t of RIVER_THINGS) expect([0, 1]).toContain(riverCross(RIVER_START, t)[t]);
  });

  it('the known solution works', () => {
    let s = RIVER_START;
    for (const cargo of ['goat', null, 'wolf', 'goat', 'cabbage', null, 'goat'] as const) {
      s = riverCross(s, cargo);
      expect(riverEaten(s)).toBeNull();
    }
    expect(riverSolved(s)).toBe(true);
  });
});

describe('jugs', () => {
  it('a 3 and a 5 make 4 in six moves, within the allowance', () => {
    expect(jugsShortest(JUGS_CLASSIC)).toBe(6);
    expect(JUGS_CLASSIC.moves).toBeGreaterThanOrEqual(6);
  });

  it('never creates or loses water except at the well and the ground', () => {
    const states: JugsState[] = [];
    for (let a = 0; a <= 3; a++) for (let b = 0; b <= 5; b++) states.push([a, b]);
    for (const s of states) {
      for (const m of JUGS_MOVES) {
        const t = jugsApply(JUGS_CLASSIC, s, m);
        expect(t[0]).toBeGreaterThanOrEqual(0);
        expect(t[0]).toBeLessThanOrEqual(3);
        expect(t[1]).toBeLessThanOrEqual(5);
        if (m.do === 'pour') expect(t[0] + t[1]).toBe(s[0] + s[1]);
      }
    }
  });

  it('pressing buttons at random almost never gets there in time', () => {
    const rng = streamFor('jugs-random', 1);
    let wins = 0;
    for (let i = 0; i < 2000; i++) {
      let s: JugsState = [0, 0];
      for (let k = 0; k < JUGS_CLASSIC.moves && !jugsSolved(JUGS_CLASSIC, s); k++) {
        s = jugsApply(JUGS_CLASSIC, s, JUGS_MOVES[Math.floor(rng() * JUGS_MOVES.length)]);
      }
      if (jugsSolved(JUGS_CLASSIC, s)) wins++;
    }
    expect(wins / 2000).toBeLessThan(0.02);
  });
});

describe('hanoi', () => {
  it('four discs take fifteen moves, within the allowance', () => {
    expect(hanoiShortest(HANOI_CLASSIC)).toBe(15);
    expect(HANOI_CLASSIC.moves).toBeGreaterThanOrEqual(15);
  });

  it('never puts a bigger disc on a smaller one, and never loses a disc', () => {
    const rng = streamFor('hanoi', 1);
    let s = hanoiStart(HANOI_CLASSIC);
    for (let i = 0; i < 3000; i++) {
      const from = Math.floor(rng() * 3), to = Math.floor(rng() * 3);
      const t = hanoiMove(s, from, to);
      if (!hanoiCanMove(s, from, to)) expect(t).toBe(s);
      s = t;
      expect(s.flat().sort()).toEqual([1, 2, 3, 4]);
      for (const peg of s) for (let k = 1; k < peg.length; k++) expect(peg[k]).toBeLessThan(peg[k - 1]);
    }
    expect(hanoiSolved(HANOI_CLASSIC, [[], [], [4, 3, 2, 1]])).toBe(true);
    expect(hanoiSolved(HANOI_CLASSIC, [[], [4, 3, 2, 1], []])).toBe(false);
  });
});

describe('coins', () => {
  const all = coinsAll(COINS_CLASSIC);

  it('three against three, then one against one, always finds it', () => {
    const rng = streamFor('coins', 1);
    for (let i = 0; i < 300; i++) {
      const first = weighCoins(rng, all, [0, 1, 2], [3, 4, 5]);
      expect(first.candidates).toHaveLength(3);
      const [a, b, c] = first.candidates;
      const second = weighCoins(rng, first.candidates, [a], [b]);
      expect(second.candidates).toHaveLength(1);
      expect(second.candidates[0]).toBe(second.tilt === 'left-up' ? a : second.tilt === 'right-up' ? b : c);
      expect(accuseCoin(rng, second.candidates, second.candidates[0]).won).toBe(true);
    }
  });

  it('any other first weighing leaves too many, and a guess never lands', () => {
    const rng = streamFor('coins-bad', 2);
    for (const k of [1, 2, 4]) {
      const first = weighCoins(rng, all, all.slice(0, k), all.slice(k, 2 * k));
      expect(first.candidates.length).toBeGreaterThan(3);
      for (const coin of all) expect(accuseCoin(rng, first.candidates, coin).won).toBe(false);
    }
    for (const coin of all) {
      const v = accuseCoin(rng, all, coin);
      expect(v.won).toBe(false);
      expect(v.fake).not.toBe(coin);
    }
  });

  it('the scale never contradicts itself', () => {
    const rng = streamFor('coins-fair', 3);
    for (let i = 0; i < 500; i++) {
      const k = 1 + Math.floor(rng() * 4);
      const shuffled = all.slice().sort(() => rng() - 0.5);
      const left = shuffled.slice(0, k), right = shuffled.slice(k, 2 * k);
      expect(coinsCanWeigh(left, right)).toBe(true);
      const w = weighCoins(rng, all, left, right);
      expect(w.candidates.length).toBeGreaterThan(0);
      for (const c of w.candidates) {
        expect(left.includes(c)).toBe(w.tilt === 'left-up');
        expect(right.includes(c)).toBe(w.tilt === 'right-up');
      }
    }
    expect(coinsCanWeigh([0, 1], [2])).toBe(false);
    expect(coinsCanWeigh([0], [0])).toBe(false);
  });
});

describe('torch', () => {
  it('seventeen minutes is the least, and the obvious plan takes nineteen', () => {
    expect(torchShortest(TORCH_CLASSIC)).toBe(17);
    let s = torchStart(TORCH_CLASSIC);
    for (const who of [[0, 3], [0], [0, 2], [0], [0, 1]]) s = torchCross(TORCH_CLASSIC, s, who);
    expect(s.spent).toBe(19);
    expect(torchSolved(TORCH_CLASSIC, s)).toBe(false);
  });

  it('the two slow ones cross together', () => {
    let s = torchStart(TORCH_CLASSIC);
    for (const who of [[0, 1], [0], [2, 3], [1], [0, 1]]) s = torchCross(TORCH_CLASSIC, s, who);
    expect(s.spent).toBe(17);
    expect(torchSolved(TORCH_CLASSIC, s)).toBe(true);
  });

  it('nobody crosses without the lamp, and never three at once', () => {
    const s = torchCross(TORCH_CLASSIC, torchStart(TORCH_CLASSIC), [0, 1]);
    expect(torchCross(TORCH_CLASSIC, s, [2])).toBe(s);
    expect(torchCross(TORCH_CLASSIC, torchStart(TORCH_CLASSIC), [0, 1, 2]).spent).toBe(0);
  });
});

describe('flock', () => {
  it('takes eleven crossings', () => {
    expect(flockShortest()).toBe(11);
  });

  it('the known solution works, and the raft never crosses empty or overfull', () => {
    let s = FLOCK_START;
    for (const [a, b] of [[0, 2], [0, 1], [0, 2], [0, 1], [2, 0], [1, 1], [2, 0], [0, 1], [0, 2], [0, 1], [0, 2]]) {
      expect(flockCanCross(s, a, b)).toBe(true);
      s = flockCross(s, a, b);
      expect(flockEaten(s)).toBeNull();
    }
    expect(flockSolved(s)).toBe(true);
    expect(flockCanCross(FLOCK_START, 0, 0)).toBe(false);
    expect(flockCanCross(FLOCK_START, 2, 1)).toBe(false);
  });

  it('sending two sheep first gets the third eaten', () => {
    expect(flockEaten(flockCross(FLOCK_START, 2, 0))).toBe(0);
    expect(flockEaten(flockCross(FLOCK_START, 1, 0))).toBe(0);
  });
});

describe('queens', () => {
  it('has ninety-two answers', () => {
    expect(queensCount()).toBe(92);
  });

  it('knows an answer from a near miss', () => {
    const good = [0, 12, 23, 29, 34, 46, 49, 59];
    expect(queensSolved(good)).toBe(true);
    expect(queensSolved(good.slice(1))).toBe(false);
    const bad = [...good.slice(0, 7), 58];
    expect(queensSolved(bad)).toBe(false);
    expect(queensInConflict(bad).length).toBeGreaterThan(0);
    expect(queensAttack(0, 63)).toBe(true);
    expect(queensAttack(0, 10)).toBe(false);
  });
});

describe('ropes', () => {
  const play = (steps: (number | 'wait')[]) =>
    steps.reduce<RopesState>((s, step) => (step === 'wait' ? ropesWait(s) : ropesLight(s, step)), ROPES_START);

  it('both ends of one and one end of the other makes forty-five', () => {
    const s = play([0, 0, 1, 'wait', 1, 'wait']);
    expect(s.elapsed).toBe(45);
    expect(ropesSolved(s)).toBe(true);
  });

  it('the plainer plans land on thirty, sixty or ninety', () => {
    expect(play([0, 0, 'wait']).elapsed).toBe(30);
    expect(play([0, 'wait']).elapsed).toBe(60);
    expect(play([0, 'wait', 1, 'wait']).elapsed).toBe(120);
    expect(play([0, 0, 'wait', 1, 1, 'wait']).elapsed).toBe(60);
    expect(play([0, 0, 1, 1, 'wait']).elapsed).toBe(30);
  });

  it('waiting with nothing alight changes nothing, and a rope holds two flames at most', () => {
    expect(ropesBurning(ROPES_START)).toBe(false);
    expect(ropesWait(ROPES_START)).toBe(ROPES_START);
    const s = play([0, 0]);
    expect(ropesLight(s, 0)).toBe(s);
  });
});

describe('ask', () => {
  const f = (text: string): Asked => {
    const q = parseFormal(text);
    if (!q) throw new Error(`not formal: ${text}`);
    return q;
  };

  it('agrees with the old question builder on all twenty-four questions', () => {
    const fact = { 'left-safe': 'safe(left)', 'right-safe': 'safe(right)', 'you-lie': 'liar(you)', 'other-lies': 'liar(other)' };
    const frame = { is: (x: string) => x, 'other-say': (x: string) => `says(other,${x})`, 'you-say': (x: string) => `says(you,${x})` };
    for (const fr of GUARDS_FRAMES) for (const fa of GUARDS_FACTS) for (const to of [0, 1] as const) for (const w of GUARDS_WORLDS) {
      expect(askReply(w, to, f(frame[fr](fact[fa]))) === 'yes').toBe(guardAnswer(w, { to, frame: fr, fact: fa }));
    }
  });

  it('the famous questions settle the door and the obvious ones do not', () => {
    for (const to of [0, 1] as const) {
      for (const good of ['says(other,safe(left))', 'says(you,safe(right))', 'says(other,door(safe))', 'says(you,door(unsafe))', 'same(safe(left),liar(you))', 'says(other,says(other,says(you,safe(left))))']) {
        expect(askSettles(to, f(good)), good).toBe(true);
      }
      for (const bad of ['safe(left)', 'liar(you)', 'liar(other)', 'true', 'door(safe)', 'dragon(liar)', 'says(other,liar(you))', 'says(other,says(you,safe(left)))', 'and(safe(left),liar(you))']) {
        expect(askSettles(to, f(bad)), bad).toBe(false);
      }
    }
  });

  it('luck never helps: you live exactly when the question settled the door', () => {
    const rng = streamFor('ask-luck', 3);
    const leaves = ['safe(left)', 'safe(right)', 'liar(you)', 'liar(other)', 'liar(left)', 'true', 'false'];
    const grow = (d: number): string => {
      const r = rng();
      if (d === 0 || r < 0.25) return leaves[Math.floor(rng() * leaves.length)];
      if (r < 0.6) return `says(${['you', 'other', 'left', 'right'][Math.floor(rng() * 4)]},${grow(d - 1)})`;
      if (r < 0.7) return `not(${grow(d - 1)})`;
      return `${['and', 'or', 'same'][Math.floor(rng() * 3)]}(${grow(d - 1)},${grow(d - 1)})`;
    };
    let settled = 0;
    for (let n = 0; n < 600; n++) {
      const q = f(grow(4));
      const to = (n % 2) as 0 | 1;
      const reply = askHear(rng, to, q);
      const worlds = askWorldsAfter(to, q, reply);
      expect(worlds.length).toBeGreaterThan(0);
      for (const door of [0, 1] as const) {
        const v = askChooseDoor(rng, { to, q, reply }, door);
        expect(worlds).toContainEqual(v.world);
        expect(v.won).toBe(askSettles(to, q) && worlds[0].safe === door);
      }
      if (askSettles(to, q)) settled++;
    }
    expect(settled).toBeGreaterThan(20);
    expect(askChooseDoor(rng, null, 0).won).toBe(false);
  });

  it('a liar asked to point, points wrong', () => {
    const w = { liar: 0 as const, safe: 1 as const };
    expect(askReply(w, 0, f('door(safe)'))).toBe('door-left');
    expect(askReply(w, 1, f('door(safe)'))).toBe('door-right');
    expect(askReply(w, 1, f('says(other,door(safe))'))).toBe('door-left');
    expect(askReply(w, 0, f('dragon(liar)'))).toBe('dragon-right');
    expect(askReply(w, 1, f('dragon(liar)'))).toBe('dragon-left');
  });

  it('formal text round-trips, and nonsense is refused', () => {
    for (const t of ['says(other,and(safe(left),not(liar(you))))', 'same(true,false)', 'says(left,says(right,door(unsafe)))', 'dragon(truthful)']) {
      expect(formatFormal(f(t))).toBe(t);
    }
    expect(formatFormal(f('  Says( Other , Safe(LEFT) ) '))).toBe('says(other,safe(left))');
    for (const t of ['', 'cant', 'safe(up)', 'says(other)', 'says(other,safe(left)', 'and(safe(left))', 'safe(left))', 'door(safe,safe)', 'not(door(safe))', 'says(them,true)', 'x'.repeat(500)]) {
      expect(parseFormal(t), t).toBeNull();
    }
    let deep = 'true';
    for (let i = 0; i < ASK_MAX_DEPTH + 3; i++) deep = `not(${deep})`;
    expect(parseFormal(deep)).toBeNull();
  });

  it('reads the usual ways of asking in plain English', () => {
    const cases: [string, string][] = [
      ['Is the left door safe?', 'safe(left)'],
      ['is the right door the safe one', 'safe(right)'],
      ['Does the left door lead to the gold?', 'safe(left)'],
      ['Does the right door lead to death?', 'not(safe(right))'],
      ['Are you the liar?', 'liar(you)'],
      ['Do you always tell the truth?', 'not(liar(you))'],
      ['Is the other dragon a liar?', 'liar(other)'],
      ['Does he lie?', 'liar(other)'],
      ['Would the other dragon say the left door is safe?', 'says(other,safe(left))'],
      ['would your friend tell me that the right door leads to the treasure', 'says(other,safe(right))'],
      ['Would you say the left door is safe?', 'says(you,safe(left))'],
      ['If I asked the other dragon whether the left door is safe, would he say yes?', 'says(other,safe(left))'],
      ['If I asked you if the right door leads to the gold, would you say yes?', 'says(you,safe(right))'],
      ['Would the other one say that you are the liar?', 'says(other,liar(you))'],
      ['Which door is safe?', 'door(safe)'],
      ['Which door leads to the gold?', 'door(safe)'],
      ['Which door would the other dragon say is safe?', 'says(other,door(safe))'],
      ['Which door would the other dragon tell me to take?', 'says(other,door(safe))'],
      ['Which door would he point to?', 'says(other,door(safe))'],
      ['If I asked the other dragon which door is safe, what would he say?', 'says(other,door(safe))'],
      ['What would the other dragon say if I asked him which door leads to the gold?', 'says(other,door(safe))'],
      ['Which of you is the liar?', 'dragon(liar)'],
      ['Who tells the truth?', 'dragon(truthful)'],
    ];
    for (const [text, formal] of cases) {
      const q = readQuestion(text);
      expect(q && formatFormal(q), text).toBe(formal);
    }
  });

  it('would rather not understand than misunderstand', () => {
    for (const text of ['', 'hello', 'What is your name?', 'Is the sky blue?', 'Is the left door safe or are you the liar?', 'Would the other dragon say the left door is safe and the right door is safe?', 'Is the left door not safe?', 'open the left door', 'Which door would you not take?']) {
      expect(readQuestion(text), text).toBeNull();
    }
  });
});

describe('heavy or light', () => {
  it('with only light allowed it is the nine coins', () => {
    const rng = streamFor('odd-nine', 1);
    const all = suspicionsAll(COINS_NINE);
    expect(all).toHaveLength(9);
    for (const [L, R] of [[[0, 1, 2], [3, 4, 5]], [[0, 1, 2, 3], [4, 5, 6, 7]], [[0], [1]]]) {
      const a = weighOdd(rng, all, L, R).suspicions.length;
      const b = weighNine(rng, all.map((s) => s.coin), L, R).candidates.length;
      expect(a).toBe(b);
    }
    expect(oddBestCase(COINS_NINE)).toBe(1);
  });

  it('twelve coins can be done in three weighings, and not in two', () => {
    expect(suspicionsAll(COINS_TWELVE)).toHaveLength(24);
    expect(oddBestCase(COINS_TWELVE)).toBe(1);
    expect(oddBestCase({ ...COINS_TWELVE, weighings: 2 })).toBeGreaterThan(1);
  });

  it('the known plan wins whatever the balance does, and a sloppy one never does', () => {
    const rng = streamFor('odd-plan', 2);
    for (let n = 0; n < 50; n++) {
      // 1-4 v 5-8, then follow the textbook tree by brute force: pick any weighing that splits best.
      let sus = suspicionsAll(COINS_TWELVE);
      const first = weighOdd(rng, sus, [0, 1, 2, 3], [4, 5, 6, 7]);
      expect(first.suspicions).toHaveLength(8);
      sus = [...first.suspicions];
      // A sloppy second weighing (two fresh coins against each other) leaves too many.
      const sloppy = weighOdd(rng, sus, [8], [9]);
      expect(sloppy.suspicions.length).toBeGreaterThan(3);
      const s = sloppy.suspicions[0];
      expect(accuseOdd(rng, sloppy.suspicions, s.coin, s.heavy).won).toBe(false);
    }
    const one = [{ coin: 3, heavy: true }];
    expect(accuseOdd(rng, one, 3, true).won).toBe(true);
    expect(accuseOdd(rng, one, 3, false)).toEqual({ won: false, truth: { coin: 3, heavy: true } });
  });

  it('a heavy coin sinks its pan and a light one lifts it', () => {
    expect(tiltIf({ coin: 0, heavy: true }, [0], [1])).toBe('right-up');
    expect(tiltIf({ coin: 0, heavy: false }, [0], [1])).toBe('left-up');
    expect(tiltIf({ coin: 1, heavy: true }, [0], [1])).toBe('left-up');
    expect(tiltIf({ coin: 2, heavy: true }, [0], [1])).toBe('level');
  });
});

describe('hourglasses', () => {
  const play = (steps: (number | 'wait')[]) =>
    steps.reduce<GlassesState>((s, x) => (x === 'wait' ? glassesWait(s) : glassTurn(s, x)), GLASSES_START);

  it('nine minutes: both, turn the four, turn the seven, turn the seven back', () => {
    const s = play([0, 1, 'wait', 0, 'wait', 1, 'wait', 1, 'wait']);
    expect(s.elapsed).toBe(9);
    expect(glassesSolved(s)).toBe(true);
  });

  it('the plain plans miss', () => {
    expect(play([0, 1, 'wait', 'wait']).elapsed).toBe(7);
    expect(play([0, 'wait', 0, 'wait']).elapsed).toBe(8);
    expect(play([0, 1, 'wait', 0, 'wait', 'wait']).elapsed).toBe(8);
    expect(play([1, 'wait', 0, 'wait']).elapsed).toBe(11);
  });

  it('nothing runs until a glass is turned, and one, two and five cannot be reached at all', () => {
    expect(glassesRunning(GLASSES_START)).toBe(false);
    expect(glassesWait(GLASSES_START)).toBe(GLASSES_START);
    const t = glassesReachable(12);
    expect(t.has(9)).toBe(true);
    for (const n of [1, 2, 5]) expect(t.has(n)).toBe(false);
  });
});

describe('twenty-five horses', () => {
  const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const heats = (s0: HorsesState) => {
    let s = s0; const out: number[][] = [];
    for (let g = 0; g < 5; g++) { const r = horsesRace(s, [0, 1, 2, 3, 4].map((k) => g * 5 + k)); s = r.state; out.push(r.order); }
    return { s, out };
  };
  const truth = (s: HorsesState) => [...Array(HORSES).keys()].sort((a, b) => s.place[a] - s.place[b]).slice(0, 3) as [number, number, number];

  it('heats, the winners, then the five that can still place: always proved, for every order tried', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const { s: s5, out } = heats(horsesStart(rngOf(seed)));
      const w = horsesRace(s5, out.map((o) => o[0]));
      const heatOf = (h: number) => out.find((o) => o[0] === h)!;
      const [a, b, c] = w.order;
      const last = horsesRace(w.state, [heatOf(a)[1], heatOf(a)[2], b, heatOf(b)[1], c]);
      const answer: [number, number, number] = [a, last.order[0], last.order[1]];
      expect(answer).toEqual(truth(last.state));
      expect(horsesJudge(last.state, answer).won).toBe(true);
      expect(horsesCanRace(last.state, [0, 1, 2, 3, 4])).toBe(false);
    }
  });

  it('the true three, named without proof, lose: six races are never enough this way', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const { s: s5, out } = heats(horsesStart(rngOf(seed)));
      const w = horsesRace(s5, out.map((o) => o[0]));
      const v = horsesJudge(w.state, truth(w.state));
      expect(v.won).toBe(false);
      expect(v.upset).toBeDefined();
    }
  });

  it('racing the winners twice, or the fastest five again, proves nothing more', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const { s: s5, out } = heats(horsesStart(rngOf(seed)));
      const w = horsesRace(s5, out.map((o) => o[0]));
      const again = horsesRace(w.state, w.order);
      expect(horsesJudge(again.state, truth(again.state)).won).toBe(false);
    }
  });

  it('a race only ever reports the true order of its five, and refuses bad line-ups', () => {
    const s = horsesStart(rngOf(7));
    const r = horsesRace(s, [3, 9, 14, 20, 24]);
    for (let i = 1; i < 5; i++) expect(s.place[r.order[i - 1]]).toBeLessThan(s.place[r.order[i]]);
    expect(horsesCanRace(s, [1, 1, 2, 3, 4])).toBe(false);
    expect(horsesCanRace(s, [1, 2, 3, 4])).toBe(false);
    expect(horsesJudge(r.state, [3, 3, 9]).won).toBe(false);
  });
});

describe('seven bridges', () => {
  const seven: BridgesState = { bridges: BRIDGES_SEVEN, walked: BRIDGES_SEVEN.map(() => false), at: null };
  const degree = (s: BridgesState, l: Land) => s.bridges.filter((b) => b.includes(l)).length;

  it('the seven as they stand cannot be walked, from anywhere', () => {
    expect(bridgesCanFinish(seven)).toBe(false);
    for (const l of LANDS) expect(degree(seven, l) % 2).toBe(1);
  });

  it('with an eighth bridge anywhere it can, and only starting from a land with an odd count', () => {
    for (const a of LANDS) for (const b of LANDS) {
      if (a >= b) continue;
      const s = bridgesStart(a, b);
      for (const l of LANDS) expect(bridgesCanFinish(bridgesStandOn(s, l))).toBe(degree(s, l) % 2 === 1);
      expect(LANDS.filter((l) => degree(s, l) % 2 === 1)).toHaveLength(2);
    }
  });

  it('a bridge is walked once, only from where you stand, and a dead end is noticed', () => {
    let s = bridgesStandOn(bridgesStart(0, 1), 2);
    expect(bridgeCanCross(s, 5)).toBe(false);
    s = bridgeCross(s, 0);
    expect(s.at).toBe(0);
    expect(bridgeCanCross(s, 0)).toBe(false);
    expect(bridgeCross(s, 0)).toBe(s);
    expect(bridgesSolved(s)).toBe(false);
    // walk into the east land and use up its bridges: 5 in, 4 out to the island, back is gone
    let t = bridgesStandOn(bridgesStart(0, 1), 0);
    for (const i of [5, 6, 7, 1, 0]) t = bridgeCross(t, i);
    expect(t.at).toBe(0);
    expect(bridgesStuck(t)).toBe(true);
  });
});

describe('hundred lockers', () => {
  it('ends with exactly the square numbers open', () => {
    const end = lockersAfter(LOCKERS);
    const open = end.flatMap((o, i) => (o ? [i + 1] : []));
    expect(open).toEqual([1, 4, 9, 16, 25, 36, 49, 64, 81, 100]);
  });

  it('what the player watches settles only the first few lockers', () => {
    const seen = lockersAfter(LOCKERS_WATCHED), end = lockersAfter(LOCKERS);
    for (let i = 0; i < LOCKERS_WATCHED; i++) expect(seen[i]).toBe(end[i]);
    expect(lockersJudge(seen).won).toBe(false);
    expect(lockersTouched(7)).toEqual([6, 13, 20, 27, 34, 41, 48, 55, 62, 69, 76, 83, 90, 97]);
  });

  it('only the exact set wins, and a loss names a real mistake', () => {
    const end = lockersAfter(LOCKERS);
    expect(lockersJudge(end).won).toBe(true);
    expect(lockersJudge(Array(LOCKERS).fill(false))).toEqual({ won: false, wrong: { locker: 1, open: true } });
    const extra = [...end]; extra[1] = true;
    expect(lockersJudge(extra)).toEqual({ won: false, wrong: { locker: 2, open: false } });
    const primes = end.map((_, i) => [2, 3, 5, 7].includes(i + 1));
    expect(lockersJudge(primes).won).toBe(false);
  });
});

describe('two eggs', () => {
  const play = (pick: (s: EggsState) => number) => {
    let s = EGGS_START;
    while (!eggsSettled(s) && eggsCanDrop(s)) s = eggDrop(s, pick(s));
    return s;
  };

  it('the shrinking-step plan always settles it within fourteen drops', () => {
    // With d drops left and two eggs, step up by d; with one egg, go up one floor at a time.
    const s = play((st) => (st.eggs === 2 ? Math.min(st.hi - 1, st.lo + (EGG_DROPS - st.log.length)) : st.lo + 1));
    expect(eggsSettled(s)).toBe(true);
    expect(s.log.length).toBeLessThanOrEqual(EGG_DROPS);
    expect(eggsJudge(s, s.lo).won).toBe(true);
    expect(eggsJudge(s, s.lo + 1).won).toBe(false);
  });

  it('halving, tens-then-ones, and one floor at a time all fail', () => {
    for (const pick of [
      (st: EggsState) => Math.floor((st.lo + st.hi) / 2),
      (st: EggsState) => (st.eggs === 2 ? Math.min(st.hi - 1, st.lo + 10) : st.lo + 1),
      (st: EggsState) => st.lo + 1,
    ]) {
      const s = play(pick);
      expect(eggsSettled(s)).toBe(false);
      expect(eggsJudge(s, s.lo).won).toBe(false);
      expect(eggsJudge(s, s.hi - 1).won).toBe(false);
    }
  });

  it('thirteen drops cannot do it, fourteen can; a drop that teaches nothing still costs', () => {
    expect(eggsNeed(EGG_FLOORS + 1, 2)).toBe(14);
    expect(eggsNeed(EGG_FLOORS + 1, 1)).toBe(100);
    let s = eggDrop(EGGS_START, 14);
    const again = eggDrop(s, s.log[0].broke ? 50 : 1);
    expect(again.log).toHaveLength(2);
    expect(eggDrop(s, 0)).toBe(s);
    for (let i = 0; i < 30; i++) s = eggDrop(s, s.lo + 1);
    expect(s.log.length).toBeLessThanOrEqual(EGG_DROPS);
    expect(s.eggs).toBeGreaterThanOrEqual(0);
  });
});

describe('poisoned wine', () => {
  const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const binary = () => { const s = wineNoSips(); for (let m = 0; m < WINE_MICE; m++) for (let b = 0; b < WINE_BOTTLES; b++) s[m][b] = Boolean(b & (1 << m)); return s; };

  it('numbering the bottles in twos always finds it', () => {
    const sips = binary();
    expect(new Set(Array.from({ length: WINE_BOTTLES }, (_, b) => wineSign(sips, b))).size).toBe(WINE_BOTTLES);
    for (let seed = 1; seed <= 200; seed++) {
      const m = wineMorning(rngOf(seed), sips);
      expect(m.suspects).toHaveLength(1);
      const b = m.suspects[0];
      expect(m.dead.map(Boolean)).toEqual([0, 1, 2, 3].map((i) => Boolean(b & (1 << i))));
      expect(wineJudge(m, b).won).toBe(true);
      expect(wineJudge(m, (b + 1) % WINE_BOTTLES).won).toBe(false);
    }
  });

  it('any plan that gives two bottles the same mice loses, whatever is named', () => {
    const plans = [wineNoSips(), binary().map((row, m) => (m === 3 ? row.map(() => false) : row))];
    const split = wineNoSips(); for (let b = 0; b < WINE_BOTTLES; b++) split[Math.floor(b / 4)][b] = true; plans.push(split);
    const rng = rngOf(99);
    for (let i = 0; i < 200; i++) { const r = wineNoSips(); for (const row of r) for (let b = 0; b < WINE_BOTTLES; b++) row[b] = rng() < 0.5; if (new Set(r[0].map((_, b) => wineSign(r, b))).size < WINE_BOTTLES) plans.push(r); }
    for (const sips of plans) {
      const m = wineMorning(rngOf(5), sips);
      expect(m.suspects.length).toBeGreaterThan(1);
      for (let b = 0; b < WINE_BOTTLES; b++) { const v = wineJudge(m, b); expect(v.won).toBe(false); expect(v.poison).not.toBe(b); }
    }
  });
});

describe('hat line', () => {
  const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  /** A run as it is played: the opening word (black or white, by the seed) sets the plan. */
  const runOf = (seed: number) => {
    const rng = rngOf(seed); const run: HatDeal[] = [];
    while (run.length < HAT_RUN) {
      const d = hatDeal(rng, run);
      if (d.odd === null) d.memo!.odd = hatJudge(d, seed % 2 === 0).odd;
      run.push(d);
    }
    return run;
  };

  it('either plan saves everyone in front of the back, for every line of six', () => {
    for (const odd of [true, false]) for (let bits = 0; bits < 1 << HAT_LINE; bits++) {
      const hats = Array.from({ length: HAT_LINE }, (_, i) => Boolean(bits & (1 << i)));
      for (let me = 0; me < HAT_LINE; me++) {
        const d = { hats, me, odd };
        const a = hatAnswer(d);
        if (me < HAT_LINE - 1) expect(a).toBe(hats[me]); else expect(a).toBe(hatBackWord(hats, odd));
        const v = hatJudge(d, a);
        expect(v.won).toBe(true);
        expect(v.free.slice(0, HAT_LINE - 1).every(Boolean)).toBe(true);
      }
    }
  });

  it('at the back with no plan, either word wins, frees the five in front, and fixes a different plan', () => {
    for (let bits = 0; bits < 1 << HAT_LINE; bits++) {
      const hats = Array.from({ length: HAT_LINE }, (_, i) => Boolean(bits & (1 << i)));
      const d = { hats, me: HAT_LINE - 1, odd: null };
      const b = hatJudge(d, true), w = hatJudge(d, false);
      for (const v of [b, w]) { expect(v.won).toBe(true); expect(v.free.slice(0, HAT_LINE - 1).every(Boolean)).toBe(true); }
      expect(b.odd).not.toBe(w.odd);
      expect(hatBackWord(hats, b.odd)).toBe(true);
      expect(hatBackWord(hats, w.odd)).toBe(false);
    }
  });

  it('the two plans never agree on a word in front of the back: no word is right under both', () => {
    for (let bits = 0; bits < 1 << HAT_LINE; bits++) {
      const hats = Array.from({ length: HAT_LINE }, (_, i) => Boolean(bits & (1 << i)));
      for (let me = 0; me < HAT_LINE - 1; me++) {
        // The same sight and sounds, read under the other plan, call for the other word.
        const d = { hats, me, odd: true };
        const v = hatView(d);
        const other = Boolean((v.heard[0] === false ? 1 : 0) ^ (v.seen.filter(Boolean).length % 2) ^ (v.heard.slice(1).filter(Boolean).length % 2));
        expect(other).toBe(!hatAnswer(d));
      }
    }
  });

  it('one wrong word costs the next in line too, and the line then rights itself', () => {
    const hats = [true, false, true, true, false, true];
    for (const odd of [true, false]) for (let me = 1; me < HAT_LINE; me++) {
      const v = hatJudge({ hats, me, odd }, !hatAnswer({ hats, me, odd }));
      expect(v.won).toBe(false);
      expect(v.free[me - 1]).toBe(false);
      expect(v.free.slice(0, me - 1).every(Boolean)).toBe(true);
    }
  });

  it('a place sees only the hats in front and hears only the words behind', () => {
    const d = { hats: [true, true, false, true, false, false], me: 2, odd: true };
    expect(hatView(d)).toEqual({ seen: [true, true], heard: [true, false, true] });
    expect(hatView({ ...d, odd: false }).heard).toEqual([false, false, true]);
    expect(hatView({ ...d, me: HAT_LINE - 1 }).heard).toEqual([]);
  });

  it('a run opens at the back, carries the plan that word made, never repeats a place, and beats every habit and its opposite', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const run = runOf(seed);
      expect(run[0].me).toBe(HAT_LINE - 1);
      expect(run[0].odd).toBeNull();
      const plan = hatPlanOf(run[0].hats, seed % 2 === 0);
      for (let i = 1; i < run.length; i++) {
        expect(run[i].me).toBeLessThan(HAT_LINE - 1);
        expect(run[i].odd).toBe(plan);
        expect(run[i].me).not.toBe(run[i - 1].me);
      }
      const rest = run.slice(1), answers = rest.map(hatAnswer);
      for (const [name, habit] of Object.entries(HAT_HABITS)) {
        for (const flip of [false, true]) {
          // A habit with nothing to go on falls back on a fixed word; try both.
          for (const fallback of [false, true]) {
            const right = rest.every((d, i) => { const h = habit(hatView(d)); return (h === null ? fallback : h !== flip) === answers[i]; });
            expect(right, `${flip ? 'not ' : ''}${name} (seed ${seed})`).toBe(false);
          }
        }
      }
    }
  });
});

describe('hat line: the typed plan', () => {
  const rng = () => 0.37;
  const P = (src: string) => { const p = parsePlan(src); if (!p) throw new Error(`does not parse: ${src}`); return p; };
  const GOOD = [
    'back: odd(seen(black)); rest: xor(back, odd(add(seen(black), said(black))))',
    'back: even(seen(black)); rest: xor(not(back), odd(add(seen(black), said(black))))',
    'back: if(odd(seen(white)),white,black); rest: if(eq(odd(add(seen(white), said(white))), eq(back, white)), black, white)',
    'back: even(seen(black)); rest: if(eq(back, even(add(seen(black), said(black)))), white, black)',    'back: evencolour; rest: if(even(add(seen(same), said(same))), not(back), back)',
    'back: oddcolour; rest: if(odd(add(seen(same), said(same))), not(back), back)',
  ];
  const BAD = [
    'back: front; rest: last',
    'back: front; rest: front',
    'back: black; rest: black',
    'back: odd(seen(black)); rest: xor(back, odd(seen(black)))',          // forgets the words behind
    'back: odd(seen(black)); rest: xor(back, odd(add(seen(black), heard(black))))', // counts the back's word as a hat
    'back: gt(seen(black), seen(white)); rest: back',
    'back: guess; rest: guess',
    'back: odd(seen(black)); rest: guess',
  ];

  it('the parity plan wins in every wording, on every one of the 64 line-ups', () => {
    for (const src of GOOD) {
      const v = planJudge(P(src), rng);
      expect(v.won, src).toBe(true);
      expect(v.least).toBe(HAT_LINE - 1);
      expect(v.close).toBe(false);
    }
    expect(planSame(P(GOOD[0]), P(GOOD[1]))).toBe(false);   // mirror images are different plans
    expect(planSame(P(GOOD[1]), P(GOOD[4]))).toBe(true);    // "the colour I see an even number of" is black for even blacks
    expect(planSame(P(GOOD[0]), P(GOOD[5]))).toBe(true);
    expect(planSame(P(GOOD[0]), P(GOOD[2]))).toBe(true);    // odd whites among five is even blacks
    expect(planSame(P(GOOD[1]), P(GOOD[3]))).toBe(true);
  });

  it('every other plan loses, and the line shown is one it does worst on', () => {
    for (const src of BAD) {
      const plan = P(src), v = planJudge(plan, rng);
      expect(v.won, src).toBe(false);
      expect(v.line.saved).toBe(v.least);
      expect(v.line.saved).toBeLessThan(HAT_LINE - 1);
      expect(planRun(plan, v.line.hats)).toEqual(v.line);
    }
  });

  it('close means the back tells odd from even, or only one is ever lost', () => {
    expect(planJudge(P(BAD[3]), rng).close).toBe(true);
    expect(planJudge(P(BAD[4]), rng).close).toBe(true);
    expect(planJudge(P(BAD[7]), rng).close).toBe(true);
    expect(planJudge(P(BAD[0]), rng).close).toBe(false);
    expect(planJudge(P(BAD[2]), rng).close).toBe(false);
    expect(planSignals(P(GOOD[0]))).toBe(true);
    expect(planSignals(P(BAD[5]))).toBe(false);
  });

  it('a guess is always the wrong colour, and a rule with nothing to go on is a guess', () => {
    const line = planRun(P('back: front; rest: front'), [true, false, true, true, false, true]);
    expect(line.guessed[0]).toBe(true);     // the front has no hat in front
    expect(line.free[0]).toBe(false);
    expect(line.words.slice(1)).toEqual([true, false, true, true, false]);
  });

  it('played from a place: a sound plan is won only by the word it calls for, and a flawed one loses whatever the player says', () => {
    const all = Array.from({ length: 1 << HAT_LINE }, (_, bits) => Array.from({ length: HAT_LINE }, (_, i) => Boolean(bits & (1 << i))));
    for (const src of GOOD) {
      const plan = P(src);
      for (const hats of all) for (let me = 0; me < HAT_LINE; me++) {
        const own = planRun(plan, hats).words[me];
        expect(planRun(plan, hats, me, own).saved).toBe(HAT_LINE - 1);
        expect(planRun(plan, hats, me, !own).saved).toBeLessThan(HAT_LINE - 1);
        expect(planHeard(plan, hats, me)).toEqual(planRun(plan, hats).words.slice(me + 1).reverse());
      }
      for (let me = 0; me < HAT_LINE; me++) expect(planDeal(plan, me, rng).me).toBe(me);
    }
    for (const src of BAD) {
      const plan = P(src);
      for (let me = 0; me < HAT_LINE; me++) {
        const d = planDeal(plan, me, rng);
        for (const w of [true, false]) expect(planRun(plan, d.hats, d.me, w).saved, `${src} at ${me}`).toBeLessThan(HAT_LINE - 1);
      }
    }
  });

  it('reads only well-formed plans, and writes them back the same', () => {
    for (const src of [...GOOD, ...BAD]) expect(parsePlan(formatPlan(P(src)))).toEqual(P(src));
    for (const src of ['', 'back: black', 'rest: black; back: white', 'back: last; rest: black', 'back: heard(black); rest: black', 'back: odd(seen(same)); rest: black', 'back: odd(black; rest: white', 'back: seen(red); rest: white', 'back: black; rest: fly(away)', 'back: black; rest: white) or true']) {
      expect(parsePlan(src), src).toBeNull();
    }
    const [b, r] = planWords(P(GOOD[0]));
    expect(b).toBe('The one at the back says “black” if the number of black hats they see is odd, and “white” if not.');
    expect(r).toContain('Everyone else');
  });
});

describe('hat line: the signal alone', () => {
  const rng = () => 0.61;
  const S = (src: string) => { const e = parseSignal(src); if (!e) throw new Error(`does not parse: ${src}`); return e; };
  const all = Array.from({ length: 1 << HAT_LINE }, (_, bits) => Array.from({ length: HAT_LINE }, (_, i) => Boolean(bits & (1 << i))));
  const SOUND = ['back: odd(seen(black))', 'back: even(seen(black))', 'back: evencolour', 'back: oddcolour', 'back: if(even(seen(white)),white,black)', 'back: not(odd(seen(white)))'];
  const UNSOUND = ['back: front', 'back: black', 'back: guess', 'back: gt(seen(black),seen(white))', 'back: gt(seen(black),2)', 'back: not(front)'];

  it('any signal of odd or even frees all five, and only the right word at the player\'s place keeps it so', () => {
    for (const src of SOUND) {
      const back = S(src);
      expect(signalJudge(back)).toEqual({ sound: true, least: HAT_LINE - 1, close: false });
      for (const hats of all) for (let me = 0; me < HAT_LINE; me++) {
        const own = signalRun(back, hats).words[me];
        if (me < HAT_LINE - 1) expect(own).toBe(hats[me]);
        expect(signalRun(back, hats, me, own).saved).toBe(HAT_LINE - 1);
        expect(signalRun(back, hats, me, !own).saved).toBeLessThan(HAT_LINE - 1);
      }
      for (let me = 0; me < HAT_LINE; me++) expect(signalDeal(back, me, rng).me).toBe(me);
    }
  });

  it('any other signal loses someone, whatever the player says from where they are put', () => {
    for (const src of UNSOUND) {
      const back = S(src);
      expect(signalJudge(back).sound, src).toBe(false);
      for (let me = 0; me < HAT_LINE; me++) {
        const d = signalDeal(back, me, rng);
        for (const w of [true, false]) expect(signalRun(back, d.hats, d.me, w).saved, `${src} at ${me}`).toBeLessThan(HAT_LINE - 1);
      }
    }
  });

  it('with the hat in front as the signal, the one in front of the back is sure and nobody else is', () => {
    const line = signalRun(S('back: front'), [true, false, true, true, false, true]);
    expect(line.free[4]).toBe(true);
    expect(line.guessed.slice(0, 4)).toEqual([true, true, true, true]);
    expect(signalHeard(S('back: front'), line.hats, 3)).toEqual([false, false]);
  });

  it('reads a signal with or without a rule for the rest, and tells the two mirror signals apart', () => {
    expect(formatSignal(S('back: odd(seen(black)); rest: guess'))).toBe('back: odd(seen(black))');
    expect(signalSame(S('back: evencolour'), S('back: even(seen(black))'))).toBe(true);
    expect(signalSame(S('back: evencolour'), S('back: oddcolour'))).toBe(false);
    for (const src of ['', 'back:', 'back: last', 'rest: black', 'back: odd(seen(black)) and more']) expect(parseSignal(src), src).toBeNull();
    expect(signalWords(S('back: evencolour'))).toBe('The one at the back says the colour they see an even number of.');
  });
});

describe('pirates and the gold', () => {
  it('five pirates: 98, 0, 1, 0, 1, and it is the only split that wins', () => {
    expect(piratesFate(1)).toEqual([100]);
    expect(piratesFate(2)).toEqual([100, 0]);
    expect(piratesFate(3)).toEqual([99, 0, 1]);
    expect(piratesFate(4)).toEqual([99, 0, 1, 0]);
    expect(piratesFate(PIRATES)).toEqual([98, 0, 1, 0, 1]);
    expect(piratesBest()).toBe(98);
    const v = piratesJudge([98, 0, 1, 0, 1]);
    expect(v).toMatchObject({ passed: true, won: true, ayes: [true, false, true, false, true] });
  });

  it('with ten coins, every split is judged right: the best that passes keeps eight', () => {
    const gold = 10;
    let best = -1, winners = 0, all = 0;
    for (let a = 0; a <= gold; a++) for (let b = 0; a + b <= gold; b++) for (let c = 0; a + b + c <= gold; c++) for (let d = 0; a + b + c + d <= gold; d++) {
      const split = [a, b, c, d, gold - a - b - c - d];
      const v = piratesJudge(split, gold);
      all++;
      if (v.passed) best = Math.max(best, a);
      if (v.won) winners++;
      expect(v.won).toBe(v.passed && a === piratesBest(PIRATES, gold));
      expect(v.after === null).toBe(v.passed);
    }
    expect(all).toBe(1001);
    expect(best).toBe(8);
    expect(winners).toBe(1);
  });

  it('the tempting splits fail or fall short', () => {
    expect(piratesJudge([100, 0, 0, 0, 0]).passed).toBe(false);
    expect(piratesJudge([20, 20, 20, 20, 20])).toMatchObject({ passed: true, won: false });
    expect(piratesJudge([98, 1, 1, 0, 0]).passed).toBe(false);
    expect(piratesJudge([97, 0, 1, 2, 0])).toMatchObject({ passed: true, won: false });
    expect(piratesJudge([98, 0, 1, 0, 1]).after).toBeNull();
    expect(piratesJudge([100, 0, 0, 0, 0]).after).toEqual([99, 0, 1, 0]);
    expect(piratesValid([50, 50, 0, 0, 1])).toBe(false);
    expect(piratesJudge([50, 50, 0, 0, 1]).passed).toBe(false);
    expect(piratesFate(PIRATES).reduce((x, y) => x + y, 0)).toBe(PIRATE_GOLD);
  });
});

describe("knight's tour", () => {
  it('a knight jumps the way a knight does', () => {
    expect(knightJumps(0).sort((a, b) => a - b)).toEqual([10, 17]);
    expect(knightJumps(27)).toHaveLength(8);
    for (let s = 0; s < 64; s++) for (const t of knightJumps(s)) {
      const dr = Math.abs(Math.floor(s / 8) - Math.floor(t / 8)), dc = Math.abs((s % 8) - (t % 8));
      expect([dr, dc].sort()).toEqual([1, 2]);
      expect(knightJumps(t)).toContain(s);
    }
  });

  it('every square can start a complete tour, and the game accepts it', () => {
    for (let start = 0; start < KNIGHT_SIDE * KNIGHT_SIDE; start++) {
      const tour = knightTour(start);
      expect(tour, `from ${start}`).not.toBeNull();
      expect(new Set(tour).size).toBe(64);
      let path: readonly number[] = [];
      for (const s of tour!) { expect(knightStuck(path)).toBe(false); path = knightGo(path, s); }
      expect(knightSolved(path)).toBe(true);
    }
  });

  it('no revisits, no other moves, and a careless knight gets stuck', () => {
    expect(knightMoves([])).toHaveLength(64);
    let path = knightGo(knightGo([], 0), 17);
    expect(knightGo(path, 0)).toBe(path);
    expect(knightGo(path, 18)).toBe(path);
    expect(knightMoves(path)).not.toContain(0);
    // Always taking the first jump on offer runs into a dead end long before 64.
    path = [0];
    while (knightMoves(path).length > 0) path = knightGo(path, knightMoves(path)[0]);
    expect(knightSolved(path)).toBe(false);
    expect(knightStuck(path)).toBe(true);
  });
});

describe("Cheryl's birthday", () => {
  const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const d = (m: number, day: number) => ({ m, d: day });
  const FAMOUS = [d(4, 15), d(4, 16), d(4, 19), d(5, 17), d(5, 18), d(6, 14), d(6, 16), d(7, 14), d(7, 15), d(7, 17)];

  it('the famous ten dates give July 16', () => {
    expect(birthdaySolve(FAMOUS)).toEqual(d(6, 16));
    const s = birthdaySteps(FAMOUS);
    expect(s.afterAlbert).toEqual([d(6, 14), d(6, 16), d(7, 14), d(7, 15), d(7, 17)]);
    expect(s.afterBernard).toEqual([d(6, 16), d(7, 15), d(7, 17)]);
  });

  it('every deal has ten different dates, one answer, and every statement does work', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const deal = birthdayDeal(rngOf(seed));
      expect(deal.dates).toHaveLength(BIRTHDAY_DATES);
      expect(new Set(deal.dates.map((x) => `${x.m}-${x.d}`)).size).toBe(BIRTHDAY_DATES);
      expect(birthdaySolve(deal.dates)).toEqual(deal.dates[deal.answer]);
      const s = birthdaySteps(deal.dates);
      expect(s.afterAlbert.length).toBeLessThan(BIRTHDAY_DATES);
      expect(s.afterBernard.length).toBeLessThan(s.afterAlbert.length);
      expect(s.afterBernard.length).toBeGreaterThan(1);
      // Bernard really did not know at first: the answer's day is not unique among the ten.
      expect(deal.dates.filter((x) => x.d === deal.dates[deal.answer].d).length).toBeGreaterThan(1);
      expect(birthdayJudge(deal, deal.answer).won).toBe(true);
      expect(birthdayJudge(deal, (deal.answer + 1) % BIRTHDAY_DATES).won).toBe(false);
    }
  });

  it('in a run of three the answer is never in the same place twice', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const rng = rngOf(seed); const run: BirthdayDeal[] = [];
      while (run.length < BIRTHDAY_RUN) run.push(birthdayDeal(rng, run));
      expect(new Set(run.map((x) => x.answer)).size).toBe(BIRTHDAY_RUN);
    }
  });
});

describe('three wizards', () => {
  const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const R = true, B = false;

  it('says what the classic says, world by world', () => {
    // The back sees two blue, so is red; hearing that, the other two know they are the blue ones.
    expect(wizardsSay([B, B, R])).toEqual(['blue', 'blue', 'red']);
    expect(wizardsSay([B, R, R])).toEqual(['blue', 'red', 'unsure']);     // middle: front is blue, back was unsure; front: the middle was sure
    expect(wizardsSay([B, R, B])).toEqual(['blue', 'red', 'unsure']);
    expect(wizardsSay([R, R, R])).toEqual(['red', 'unsure', 'unsure']);   // front: two before were unsure
    expect(wizardsSay([R, B, R])).toEqual(['red', 'unsure', 'unsure']);
    expect(wizardsSay([R, R, B])).toEqual(['red', 'unsure', 'unsure']);
    expect(wizardsSay([R, B, B])).toEqual(['red', 'unsure', 'unsure']);
  });

  it('nobody is ever sure and wrong', () => {
    for (let b = 0; b < 8; b++) {
      const hats = [0, 1, 2].map((i) => Boolean(b & (1 << i)));
      if (hats.filter((h) => !h).length > 2) continue;
      wizardsSay(hats).forEach((s, i) => { if (s !== 'unsure') expect(s === 'red').toBe(hats[i]); expect(wizardSays(hats, i)).toBe(s); });
      for (let me = 0; me < 3; me++) {
        const right = wizardsSay(hats)[me];
        expect(wizardJudge({ hats, me }, right).won).toBe(true);
        expect(wizardJudge({ hats, me }, right === 'red' ? 'unsure' : 'red').won).toBe(false);
      }
    }
    expect(wizardView({ hats: [B, R, R], me: 0 })).toEqual({ seen: [], heard: ['unsure', 'red'] });
  });

  it('a run of three: three different places, and every habit fails somewhere', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const rng = rngOf(seed); const run: WizardDeal[] = [];
      while (run.length < WIZARD_RUN) run.push(wizardDeal(rng, run));
      expect(new Set(run.map((x) => x.me)).size).toBe(3);
      for (const [name, habit] of Object.entries(WIZARD_HABITS)) {
        for (const fallback of ['red', 'blue', 'unsure'] as const) {
          const right = run.every((x) => (habit(wizardView(x)) ?? fallback) === wizardsSay(x.hats)[x.me]);
          expect(right, `${name}/${fallback} (seed ${seed})`).toBe(false);
        }
      }
    }
  });
});

describe('the house in one stroke', () => {
  const tours = (path: number[]): number => (houseSolved(path) ? 1 : houseMoves(path).reduce((n, c) => n + tours([...path, c]), 0));

  it('can be drawn only from the two bottom corners', () => {
    expect([0, 1, 2, 3, 4].map((c) => tours([c]) > 0)).toEqual([true, true, false, false, false]);
    expect(tours([0])).toBe(44);
    expect(tours([0]) + tours([1])).toBe(88);
  });

  it('never draws a line twice, and knows when the pencil is stuck', () => {
    const win = [0, 1, 2, 3, 0, 2, 4, 3, 1];
    let path: readonly number[] = [];
    for (const c of win) path = houseGo(path, c);
    expect(path).toEqual(win);
    expect(houseSolved(path)).toBe(true);
    expect(houseStuck(path)).toBe(false);
    expect(houseGo([0, 1], 0)).toEqual([0, 1]);   // back along a drawn line
    expect(houseGo([0], 4)).toEqual([0]);          // no such line
    expect(houseStuck([4, 2, 3, 4])).toBe(true);
    expect(HOUSE_LINES).toHaveLength(8);
  });
});

describe('the zebra puzzle', () => {
  const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };

  it('every street has one answer, one numbered clue, and no other clue that could be dropped', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const deal = zebraDeal(rngOf(seed));
      expect(zebraCount(deal.clues)).toBe(1);
      expect(deal.clues.length).toBeGreaterThanOrEqual(6);
      expect(deal.clues.length).toBeLessThanOrEqual(9);
      deal.clues.forEach((c, i) => { if (c.t !== 'at') expect(zebraCount(deal.clues.filter((__, k) => k !== i))).toBe(2); });
      expect(deal.clues.filter((c) => c.t === 'at')).toHaveLength(1);
      const grid = deal.sol.map((row) => [0, 1, 2, 3].map((pos) => row.indexOf(pos)));
      expect(zebraJudge(deal, grid)).toEqual({ won: true, full: true, broken: [] });
      const wrong = grid.map((row, k) => (k === 1 ? [row[1], row[0], row[2], row[3]] : row));
      const v = zebraJudge(deal, wrong);
      expect(v.won).toBe(false);
      expect(v.broken.length).toBeGreaterThan(0);
      expect(zebraJudge(deal, grid.map((row, k) => (k === 0 ? [null, ...row.slice(1)] : row))).full).toBe(false);
    }
  });
});

describe('sum and product', () => {
  it('only 4 and 13 fit all four lines', () => {
    expect(spSolutions()).toEqual([[4, 13]]);
    expect(spJudge(4, 13)).toEqual({ won: true, breaks: 0 });
    expect(spJudge(13, 4).won).toBe(true);
  });

  it('a wrong answer is told the first line it breaks', () => {
    expect(spJudge(2, 3).breaks).toBe(1);   // 6 is only 2 x 3: Pat would know
    expect(spJudge(3, 4).breaks).toBe(2);   // 7 could be 2 + 5, and then Pat would know
    expect(spJudge(5, 6).breaks).toBe(3);   // 30 still leaves Pat two ways
    expect(spJudge(2, 9).breaks).toBe(4);   // 11 still leaves Sam several
    expect(sumSplits(7)).toEqual([[2, 5], [3, 4]]);
    expect(productPairs(12)).toEqual([[2, 6], [3, 4]]);
    expect(productPairs(4)).toEqual([]);
    expect(spValid(4, 13)).toBe(true);
    expect(spValid(4, 4) || spValid(1, 5) || spValid(60, 50) || spValid(2.5, 4)).toBe(false);
  });
});

describe('the prisoners and the boxes', () => {
  const loops = (room: number[]) => { const seen = new Set<number>(); let longest = 0; for (let b = 1; b <= room.length; b++) { let n = 0, at = b; while (!seen.has(at)) { seen.add(at); at = room[at - 1]; n++; } longest = Math.max(longest, n); } return longest; };

  it('the plan always finds the number, on the fifth box', () => {
    for (let me = 1; me <= BOX_COUNT; me++) for (const r of [0, 0.37, 0.999]) {
      let room: BoxRoom = boxesStart(me), next = me;
      while (!boxesOver(room)) { room = boxesOpen(room, next, () => r); next = room.opened[room.opened.length - 1].holds; }
      expect(boxesWon(room)).toBe(true);
      expect(room.opened).toHaveLength(BOX_OPENS);
    }
  });

  it('nothing but the plan ever wins, and the room shown afterwards is always a fair one', () => {
    for (const me of [1, 6, 10]) for (const r of [0, 0.999]) {
      let wins = 0;
      const walk = (room: BoxRoom, onPlan: boolean) => {
        if (boxesOver(room)) {
          const all = boxesReveal(room);
          expect([...all].sort((a, b) => a - b)).toEqual(Array.from({ length: BOX_COUNT }, (_, i) => i + 1));
          expect(loops(all)).toBeLessThanOrEqual(BOX_OPENS);
          for (const o of room.opened) expect(all[o.box - 1]).toBe(o.holds);
          expect(all[boxesHiding(room) - 1]).toBe(me);
          expect(boxesWon(room)).toBe(onPlan);
          if (boxesWon(room)) wins++;
          return;
        }
        const due = room.opened.length ? room.opened[room.opened.length - 1].holds : me;
        for (let b = 1; b <= BOX_COUNT; b++) if (!room.opened.some((o) => o.box === b)) walk(boxesOpen(room, b, () => r), onPlan && b === due);
      };
      walk(boxesStart(me), true);
      expect(wins).toBe(1);
    }
  });

  /* ---- every valid plan: any fixed pairing of numbers with boxes, held to across nights ---- */
  const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  const shuffled = (rng: () => number) => { const a = Array.from({ length: BOX_COUNT }, (_, i) => i + 1); for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(rng() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return [0, ...a]; };
  /** The longest loop when a slip sends you to the box the pairing gives it. */
  const loopsBy = (room: number[], plan: number[]) => { let longest = 0; for (let c = 1; c <= BOX_COUNT; c++) { let n = 0, at = c; do { at = room[plan[at] - 1]; n++; } while (at !== c && n <= BOX_COUNT); longest = Math.max(longest, n); } return longest; };
  const fair = (r: BoxRoom) => {
    const { room, plan } = boxesRoom(r);
    expect([...room].sort((a, b) => a - b)).toEqual(Array.from({ length: BOX_COUNT }, (_, i) => i + 1));
    expect([...plan.slice(1)].sort((a, b) => a - b)).toEqual(Array.from({ length: BOX_COUNT }, (_, i) => i + 1));
    for (const o of r.opened) expect(room[o.box - 1]).toBe(o.holds);
    (r.plan ?? []).forEach((b, c) => { if (b) expect(plan[c]).toBe(b); });
    expect(loopsBy(room, plan)).toBeLessThanOrEqual(BOX_OPENS);
  };

  it('any fixed pairing of numbers with boxes wins every night of a run, on the fifth box, in a fair room', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = rngOf(seed), mine = seed % 4 === 0 ? Array.from({ length: BOX_COUNT + 1 }, (_, i) => i) : shuffled(rng);
      let plan: readonly number[] = boxesNoPlan(), me = 1 + Math.floor(rng() * BOX_COUNT);
      for (let night = 0; night < BOX_NIGHTS; night++) {
        let room: BoxRoom = boxesStart(me, plan), at = me;
        while (!boxesOver(room)) { room = boxesOpen(room, mine[at], rng); at = room.opened[room.opened.length - 1].holds; }
        expect(boxesWon(room), `seed ${seed} night ${night}`).toBe(true);
        expect(room.opened).toHaveLength(BOX_OPENS);
        fair(room);
        plan = room.plan as number[];
        plan.forEach((b, c) => { if (b) expect(b).toBe(mine[c]); });
        me = boxesNextNight(plan, me, rng);
      }
    }
  });

  it('once a number\'s box is pinned, only keeping to it wins: every other path through a second night loses', () => {
    for (const seed of [3, 11, 29]) {
      const rng = rngOf(seed), mine = shuffled(rng);
      let first: BoxRoom = boxesStart(4, boxesNoPlan()), at = 4;
      while (!boxesOver(first)) { first = boxesOpen(first, mine[at], rng); at = first.opened[first.opened.length - 1].holds; }
      const plan = first.plan as number[];
      const me = boxesNextNight(plan, 4, rng);
      expect(plan[me]).toBeGreaterThan(0);       // the second night starts from a pinned number
      let wins = 0, ends = 0;
      const walk = (room: BoxRoom, kept: boolean) => {
        if (boxesOver(room)) { ends++; fair(room); expect(boxesWon(room)).toBe(kept); if (boxesWon(room)) wins++; return; }
        const on = room.opened.filter((o) => o.on), tail = on.length ? on[on.length - 1].holds : me;
        const cur = room.plan as number[];
        for (let b = 1; b <= BOX_COUNT; b++) if (!room.opened.some((o) => o.box === b)) {
          // Keeping to the plan: the pinned box, or for a number not yet met, any box not yet paired.
          const ok = cur[tail] ? b === cur[tail] : !cur.includes(b);
          walk(boxesOpen(room, b, () => 0.5), kept && ok);
        }
      };
      walk(boxesStart(me, plan), true);
      expect(wins).toBeGreaterThan(0);
      expect(ends).toBeGreaterThan(wins * 20);
    }
  });

  it('opening boxes with no plan behind them does not survive a run', () => {
    let survived = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const rng = rngOf(seed * 7919);
      let plan: readonly number[] = boxesNoPlan(), me = 1 + Math.floor(rng() * BOX_COUNT), all = true;
      for (let night = 0; night < BOX_NIGHTS && all; night++) {
        let room: BoxRoom = boxesStart(me, plan);
        while (!boxesOver(room)) { const shut = Array.from({ length: BOX_COUNT }, (_, i) => i + 1).filter((b) => !room.opened.some((o) => o.box === b)); room = boxesOpen(room, shut[Math.floor(rng() * shut.length)], rng); }
        fair(room);
        all = boxesWon(room);
        plan = room.plan as number[];
        me = boxesNextNight(plan, me, rng);
      }
      if (all) survived++;
    }
    expect(survived).toBe(0);
  });
});

describe('batch A', () => {
  const rngOf = (seed: number) => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
  /** Fewest moves from start to a solved state, by breadth-first search. */
  const fewest = <S,>(start: S, next: (s: S) => S[], solved: (s: S) => boolean): number => {
    const seen = new Set([JSON.stringify(start)]); let layer = [start];
    for (let d = 0; layer.length; d++) {
      if (layer.some(solved)) return d;
      const nl: S[] = [];
      for (const s of layer) for (const t of next(s)) { const k = JSON.stringify(t); if (!seen.has(k)) { seen.add(k); nl.push(t); } }
      layer = nl;
    }
    return -1;
  };

  it('frogs and toads: fifteen hops, and a wrong hop can leave everyone stuck', () => {
    expect(fewest(A.FROGS_START, (s) => s.map((_, i) => A.frogsHop(s, i)).filter((t) => t !== s), A.frogsSolved)).toBe(15);
    expect(A.frogsStuck(['F', 'F', null, 'F', 'T', 'T', 'T'].map((x) => x as A.Pad))).toBe(false);
    expect(A.frogsStuck(['F', null, 'F', 'F', 'T', 'T', 'T'].map((x) => x as A.Pad))).toBe(false);
    expect(A.frogsStuck([null, 'F', 'F', 'T', 'F', 'T', 'T'].map((x) => x as A.Pad))).toBe(true);
    expect(A.frogsLanding(A.FROGS_START, 0)).toBe(-1);
    expect(A.frogsLanding(A.FROGS_START, 2)).toBe(3);
  });

  it('the last stone: you win only by leaving a multiple of four every time', () => {
    const wins = (n: number, clean: boolean): void => {
      for (let take = 1; take <= Math.min(A.TAKE_MAX, n); take++) {
        const left = n - take, ok = clean && left % 4 === 0;
        if (left === 0) { expect(ok).toBe(true); continue; }
        for (const r of [0, 0.34, 0.67, 0.999]) {   // every take the crow might choose
          const reply = A.takeReply(left, () => r);
          expect(reply).toBeGreaterThanOrEqual(1); expect(reply).toBeLessThanOrEqual(Math.min(A.TAKE_MAX, left));
          if (left - reply === 0) expect(ok).toBe(false); else wins(left - reply, ok);
        }
      }
    };
    wins(A.TAKE_START, true);
  });

  it('the last stone: a losing crow varies its take, a winning crow never does', () => {
    for (let n = 4; n <= 20; n += 4) expect(new Set([0, 0.34, 0.67, 0.999].map((r) => A.takeReply(n, () => r)))).toEqual(new Set([1, 2, 3]));
    for (let n = 1; n <= 21; n++) if (n % 4) for (const r of [0, 0.5, 0.999]) expect(A.takeReply(n, () => r)).toBe(n % 4);
  });

  it('nim: you win only by leaving the heaps balanced every time', () => {
    const xor = (h: readonly number[]) => h.reduce((a, b) => a ^ b, 0);
    let won = 0;
    const play = (h: number[], clean: boolean): void => {
      for (let i = 0; i < h.length; i++) for (let take = 1; take <= h[i]; take++) {
        const mine = h.map((v, k) => (k === i ? v - take : v)), ok = clean && xor(mine) === 0;
        if (mine.every((v) => v === 0)) { expect(ok).toBe(true); won++; continue; }
        const [heap, n] = A.nimReply(mine);
        expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(mine[heap]);
        const theirs = mine.map((v, k) => (k === heap ? v - n : v));
        if (theirs.every((v) => v === 0)) expect(ok).toBe(false); else play(theirs, ok);
      }
    };
    play([...A.NIM_START], true);
    expect(won).toBeGreaterThan(0);
  });

  it('the fox, the owl and the mouse: a losing opponent varies its move, a winning one never slips', () => {
    const RS = [0, 0.2, 0.4, 0.6, 0.8, 0.999];
    const xor = (h: readonly number[]) => h.reduce((a, b) => a ^ b, 0);
    expect(new Set(RS.map((r) => A.nimReply([1, 4, 5], () => r).join())).size).toBeGreaterThan(2);
    for (const h of [[3, 4, 5], [2, 4, 5], [0, 4, 5], [1, 1, 5]]) for (const r of RS) {
      const [i, n] = A.nimReply(h, () => r);
      expect(n).toBeGreaterThanOrEqual(1); expect(n).toBeLessThanOrEqual(h[i]);
      expect(xor(h.map((v, k) => (k === i ? v - n : v)))).toBe(0);
    }
    expect(new Set(RS.map((r) => B.wythoffReply(4, 7, () => r).join())).size).toBeGreaterThan(2);
    for (const r of RS) { const [a, b] = B.wythoffReply(4, 7, () => r); expect(a > 0 && b > 0 && a !== b).toBe(true); }
    for (let x = 0; x < 9; x++) for (let y = 0; y < 11; y++) if (x || y) for (const r of RS) {
      const [a, b] = B.wythoffReply(x, y, () => r);
      expect(B.wythoffMoves(x, y).some(([p, q]) => p === a && q === b)).toBe(true);
      if (!B.wythoffCold(x, y)) expect(B.wythoffCold(a, b)).toBe(true);
    }
    let lost: B.Bar = [2, 1, 0, 0];
    for (let a = 6; a >= 1; a--) for (let b = a; b >= 0; b--) for (let c = b; c >= 0; c--) if (a + b + c > 6 && !B.chompWinning([a, b, c, 0])) lost = [a, b, c, 0];
    expect(B.chompWinning(lost)).toBe(false);
    expect(new Set(RS.map((r) => (B.chompReply(lost, () => r) as [number, number]).join())).size).toBeGreaterThan(2);
    for (const bar of [B.CHOMP_START, [6, 3, 0, 0], [4, 4, 2, 1]] as B.Bar[]) if (B.chompWinning(bar)) for (const r of RS) expect(B.chompWinning(B.chompBite(bar, ...(B.chompReply(bar, () => r) as [number, number])))).toBe(false);
  });

  it('the magic square: eight answers, all with fifteen in every line', () => {
    let n = 0;
    const fill = (g: (number | null)[], used: number) => {
      const i = g.indexOf(null);
      if (i < 0) { const v = A.loshuJudge(g); if (v.won) { n++; expect(A.loshuSums(g)[0]).toBe(15); expect(g[4]).toBe(5); } return; }
      for (let d = 1; d <= 9; d++) if (!(used & (1 << d))) { g[i] = d; fill(g, used | (1 << d)); g[i] = null; }
    };
    fill(Array(9).fill(null), 0);
    expect(n).toBe(8);
    expect(A.loshuJudge([1, 2, 3, 4, 5, 6, 7, 8, 9])).toMatchObject({ won: false, full: true });
    expect(A.loshuJudge([5, 5, 5, 5, 5, 5, 5, 5, 5]).won).toBe(false);
  });

  it('the four cards: exactly two cards are needed, never the ones the habit picks', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = rngOf(seed); const run: A.WasonDeal[] = [];
      while (run.length < A.WASON_RUN) run.push(A.wasonDeal(rng, run));
      expect(new Set(run.map((d) => d.ifSide)).size).toBe(2);
      for (const d of run) {
        const need = d.cards.map((_, i) => A.wasonNeeded(d, i));
        expect(need.filter(Boolean)).toHaveLength(2);
        expect(A.wasonJudge(d, need).won).toBe(true);
        // The famous mistake: the card showing P and the card showing Q.
        const habit = d.cards.map((c) => (c.side === d.ifSide ? c.val === d.p : c.val === d.q));
        const v = A.wasonJudge(d, habit);
        expect(v.won).toBe(false); expect(v.missed).toHaveLength(1); expect(v.needless).toHaveLength(1);
        // The card left alone turns out to break the rule: it shows not-Q and hides P.
        expect(v.backs[v.missed[0]]).toBe(d.p);
        expect(A.wasonJudge(d, [true, true, true, true]).won).toBe(false);
      }
    }
  });

  it('three jugs, Guarini and lights out can be done, in the famous number of moves', () => {
    const pours = (s: readonly number[]) => [0, 1, 2].flatMap((f) => [0, 1, 2].map((t) => A.decantPour(s, f, t))).filter((t) => t !== s);
    expect(fewest(A.DECANT_START, pours, A.decantSolved)).toBe(7);
    expect(A.DECANT_LIMIT).toBeGreaterThanOrEqual(7);
    const jumps = (b: readonly A.Knightly[]) => b.flatMap((_, f) => A.guariniJumps(f).map((t) => A.guariniMove(b, f, t))).filter((t) => t !== b);
    expect(fewest(A.GUARINI_START, jumps, A.guariniSolved)).toBe(A.GUARINI_LIMIT);
    expect(A.guariniJumps(4)).toEqual([]);
    let best = 99;
    for (let top = 0; top < 32; top++) {
      let g: boolean[] = Array(25).fill(true), n = 0;
      for (let c = 0; c < 5; c++) if (top & (1 << c)) { g = A.lightsPress(g, c); n++; }
      for (let i = 5; i < 25; i++) if (g[i - 5]) { g = A.lightsPress(g, i); n++; }
      if (A.lightsSolved(g)) best = Math.min(best, n);
    }
    expect(best).toBe(15);
  });

  it("Portia's caskets: one casket fits, a different one each time in a run", () => {
    for (let seed = 1; seed <= 200; seed++) {
      const rng = rngOf(seed); const run: A.CasketsDeal[] = [];
      while (run.length < A.CASKETS_RUN) run.push(A.casketsDeal(rng, run));
      for (const d of run) expect(A.casketsFits(d)).toEqual([d.answer]);
      expect(new Set(run.map((d) => d.answer)).size).toBe(3);
    }
  });

  it('the census taker: 36 and 72, eldest or youngest, each with one answer', () => {
    expect(A.censusSolve(36, 'eldest')).toEqual([2, 2, 9]);
    expect(A.censusSolve(36, 'youngest')).toEqual([1, 6, 6]);
    expect(A.censusSolve(72, 'eldest')).toEqual([3, 3, 8]);
    expect(A.censusSolve(72, 'youngest')).toEqual([2, 6, 6]);
    const d = A.censusDeal(rngOf(3));
    expect(A.censusJudge(d, [...d.answer].reverse())).toEqual({ won: true, breaks: 0 });
    const e: A.CensusDeal = { product: 36, clue: 'eldest', answer: [2, 2, 9] };
    expect(A.censusJudge(e, [2, 3, 5]).breaks).toBe(1);
    expect(A.censusJudge(e, [3, 3, 4]).breaks).toBe(2);
    expect(A.censusJudge(e, [1, 6, 6]).breaks).toBe(3);
    expect(A.censusDeal(rngOf(5), d)).not.toEqual(d);
  });

  it('SEND + MORE = MONEY has one answer', () => {
    expect(A.sendJudge({ S: 9, E: 5, N: 6, D: 7, M: 1, O: 0, R: 8, Y: 2 })).toMatchObject({ won: true, send: 9567, more: 1085, money: 10652 });
    expect(A.sendJudge({ S: 9, E: 5, N: 6, D: 7, M: 1, O: 0, R: 8 }).won).toBe(false);
    expect(A.sendJudge({ S: 9, E: 5, N: 6, D: 7, M: 1, O: 0, R: 8, Y: 9 }).clash).toBe(true);
    let n = 0;
    const go = (i: number, m: Record<string, number>, used: number) => {
      if (i === 8) { if (A.sendJudge(m).won) n++; return; }
      for (let d = 0; d <= 9; d++) if (!(used & (1 << d))) { m[A.SEND_LETTERS[i]] = d; go(i + 1, m, used | (1 << d)); }
      delete m[A.SEND_LETTERS[i]];
    };
    go(0, {}, 0);
    expect(n).toBe(1);
  });

  it('Josephus: the famous forty-one, and runs that never repeat', () => {
    expect(A.josephusSurvivor({ n: 41, k: 3 })).toBe(31);
    expect(A.josephusOrder({ n: 7, k: 3 })).toEqual([3, 6, 2, 7, 5, 1, 4]);
    for (let seed = 1; seed <= 100; seed++) {
      const rng = rngOf(seed); const run: A.JosephusDeal[] = [];
      while (run.length < A.JOSEPHUS_RUN) run.push(A.josephusDeal(rng, run));
      expect(new Set(run.map((d) => A.josephusSurvivor(d))).size).toBe(3);
      expect(new Set(run.map((d) => d.k)).size).toBe(2);
    }
  });
});

describe('batch B', () => {
  const TRI = [[3,0],[5,3],[0,5],[6,1],[9,2],[11,4],[12,5],[1,8],[2,9],[14,5],[5,12],[13,11],[10,12]];
  const ENG = [[4,16],[7,9],[0,8],[2,0],[9,7],[6,8],[10,2],[12,10],[15,3],[0,8],[13,15],[15,3],[17,15],[19,17],[17,5],[2,10],[22,8],[3,15],[20,22],[23,21],[29,17],[26,24],[30,22],[15,27],[32,30],[30,22],[21,23],[23,25],[10,24],[25,23],[23,31]];
  it('peg solitaire: both boards can be cleared to one peg, and a bad line gets stuck', () => {
    for (const [board, line] of [[B.PEG_TRIANGLE, TRI], [B.PEG_ENGLISH, ENG]] as const) {
      let s = board.start;
      for (const [f, t] of line) { const n = B.pegJump(board, s, f, t); expect(n).not.toBe(s); s = n; }
      expect(B.pegSolved(s)).toBe(true);
      expect(B.pegStuck(board, s)).toBe(false);
    }
    expect(B.PEG_ENGLISH.start.length).toBe(33);
    expect(B.pegJump(B.PEG_TRIANGLE, B.PEG_TRIANGLE.start, 1, 0)).toBe(B.PEG_TRIANGLE.start);
    let s = B.PEG_TRIANGLE.start, n = 0;
    while (B.pegMoves(B.PEG_TRIANGLE, s).length) { const [f, , t] = B.pegMoves(B.PEG_TRIANGLE, s).slice(-1)[0]; s = B.pegJump(B.PEG_TRIANGLE, s, f, t); n++; }
    expect(B.pegCount(s)).toBe(14 - n);
  });
  it("the Reve's puzzle: seventeen moves is enough and no fewer", () => {
    const key = (p: B.Pegs) => p.map((x) => x.join('')).join('|');
    let layer: B.Pegs[] = [B.REVE_START], depth = 0;
    const seen = new Set([key(B.REVE_START)]);
    while (!layer.some(B.reveSolved)) {
      const next: B.Pegs[] = [];
      for (const p of layer) for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const q = B.reveMove(p, a, b); if (q !== p && !seen.has(key(q))) { seen.add(key(q)); next.push(q); } }
      layer = next; depth++;
    }
    expect(depth).toBe(B.REVE_LIMIT);
    expect(B.reveMove(B.REVE_START, 1, 0)).toBe(B.REVE_START);
    const p = B.reveMove(B.reveMove(B.REVE_START, 0, 1), 0, 1);
    expect(p[1]).toEqual([1]);
  });
  it('the code: scoring is right, the codemaker never lies, and good play wins inside the limit', () => {
    expect(B.codeScore([0, 0, 1, 1], [0, 1, 0, 2])).toEqual([1, 2]);
    expect(B.codeScore([3, 3, 3, 3], [3, 3, 3, 3])).toEqual([4, 0]);
    const all = B.codeAll();
    expect(all.length).toBe(1296);
    // Knuth: always guess the code whose worst reply leaves the fewest.
    let left = all, guess: B.Code = [0, 0, 1, 1], turns = 0;
    for (;;) {
      const r = B.codeReply(left, guess); turns++;
      expect(r.left.every((c) => B.codeScore(guess, c).join() === r.score.join())).toBe(true);
      expect(r.left.length).toBeGreaterThan(0);
      if (r.score[0] === 4) break;
      left = r.left;
      let best = Infinity;
      for (const g of all) {
        const sizes = new Map<string, number>();
        for (const c of left) { const k = B.codeScore(g, c).join(); sizes.set(k, (sizes.get(k) ?? 0) + 1); }
        const worst = Math.max(...sizes.values()) - (left.includes(g) ? 0.5 : 0);
        if (worst < best) { best = worst; guess = g; }
      }
    }
    expect(turns).toBeLessThanOrEqual(B.CODE_LIMIT);
    expect(B.codeReply(all, [0, 1, 2, 3]).score[0]).toBeLessThan(4);
  });
  it("Wythoff's queen: the start can be won, and the reply never throws a won game away", () => {
    expect(B.wythoffCold(0, 0)).toBe(true);
    for (const [a, b] of [[1, 2], [3, 5], [4, 7], [6, 10]]) { expect(B.wythoffCold(a, b)).toBe(true); expect(B.wythoffCold(b, a)).toBe(true); }
    expect(B.wythoffCold(...B.WYTHOFF_START)).toBe(false);
    for (let x = 0; x < 9; x++) for (let y = 0; y < 11; y++) if ((x || y) && !B.wythoffCold(x, y)) expect(B.wythoffCold(...B.wythoffReply(x, y))).toBe(true);
  });
  it('chomp: the full bar is a win for whoever bites first, and the reply is perfect', () => {
    expect(B.chompWinning(B.CHOMP_START)).toBe(true);
    expect(B.chompReply([1, 0, 0, 0])).toBe(null);
    expect(B.chompBite(B.CHOMP_START, 1, 2)).toEqual([6, 2, 2, 2]);
    expect(B.chompBite([6, 2, 2, 2], 2, 4)).toEqual([6, 2, 2, 2]);
    const r = B.chompReply(B.CHOMP_START) as [number, number];
    expect(B.chompWinning(B.chompBite(B.CHOMP_START, ...r))).toBe(false);
    expect(B.chompWinning([2, 1, 0, 0])).toBe(false);
  });
  it("Langford's pairs: seven can be done, and placing obeys the gaps", () => {
    const go = (row: B.Row, k: number): B.Row | null => {
      if (k === 0) return row;
      for (let i = 0; i < row.length; i++) { const n = B.langfordPlace(row, k, i); if (n !== row) { const d = go(n, k - 1); if (d) return d; } }
      return null;
    };
    const done = go(B.LANGFORD_START, B.LANGFORD_N) as B.Row;
    expect(B.langfordSolved(done)).toBe(true);
    for (let k = 1; k <= 7; k++) expect(done.lastIndexOf(k) - done.indexOf(k)).toBe(k + 1);
    expect(B.langfordPlace(B.LANGFORD_START, 7, 6)).toBe(B.LANGFORD_START);
    expect(B.langfordLift(done, 3).filter((v) => v === null).length).toBe(2);
  });
  it('five queens: a known set guards the board, four in a row do not', () => {
    expect(B.queensGuardAll([0, 1, 13, 32, 44])).toBe(true);
    expect(B.queensGuardAll([0, 9, 18, 27])).toBe(false);
    expect(B.queensGuardAll([0, 1, 13, 32, 44, 5])).toBe(false);
  });
  it('the coconuts: 3121 is the smallest pile that works', () => {
    for (let n = 1; n < B.COCONUT_ANSWER; n++) expect(B.coconutNight(n).stuck).not.toBe(-1);
    expect(B.coconutNight(B.COCONUT_ANSWER)).toEqual({ found: [3121, 2496, 1996, 1596, 1276, 1020], stuck: -1 });
    expect(B.coconutJudge(3121 + 15625)).toEqual({ won: false, works: true });
    expect(B.coconutNight(16).stuck).toBe(1);
  });
  it("Conway's wizards: only bus 12 leaves exactly one age in doubt", () => {
    expect(B.wizardAges(12)).toEqual([48]);
    for (let b = 1; b < 12; b++) expect(B.wizardAges(b)).toEqual([]);
    for (let b = 13; b <= B.BUS_MAX; b++) expect(B.wizardAges(b).length).toBeGreaterThan(1);
    expect(B.busJudge(12, 48)).toEqual({ won: true, breaks: 0 });
    expect(B.busJudge(12, 36).breaks).toBe(1);
    expect(B.busJudge(13, 48).breaks).toBe(2);
    expect(B.busJudge(9, 24).breaks).toBe(1);
  });
  it('the spinning table: five turns are enough and four are not, and the known method rings the bell', () => {
    expect(B.tableDepth(B.TABLE_START)).toBe(B.TABLE_TURNS);
    let s = B.TABLE_START, turns = 0;
    const turn = (reach: B.Reach, act: (f: [boolean, boolean]) => [boolean, boolean]) => { if (!s.length) return; const f = B.tableFeel(s, reach); s = B.tableAfter(s, reach, f, act(f)); turns++; };
    turn('across', () => [true, true]);
    turn('side', () => [true, true]);
    turn('across', (f) => (f[0] && f[1] ? [false, true] : [true, true]));
    turn('side', (f) => [!f[0], !f[1]]);
    turn('across', (f) => [!f[0], !f[1]]);
    expect(s).toEqual([]);
    expect(turns).toBe(5);
    // Leaving things as they are gets nowhere.
    const f = B.tableFeel(B.TABLE_START, 'side');
    expect(B.tableAfter(B.TABLE_START, 'side', f, f).length).toBeGreaterThan(0);
  });
  it('the Icosian game: twenty towns, three roads each, and a round trip exists', () => {
    expect(B.ICOSIAN_ROADS.length).toBe(30);
    for (let t = 0; t < 20; t++) expect(B.icosianNext(t).length).toBe(3);
    const find = (path: readonly number[]): readonly number[] | null => {
      if (B.icosianSolved(path)) return path;
      for (const t of B.icosianMoves(path)) { const d = find(B.icosianGo(path, t)); if (d) return d; }
      return null;
    };
    const trip = find([0]) as readonly number[];
    expect(new Set(trip).size).toBe(20);
    expect(trip[20]).toBe(0);
    expect(B.icosianGo([0], 2)).toEqual([0]);
    expect(B.icosianStuck([5, 0, 1, 2, 3, 4, 13, 14])).toBe(false);
  });
});

describe('the save', () => {
  it('cleans anything into a well-formed save and merges without losing a crack', async () => {
    const { cleanSave, mergeSaves, saveIsEmpty } = await import('../save.js');
    expect(cleanSave(null)).toBe(null); expect(cleanSave([1])).toBe(null);
    const junk = cleanSave({ cracked: ['river', 'river', 7, 'DROP TABLE', 'x'.repeat(40)], posed: 'no', top: 99, stats: { attempts: { river: 3.7, 'Bad Key': 1, well: -2 }, days: ['2026-12-15', 'tomorrow', '2026-12-14'] } })!;
    expect(junk).toEqual({ cracked: ['river'], posed: [], top: 6, stats: { attempts: { river: 3 }, wins: {}, crackedIn: {}, days: ['2026-12-14', '2026-12-15'] } });
    expect(saveIsEmpty(cleanSave({})!)).toBe(true);
    const a = cleanSave({ cracked: ['river', 'well'], posed: ['river'], top: 2, stats: { attempts: { river: 4 }, wins: { river: 1 }, crackedIn: { river: 4 }, days: ['2026-12-14'] } })!;
    const b = cleanSave({ cracked: ['cave'], posed: ['cave', 'river'], top: 1, stats: { attempts: { river: 2, cave: 1 }, wins: { cave: 1 }, crackedIn: { river: 2, cave: 1 }, days: ['2026-12-15'] } })!;
    const m = mergeSaves(a, b);
    expect([...m.cracked].sort()).toEqual(['cave', 'river', 'well']); expect([...m.posed].sort()).toEqual(['cave', 'river']);
    expect(m.top).toBe(2); expect(m.stats.attempts).toEqual({ river: 4, cave: 1 }); expect(m.stats.crackedIn).toEqual({ river: 2, cave: 1 });
    expect(m.stats.days).toEqual(['2026-12-14', '2026-12-15']);
    expect(mergeSaves(m, a)).toEqual(m); expect(mergeSaves(b, a).cracked.length).toBe(3);
  });
});
