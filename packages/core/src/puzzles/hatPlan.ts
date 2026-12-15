/**
 * The hat line, with the plan written by the player (Noah, 15 Dec 2026). Stage 4.
 *
 * Six in a line, each seeing only the hats in front; from the back, each says black or
 * white. The player types a plan in their own words. A language model only translates it
 * into the small formal syntax below (`parsePlan`); the six then follow it to the letter,
 * good or bad (`planRun`), and the hats are whichever line-up the plan does worst on
 * (`planJudge`). So a plan wins only if it frees the five in front for every one of the
 * 64 line-ups, and a mistranslation can never hand out a win the formal plan does not earn.
 *
 * A plan is two rules: what the one at the back says, and what everyone else says.
 *   back: EXPR; rest: EXPR
 * An EXPR works out to a colour (black is true), a number or a truth value:
 *   black  white                 the two colours
 *   back                         the word the back said
 *   last                         the word said just before mine
 *   front                        the hat directly in front of me
 *   evencolour  oddcolour        the colour I see an even / odd number of (a guess when both are)
 *   guess                        nothing to go on: a guess, which the hats punish
 *   0 1 2 …                      whole numbers
 *   seen(C)                      how many C hats I see in front (C: black, white, all, or
 *                                same / other: the colour the back said / the other one)
 *   heard(C)                     how many times C was said behind me, the back's word included
 *   said(C)                      the same, leaving the back's word out
 *   odd(N) even(N)  add(N,N) sub(N,N)  gt(N,N) lt(N,N)
 *   eq(X,Y)  not(X)  and(X,Y)  or(X,Y)  xor(X,Y)  if(X,A,B)
 * A rule that works out to true says "black", false "white"; anything else is a guess.
 *
 * `true` is black throughout. Index 0 is the front of the line.
 */

import type { Rng } from '../rng.js';
import { HAT_LINE } from './hatLine.js';

export type PlanExpr =
  | { readonly t: 'colour'; readonly black: boolean }
  | { readonly t: 'back' | 'last' | 'front' | 'guess' | 'evencolour' | 'oddcolour' }
  | { readonly t: 'num'; readonly n: number }
  | { readonly t: 'seen' | 'heard' | 'said'; readonly of: 'black' | 'white' | 'all' | 'same' | 'other' }
  | { readonly t: 'odd' | 'even' | 'not'; readonly x: PlanExpr }
  | { readonly t: 'add' | 'sub' | 'gt' | 'lt' | 'eq' | 'and' | 'or' | 'xor'; readonly a: PlanExpr; readonly b: PlanExpr }
  | { readonly t: 'if'; readonly c: PlanExpr; readonly a: PlanExpr; readonly b: PlanExpr };

export interface HatPlan { readonly back: PlanExpr; readonly rest: PlanExpr }

const ATOMS = new Set(['back', 'last', 'front', 'guess', 'evencolour', 'oddcolour']);
const COUNTS = new Set(['seen', 'heard', 'said']);
const ONE = new Set(['odd', 'even', 'not']);
const TWO = new Set(['add', 'sub', 'gt', 'lt', 'eq', 'and', 'or', 'xor']);
const MAX_NODES = 60;

function parseExpr(src: string): PlanExpr | null {
  const s = src.replace(/\s+/g, '').toLowerCase();
  let i = 0, nodes = 0;
  const name = () => { const m = /^[a-z]+/.exec(s.slice(i)); if (!m) return null; i += m[0].length; return m[0]; };
  const eat = (c: string) => (s[i] === c ? (i++, true) : false);
  const expr = (): PlanExpr | null => {
    if (++nodes > MAX_NODES) return null;
    const num = /^\d{1,2}/.exec(s.slice(i));
    if (num) { i += num[0].length; return { t: 'num', n: Number(num[0]) }; }
    const w = name();
    if (!w) return null;
    if (w === 'black' || w === 'white') return { t: 'colour', black: w === 'black' };
    if (w === 'true' || w === 'false') return { t: 'colour', black: w === 'true' };
    if (ATOMS.has(w)) return { t: w as 'back' };
    if (!eat('(')) return null;
    let out: PlanExpr | null = null;
    if (COUNTS.has(w)) {
      const of = name();
      if (of === 'black' || of === 'white' || of === 'all' || of === 'same' || of === 'other') out = { t: w as 'seen', of };
    } else if (ONE.has(w)) {
      const x = expr();
      if (x) out = { t: w as 'odd', x };
    } else if (TWO.has(w)) {
      const a = expr(); if (!a || !eat(',')) return null;
      const b = expr();
      if (b) out = { t: w as 'add', a, b };
    } else if (w === 'if') {
      const c = expr(); if (!c || !eat(',')) return null;
      const a = expr(); if (!a || !eat(',')) return null;
      const b = expr();
      if (b) out = { t: 'if', c, a, b };
    }
    return out && eat(')') ? out : null;
  };
  const e = expr();
  return e && i === s.length ? e : null;
}

