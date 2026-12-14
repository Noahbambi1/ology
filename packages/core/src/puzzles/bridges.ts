/**
 * The seven bridges of Königsberg. Stage 1. A fixed puzzle.
 *
 * Four pieces of land, seven bridges. Walking every bridge exactly once cannot be done
 * (Euler, 1736): every piece of land has an odd number of bridges. So the puzzle is posed
 * with one mercy: the king builds one more bridge wherever the player asks. Then a walk
 * exists, but only from one of the two pieces of land still left with an odd number.
 */

/** 0 north bank, 1 south bank, 2 the island, 3 the east land. */
export type Land = 0 | 1 | 2 | 3;
export const LANDS: readonly Land[] = [0, 1, 2, 3];
export type Bridge = readonly [Land, Land];

export const BRIDGES_SEVEN: readonly Bridge[] = [
  [0, 2], [0, 2], [1, 2], [1, 2], [2, 3], [0, 3], [1, 3],
];

export interface BridgesState {
  readonly bridges: readonly Bridge[];
  /** Which bridges have been walked. */
  readonly walked: readonly boolean[];
  /** Where the walker stands; null before the first step is chosen. */
  readonly at: Land | null;
}

/** The town with an eighth bridge between two different pieces of land. */
export function bridgesStart(a: Land, b: Land): BridgesState {
  if (a === b) throw new Error('a bridge needs two ends');
  const bridges = [...BRIDGES_SEVEN, [a, b] as Bridge];
  return { bridges, walked: bridges.map(() => false), at: null };
}

export const bridgesStandOn = (s: BridgesState, land: Land): BridgesState =>
  (s.at === null ? { ...s, at: land } : s);

export const bridgeCanCross = (s: BridgesState, i: number) =>
  s.at !== null && i >= 0 && i < s.bridges.length && !s.walked[i] && s.bridges[i].includes(s.at);

export function bridgeCross(s: BridgesState, i: number): BridgesState {
  if (!bridgeCanCross(s, i)) return s;
  const [a, b] = s.bridges[i];
  return { ...s, at: s.at === a ? b : a, walked: s.walked.map((w, k) => (k === i ? true : w)) };
}

export const bridgesSolved = (s: BridgesState) => s.walked.every(Boolean);
/** Standing somewhere with bridges still unwalked and none of them here. */
export const bridgesStuck = (s: BridgesState) =>
  s.at !== null && !bridgesSolved(s) && !s.bridges.some((_, i) => bridgeCanCross(s, i));

/** Can every bridge still be walked from here? For tests. */
export function bridgesCanFinish(s: BridgesState): boolean {
  if (bridgesSolved(s)) return true;
  if (s.at === null) return LANDS.some((l) => bridgesCanFinish(bridgesStandOn(s, l)));
  return s.bridges.some((_, i) => bridgeCanCross(s, i) && bridgesCanFinish(bridgeCross(s, i)));
}
