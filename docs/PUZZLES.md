# The puzzles, by stage

A **stage is a difficulty tier and nothing else.** Stage 1 is the easiest; stage 6 is the
near impossible. Every stage holds many puzzles, of any kind: a river crossing, a liar
puzzle and a weighing puzzle can all sit in the same stage if they are about as hard as
each other. Themes do not define stages. (ADR-0008.)

A harder version of a puzzle is a different puzzle in a later stage, usually in its own
look: three muddy children in stage 2, the blue-eyed islanders in stage 3, a hundred of
them in stage 5.

Each puzzle gets its own setting, in the mythology it is famous for, and they are not all
about people. All are posed cold (ADR-0007).

`apps/game/src/mud/catalogue.ts` holds the not-yet-built list the home screen shows.

## Stage 1 — warm-ups

| Puzzle | World | Status |
|---|---|---|
| Wolf, goat and cabbage | the river | **built** |
| The water jugs (3 and 5 make 4) | the well | **built** |
| The two guards (one lies, one cannot) | the cave: two dragons | **built** |
| The tower of Hanoi (four discs, 20 moves) | the tower: a temple at sunset | **built** |
| The house in one stroke (the house of Santa Claus) | the house in one stroke: crayon on paper, drag from corner to corner | **built** |
| The bridges of Königsberg | the seven bridges: a town map; the king builds an eighth, then you walk them all | **built** |
| Fox, geese and corn (the crossing with a different trap) | | planned |

## Stage 2 — tricky

| Puzzle | World | Status |
|---|---|---|
| Knights and knaves (three at the gate) | the castle | **built** |
| The muddy children (three) | mud | **built** |
| The nine coins (one light, two weighings) | the nine coins: a balance | **built** |
| The bridge and the torch (1, 2, 5, 10 in 17) | the night bridge: four animals | **built** |
| The three doors (Monty Hall) | | planned |
| Three hats in a row | three hats in a row: three wizards on a tower; you are one of them | **built** |
| The two hourglasses (4 and 7 make 9) | the two hourglasses: a kitchen counter | **built** |
| Missionaries and cannibals | wolves and sheep: a raft for two | **built** |
| Knights and knaves, four at the gate | | planned |

## Stage 3 — hard

| Puzzle | World | Status |
|---|---|---|
| The blue-eyed islanders (four to six) | the island | **built** |
| The zebra puzzle (Einstein's riddle) | the zebra puzzle: a fresh street of four houses, picture clues | **built** |
| The twelve coins (three weighings, heavy or light) | the twelve coins: the balance again | **built** |
| Cheryl's birthday | Cheryl's birthday: ten fresh dates each time, strike them out yourself | **built** |
| The hundred lockers | the hundred lockers: a school hall | **built** |
| The twenty-five horses | the twenty-five horses: a racecourse | **built** |
| The eight queens | the eight queens: a purple board | **built** |
| The burning ropes (45 minutes, no clock) | the burning ropes: a dark cellar | **built** |

## Stage 4 — very hard

| Puzzle | In the game | State |
|---|---|---|
| The poisoned wine | the poisoned wine: the king's cellar, at a playable size (sixteen bottles, four mice) | **built** |
| The two eggs and the hundred floors | the two eggs: a hundred-floor house, fourteen drops | **built** |
| The hat line (parity) | the hat line: six in a prison yard; you have forgotten the plan | **built** |
| The pirates and the gold | the pirates and the gold: five on deck, a hundred coins, you are the oldest | **built** |
| Sum and product (the impossible puzzle) | sum and product: a blackboard, a scratch pad that takes numbers apart | **built** |

## Stage 5 — fiendish

| Puzzle | In the game | State |
|---|---|---|
| The knight's tour | the knight's tour: a moonlit board, all sixty-four squares | **built** |
| The hundred prisoners and the boxes | the prisoners and the boxes: ten boxes, five looks; you are the last in and have forgotten the plan | **built** |

Planned: the hundred prisoners and the light bulb · the three gods ("the hardest logic
puzzle ever") · a hundred blue-eyed islanders.

## Stage 6 — near impossible

The unexpected hanging · Newcomb's box · Sleeping Beauty · the two envelopes · the
barber. These have no agreed answer, or the question itself breaks; how they are judged
is still open (see `GAME-DESIGN.md`). All planned.

## Unlocking

A stage opens when 80% of the built puzzles in the stage before it are cracked (rounded
down, at least one). Within an open stage, any order.
