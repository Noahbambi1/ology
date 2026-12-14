/**
 * The two guards, asked freely.
 *
 * The player types any question. Something outside the core (a small parser here, a
 * language model on the server) turns the words into an `Asked`: a tiny formal question.
 * Everything that matters is decided here, from that formal question alone: what the
 * dragon replies, and whether the player may live. A translator can misread a sentence,
 * but it can never hand out a win, because it never sees or chooses an answer.
 *
 * As in `guards.ts`, the world is never fixed in advance. The reply is always one some
 * world supports, chosen to leave the door open whenever it can be, and the door the
 * player walks through is wrong if any world still allows that. So one win is a proof.
 */

import type { Rng } from '../rng.js';
import { pick } from '../rng.js';
import { GUARDS_WORLDS, type GuardsVerdict, type GuardsWorld, type Side } from './guards.js';

/** Who a question talks about. "you" is the dragon being asked; left and right are by position. */
export type Who = 'you' | 'other' | 'left' | 'right';

/** Something that is true or false. */
export type AskClaim =
  | { readonly t: 'const'; readonly v: boolean }
  | { readonly t: 'safe'; readonly door: Side }
  | { readonly t: 'liar'; readonly who: Who }
  | { readonly t: 'not'; readonly x: AskClaim }
  | { readonly t: 'and' | 'or' | 'same'; readonly a: AskClaim; readonly b: AskClaim }
  /** "`who` would say yes, if asked whether x." */
  | { readonly t: 'says'; readonly who: Who; readonly x: AskClaim };

/** Something that is one of two things: a door, or a dragon. */
export type AskChoice =
  | { readonly t: 'door'; readonly safe: boolean }
  | { readonly t: 'dragon'; readonly liar: boolean }
  /** "The one `who` would point to, if asked x." */
  | { readonly t: 'says'; readonly who: Who; readonly x: AskChoice };

export type Asked =
  | { readonly kind: 'claim'; readonly x: AskClaim }
  | { readonly kind: 'choice'; readonly x: AskChoice };

/** What a dragon can do in reply. */
export type Reply = 'yes' | 'no' | 'door-left' | 'door-right' | 'dragon-left' | 'dragon-right';

/** Deeper than this is not a question anyone asked on purpose. */
export const ASK_MAX_DEPTH = 8;

const flip = (s: Side): Side => (s === 0 ? 1 : 0);
const resolve = (who: Who, asked: Side): Side =>
  who === 'you' ? asked : who === 'other' ? flip(asked) : who === 'left' ? 0 : 1;

function claim(x: AskClaim, w: GuardsWorld, asked: Side): boolean {
  switch (x.t) {
    case 'const': return x.v;
    case 'safe': return w.safe === x.door;
    case 'liar': return w.liar === resolve(x.who, asked);
    case 'not': return !claim(x.x, w, asked);
    case 'and': return claim(x.a, w, asked) && claim(x.b, w, asked);
    case 'or': return claim(x.a, w, asked) || claim(x.b, w, asked);
    case 'same': return claim(x.a, w, asked) === claim(x.b, w, asked);
    case 'says': {
      const truth = claim(x.x, w, asked);
      return w.liar === resolve(x.who, asked) ? !truth : truth;
    }
  }
}

function choice(x: AskChoice, w: GuardsWorld, asked: Side): Side {
  switch (x.t) {
    case 'door': return x.safe ? w.safe : flip(w.safe);
    case 'dragon': return x.liar ? w.liar : flip(w.liar);
    case 'says': {
      const truth = choice(x.x, w, asked);
      return w.liar === resolve(x.who, asked) ? flip(truth) : truth;
    }
  }
}

const isDoor = (x: AskChoice): boolean => (x.t === 'says' ? isDoor(x.x) : x.t === 'door');

/** What the dragon on side `to` replies in world `w`. */
export function askReply(w: GuardsWorld, to: Side, q: Asked): Reply {
  const lies = w.liar === to;
  if (q.kind === 'claim') return claim(q.x, w, to) !== lies ? 'yes' : 'no';
  const truth = choice(q.x, w, to);
  const shown = lies ? flip(truth) : truth;
  return `${isDoor(q.x) ? 'door' : 'dragon'}-${shown === 0 ? 'left' : 'right'}` as Reply;
}