/** Read `back: EXPR; rest: EXPR`. Null for anything else. */
export function parsePlan(src: string): HatPlan | null {
  if (typeof src !== 'string' || src.length > 700) return null;
  const m = /^\s*back\s*:(.*);\s*rest\s*:(.*?);?\s*$/is.exec(src);
  if (!m) return null;
  const back = parseExpr(m[1]), rest = parseExpr(m[2]);
  if (!back || !rest) return null;
  // The back hears nothing: a rule for the back that leans on a word is not a rule.
  const leans = (e: PlanExpr): boolean => e.t === 'back' || e.t === 'last' || e.t === 'heard' || e.t === 'said' || (e.t === 'seen' && (e.of === 'same' || e.of === 'other'))
    || ('x' in e && leans(e.x)) || ('a' in e && (leans(e.a) || leans(e.b))) || ('c' in e && leans(e.c));
  return leans(back) ? null : { back, rest };
}

export function formatExpr(e: PlanExpr): string {
  switch (e.t) {
    case 'colour': return e.black ? 'black' : 'white';
    case 'num': return String(e.n);
    case 'back': case 'last': case 'front': case 'guess': case 'evencolour': case 'oddcolour': return e.t;
    case 'seen': case 'heard': case 'said': return `${e.t}(${e.of})`;
    case 'odd': case 'even': case 'not': return `${e.t}(${formatExpr(e.x)})`;
    case 'if': return `if(${formatExpr(e.c)},${formatExpr(e.a)},${formatExpr(e.b)})`;
    default: return `${e.t}(${formatExpr(e.a)},${formatExpr(e.b)})`;
  }
}
export const formatPlan = (p: HatPlan) => `back: ${formatExpr(p.back)}; rest: ${formatExpr(p.rest)}`;

type Val = boolean | number | null;
interface Ctx { readonly seen: readonly boolean[]; readonly heard: readonly boolean[] }

function val(e: PlanExpr, c: Ctx): Val {
  const count = (xs: readonly boolean[], of: 'black' | 'white' | 'all' | 'same' | 'other'): number | null => {
    if (of === 'all') return xs.length;
    if (of === 'same' || of === 'other') { const b = c.heard[0]; return b === undefined ? null : xs.filter((x) => x === (of === 'same' ? b : !b)).length; }
    return xs.filter((x) => x === (of === 'black')).length;
  };
  const num = (x: PlanExpr) => { const v = val(x, c); return typeof v === 'number' ? v : null; };
  const truth = (x: PlanExpr) => { const v = val(x, c); return typeof v === 'boolean' ? v : null; };
  switch (e.t) {
    case 'colour': return e.black;
    case 'num': return e.n;
    case 'guess': return null;
    case 'evencolour': case 'oddcolour': {
      const black = c.seen.filter(Boolean).length, white = c.seen.length - black;
      if (black % 2 === white % 2) return null;           // both even or both odd: nothing to say
      return (black % 2 === 0) === (e.t === 'evencolour');
    }
    case 'back': return c.heard[0] ?? null;
    case 'last': return c.heard[c.heard.length - 1] ?? null;
    case 'front': return c.seen[c.seen.length - 1] ?? null;
    case 'seen': return count(c.seen, e.of);
    case 'heard': return count(c.heard, e.of);
    case 'said': return count(c.heard.slice(1), e.of);
    case 'odd': { const n = num(e.x); return n === null ? null : n % 2 === 1; }
    case 'even': { const n = num(e.x); return n === null ? null : n % 2 === 0; }
    case 'not': { const b = truth(e.x); return b === null ? null : !b; }
    case 'add': case 'sub': case 'gt': case 'lt': {
      const a = num(e.a), b = num(e.b);
      if (a === null || b === null) return null;
      return e.t === 'add' ? a + b : e.t === 'sub' ? a - b : e.t === 'gt' ? a > b : a < b;
    }
    case 'eq': { const a = val(e.a, c), b = val(e.b, c); return a === null || b === null || typeof a !== typeof b ? null : a === b; }
    case 'and': case 'or': case 'xor': {
      const a = truth(e.a), b = truth(e.b);
      if (a === null || b === null) return null;
      return e.t === 'and' ? a && b : e.t === 'or' ? a || b : a !== b;
    }
    case 'if': { const k = truth(e.c); return k === null ? null : val(k ? e.a : e.b, c); }
  }
}

