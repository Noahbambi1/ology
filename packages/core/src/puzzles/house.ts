/**
 * The house in one stroke (the house of Santa Claus). Stage 1.
 *
 * A square with both diagonals and a roof: five corners, eight lines. Draw every line
 * exactly once without lifting the pencil. It can be done, but only from one of the two
 * bottom corners: they are the only corners where an odd number of lines meet.
 *
 * Corners: 0 bottom left, 1 bottom right, 2 top right, 3 top left, 4 the roof's peak.
 */

export const HOUSE_CORNERS = 5;
export const HOUSE_LINES: readonly (readonly [number, number])[] = [
  [0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [3, 4], [2, 4],
];
/** The corners visited so far, in order. */
export type HousePath = readonly number[];

export const houseLine = (a: number, b: number): number => HOUSE_LINES.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** Which lines have been drawn. */
export function houseDrawn(path: HousePath): boolean[] {
  const drawn = HOUSE_LINES.map(() => false);
  for (let i = 1; i < path.length; i++) drawn[houseLine(path[i - 1], path[i])] = true;
  return drawn;
}

/** The corners the pencil can go to next. Before the first touch, any corner. */
export function houseMoves(path: HousePath): number[] {
  const all = Array.from({ length: HOUSE_CORNERS }, (_, i) => i);
  if (path.length === 0) return all;
  const at = path[path.length - 1], drawn = houseDrawn(path);
  return all.filter((c) => { const l = houseLine(at, c); return l >= 0 && !drawn[l]; });
}

export const houseGo = (path: HousePath, to: number): HousePath => (houseMoves(path).includes(to) ? [...path, to] : path);
export const houseSolved = (path: HousePath): boolean => path.length === HOUSE_LINES.length + 1;
export const houseStuck = (path: HousePath): boolean => path.length > 0 && !houseSolved(path) && houseMoves(path).length === 0;
