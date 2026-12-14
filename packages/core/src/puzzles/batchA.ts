/**
 * Twelve small cores, one section each. Every one is a fixed, famous puzzle or a dealer
 * with one answer; where there is an opponent it plays perfectly, so a win is a proof.
 */

import type { Rng } from '../rng.js';

// ---------- frogs and toads (stage 1) ----------
// Three frogs on the left hop right, three toads on the right hop left. A hop is one
// step onto the empty stone, or a jump over one animal onto it. Nobody goes backwards.

export type Pad = 'F' | 'T' | null;
export const FROGS_START: readonly Pad[] = ['F', 'F', 'F', null, 'T', 'T', 'T'];
export function frogsLanding(s: readonly Pad[], i: number): number {
  const who = s[i];
  if (!who) return -1;
  const d = who === 'F' ? 1 : -1;
  if (s[i + d] === null) return i + d;
  if (s[i + d] !== undefined && s[i + 2 * d] === null) return i + 2 * d;
  return -1;
}
export function frogsHop(s: readonly Pad[], i: number): readonly Pad[] {
  const to = frogsLanding(s, i);
  if (to < 0) return s;
  const next = [...s]; next[to] = s[i]; next[i] = null;
  return next;
}
export const frogsSolved = (s: readonly Pad[]): boolean => s.join() === ['T', 'T', 'T', null, 'F', 'F', 'F'].join();
export const frogsStuck = (s: readonly Pad[]): boolean => !frogsSolved(s) && s.every((_, i) => frogsLanding(s, i) < 0);

// ---------- the last stone (the 21 game; stage 1) ----------
// Twenty-one stones. Take one, two or three in turn. Whoever takes the last stone wins.

export const TAKE_START = 21;
export const TAKE_MAX = 3;
/** The perfect reply with n stones left: leave a multiple of four if that is possible. */
/** The crow's take. With a winning take it makes it. With none (a multiple of four left) no take is
 *  better than another, so it varies them: a player cannot learn "the crow takes one, I take three". */
export const takeReply = (n: number, rnd: () => number = Math.random): number =>
  n % (TAKE_MAX + 1) === 0 ? 1 + Math.floor(rnd() * Math.min(TAKE_MAX, n)) : n % (TAKE_MAX + 1);

// ---------- nim (stage 2) ----------
// Heaps of three, four and five. Take any number from one heap. The last take wins.

export const NIM_START: readonly number[] = [3, 4, 5];
/** The perfect reply: [heap, how many]. Leaves the heaps' xor at zero whenever it can (any such
 *  take, picked at random). When it cannot, every take loses, so it tries a different one each time. */
export function nimReply(h: readonly number[], rnd: () => number = Math.random): [number, number] {
  const x = h.reduce((a, b) => a ^ b, 0);
  const pick = <T,>(a: readonly T[]): T => a[Math.min(a.length - 1, Math.floor(rnd() * a.length))];
  const good: [number, number][] = [];
  for (let i = 0; i < h.length; i++) if ((h[i] ^ x) < h[i]) good.push([i, h[i] - (h[i] ^ x)]);
  if (good.length) return pick(good);
  const any: [number, number][] = [];
  for (let i = 0; i < h.length; i++) for (let n = 1; n <= h[i]; n++) any.push([i, n]);
  return pick(any);
}

// ---------- the magic square (Lo Shu; stage 2) ----------

export const LOSHU_LINES: readonly (readonly number[])[] = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
/** Each line's total, or null while it has a gap. */
export const loshuSums = (g: readonly (number | null)[]): (number | null)[] =>
  LOSHU_LINES.map((l) => (l.some((i) => g[i] === null) ? null : l.reduce((a, i) => a + (g[i] as number), 0)));
export function loshuJudge(g: readonly (number | null)[]): { won: boolean; full: boolean; off: number } {
  const full = g.every((v) => v !== null) && new Set(g).size === 9;
  const sums = loshuSums(g);
  const off = sums.filter((s) => s !== sums[0]).length;
  return { won: full && sums.every((s) => s === sums[0]), full, off };
}

