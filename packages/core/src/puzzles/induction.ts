/**
 * Common knowledge — the muddy children and its disguises.
 *
 * n participants, k of them marked. Each sees every mark but their own. An announcer
 * states publicly that at least j are marked; crucially, everyone hears everyone hear it.
 * Each round, every participant simultaneously passes or declares.
 *
 * The k marked participants declare on round (k - j + 1), and nobody declares before.
 *
 * The player sees m marks and cannot distinguish two worlds: k = m (they are unmarked)
 * or k = m + 1 (they are marked). Either way their own move lands on round (m - j + 2):
 * they pass up to it, then read what happened on the round before to know which world
 * they are in.
 *
 * Passing is a move. It asserts "I still cannot tell". Passing once too often fails
 * exactly as declaring once too early does.
 */

import type { Rng } from '../rng.js';
import { randInt, shuffle } from '../rng.js';
import type { PuzzleKind, Skin } from '../types.js';

export type InductionAction = 'pass' | 'declare-marked' | 'declare-unmarked';

/** How the "at least j are marked" fact reaches the participants. */
export type AnnouncementMode =
  /** Said aloud to everyone at once. Becomes common knowledge; the induction has a base case. */
  | 'public'
  /** Never said. Everyone can see a mark, but there is no common knowledge. Silence forever. */
  | 'none'
  /** Whispered to each participant separately. Everyone knows. Still not common knowledge. */
  | 'private';

export interface InductionSkin extends Skin {
  readonly group: string;
  readonly marked: string;
  readonly unmarked: string;
  readonly announcer: string;
  readonly round: string;
  readonly act: string;
}

export interface InductionPuzzle {
  readonly n: number;
  readonly k: number;
  /** The announcement threshold: "at least j of you are marked". */
  readonly j: number;
  readonly mode: AnnouncementMode;
  /** Index 0 is the player. Hidden from them. */
  readonly states: readonly boolean[];
  /** Marks the player can see. */
  readonly seen: number;
  /** Round on which the marked group declares, or null when nobody ever does. */
  readonly breakRound: number | null;
  /** Round on which the player must declare, or null when correct play is to pass forever. */
  readonly actRound: number | null;
  readonly roundLimit: number;
  /** When true the player must commit to actRound before any round runs. */
  readonly requirePrediction: boolean;
}

export interface InductionAnswer {
  /** The round the player claims they will act on; null means "never". */
  readonly prediction: number | null;
  readonly actions: readonly InductionAction[];
}

const SKINS: readonly InductionSkin[] = [
  {
    id: 'mud',
    title: 'The muddy children',
    premise: 'You can see every forehead but your own.',
    group: 'children', marked: 'muddy', unmarked: 'clean',
    announcer: 'the teacher', round: 'round', act: 'steps forward',
  },
  {
    id: 'isle',
    title: 'The blue-eyed islanders',
    premise: 'No mirrors, no reflections, and nobody may speak of eyes.',
    group: 'islanders', marked: 'blue-eyed', unmarked: 'brown-eyed',
    announcer: 'the visitor', round: 'night', act: 'boards the ferry',
  },
  {
    id: 'brig',
    title: 'Roll call in the brig',
    premise: 'A chalk mark on the back of the collar.',
    group: 'inmates', marked: 'marked', unmarked: 'unmarked',
    announcer: 'the warden', round: 'bell', act: 'signals',
  },
  {
    id: 'relay',
    title: 'The relay array',
    premise: 'Each unit reads every status line except its own.',
    group: 'units', marked: 'faulted', unmarked: 'nominal',
    announcer: 'the auditor', round: 'cycle', act: 'flags itself',
  },
];

/** What the player should do on a given round. */
export function correctAction(p: InductionPuzzle, round: number): InductionAction {
  if (p.actRound === null) return 'pass';
  if (round < p.actRound) return 'pass';
  return p.states[0] ? 'declare-marked' : 'declare-unmarked';
}

