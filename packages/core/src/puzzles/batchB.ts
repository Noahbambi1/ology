/**
 * Twelve more small cores, weighted to the hard stages. Fixed famous puzzles, or games
 * against an opponent that plays perfectly, so a win is always a proof.
 */

// ---------- peg solitaire (the English board, stage 5; the triangle, stage 3) ----------

export interface PegBoard {
  /** Where each hole is drawn: [x, y]. */
  readonly at: readonly (readonly [number, number])[];
  /** Every jump the board allows: from, over, to. */
  readonly jumps: readonly (readonly [number, number, number])[];
  readonly start: readonly boolean[];
}
function pegBoard(cells: [number, number][], dirs: [number, number][], empty: number, draw: (r: number, c: number) => [number, number]): PegBoard {
  const find = (r: number, c: number) => cells.findIndex(([y, x]) => y === r && x === c);
  const jumps: [number, number, number][] = [];
  cells.forEach(([r, c], from) => { for (const [dr, dc] of dirs) { const over = find(r + dr, c + dc), to = find(r + 2 * dr, c + 2 * dc); if (over >= 0 && to >= 0) jumps.push([from, over, to]); } });
  return { at: cells.map(([r, c]) => draw(r, c)), jumps, start: cells.map((_, i) => i !== empty) };
}
const cross: [number, number][] = [];
for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) if ((r > 1 && r < 5) || (c > 1 && c < 5)) cross.push([r, c]);
/** Thirty-three holes in a cross, the middle one empty. */
export const PEG_ENGLISH = pegBoard(cross, [[0, 1], [0, -1], [1, 0], [-1, 0]], cross.findIndex(([r, c]) => r === 3 && c === 3), (r, c) => [c, r]);
const tri: [number, number][] = [];
for (let r = 0; r < 5; r++) for (let c = 0; c <= r; c++) tri.push([r, c]);
/** Fifteen holes in a triangle, the top one empty. */
export const PEG_TRIANGLE = pegBoard(tri, [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1]], 0, (r, c) => [c - r / 2 + 2, r]);

export const pegMoves = (b: PegBoard, s: readonly boolean[]) => b.jumps.filter(([f, o, t]) => s[f] && s[o] && !s[t]);
export function pegJump(b: PegBoard, s: readonly boolean[], from: number, to: number): readonly boolean[] {
  const j = pegMoves(b, s).find(([f, , t]) => f === from && t === to);
  if (!j) return s;
  const next = [...s]; next[j[0]] = false; next[j[1]] = false; next[j[2]] = true;
  return next;
}
export const pegCount = (s: readonly boolean[]): number => s.filter(Boolean).length;
export const pegSolved = (s: readonly boolean[]): boolean => pegCount(s) === 1;
export const pegStuck = (b: PegBoard, s: readonly boolean[]): boolean => !pegSolved(s) && pegMoves(b, s).length === 0;

// ---------- the Reve's puzzle (Dudeney; stage 5) ----------
// The tower of Hanoi with a fourth peg. Six discs can cross in seventeen moves, no fewer.

export const REVE_DISCS = 6;
export const REVE_LIMIT = 17;
/** Each peg bottom to top; a bigger number is a bigger disc. */
export type Pegs = readonly (readonly number[])[];
export const REVE_START: Pegs = [[6, 5, 4, 3, 2, 1], [], [], []];
export function reveMove(p: Pegs, from: number, to: number): Pegs {
  const a = p[from], b = p[to];
  if (from === to || !a.length || (b.length && b[b.length - 1] < a[a.length - 1])) return p;
  return p.map((peg, i) => (i === from ? peg.slice(0, -1) : i === to ? [...peg, a[a.length - 1]] : peg));
}
export const reveSolved = (p: Pegs): boolean => p[3].length === REVE_DISCS;

// ---------- the code (Mastermind against a codemaker who never commits; stage 5) ----------
// Four pegs, six colours, repeats allowed. The code is not chosen in advance: every reply
// is the one that leaves the most codes still possible. Seven guesses.