// ---------- the four cards (Wason's selection task; stage 1) ----------
// Each card has a letter on one side and a number on the other. A rule: "if a card has P
// on one side, it has Q on the other". Which cards must be turned to test it?

export interface WasonDeal {
  /** 0: the rule's "if" is about the letter side (vowel/consonant); 1: about the number side (even/odd). */
  readonly ifSide: 0 | 1;
  /** The "if" value and the "then" value: true is vowel on the letter side, even on the number side. */
  readonly p: boolean;
  readonly q: boolean;
  /** The four cards as they lie: which side is up and its value, plus the text shown. */
  readonly cards: readonly { readonly side: 0 | 1; readonly val: boolean; readonly face: string }[];
}
export const WASON_RUN = 3;
const FACE = [[['K', 'T', 'D', 'R'], ['A', 'E', 'U', 'O']], [['7', '3', '5', '9'], ['4', '8', '2', '6']]] as const;
export const wasonFace = (side: 0 | 1, val: boolean, rng: Rng): string => { const pool = FACE[side][val ? 1 : 0]; return pool[Math.floor(rng() * pool.length)]; };
/** Must this card be turned? Only a card showing P, or one showing not-Q, can break the rule. */
export const wasonNeeded = (d: WasonDeal, i: number): boolean => { const c = d.cards[i]; return c.side === d.ifSide ? c.val === d.p : c.val !== d.q; };
/**
 * The verdict, and what is on each back. A needed card that was left alone turns out to
 * break the rule; everything else is harmless.
 */
export function wasonJudge(d: WasonDeal, turned: readonly boolean[]): { won: boolean; missed: number[]; needless: number[]; backs: boolean[] } {
  const missed: number[] = [], needless: number[] = [];
  const backs = d.cards.map((c, i) => {
    const need = wasonNeeded(d, i);
    if (need && !turned[i]) missed.push(i);
    if (!need && turned[i]) needless.push(i);
    const breaks = need && !turned[i];
    // The back of a card showing the "if" side is a "then" value, and the other way round.
    return c.side === d.ifSide ? (breaks ? !d.q : d.q) : (breaks ? d.p : !d.p);
  });
  return { won: missed.length === 0 && needless.length === 0, missed, needless, backs };
}
/** In a run of three the rule's "if" is not always about the same side, nor always the same value. */
export function wasonDeal(rng: Rng, streak: readonly WasonDeal[] = []): WasonDeal {
  const run = streak.slice(streak.length - (streak.length % WASON_RUN));
  for (let t = 0; t < 200; t++) {
    const ifSide = (rng() < 0.5 ? 0 : 1) as 0 | 1, p = rng() < 0.5, q = rng() < 0.5;
    if (run.some((r) => r.ifSide === ifSide && r.p === p && r.q === q)) continue;
    if (run.length === WASON_RUN - 1 && run.every((r) => r.ifSide === ifSide)) continue;
    const cards = [[0, true], [0, false], [1, true], [1, false]].map(([s, v]) => ({ side: s as 0 | 1, val: v as boolean, face: wasonFace(s as 0 | 1, v as boolean, rng) }));
    for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
    return { ifSide, p, q, cards };
  }
  throw new Error('wason: no deal');
}

// ---------- the three jugs (8, 5 and 3; stage 2) ----------

export const DECANT_CAPS: readonly number[] = [8, 5, 3];
export const DECANT_START: readonly number[] = [8, 0, 0];
export const DECANT_LIMIT = 8;
export function decantPour(s: readonly number[], from: number, to: number): readonly number[] {
  const amount = from === to ? 0 : Math.min(s[from], DECANT_CAPS[to] - s[to]);
  if (amount <= 0) return s;
  const next = [...s]; next[from] -= amount; next[to] += amount;
  return next;
}
export const decantSolved = (s: readonly number[]): boolean => s[0] === 4 && s[1] === 4;

// ---------- Guarini's knights (stage 2) ----------
// A three-by-three board. White knights in the top corners, black in the bottom corners.
// Make them change places. Sixteen moves is the fewest.

