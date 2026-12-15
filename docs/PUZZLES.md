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
| Frogs and toads | frogs and toads: seven stones on a pond | **built** |
| The Wason selection task | the four cards: a fresh rule each time, turn only the cards you must | **built** |

## Stage 2 — tricky

| Puzzle | World | Status |
|---|---|---|
| The 21 game | the last stone: twenty-one stones against a crow that never slips | **built** |
| Knights and knaves (three at the gate) | the castle | **built** |
| The muddy children (three) | mud | **built** |
| The nine coins (one light, two weighings) | the nine coins: a balance | **built** |
| The bridge and the torch (1, 2, 5, 10 in 17) | the night bridge: four animals | **built** |
| The three doors (Monty Hall) | | planned |
| Three hats in a row | three hats in a row: three wizards on a tower; you are one of them | **built** |
| The two hourglasses (4 and 7 make 9) | the two hourglasses: a kitchen counter | **built** |
| Missionaries and cannibals | wolves and sheep: a raft for two | **built** |
| Knights and knaves, four at the gate | | planned |
| Portia's caskets (Smullyan) | Portia's caskets: three lids, a fresh set each time | **built** |
| Nim | nim: three, four and five matches against a fox | **built** |
| The three jugs (8, 5, 3) | the three jugs: share the ale in eight pours | **built** |
| The Lo Shu magic square | the magic square: totals appear as lines fill | **built** |
| Guarini's knights | the four knights: swap them in sixteen moves | **built** |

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
| The Josephus problem | Josephus: a fresh ring each time, choose your seat | **built** |
| The census taker (three daughters) | the census taker: 36 or 72, eldest or youngest | **built** |
| SEND + MORE = MONEY | send more money: a telegram, a digit for every letter | **built** |
| Lights Out | lights out: twenty-five lamps, all lit | **built** |
| The Icosian game (Hamilton) | the Icosian game: twenty towns, round and home | **built** |
| Triangle peg solitaire | the peg triangle: fifteen holes, leave one peg | **built** |

## Stage 4 — very hard

| Puzzle | In the game | State |
|---|---|---|
| The poisoned wine | the poisoned wine: the king's cellar, at a playable size (sixteen bottles, four mice) | **built** |
| The two eggs and the hundred floors | the two eggs: a hundred-floor house, fourteen drops | **built** |
| The hat line (parity) | the hat line: six in a prison yard; you tell them what the back says, then stand in the line | **built** |
| The pirates and the gold | the pirates and the gold: five on deck, a hundred coins, you are the oldest | **built** |
| Sum and product (the impossible puzzle) | sum and product: a blackboard, a scratch pad that takes numbers apart | **built** |
| Five queens (domination) | five queens: guard every square | **built** |
| Langford's pairs | Langford's pairs: 1 to 7, twice each | **built** |
| The monkey and the coconuts | the monkey and the coconuts: the night is counted out for any pile | **built** |
| Chomp | chomp: a four by six bar against a mouse | **built** |

## Stage 5 — fiendish

| Puzzle | In the game | State |
|---|---|---|
| The knight's tour | the knight's tour: a moonlit board, all sixty-four squares | **built** |
| The hundred prisoners and the boxes | the prisoners and the boxes: ten boxes, five looks, three nights; you are the last in, and any consistent plan counts | **built** |
| The Reve's puzzle (four-peg Hanoi) | the Reve's puzzle: six cheeses, seventeen moves | **built** |
| Wythoff's queen | the cornered queen: against an owl | **built** |
| Peg solitaire (the English board) | peg solitaire: thirty-three holes | **built** |
| Mastermind | the code: seven guesses against a lock that never commits | **built** |

Planned: the hundred prisoners and the light bulb · the three gods ("the hardest logic
puzzle ever") · a hundred blue-eyed islanders.

## Stage 6 — near impossible

| Puzzle | In the game | State |
|---|---|---|
| Conway's wizards | the wizards on the bus: name the bus and his age | **built** |
| The four glasses (Gardner's rotating table) | the spinning table: five turns in the dark, against the worst arrangement | **built** |


The unexpected hanging · Newcomb's box · Sleeping Beauty · the two envelopes · the
barber. These have no agreed answer, or the question itself breaks; how they are judged
is still open (see `GAME-DESIGN.md`). All planned.

## Unlocking

A stage opens when 80% of the built puzzles in the stage before it are cracked (rounded
down, at least one). Within an open stage, any order.
