/**
 * The bridge and the torch. Stage 2. A fixed puzzle.
 *
 * Four travellers, one lamp, a bridge that holds two. Any crossing needs the lamp, and a
 * pair moves at the pace of the slower one. Everyone across before the lamp burns out.
 */

export interface TorchPuzzle {
  /** Minutes each traveller takes to cross. */
  readonly times: readonly number[];
  readonly limit: number;
}

export const TORCH_CLASSIC: TorchPuzzle = { times: [1, 2, 5, 10], limit: 17 };

export interface TorchState {
  /** Which side each traveller is on: 0 = start, 1 = across. */
  readonly side: readonly (0 | 1)[];
  readonly lamp: 0 | 1;
  readonly spent: number;
}

export const torchStart = (p: TorchPuzzle): TorchState =>
  ({ side: p.times.map(() => 0), lamp: 0, spent: 0 });

export const torchCanCross = (s: TorchState, who: readonly number[]) =>
  (who.length === 1 || who.length === 2) && new Set(who).size === who.length &&
  who.every((i) => s.side[i] === s.lamp);

export function torchCross(p: TorchPuzzle, s: TorchState, who: readonly number[]): TorchState {
  if (!torchCanCross(s, who)) return s;
  const to = s.lamp === 0 ? 1 : 0;
  return {
    side: s.side.map((v, i) => (who.includes(i) ? to : v)),
    lamp: to,
    spent: s.spent + Math.max(...who.map((i) => p.times[i])),
  };
}

export const torchAcross = (s: TorchState) => s.side.every((v) => v === 1);
export const torchSolved = (p: TorchPuzzle, s: TorchState) => torchAcross(s) && s.spent <= p.limit;

/** The least total time to get everyone across. */
export function torchShortest(p: TorchPuzzle): number {
  const best = new Map<string, number>();
  let answer = Infinity;
  const visit = (s: TorchState) => {
    const key = `${s.side.join('')}${s.lamp}`;
    if ((best.get(key) ?? Infinity) <= s.spent || s.spent >= answer) return;
    best.set(key, s.spent);
    if (torchAcross(s)) { answer = s.spent; return; }
    const here = s.side.map((v, i) => (v === s.lamp ? i : -1)).filter((i) => i >= 0);
    for (let a = 0; a < here.length; a++) {
      visit(torchCross(p, s, [here[a]]));
      for (let b = a + 1; b < here.length; b++) visit(torchCross(p, s, [here[a], here[b]]));
    }
  };
  visit(torchStart(p));
  return answer;
}