export type Knightly = 'W' | 'B' | null;
export const GUARINI_START: readonly Knightly[] = ['W', null, 'W', null, null, null, 'B', null, 'B'];
export const GUARINI_LIMIT = 16;
export function guariniJumps(from: number): number[] {
  const r = Math.floor(from / 3), c = from % 3, out: number[] = [];
  for (const [a, b] of [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]) {
    const y = r + a, x = c + b;
    if (y >= 0 && y < 3 && x >= 0 && x < 3) out.push(y * 3 + x);
  }
  return out;
}
export function guariniMove(b: readonly Knightly[], from: number, to: number): readonly Knightly[] {
  if (!b[from] || b[to] || !guariniJumps(from).includes(to)) return b;
  const next = [...b]; next[to] = b[from]; next[from] = null;
  return next;
}
export const guariniSolved = (b: readonly Knightly[]): boolean => b[0] === 'B' && b[2] === 'B' && b[6] === 'W' && b[8] === 'W';

// ---------- lights out (stage 3) ----------
// Twenty-five lamps, all lit. Pressing one flips it and its four neighbours. Put them all out.

export const LIGHTS_SIDE = 5;
export function lightsPress(g: readonly boolean[], i: number): boolean[] {
  const r = Math.floor(i / LIGHTS_SIDE), c = i % LIGHTS_SIDE, next = [...g];
  for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const y = r + a, x = c + b;
    if (y >= 0 && y < LIGHTS_SIDE && x >= 0 && x < LIGHTS_SIDE) next[y * LIGHTS_SIDE + x] = !next[y * LIGHTS_SIDE + x];
  }
  return next;
}
export const lightsSolved = (g: readonly boolean[]): boolean => g.every((v) => !v);

// ---------- Portia's caskets (Smullyan; stage 2) ----------
// Gold, silver and lead. One holds the portrait. Each lid says where the portrait is or
// is not, and Portia says how many of the three lids tell the truth.

export interface CasketsDeal {
  /** What each lid says: the portrait is (or, with `not`, is not) in casket `about`. */
  readonly says: readonly { readonly about: number; readonly not: boolean }[];
  /** Portia's word: exactly this many lids are true ('most1': at most one). */
  readonly truths: 0 | 1 | 2 | 'most1';
  readonly answer: number;
}
export const CASKETS_RUN = 3;
export const casketTrue = (s: { about: number; not: boolean }, at: number): boolean => (at === s.about) !== s.not;
export function casketsFits(d: Pick<CasketsDeal, 'says' | 'truths'>): number[] {
  return [0, 1, 2].filter((at) => { const n = d.says.filter((s) => casketTrue(s, at)).length; return d.truths === 'most1' ? n <= 1 : n === d.truths; });
}
export function casketsDeal(rng: Rng, streak: readonly CasketsDeal[] = []): CasketsDeal {
  const run = streak.slice(streak.length - (streak.length % CASKETS_RUN));
  for (let t = 0; t < 2000; t++) {
    const says = [0, 1, 2].map(() => ({ about: Math.floor(rng() * 3), not: rng() < 0.5 }));
    const truths = ([0, 1, 1, 2, 'most1'] as const)[Math.floor(rng() * 5)];
    const fits = casketsFits({ says, truths });
    if (fits.length !== 1 || run.some((r) => r.answer === fits[0])) continue;
    // No two lids the same, and no lid that simply names the right casket with everything true.
    if (new Set(says.map((s) => `${s.about}${s.not}`)).size < 3) continue;
    return { says, truths, answer: fits[0] };
  }
  throw new Error('caskets: no deal');
}

// ---------- the census taker (the three daughters; stage 3) ----------
// "The product of their ages is P. The sum is the number on the house next door." The
// census taker looks next door and still cannot tell. "The eldest is asleep." Now he can.