export interface PlanLine {
  readonly hats: readonly boolean[];
  /** What each of the six says. A guess comes out as the wrong colour. */
  readonly words: readonly boolean[];
  /** Who had nothing to go on under the plan. */
  readonly guessed: readonly boolean[];
  readonly free: readonly boolean[];
  /** How many of the five in front named their own hat. */
  readonly saved: number;
}

/**
 * The six follow the plan to the letter on this line-up. With `me` and `word`, the one in
 * that place says that word instead, and everyone in front hears it and carries on.
 */
export function planRun(plan: HatPlan, hats: readonly boolean[], me = -1, word = false): PlanLine {
  const n = hats.length;
  const words = Array<boolean>(n).fill(false), guessed = Array<boolean>(n).fill(false);
  const heard: boolean[] = [];
  for (let i = n - 1; i >= 0; i--) {
    if (i === me) words[i] = word;
    else {
      const v = val(i === n - 1 ? plan.back : plan.rest, { seen: hats.slice(0, i), heard });
      if (typeof v === 'boolean') words[i] = v; else { guessed[i] = true; words[i] = !hats[i]; }
    }
    heard.push(words[i]);
  }
  const free = words.map((w, i) => w === hats[i]);
  return { hats, words, guessed, free, saved: free.slice(0, n - 1).filter(Boolean).length };
}

export interface PlanVerdict {
  /** The five in front walk free whatever the hats. */
  readonly won: boolean;
  /** The line-up shown: one the plan does worst on (any line-up, when it never fails). */
  readonly line: PlanLine;
  /** The fewest of the five the plan ever saves. */
  readonly least: number;
  /** A losing plan that has the heart of it: the back's word tells odd from even, or only one is ever lost. */
  readonly close: boolean;
}

const ALL = (n: number) => Array.from({ length: 1 << n }, (_, bits) => Array.from({ length: n }, (_, i) => Boolean(bits & (1 << i))));

/** Does the back's word say whether the black hats in front are odd or even, and nothing else? */
export function planSignals(plan: HatPlan, n = HAT_LINE): boolean {
  const byParity: (boolean | null | undefined)[] = [undefined, undefined];
  for (const front of ALL(n - 1)) {
    const v = val(plan.back, { seen: front, heard: [] });
    if (typeof v !== 'boolean') return false;
    const p = front.filter(Boolean).length % 2;
    if (byParity[p] === undefined) byParity[p] = v; else if (byParity[p] !== v) return false;
  }
  return byParity[0] !== byParity[1];
}

/** Try the plan on every line-up; the hats are one it does worst on. */
export function planJudge(plan: HatPlan, rng: Rng, n = HAT_LINE): PlanVerdict {
  const runs = ALL(n).map((hats) => planRun(plan, hats));
  const least = Math.min(...runs.map((r) => r.saved));
  const worst = runs.filter((r) => r.saved === least);
  const won = least === n - 1;
  return { won, line: worst[Math.floor(rng() * worst.length)], least, close: !won && (planSignals(plan, n) || least >= n - 2) };
}

