/**
 * The plan for the whole game: every famous puzzle, by stage. A stage is a difficulty
 * tier and nothing else; any kind of puzzle can sit in any stage. This list is the
 * puzzles not built yet (the home screen shows them as "on the way"). The built ones are
 * the worlds in Game.tsx. docs/PUZZLES.md is the same list with reasons.
 */

export const STAGES: readonly { readonly n: number; readonly name: string }[] = [
  { n: 1, name: 'warm-ups' },
  { n: 2, name: 'tricky' },
  { n: 3, name: 'hard' },
  { n: 4, name: 'very hard' },
  { n: 5, name: 'fiendish' },
  { n: 6, name: 'near impossible' },
];

export const ON_THE_WAY: Readonly<Record<number, readonly string[]>> = {
  1: ['the tower of Hanoi', 'the nine coins', 'the bridges of Königsberg', 'fox, geese and corn'],
  2: ['the bridge and the torch', 'the three doors (Monty Hall)', 'three hats in a row', 'the two hourglasses', 'missionaries and cannibals', 'the lying islanders (four at the gate)'],
  3: ['the zebra puzzle', 'the twelve coins', 'Cheryl’s birthday', 'the hundred lockers', 'the twenty-five horses', 'the eight queens'],
  4: ['the hat line (parity)', 'the pirates and the gold', 'sum and product', 'the two eggs', 'the poisoned wine', 'the burning ropes'],
  5: ['the hundred prisoners and the light bulb', 'the hundred prisoners and the boxes', 'the three gods', 'a hundred blue-eyed islanders', 'the knight’s tour'],
  6: ['the unexpected hanging', 'Newcomb’s box', 'Sleeping Beauty', 'the two envelopes', 'the barber'],
};