export const CODE_LEN = 4;
export const CODE_COLOURS = 6;
export const CODE_LIMIT = 7;
export type Code = readonly number[];
/** [right colour in the right place, right colour in the wrong place]. */
export function codeScore(guess: Code, code: Code): [number, number] {
  let black = 0;
  const g = Array(CODE_COLOURS).fill(0), c = Array(CODE_COLOURS).fill(0);
  for (let i = 0; i < CODE_LEN; i++) { if (guess[i] === code[i]) black++; else { g[guess[i]]++; c[code[i]]++; } }
  return [black, g.reduce((n: number, v: number, k: number) => n + Math.min(v, c[k]), 0)];
}
export function codeAll(): Code[] {
  const out: Code[] = [];
  for (let n = 0; n < CODE_COLOURS ** CODE_LEN; n++) out.push(Array.from({ length: CODE_LEN }, (_, i) => Math.floor(n / CODE_COLOURS ** i) % CODE_COLOURS));
  return out;
}
/** The codemaker's reply to a guess, and the codes it leaves. It admits a full match only when nothing else is left. */
export function codeReply(left: readonly Code[], guess: Code): { score: [number, number]; left: Code[] } {
  const groups = new Map<number, Code[]>();
  for (const c of left) { const [b, w] = codeScore(guess, c); const k = b * 10 + w; (groups.get(k) ?? groups.set(k, []).get(k) as Code[]).push(c); }
  let best = -1, key = -1;
  for (const [k, g] of groups) {
    const size = k === CODE_LEN * 10 ? 0 : g.length;   // a full match is the last resort
    if (size > best || (size === best && k < key)) { best = size; key = k; }
  }
  return { score: [Math.floor(key / 10), key % 10], left: groups.get(key) as Code[] };
}

// ---------- Wythoff's queen (stage 5) ----------
// A queen on a big board moves only left, down, or diagonally down-left. Whoever puts
// her on the corner square wins.

export const WYTHOFF_START: readonly [number, number] = [7, 9];
const cold = new Map<string, boolean>();
/** A cold square is one the player to move loses from. */
export function wythoffCold(x: number, y: number): boolean {
  const k = `${x},${y}`;
  if (cold.has(k)) return cold.get(k) as boolean;
  const v = wythoffMoves(x, y).every(([a, b]) => !wythoffCold(a, b));
  cold.set(k, v);
  return v;
}
export function wythoffMoves(x: number, y: number): [number, number][] {
  const out: [number, number][] = [];
  for (let d = 1; d <= x; d++) out.push([x - d, y]);
  for (let d = 1; d <= y; d++) out.push([x, y - d]);
  for (let d = 1; d <= Math.min(x, y); d++) out.push([x - d, y - d]);
  return out;
}
const pickOne = <T,>(a: readonly T[], rnd: () => number): T => a[Math.min(a.length - 1, Math.floor(rnd() * a.length))];
/** The perfect reply: onto a cold square when there is one. When there is none every move loses, so
 *  the owl tries a different one each time, keeping off the edges and the long diagonal (from
 *  those the corner is one move away) while it can. */
export function wythoffReply(x: number, y: number, rnd: () => number = Math.random): [number, number] {
  const moves = wythoffMoves(x, y), good = moves.filter(([a, b]) => wythoffCold(a, b));
  if (good.length) return pickOne(good, rnd);
  const slow = moves.filter(([a, b]) => a > 0 && b > 0 && a !== b);
  return pickOne(slow.length ? slow : moves, rnd);
}

// ---------- chomp (stage 4) ----------
// A bar of chocolate, four rows of six. A bite takes a square and everything below and
// to the right of it. The top-left square is poisoned: whoever eats it loses.

export const CHOMP_ROWS = 4;
export const CHOMP_COLS = 6;
/** How many squares are left in each row, top row first. */
export type Bar = readonly number[];
export const CHOMP_START: Bar = Array(CHOMP_ROWS).fill(CHOMP_COLS);
export const chompBite = (bar: Bar, r: number, c: number): Bar => (c >= bar[r] ? bar : bar.map((len, i) => (i >= r ? Math.min(len, c) : len)));
export const chompOnlyPoison = (bar: Bar): boolean => bar[0] === 1 && bar.slice(1).every((n) => n === 0);
function chompBites(bar: Bar): [number, number][] {
  const out: [number, number][] = [];
  for (let r = 0; r < bar.length; r++) for (let c = 0; c < bar[r]; c++) if (r || c) out.push([r, c]);
  return out;
}
const chompMemo = new Map<string, boolean>();
/** Can the player to move force the other to eat the poison? */
export function chompWinning(bar: Bar): boolean {
  const k = bar.join();
  if (chompMemo.has(k)) return chompMemo.get(k) as boolean;
  const v = chompBites(bar).some(([r, c]) => !chompWinning(chompBite(bar, r, c)));
  chompMemo.set(k, v);
  return v;
}
/** The perfect reply: a bite that leaves a lost bar (any such bite). When there is none every bite
 *  loses, so the mouse tries a different one each time, from among the smaller bites. Null: only the poison is left. */
export function chompReply(bar: Bar, rnd: () => number = Math.random): [number, number] | null {
  const bites = chompBites(bar);
  if (!bites.length) return null;
  const good = bites.filter(([r, c]) => !chompWinning(chompBite(bar, r, c)));
  if (good.length) return pickOne(good, rnd);
  const left = (b: [number, number]) => chompBite(bar, ...b).reduce((x, y) => x + y, 0);
  return pickOne([...bites].sort((a, b) => left(b) - left(a)).slice(0, 4), rnd);
}