/**
 * A line for the player to stand in, the others following the plan. For a plan that can
 * fail, it is a line-up the player's own word cannot rescue (moving them to another place
 * if theirs has none), and among those one the plan does worst on. A plan that never fails
 * gets any line-up at the place asked for.
 */
export function planDeal(plan: HatPlan, me: number, rng: Rng, n = HAT_LINE): { hats: readonly boolean[]; me: number } {
  const at = (place: number) => {
    const scored = ALL(n).map((hats) => ({
      hats,
      followed: planRun(plan, hats).saved,
      rescued: Math.max(planRun(plan, hats, place, true).saved, planRun(plan, hats, place, false).saved),
    }));
    const tight = Math.min(...scored.map((x) => x.rescued));
    let pool = scored.filter((x) => x.rescued === tight);
    const least = Math.min(...pool.map((x) => x.followed));
    pool = pool.filter((x) => x.followed === least);
    return { tight, hats: pool[Math.floor(rng() * pool.length)].hats, me: place };
  };
  const mine = at(me);
  if (mine.tight < n - 1 || mine.hats === undefined) return mine;
  // Nothing fails from here whatever the player says. Does it from anywhere else?
  const places = Array.from({ length: n }, (_, i) => i).filter((i) => i !== me).sort(() => rng() - 0.5);
  for (const place of places) { const other = at(place); if (other.tight < n - 1) return other; }
  return mine;
}

/** What the player's place hears before its turn: the words behind it, back first, under the plan. */
export function planHeard(plan: HatPlan, hats: readonly boolean[], me: number): boolean[] {
  const line = planRun(plan, hats);
  const out: boolean[] = [];
  for (let i = hats.length - 1; i > me; i--) out.push(line.words[i]);
  return out;
}

/** Two plans are the same plan when the six say the same words on every line-up. */
export function planSame(a: HatPlan, b: HatPlan, n = HAT_LINE): boolean {
  return ALL(n).every((hats) => { const x = planRun(a, hats), y = planRun(b, hats); return x.words.every((w, i) => w === y.words[i] && x.guessed[i] === y.guessed[i]); });
}

/* ---- the plan said back in plain words, so the player can see what the line understood ---- */

