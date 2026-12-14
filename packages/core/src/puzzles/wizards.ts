/**
 * Three hats in a row. Stage 2.
 *
 * Three wizards stand in a line. There are five hats: three red, two blue. Each wears
 * one, and sees only the hats in front. From the back, each is asked the colour of their
 * own hat and answers truthfully: the colour if they can be sure, otherwise "I don't
 * know". Everyone hears every answer and reasons perfectly.
 *
 * The player is one of the three and must say what a perfect reasoner in that place says.
 * `true` is red. Index 0 is the front.
 */

import type { Rng } from '../rng.js';

export const WIZARDS = 3;
export const WIZARD_BLUE = 2;
export const WIZARD_RUN = 3;
export type WizardSays = 'red' | 'blue' | 'unsure';
export interface WizardDeal { readonly hats: readonly boolean[]; readonly me: number }

const WORLDS: boolean[][] = [];
for (let b = 0; b < 1 << WIZARDS; b++) {
  const w = Array.from({ length: WIZARDS }, (_, i) => Boolean(b & (1 << i)));
  if (w.filter((r) => !r).length <= WIZARD_BLUE) WORLDS.push(w);
}

/** What all three say, back first, in a given world. `said[i]` is wizard i's answer. */
export function wizardsSay(hats: readonly boolean[]): WizardSays[] {
  const said: WizardSays[] = Array(WIZARDS).fill('unsure');
  for (let i = WIZARDS - 1; i >= 0; i--) said[i] = wizardSays(hats, i);
  return said;
}

/** What a perfect reasoner standing at `i` says: sees hats 0..i-1, has heard i+1..end. */
export function wizardSays(hats: readonly boolean[], i: number): WizardSays {
  const heard = (w: readonly boolean[]) => { for (let j = WIZARDS - 1; j > i; j--) if (wizardSays(w, j) !== wizardSays(hats, j)) return false; return true; };
  const could = WORLDS.filter((w) => w.slice(0, i).every((h, k) => h === hats[k]) && heard(w));
  const reds = could.filter((w) => w[i]).length;
  return reds === could.length ? 'red' : reds === 0 ? 'blue' : 'unsure';
}

export function wizardJudge(d: WizardDeal, word: WizardSays): { won: boolean; right: WizardSays; said: WizardSays[] } {
  const said = wizardsSay(d.hats);
  return { won: word === said[d.me], right: said[d.me], said };
}

/** What the player's place sees and hears (back first). */
export function wizardView(d: WizardDeal): { seen: boolean[]; heard: WizardSays[] } {
  const said = wizardsSay(d.hats);
  return { seen: d.hats.slice(0, d.me), heard: said.slice(d.me + 1).reverse() };
}

/** Habits that never look past the surface. Null: nothing to go on from this place. */
export const WIZARD_HABITS: Readonly<Record<string, (v: { seen: boolean[]; heard: WizardSays[] }) => WizardSays | null>> = {
  'always red': () => 'red',
  'always blue': () => 'blue',
  'always unsure': () => 'unsure',
  'echo the last answer': (v) => v.heard[v.heard.length - 1] ?? null,
  'the hat in front': (v) => (v.seen.length ? (v.seen[v.seen.length - 1] ? 'red' : 'blue') : null),
  'not the hat in front': (v) => (v.seen.length ? (v.seen[v.seen.length - 1] ? 'blue' : 'red') : null),
  'unsure unless someone was sure': (v) => (v.heard.some((h) => h !== 'unsure') ? 'red' : 'unsure'),
};

/**
 * Deal the next line. In every run of three the player stands in three different places,
 * and the three right answers are not all the same, which between them defeat every
 * habit above (tested).
 */
export function wizardDeal(rng: Rng, streak: readonly WizardDeal[] = []): WizardDeal {
  const k = streak.length % WIZARD_RUN;
  const run = streak.slice(streak.length - k);
  const beaten = (name: string, deals: readonly WizardDeal[]) => deals.some((d) => { const h = WIZARD_HABITS[name](wizardView(d)); return h !== null && h !== wizardsSay(d.hats)[d.me]; });
  let best: WizardDeal | null = null, bestScore = -1;
  for (let t = 0; t < 300; t++) {
    const hats = WORLDS[Math.floor(rng() * WORLDS.length)];
    const me = Math.floor(rng() * WIZARDS);
    if (run.some((d) => d.me === me)) continue;
    const d = { hats, me };
    const all = [...run, d];
    const score = Object.keys(WIZARD_HABITS).filter((n) => beaten(n, all)).length + (new Set(all.map((x) => wizardsSay(x.hats)[x.me])).size > 1 ? 0.5 : 0);
    // On the last deal of a run every habit must be beaten; before that, as many as can be.
    if (score > bestScore) { best = d; bestScore = score; }
    if (score >= Object.keys(WIZARD_HABITS).length + 0.5) break;
  }
  return best ?? { hats: WORLDS[0], me: k };
}
