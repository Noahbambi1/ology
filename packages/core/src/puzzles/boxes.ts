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

/*
 * Every valid plan (Noah, 15 Dec 2026). The textbook plan reads a slip as the lid to open
 * next, but any fixed pairing of numbers with boxes works as well ("the box one higher
 * than the number", a memorised table): what matters is that all ten use the same pairing.
 * So the room does not assume one. A `plan` is what the player's own looks have pinned
 * down so far: plan[number] = the box they go to for that number (0: not yet shown). The
 * first time a number comes up, the box they open for it becomes the pairing; after that
 * they must keep to it. A run is several nights with one plan carried through
 * (`boxesNextNight`), and the room prefers slips whose box is already pinned, so a plan
 * that is not really a plan breaks on the second night.
 *
 * Left out, `plan` is the textbook pairing, fully known: the single-night game as it was.
 */

export const BOX_COUNT = 10;
export const BOX_OPENS = 5;
export const BOX_NIGHTS = 3;
export interface BoxLook { readonly box: number; readonly holds: number; /** Was this the box the plan called for? */ readonly on?: boolean }
export interface BoxRoom { readonly me: number; readonly opened: readonly BoxLook[]; readonly plan?: readonly number[] }

const TEXTBOOK = Array.from({ length: BOX_COUNT + 1 }, (_, i) => i);
/** A plan with nothing pinned down yet. */
export const boxesNoPlan = (): number[] => Array<number>(BOX_COUNT + 1).fill(0);
const planOf = (r: BoxRoom) => r.plan ?? TEXTBOOK;

export const boxesStart = (me: number, plan?: readonly number[]): BoxRoom => (plan ? { me, opened: [], plan } : { me, opened: [] });
export const boxesWon = (r: BoxRoom): boolean => r.opened.some((o) => o.holds === r.me);
export const boxesOver = (r: BoxRoom): boolean => boxesWon(r) || r.opened.length >= BOX_OPENS;

/** The number the player is following now, and how many boxes the trail has reached (the next one counted). */
function trail(r: BoxRoom): { tail: number; n: number } {
  const on = r.opened.filter((o) => o.on);
  return { tail: on.length ? on[on.length - 1].holds : r.me, n: on.length + 1 };
}
const isOpen = (r: BoxRoom, box: number) => r.opened.some((o) => o.box === box);
const shown = (r: BoxRoom) => new Set<number>([r.me, ...r.opened.map((o) => o.holds)]);

export function boxesOpen(r: BoxRoom, box: number, rng: Rng): BoxRoom {
  if (boxesOver(r) || box < 1 || box > BOX_COUNT || isOpen(r, box)) return r;
  const plan = [...planOf(r)];
  const { tail, n } = trail(r);
  const due = plan[tail];
  // The box for this number: the one already pinned, or, the first time, any box not yet paired.
  const on = due ? box === due : !plan.includes(box);
  let holds: number;
  if (on) {
    plan[tail] = box;
    const used = shown(r);
    // A slip can go here if its own box is still shut (or not yet paired, with a spare box left to pair it with).
    const spare = Array.from({ length: BOX_COUNT }, (_, i) => i + 1).some((b) => b !== box && !isOpen(r, b) && !plan.includes(b));
    const fits = Array.from({ length: BOX_COUNT }, (_, i) => i + 1).filter((c) => !used.has(c) && (plan[c] ? plan[c] !== box && !isOpen(r, plan[c]) : spare));
    // Slips whose box is already pinned come first: they hold the player to their own plan.
    const pinned = fits.filter((c) => plan[c]);
    const pool = pinned.length ? pinned : fits;
    // The loop is stretched as long as it may be; at five boxes it has to close.
    holds = n < BOX_OPENS && pool.length ? pool[Math.floor(rng() * pool.length)] : r.me;
  } else {
    // Off the plan, a box holds the number paired with it: a loop of one, which tells nothing.
    const own = plan.findIndex((b, c) => c > 0 && b === box);
    if (own > 0) holds = own;
    else { const used = shown(r); const free = Array.from({ length: BOX_COUNT }, (_, i) => i + 1).filter((c) => !used.has(c) && !plan[c]); holds = free.length ? free[Math.floor(rng() * free.length)] : r.me; }
  }
  const next: BoxRoom = { me: r.me, opened: [...r.opened, on ? { box, holds, on } : { box, holds }] };
  return r.plan ? { ...next, plan } : next;
}

/** A whole room, and a whole pairing, that fit everything seen with no loop longer than five. */
export function boxesRoom(r: BoxRoom): { room: number[]; plan: number[] } {
  const plan = [...planOf(r)];
  const room = Array<number>(BOX_COUNT).fill(0);
  for (const o of r.opened) room[o.box - 1] = o.holds;
  const boxes = Array.from({ length: BOX_COUNT }, (_, i) => i + 1);
  const pair = (c: number): number => {
    if (!plan[c]) plan[c] = boxes.find((b) => room[b - 1] === 0 && !plan.includes(b)) ?? boxes.find((b) => !plan.includes(b)) ?? 0;
    return plan[c];
  };
  // A box opened off the plan held a loop of one: its number is paired with it.
  for (const o of r.opened) if (!o.on && !plan[o.holds] && !plan.includes(o.box)) plan[o.holds] = o.box;
  // The trail closes at the next box the plan would have called for.
  if (!boxesWon(r)) room[pair(trail(r).tail) - 1] = r.me;
  // Every number not yet in a box sits in its own: loops of one.
  const placed = new Set(room.filter((x) => x > 0));
  for (let c = 1; c <= BOX_COUNT; c++) if (!placed.has(c)) { const b = pair(c); if (b && room[b - 1] === 0) { room[b - 1] = c; placed.add(c); } }
  // Whatever is left over (numbers whose box was taken) fills the remaining boxes.
  const rest = boxes.filter((b) => room[b - 1] === 0);
  for (let c = 1; c <= BOX_COUNT; c++) if (!placed.has(c)) room[(rest.shift() as number) - 1] = c;
  return { room, plan };
}
/** reveal[box - 1] = what that box holds. */
export const boxesReveal = (r: BoxRoom): number[] => boxesRoom(r).room;

/** Where the player's number was. */
export const boxesHiding = (r: BoxRoom): number => boxesReveal(r).indexOf(r.me) + 1;

/** The player's number for the next night of a run: one whose box they have already pinned, when there is one. */
export function boxesNextNight(plan: readonly number[], last: number, rng: Rng): number {
  const all = Array.from({ length: BOX_COUNT }, (_, i) => i + 1).filter((c) => c !== last);
  const pinned = all.filter((c) => plan[c]);
  const pool = pinned.length ? pinned : all;
  return pool[Math.floor(rng() * pool.length)];
}