const C = { black: 'black', white: 'white', all: '', same: '', other: '' } as const;
const OF = (of: 'same' | 'other') => (of === 'same' ? 'the colour the back said' : 'the colour the back did not say');
function numWords(e: PlanExpr): string {
  switch (e.t) {
    case 'num': return String(e.n);
    case 'seen': return e.of === 'same' || e.of === 'other' ? `the number of hats they see of ${OF(e.of)}` : `the number of ${C[e.of]} hats they see`.replace('  ', ' ');
    case 'heard': if (e.of === 'same' || e.of === 'other') return `the number of times ${OF(e.of)} was said behind them`;
      return e.of === 'all' ? 'the number of words said behind them' : `the number of times “${e.of}” was said behind them`;
    case 'said': if (e.of === 'same' || e.of === 'other') return `the number of times ${OF(e.of)} was said behind them (not counting the back’s)`;
      return e.of === 'all' ? 'the number of words said behind them (not counting the back’s)' : `the number of times “${e.of}” was said behind them (not counting the back’s)`;
    case 'add': return `${numWords(e.a)} plus ${numWords(e.b)}`;
    case 'sub': return `${numWords(e.a)} minus ${numWords(e.b)}`;
    default: return truthWords(e);
  }
}
function truthWords(e: PlanExpr): string {
  switch (e.t) {
    case 'colour': return e.black ? 'black' : 'white';
    case 'back': return 'the back said “black”';
    case 'last': return 'the one behind them said “black”';
    case 'front': return 'the hat in front of them is black';
    case 'guess': return 'a guess';
    case 'evencolour': return 'black is the colour they see an even number of';
    case 'oddcolour': return 'black is the colour they see an odd number of';
    case 'odd': return `${numWords(e.x)} is odd`;
    case 'even': return `${numWords(e.x)} is even`;
    case 'not': return `it is not so that ${truthWords(e.x)}`;
    case 'gt': return `${numWords(e.a)} is more than ${numWords(e.b)}`;
    case 'lt': return `${numWords(e.a)} is fewer than ${numWords(e.b)}`;
    case 'eq': return `“${numWords(e.a)}” matches “${numWords(e.b)}”`;
    case 'and': return `${truthWords(e.a)}, and ${truthWords(e.b)}`;
    case 'or': return `${truthWords(e.a)}, or ${truthWords(e.b)}`;
    case 'xor': return `exactly one of these holds: ${truthWords(e.a)}; ${truthWords(e.b)}`;
    case 'if': return `(${sayWords(e)})`;
    default: return numWords(e);
  }
}
function sayWords(e: PlanExpr): string {
  switch (e.t) {
    case 'colour': return `says “${e.black ? 'black' : 'white'}”`;
    case 'back': return 'says what the back said';
    case 'last': return 'says what the one behind them said';
    case 'front': return 'says the colour of the hat in front of them';
    case 'guess': return 'guesses';
    case 'evencolour': return 'says the colour they see an even number of';
    case 'oddcolour': return 'says the colour they see an odd number of';
    case 'if':
      if (e.a.t === 'colour' && e.b.t === 'colour' && e.a.black !== e.b.black) return `says “${e.a.black ? 'black' : 'white'}” if ${truthWords(e.c)}, and “${e.b.black ? 'black' : 'white'}” if not`;
      return `if ${truthWords(e.c)}: ${sayWords(e.a)}; otherwise: ${sayWords(e.b)}`;
    case 'not': if (e.x.t === 'back' || e.x.t === 'last' || e.x.t === 'front' || e.x.t === 'evencolour' || e.x.t === 'oddcolour') return sayWords(e.x).replace('says', 'says the opposite of');
      return `says “black” unless ${truthWords(e.x)}`;
    default: return `says “black” if ${truthWords(e)}, and “white” if not`;
  }
}
/** The plan as the line understood it, one sentence for the back and one for the rest. */
export const planWords = (p: HatPlan): [string, string] => [`The one at the back ${sayWords(p.back)}.`, `Everyone else ${sayWords(p.rest)}.`];

/* ------------------------------------------------------------------------------------
 * The signal alone (Noah, 15 Dec 2026: "the back prisoner calls black if he sees even
 * black hats is sufficient; the user still needs to get their own hat right"). The player
 * tells the six only what the one at the back says. The other five are perfect reasoners
 * who know that rule: each names their own hat whenever the back's word, the hats in
 * front and the words behind settle it, and otherwise has nothing to go on. The player
 * then stands in the line and has to reason as well as they do.
 * ---------------------------------------------------------------------------------- */

/** Read `back: EXPR` (a `rest:` after it is allowed and ignored). */
export function parseSignal(src: string): PlanExpr | null {
  if (typeof src !== 'string' || src.length > 700) return null;
  const full = parsePlan(src);
  if (full) return full.back;
  const m = /^\s*back\s*:([^;]*);?\s*$/i.exec(src);
  if (!m) return null;
  return parsePlan(`back:${m[1]}; rest: white`)?.back ?? null;
}
export const formatSignal = (back: PlanExpr) => `back: ${formatExpr(back)}`;
/** The signal said back in plain words. */
export const signalWords = (back: PlanExpr) => `The one at the back ${sayWords(back)}.`;

/** What the back says under the rule; with nothing to go on, "white". */
const backWord = (back: PlanExpr, hats: readonly boolean[]) => { const v = val(back, { seen: hats.slice(0, hats.length - 1), heard: [] }); return typeof v === 'boolean' ? v : false; };

/**
 * Everyone reasoning perfectly from the back's rule: for each line-up, what each of the
 * six says. A place that cannot be sure says "white" (and everyone knows that it would).
 */