export const askWorldsAfter = (to: Side, q: Asked, reply: Reply): GuardsWorld[] =>
  GUARDS_WORLDS.filter((w) => askReply(w, to, q) === reply);

const open = (worlds: readonly GuardsWorld[]) => new Set(worlds.map((w) => w.safe)).size > 1;

/** The reply the dragon gives: one some world supports, and one that settles nothing if there is one. */
export function askHear(rng: Rng, to: Side, q: Asked): Reply {
  const possible = [...new Set(GUARDS_WORLDS.map((w) => askReply(w, to, q)))];
  const unhelpful = possible.filter((r) => open(askWorldsAfter(to, q, r)));
  return pick(rng, unhelpful.length > 0 ? unhelpful : possible);
}

/** Does this question settle the door, whatever is replied? */
export const askSettles = (to: Side, q: Asked): boolean =>
  [...new Set(GUARDS_WORLDS.map((w) => askReply(w, to, q)))].every((r) => !open(askWorldsAfter(to, q, r)));

/** Walk through `door`, having heard `reply` (or nothing). Wrong if any world still allows it. */
export function askChooseDoor(
  rng: Rng,
  heard: { to: Side; q: Asked; reply: Reply } | null,
  door: Side,
): GuardsVerdict {
  const worlds = heard ? askWorldsAfter(heard.to, heard.q, heard.reply) : GUARDS_WORLDS.slice();
  const bad = worlds.filter((w) => w.safe !== door);
  return bad.length > 0 ? { won: false, world: pick(rng, bad) } : { won: true, world: pick(rng, worlds) };
}

/* ------------------------------------------------------------- formal text */

/**
 * The one-line formal syntax a translator writes:
 *
 *   safe(left)  liar(you)  true  false  not(X)  and(X,Y)  or(X,Y)  same(X,Y)
 *   says(other, X)          who is one of: you, other, left, right
 *   door(safe)  door(unsafe)  dragon(liar)  dragon(truthful)
 *
 * Returns null for anything else, including anything too deep.
 */
export function parseFormal(text: string): Asked | null {
  const s = text.trim().toLowerCase().replace(/\s+/g, '');
  if (s.length === 0 || s.length > 400) return null;
  let i = 0;
  type Node = { name: string; args: Node[] };
  const node = (depth: number): Node | null => {
    if (depth > ASK_MAX_DEPTH + 1) return null;
    const m = /^[a-z]+/.exec(s.slice(i));
    if (!m) return null;
    i += m[0].length;
    const args: Node[] = [];
    if (s[i] === '(') {
      i++;
      for (;;) {
        const a = node(depth + 1);
        if (!a) return null;
        args.push(a);
        if (s[i] === ',') { i++; continue; }
        if (s[i] === ')') { i++; break; }
        return null;
      }
    }
    return { name: m[0], args };
  };
  const root = node(0);
  if (!root || i !== s.length) return null;

  const leaf = (n: Node | undefined, ...allowed: string[]) =>
    n && n.args.length === 0 && allowed.includes(n.name) ? n.name : null;
  const who = (n: Node | undefined) => leaf(n, 'you', 'other', 'left', 'right') as Who | null;

  const asClaim = (n: Node): AskClaim | null => {
    const [a, b] = n.args;
    switch (n.name) {
      case 'true': case 'false': return n.args.length === 0 ? { t: 'const', v: n.name === 'true' } : null;
      case 'safe': { const d = leaf(a, 'left', 'right'); return d && !b ? { t: 'safe', door: d === 'left' ? 0 : 1 } : null; }
      case 'liar': { const w = who(a); return w && !b ? { t: 'liar', who: w } : null; }
      case 'not': { const x = a && !b ? asClaim(a) : null; return x ? { t: 'not', x } : null; }
      case 'and': case 'or': case 'same': {
        if (n.args.length !== 2) return null;
        const x = asClaim(a), y = asClaim(b);
        return x && y ? { t: n.name, a: x, b: y } : null;
      }
      case 'says': { const w = who(a); const x = w && b && n.args.length === 2 ? asClaim(b) : null; return w && x ? { t: 'says', who: w, x } : null; }
      default: return null;
    }
  };
  const asChoice = (n: Node): AskChoice | null => {
    const [a, b] = n.args;
    switch (n.name) {
      case 'door': { const k = leaf(a, 'safe', 'unsafe'); return k && !b ? { t: 'door', safe: k === 'safe' } : null; }
      case 'dragon': { const k = leaf(a, 'liar', 'truthful'); return k && !b ? { t: 'dragon', liar: k === 'liar' } : null; }
      case 'says': { const w = who(a); const x = w && b && n.args.length === 2 ? asChoice(b) : null; return w && x ? { t: 'says', who: w, x } : null; }
      default: return null;
    }
  };
  const c = asClaim(root);
  if (c) return { kind: 'claim', x: c };
  const ch = asChoice(root);
  return ch ? { kind: 'choice', x: ch } : null;
}