// ---------- Langford's pairs (stage 4) ----------
// Two each of the numbers 1 to 7 in a row of fourteen, so that between the two k's there
// are exactly k other numbers.

export const LANGFORD_N = 7;
export type Row = readonly (number | null)[];
export const LANGFORD_START: Row = Array(2 * LANGFORD_N).fill(null);
/** Put both k's down, the left one at slot i. */
export function langfordPlace(row: Row, k: number, i: number): Row {
  const j = i + k + 1;
  if (row.includes(k) || j >= row.length || row[i] !== null || row[j] !== null) return row;
  const next = [...row]; next[i] = k; next[j] = k;
  return next;
}
export const langfordLift = (row: Row, k: number): Row => row.map((v) => (v === k ? null : v));
export const langfordSolved = (row: Row): boolean => row.every((v) => v !== null);

// ---------- five queens (queens' domination; stage 4) ----------
// Five queens on a chessboard so that every square is held or attacked.

export const GUARD_QUEENS = 5;
export function queensCover(queens: readonly number[]): boolean[] {
  const hit = Array(64).fill(false);
  for (const q of queens) {
    const r = Math.floor(q / 8), c = q % 8;
    for (let s = 0; s < 64; s++) { const y = Math.floor(s / 8), x = s % 8; if (y === r || x === c || Math.abs(y - r) === Math.abs(x - c)) hit[s] = true; }
  }
  return hit;
}
export const queensGuardAll = (queens: readonly number[]): boolean => queens.length <= GUARD_QUEENS && queensCover(queens).every(Boolean);

// ---------- the monkey and the coconuts (stage 4) ----------
// Five sailors and a monkey. In the night each sailor in turn gives the monkey one
// coconut, finds the rest divides exactly by five, hides his fifth and puts the rest back.
// In the morning what is left divides exactly by five. The smallest pile?

export const COCONUT_SAILORS = 5;
/** The pile each sailor finds; `stuck` is the first who cannot do it (5: the morning), or -1. */
export function coconutNight(pile: number): { found: number[]; stuck: number } {
  const found: number[] = [];
  let n = pile;
  for (let s = 0; s < COCONUT_SAILORS; s++) {
    found.push(n);
    if (n < 1 || (n - 1) % 5 !== 0) return { found, stuck: s };
    n = ((n - 1) / 5) * 4;
  }
  found.push(n);
  return { found, stuck: n > 0 && n % 5 === 0 ? -1 : COCONUT_SAILORS };
}
export const COCONUT_ANSWER = 3121;
export const coconutJudge = (pile: number): { won: boolean; works: boolean } => ({ won: pile === COCONUT_ANSWER, works: Number.isInteger(pile) && coconutNight(pile).stuck < 0 });

// ---------- Conway's wizards (stage 6) ----------
// A: "I have some children. Their ages are whole numbers. They add up to the number of
// this bus and multiply to my own age." B, who knows the bus number: "If you told me your
// age and how many children, could I work out their ages?" A: "No." B: "Then I know your age."

/** For one bus number: every age A could have for which age and head-count together do not settle the children's ages. */
export function wizardAges(bus: number): number[] {
  const seen = new Map<string, number>();
  const walk = (left: number, max: number, count: number, product: number) => {
    if (left === 0) { const k = `${product}/${count}`; seen.set(k, (seen.get(k) ?? 0) + 1); return; }
    for (let a = Math.min(left, max); a >= 1; a--) walk(left - a, a, count + 1, product * a);
  };
  walk(bus, bus, 0, 1);
  return [...new Set([...seen].filter(([, n]) => n > 1).map(([k]) => Number(k.split('/')[0])))].sort((a, b) => a - b);
}
export const BUS_ANSWER: readonly [number, number] = [12, 48];
export const BUS_MAX = 30;
/** 0 right; 1 A would have said yes; 2 B would still not know the age. */
export function busJudge(bus: number, age: number): { won: boolean; breaks: 0 | 1 | 2 } {
  if (!Number.isInteger(bus) || bus < 1 || bus > BUS_MAX) return { won: false, breaks: bus > BUS_MAX ? 2 : 1 };
  const ages = wizardAges(bus);
  if (!ages.includes(age)) return { won: false, breaks: 1 };
  return ages.length === 1 ? { won: true, breaks: 0 } : { won: false, breaks: 2 };
}

// ---------- the spinning table (Martin Gardner; stage 6) ----------
// Four glasses at the corners of a square table, each upright or upside down, unseen.
// Reach for two (side by side, or across), feel them, leave each either way up. If all
// four then match, a bell rings. Otherwise the table spins and you have lost your bearings.
// The table is not fixed in advance: it is whatever is worst for the player and still
// fits everything felt so far. Five turns are enough, and no fewer.

