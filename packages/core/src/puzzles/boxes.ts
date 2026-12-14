/**
 * The prisoners and the boxes, at a playable size. Stage 5.
 *
 * Ten numbered prisoners, ten numbered boxes, one prisoner's number in each. Each goes in
 * alone and may open five. All ten must find their own number. The plan that works more
 * than one night in three: open the box with your own number on the lid, then the box
 * whose number you just found, and so on. It works exactly when the boxes hold no loop
 * longer than five.
 *
 * The player is the last one in, on a night when the plan has worked for everyone else,
 * so no loop is longer than five. Nothing else about the room is fixed: each box shows
 * whatever keeps the player's number hidden longest, as long as some room with no long
 * loop still fits everything seen. Only the plan itself forces the number out in five.
 */

import type { Rng } from '../rng.js';

export const BOX_COUNT = 10;
export const BOX_OPENS = 5;
export interface BoxRoom { readonly me: number; readonly opened: readonly { readonly box: number; readonly holds: number }[] }

export const boxesStart = (me: number): BoxRoom => ({ me, opened: [] });
export const boxesWon = (r: BoxRoom): boolean => r.opened.some((o) => o.holds === r.me);
export const boxesOver = (r: BoxRoom): boolean => boxesWon(r) || r.opened.length >= BOX_OPENS;

/** The end of the trail that starts at the player's own box, and how many boxes are on it. */
function trail(r: BoxRoom): { tail: number; n: number; holds: Map<number, number> } {
  const holds = new Map(r.opened.map((o) => [o.box, o.holds]));
  let tail = r.me, n = 1;
  while (holds.has(tail)) { tail = holds.get(tail) as number; n++; }
  return { tail, n, holds };
}

/** Boxes nothing is known about: not opened, not named by any slip, not the player's own. */
function untouched(r: BoxRoom): number[] {
  const seen = new Set<number>([r.me]);
  for (const o of r.opened) { seen.add(o.box); seen.add(o.holds); }
  return Array.from({ length: BOX_COUNT }, (_, i) => i + 1).filter((b) => !seen.has(b));
}

export function boxesOpen(r: BoxRoom, box: number, rng: Rng): BoxRoom {
  if (boxesOver(r) || box < 1 || box > BOX_COUNT || r.opened.some((o) => o.box === box)) return r;
  const { tail, n } = trail(r);
  let holds = box;   // off the trail, a box simply holds its own number: it tells nothing
  if (box === tail) {
    const fresh = untouched(r).filter((b) => b !== box);
    // On the trail the loop is stretched as long as it may be; at five boxes it has to close.
    holds = n < BOX_OPENS && fresh.length ? fresh[Math.floor(rng() * fresh.length)] : r.me;
  }
  return { me: r.me, opened: [...r.opened, { box, holds }] };
}

/** A whole room that fits everything seen and has no loop longer than five. reveal[box - 1] = what it holds. */
export function boxesReveal(r: BoxRoom): number[] {
  const room = Array.from({ length: BOX_COUNT }, (_, i) => i + 1);
  for (const o of r.opened) room[o.box - 1] = o.holds;
  if (boxesWon(r)) return room;
  let { tail, n } = trail(r);
  const fresh = untouched(r);
  while (n < BOX_OPENS && fresh.length) { const next = fresh.pop() as number; room[tail - 1] = next; tail = next; n++; }
  room[tail - 1] = r.me;
  return room;
}

/** Where the player's number was. */
export const boxesHiding = (r: BoxRoom): number => boxesReveal(r).indexOf(r.me) + 1;