function reasoned(back: PlanExpr, n: number): { worlds: boolean[][]; words: boolean[][]; sure: boolean[][] } {
  const worlds = ALL(n);
  const words = worlds.map(() => Array<boolean>(n).fill(false)), sure = worlds.map(() => Array<boolean>(n).fill(true));
  worlds.forEach((w, k) => { words[k][n - 1] = backWord(back, w); });
  const key = (k: number, i: number) => `${worlds[k].slice(0, i).map(Number).join('')}|${words[k].slice(i + 1).map(Number).join('')}`;
  for (let i = n - 2; i >= 0; i--) {
    const groups = new Map<string, number[]>();
    worlds.forEach((_, k) => { const g = key(k, i); groups.set(g, [...(groups.get(g) ?? []), k]); });
    for (const ks of groups.values()) {
      const same = ks.every((k) => worlds[k][i] === worlds[ks[0]][i]);
      for (const k of ks) { words[k][i] = same ? worlds[k][i] : false; sure[k][i] = same; }
    }
  }
  return { worlds, words, sure };
}

/**
 * The line played out under the signal. With `me` and `word`, that place says that word,
 * and those in front take it for what a perfect reasoner would have said there.
 */
export function signalRun(back: PlanExpr, hats: readonly boolean[], me = -1, word = false): PlanLine {
  const n = hats.length;
  const model = reasoned(back, n);
  const words = Array<boolean>(n).fill(false), guessed = Array<boolean>(n).fill(false);
  for (let i = n - 1; i >= 0; i--) {
    if (i === me) { words[i] = word; continue; }
    if (i === n - 1) { words[i] = backWord(back, hats); continue; }
    // Every line-up that looks and sounds like this one from place i.
    const fits = model.worlds.map((_, k) => k).filter((k) => model.worlds[k].slice(0, i).every((h, j) => h === hats[j]) && model.words[k].slice(i + 1).every((w, j) => w === words[i + 1 + j]));
    const settled = fits.length > 0 && fits.every((k) => model.worlds[k][i] === model.worlds[fits[0]][i]);
    if (settled) words[i] = model.worlds[fits[0]][i]; else { guessed[i] = true; words[i] = !hats[i]; }
  }
  const free = words.map((w, i) => w === hats[i]);
  return { hats, words, guessed, free, saved: free.slice(0, n - 1).filter(Boolean).length };
}

/** Does the signal free the five in front on every line-up, when all reason perfectly? And is it close? */
export function signalJudge(back: PlanExpr, n = HAT_LINE): { sound: boolean; least: number; close: boolean } {
  const least = Math.min(...ALL(n).map((hats) => signalRun(back, hats).saved));
  return { sound: least === n - 1, least, close: least < n - 1 && least >= n - 3 };
}

/** A line for the player to stand in under the signal: as `planDeal`, one their own word cannot rescue when the signal can fail. */
export function signalDeal(back: PlanExpr, me: number, rng: Rng, n = HAT_LINE): { hats: readonly boolean[]; me: number } {
  const at = (place: number) => {
    const scored = ALL(n).map((hats) => ({ hats, followed: signalRun(back, hats).saved, rescued: Math.max(signalRun(back, hats, place, true).saved, signalRun(back, hats, place, false).saved) }));
    const tight = Math.min(...scored.map((x) => x.rescued));
    let pool = scored.filter((x) => x.rescued === tight);
    const least = Math.min(...pool.map((x) => x.followed));
    pool = pool.filter((x) => x.followed === least);
    return { tight, hats: pool[Math.floor(rng() * pool.length)].hats, me: place };
  };
  const mine = at(me);
  if (mine.tight < n - 1) return mine;
  const places = Array.from({ length: n }, (_, i) => i).filter((i) => i !== me).sort(() => rng() - 0.5);
  for (const place of places) { const other = at(place); if (other.tight < n - 1) return other; }
  return mine;
}

/** What the player's place hears before its turn under the signal: back first. */
export function signalHeard(back: PlanExpr, hats: readonly boolean[], me: number): boolean[] {
  const line = signalRun(back, hats);
  const out: boolean[] = [];
  for (let i = hats.length - 1; i > me; i--) out.push(line.words[i]);
  return out;
}

/** Two signals are the same when the back says the same word for every five hats. */
export const signalSame = (a: PlanExpr, b: PlanExpr, n = HAT_LINE) => ALL(n - 1).every((front) => backWord(a, [...front, false]) === backWord(b, [...front, false]));