export const TABLE_TURNS = 5;
export type Reach = 'side' | 'across';
/** Every arrangement still possible: four bits each (1 upright), never all alike, closed under turning the table. */
export type TableSet = readonly number[];
export const TABLE_START: TableSet = Array.from({ length: 14 }, (_, i) => i + 1);
const other = (r: Reach) => (r === 'side' ? 1 : 2);
const turnTable = (c: number) => ((c << 1) & 15) | (c >> 3);
const bit = (c: number, i: number) => ((c >> i) & 1) === 1;
/** The pairs the two hands could find. */
export function tableFeels(s: TableSet, reach: Reach): [boolean, boolean][] {
  const seen = new Set(s.map((c) => (bit(c, 0) ? 2 : 0) + (bit(c, other(reach)) ? 1 : 0)));
  return [...seen].sort().map((k) => [k >= 2, k % 2 === 1]);
}
/** What is still possible after feeling `felt` and leaving the two glasses as `set`. Empty: the bell must ring. */
export function tableAfter(s: TableSet, reach: Reach, felt: readonly [boolean, boolean], set: readonly [boolean, boolean]): TableSet {
  const j = other(reach), out = new Set<number>();
  for (const c of s) {
    if (bit(c, 0) !== felt[0] || bit(c, j) !== felt[1]) continue;
    let n = (c & ~1 & ~(1 << j)) | (set[0] ? 1 : 0) | (set[1] ? 1 << j : 0);
    if (n === 0 || n === 15) continue;
    for (let k = 0; k < 4; k++) { out.add(n); n = turnTable(n); }
  }
  return [...out].sort((a, b) => a - b);
}
const SETS: [boolean, boolean][] = [[true, true], [true, false], [false, true], [false, false]];
const tableMemo = new Map<string, boolean>();
function tableWithin(s: TableSet, k: number): boolean {
  if (s.length === 0) return true;
  if (k === 0) return false;
  const key = `${s.join()}/${k}`;
  if (tableMemo.has(key)) return tableMemo.get(key) as boolean;
  const v = (['side', 'across'] as Reach[]).some((r) => tableFeels(s, r).every((f) => SETS.some((x) => tableWithin(tableAfter(s, r, f, x), k - 1))));
  tableMemo.set(key, v);
  return v;
}
/** How many turns a perfect player needs for sure from here (99: more than eight). */
export function tableDepth(s: TableSet): number {
  for (let k = 0; k <= 8; k++) if (tableWithin(s, k)) return k;
  return 99;
}
/** What the hands find: whichever possible pair leaves the player furthest from the bell. */
export function tableFeel(s: TableSet, reach: Reach): [boolean, boolean] {
  let best: [boolean, boolean] = [true, true], worst = -1;
  for (const f of tableFeels(s, reach)) {
    const need = Math.min(...SETS.map((x) => tableDepth(tableAfter(s, reach, f, x))));
    if (need > worst) { worst = need; best = f; }
  }
  return best;
}

// ---------- the Icosian game (Hamilton, 1857; stage 3) ----------
// Twenty towns at the corners of a dodecahedron. Visit every town once and come home.

export const ICOSIAN_TOWNS = 20;
/** Towns 0-4 the outer ring, 5-14 the middle ring, 15-19 the inner ring. */
export const ICOSIAN_ROADS: readonly (readonly [number, number])[] = (() => {
  const roads: [number, number][] = [];
  for (let i = 0; i < 5; i++) { roads.push([i, (i + 1) % 5], [15 + i, 15 + ((i + 1) % 5)], [i, 5 + 2 * i], [15 + i, 5 + 2 * i + 1]); }
  for (let j = 0; j < 10; j++) roads.push([5 + j, 5 + ((j + 1) % 10)]);
  return roads;
})();
export const icosianNext = (town: number): number[] => ICOSIAN_ROADS.filter(([a, b]) => a === town || b === town).map(([a, b]) => (a === town ? b : a));
/** Where the traveller can go: an unvisited neighbour, or home once every town has been seen. */
export function icosianMoves(path: readonly number[]): number[] {
  if (path.length === 0) return Array.from({ length: ICOSIAN_TOWNS }, (_, i) => i);
  if (icosianSolved(path)) return [];
  const near = icosianNext(path[path.length - 1]);
  return path.length === ICOSIAN_TOWNS ? near.filter((t) => t === path[0]) : near.filter((t) => !path.includes(t));
}
export const icosianGo = (path: readonly number[], to: number): readonly number[] => (icosianMoves(path).includes(to) ? [...path, to] : path);
export const icosianSolved = (path: readonly number[]): boolean => path.length === ICOSIAN_TOWNS + 1;
export const icosianStuck = (path: readonly number[]): boolean => path.length > 0 && !icosianSolved(path) && icosianMoves(path).length === 0;