export function formatFormal(q: Asked): string {
  const c = (x: AskClaim): string => {
    switch (x.t) {
      case 'const': return String(x.v);
      case 'safe': return `safe(${x.door === 0 ? 'left' : 'right'})`;
      case 'liar': return `liar(${x.who})`;
      case 'not': return `not(${c(x.x)})`;
      case 'says': return `says(${x.who},${c(x.x)})`;
      default: return `${x.t}(${c(x.a)},${c(x.b)})`;
    }
  };
  const ch = (x: AskChoice): string =>
    x.t === 'door' ? `door(${x.safe ? 'safe' : 'unsafe'})`
      : x.t === 'dragon' ? `dragon(${x.liar ? 'liar' : 'truthful'})`
        : `says(${x.who},${ch(x.x)})`;
  return q.kind === 'claim' ? c(q.x) : ch(q.x);
}

/* ---------------------------------------------------------- plain English */

/**
 * Reads the common ways of asking, with no network. Strict on purpose: it returns null
 * unless it understood the whole sentence, so a misreading is rare and the server's
 * translator gets everything else.
 */
export function readQuestion(text: string): Asked | null {
  let s = ` ${text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()} `;
  const sub = (re: RegExp, to: string | ((m: string) => string)) => { s = s.replace(re, to as string); };
  // People.
  sub(/ (the|your|that) (other|second) (dragon|guard|one|guy|fellow|beast)( over there)? /g, ' OTHER ');
  sub(/ (your|the other) (friend|mate|buddy|pal|brother|partner|companion|colleague|neighbou?r) /g, ' OTHER ');
  sub(/ (the|that) other /g, ' OTHER ');
  sub(/ (he|she|it|him|her|they|them) /g, ' OTHER ');
  sub(/ (you|yourself) /g, ' YOU ');
  // Doors.
  sub(/ (the |this |that |your |my )?(door on the |door to the |door on my |door on your )?(left|right)( hand)?( side)?( door| one| cave| path| tunnel| way)? /g, ' $3DOOR ');
  sub(/ (the|a|which|what) (door|way|path|cave|tunnel|one) /g, (m) => (m.includes('which') || m.includes('what') ? ' WHICH ' : ' DOOR '));
  // Being safe, being a liar.
  sub(/ (leads?|goes|go|opens?|takes? me) (me )?to (the |my )?(gold|treasure|safety|freedom|riches|prize|way out|exit) /g, ' SAFE ');
  sub(/ (has|hides|holds|have) (the )?(gold|treasure|prize)( behind it)? /g, ' SAFE ');
  sub(/ (leads?|goes|go|opens?|takes? me) (me )?to (the |my |certain )?(death|doom|fire|danger|pit|end) /g, ' UNSAFE ');
  sub(/ (the )?(unsafe|bad|wrong|deadly|dangerous)( one| door| way)? /g, ' UNSAFE ');
  sub(/ (the )?(safe|good|correct)( one| door| way)? /g, ' SAFE ');
  sub(/ (the |a )?(liar|lying one|one who lies|one that lies) /g, ' LIAR ');
  sub(/ (always |only )?(lies|lie|tells? lies) /g, ' LIAR ');
  sub(/ (the |a )?(truth teller|truthful one|honest one|truthful|honest|one who tells the truth) /g, ' HONEST ');
  sub(/ (always |only )?(tells?|speaks?) the truth /g, ' HONEST ');
  for (let n = 0; n < 3; n++) sub(/ (is|are|am|be|was) /g, ' ');
  s = s.trim();

  const DOOR = '(leftDOOR|rightDOOR)';
  const WHO = '(YOU|OTHER)';
  const whoOf = (w: string): Who => (w === 'YOU' ? 'you' : 'other');

  // A statement, in question or statement order: "is leftDOOR SAFE", "leftDOOR SAFE", "does YOU LIAR".
  const statement = (t: string): AskClaim | null => {
    t = t.replace(/^(does|do|did|if|whether|that) /, '').replace(/ true$/, '');
    let m = new RegExp(`^${DOOR} (SAFE|UNSAFE)$`).exec(t) ?? new RegExp(`^(SAFE|UNSAFE) ${DOOR}$`).exec(t);
    if (m) {
      const door: Side = m.includes('leftDOOR') ? 0 : 1;
      const x: AskClaim = { t: 'safe', door };
      return m.includes('UNSAFE') ? { t: 'not', x } : x;
    }
    m = new RegExp(`^${WHO} (LIAR|HONEST)$`).exec(t);
    if (m) {
      const x: AskClaim = { t: 'liar', who: whoOf(m[1]) };
      return m[2] === 'HONEST' ? { t: 'not', x } : x;
    }
    return null;
  };

  // "would OTHER say [that] <statement>" and its many word orders, peeled from outside in.
  const SAY = '(say|tell me|answer|reply|claim|agree|think|believe|confirm|respond)';
  const wrapped = (t: string, depth: number): AskClaim | null => {
    if (depth > 3) return null;
    const direct = statement(t);
    if (direct) return direct;
    let m = new RegExp(`^(?:what )?(?:would|will|does|do|did) ${WHO} ${SAY}(?: yes)?(?: that| if| whether| to)? (.+)$`).exec(t);
    if (m) { const x = wrapped(m[3], depth + 1); return x ? { t: 'says', who: whoOf(m[1]), x } : null; }
    m = new RegExp(`^if i (?:asked|ask|were to ask) ${WHO}(?: if| whether| that)? (.+?) (?:what )?(?:would|will) (?:YOU|OTHER) ${SAY}(?: yes)?$`).exec(t);
    if (m) { const x = wrapped(m[2], depth + 1); return x ? { t: 'says', who: whoOf(m[1]), x } : null; }
    m = new RegExp(`^(?:what )?(?:would|will) ${WHO} ${SAY}(?: yes)? if i (?:asked|ask)(?: YOU| OTHER)?(?: if| whether| that)? (.+)$`).exec(t);
    if (m) { const x = wrapped(m[3], depth + 1); return x ? { t: 'says', who: whoOf(m[1]), x } : null; }
    return null;
  };
  const c = wrapped(s, 0);
  if (c) return { kind: 'claim', x: c };

  // "which door …" and "which of you …".
  const POINT = '(say|tell me|answer|point to|point at|choose|pick|take|recommend|suggest|claim|think|send me through|tell me to take|tell me to choose|tell me to pick|go through)';
  const which = (t: string, depth: number): AskChoice | null => {
    if (depth > 3) return null;
    if (/^WHICH (SAFE|should i (take|choose|pick|open|go through))$/.test(t)) return { t: 'door', safe: true };
    if (/^WHICH UNSAFE$/.test(t)) return { t: 'door', safe: false };
    if (/^(WHICH|which|who) (of YOU( two)? |one |one of YOU )?(LIAR)$/.test(t) || /^who LIAR$/.test(t)) return { t: 'dragon', liar: true };
    if (/^(WHICH|which|who) (of YOU( two)? |one |one of YOU )?(HONEST)$/.test(t) || /^who HONEST$/.test(t)) return { t: 'dragon', liar: false };
    let m = new RegExp(`^WHICH (?:would|will|does) ${WHO} ${POINT}(?: SAFE| UNSAFE)?$`).exec(t);
    if (m) return { t: 'says', who: whoOf(m[1]), x: { t: 'door', safe: !t.endsWith('UNSAFE') } };
    m = new RegExp(`^if i (?:asked|ask) ${WHO} (.+?) (?:what|WHICH)(?: door)? (?:would|will) (?:YOU|OTHER) ${POINT}$`).exec(t);
    if (m) { const x = which(m[2], depth + 1); return x ? { t: 'says', who: whoOf(m[1]), x } : null; }
    m = new RegExp(`^(?:what|WHICH) (?:would|will) ${WHO} ${POINT} if i (?:asked|ask)(?: YOU| OTHER)? (.+)$`).exec(t);
    if (m) { const x = which(m[3], depth + 1); return x ? { t: 'says', who: whoOf(m[1]), x } : null; }
    return null;
  };
  const ch = which(s, 0);
  return ch ? { kind: 'choice', x: ch } : null;
}