export type Triple = readonly [number, number, number];
export interface CensusDeal { readonly product: number; readonly clue: 'eldest' | 'youngest'; readonly answer: Triple }
export function censusTriples(product: number): Triple[] {
  const out: Triple[] = [];
  for (let a = 1; a * a * a <= product; a++) for (let b = a; a * b * b <= product; b++) if (product % (a * b) === 0) out.push([a, b, product / (a * b)]);
  return out;
}
/** The triples that share their sum with another one: the ones the house number cannot settle. */
export function censusTied(product: number): Triple[] {
  const all = censusTriples(product);
  return all.filter((t) => all.filter((u) => u[0] + u[1] + u[2] === t[0] + t[1] + t[2]).length > 1);
}
const single = (t: Triple, clue: 'eldest' | 'youngest') => (clue === 'eldest' ? t[2] > t[1] : t[0] < t[1]);
export function censusSolve(product: number, clue: 'eldest' | 'youngest'): Triple | null {
  const tied = censusTied(product);
  if (tied.length !== 2) return null;
  const fits = tied.filter((t) => single(t, clue));
  return fits.length === 1 ? fits[0] : null;
}
export function censusDeal(rng: Rng, last?: CensusDeal): CensusDeal {
  const all: CensusDeal[] = [];
  for (const product of [36, 72]) for (const clue of ['eldest', 'youngest'] as const) { const answer = censusSolve(product, clue); if (answer) all.push({ product, clue, answer }); }
  const pool = all.filter((d) => !last || d.product !== last.product || d.clue !== last.clue);
  return pool[Math.floor(rng() * pool.length)];
}
/** 0 right; 1 wrong product; 2 the house number would have settled it; 3 the last remark would not fit. */
export function censusJudge(d: CensusDeal, ages: readonly number[]): { won: boolean; breaks: 0 | 1 | 2 | 3 } {
  const t = [...ages].sort((a, b) => a - b) as unknown as Triple;
  if (t[0] * t[1] * t[2] !== d.product || t.some((n) => !Number.isInteger(n) || n < 1)) return { won: false, breaks: 1 };
  if (!censusTied(d.product).some((u) => u.join() === t.join())) return { won: false, breaks: 2 };
  return single(t, d.clue) ? { won: true, breaks: 0 } : { won: false, breaks: 3 };
}

// ---------- SEND + MORE = MONEY (Dudeney, 1924; stage 3) ----------

export const SEND_LETTERS = ['S', 'E', 'N', 'D', 'M', 'O', 'R', 'Y'] as const;
export type SendMap = Readonly<Partial<Record<string, number>>>;
export function sendJudge(m: SendMap): { won: boolean; full: boolean; send: number; more: number; money: number; clash: boolean; lead: boolean } {
  const full = SEND_LETTERS.every((l) => m[l] !== undefined);
  const word = (w: string) => Number([...w].map((l) => m[l] ?? 0).join(''));
  const send = word('SEND'), more = word('MORE'), money = word('MONEY');
  const clash = new Set(SEND_LETTERS.map((l) => m[l])).size < SEND_LETTERS.length;
  const lead = m.S === 0 || m.M === 0;
  return { won: full && !clash && !lead && send + more === money, full, send, more, money, clash, lead };
}

// ---------- Josephus (stage 3) ----------
// People in a ring. Counting starts at seat 1 and every k-th person still standing steps
// out, round and round. The last one left goes free.

export interface JosephusDeal { readonly n: number; readonly k: number }
export const JOSEPHUS_RUN = 3;
/** The seats in the order they step out (seats are numbered from 1); the last is the survivor. */
export function josephusOrder({ n, k }: JosephusDeal): number[] {
  const ring = Array.from({ length: n }, (_, i) => i + 1), out: number[] = [];
  let at = 0;
  while (ring.length) { at = (at + k - 1) % ring.length; out.push(ring.splice(at, 1)[0]); }
  return out;
}
export const josephusSurvivor = (d: JosephusDeal): number => { const o = josephusOrder(d); return o[o.length - 1]; };
export function josephusDeal(rng: Rng, streak: readonly JosephusDeal[] = []): JosephusDeal {
  const run = streak.slice(streak.length - (streak.length % JOSEPHUS_RUN));
  for (;;) {
    const d = { n: 9 + Math.floor(rng() * 6), k: 2 + Math.floor(rng() * 2) };
    if (run.some((r) => r.n === d.n || josephusSurvivor(r) === josephusSurvivor(d))) continue;
    if (run.length === JOSEPHUS_RUN - 1 && run.every((r) => r.k === d.k)) continue;
    return d;
  }
}