/** What everyone other than the player does on a given round. */
export function othersOnRound(
  p: InductionPuzzle,
  round: number,
): readonly ('pass' | 'declare-marked' | 'declare-unmarked' | 'resolved')[] {
  return p.states.map((marked, i) => {
    if (i === 0) return 'pass';
    if (p.breakRound === null) return 'pass';
    if (round < p.breakRound) return 'pass';
    if (round === p.breakRound) return marked ? 'declare-marked' : 'pass';
    if (round === p.breakRound + 1) return marked ? 'resolved' : 'declare-unmarked';
    return 'resolved';
  });
}

export const induction: PuzzleKind<InductionPuzzle, InductionAnswer> = {
  id: 'induction',
  label: 'Common knowledge',
  structure: 'Iterated elimination driven by public inaction',
  skins: SKINS,

  generate(rng: Rng, difficulty: number): InductionPuzzle {
    const n =
      difficulty <= 1 ? 3 :
      difficulty === 2 ? randInt(rng, 3, 4) :
      difficulty === 3 ? randInt(rng, 4, 6) :
      randInt(rng, 5, 7);

    // Adversarial variants appear only once the standard form is mastered.
    const mode: AnnouncementMode =
      difficulty >= 4 && rng() < 0.25 ? (rng() < 0.5 ? 'none' : 'private') : 'public';

    // "At least two are marked" shifts the base case and moves every round number.
    const j = mode === 'public' && difficulty >= 4 && rng() < 0.3 ? 2 : 1;

    const k = randInt(rng, Math.max(1, j), n);
    const chosen = shuffle(rng, Array.from({ length: n }, (_, i) => i)).slice(0, k);
    const states = Array.from({ length: n }, (_, i) => chosen.includes(i));
    const seen = states.slice(1).filter(Boolean).length;

    const live = mode === 'public';
    return {
      n, k, j, mode, states, seen,
      breakRound: live ? k - j + 1 : null,
      actRound: live ? seen - j + 2 : null,
      roundLimit: n + 1,
      requirePrediction: difficulty >= 3,
    };
  },

  solve(p: InductionPuzzle): InductionAnswer {
    if (p.actRound === null) {
      return {
        prediction: null,
        actions: Array.from({ length: p.roundLimit }, () => 'pass' as const),
      };
    }
    const actions: InductionAction[] = [];
    for (let r = 1; r < p.actRound; r++) actions.push('pass');
    actions.push(p.states[0] ? 'declare-marked' : 'declare-unmarked');
    return { prediction: p.actRound, actions };
  },

  verify(p: InductionPuzzle, answer: InductionAnswer): boolean {
    if (!answer || !Array.isArray(answer.actions)) return false;

    if (p.requirePrediction && answer.prediction !== p.actRound) return false;

    // Silence-forever variants: pass through every round, never declare.
    if (p.actRound === null) {
      return (
        answer.actions.length >= p.roundLimit &&
        answer.actions.every((a) => a === 'pass')
      );
    }

    if (answer.actions.length !== p.actRound) return false;
    for (let i = 0; i < answer.actions.length; i++) {
      if (answer.actions[i] !== correctAction(p, i + 1)) return false;
    }
    return true;
  },

  explain(p: InductionPuzzle, skin: Skin): string {
    const s = skin as InductionSkin;
    if (p.actRound === null) {
      return p.mode === 'none'
        ? `Nothing was ever announced, so the chain had no first link. Everyone could see a ${s.marked} one, but nobody knew that everyone knew it. Silence forever was correct.`
        : `${s.announcer[0].toUpperCase()}${s.announcer.slice(1)} told each of you separately. Everyone knows, and everyone even knows that everyone knows — but the tower never closes, so it never became common knowledge. Silence forever was correct.`;
    }
    const you = p.states[0];
    return you
      ? `Silence through ${s.round} ${p.actRound - 1} ruled out every world with only ${p.seen} ${s.marked}. The one world left standing has you in it.`
      : `They moved on ${s.round} ${p.breakRound}, which happens only when exactly ${p.k} are ${s.marked}. You can see all ${p.k} of them, so you are not one.`;
  },
};
