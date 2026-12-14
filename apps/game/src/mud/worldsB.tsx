import { PEG_ENGLISH, PEG_TRIANGLE, type PegBoard } from '@ology/core';
import { Glyph } from './BatchA.js';
import { BusScene, CodeScene, ReveScene, TableScene, WythoffScene } from './BatchB.js';
import { ChompFace, ChompScene, CoconutFace, CoconutScene, GuardFace, GuardScene, LangfordFace, LangfordScene } from './Knotty.js';
import { CrossFace, IcosianFace, IcosianScene, PegScene, TriangleFace } from './Parlour.js';
import type { World } from './Game.js';

/** The worlds for the scenes in BatchB.tsx. Game.tsx places them in their stages. */

export const TRIANGLE: World<PegBoard> = {
  id: 'triangle', name: 'the peg triangle', stage: 3, need: 1,
  Face: TriangleFace, deal: () => PEG_TRIANGLE, title: () => 'the peg triangle',
  pose: () => [
    'Fifteen holes in a triangle, a peg in every one but the top.',
    'A peg jumps over the peg next to it, along a line, into the empty hole beyond. The peg it jumped is taken off.',
    'Leave just one peg.',
  ],
  Play: PegScene,
  why: [
    'Every jump takes one peg off, so thirteen jumps must all be possible, one after another. The danger is a peg left on its own with nothing near it.',
    'So clear from the outside in. Pegs at the corners and along the edges are the hardest to reach later; use them or jump them early.',
    'Try to keep the remaining pegs in one clump. Two clumps with a gap between them can never meet.',
    'Working backwards helps too: the last jump needs two pegs side by side with a hole beyond, the one before needs three placed just so.',
  ],
};

export const ICOSIAN: World<null> = {
  id: 'icosian', name: 'the Icosian game', stage: 3, need: 1,
  Face: IcosianFace, deal: () => null, title: () => 'round the world',
  pose: () => [
    'Twenty towns, joined by roads. Three roads meet at every town.',
    'Set out from any town, visit every town exactly once, and finish back where you started.',
  ],
  Play: IcosianScene,
  why: [
    'Every town has three roads and a round trip uses exactly two of them: one in, one out. So at each town, one road is left unused.',
    'That is the useful way to look at it. Once you have passed through a town, its third road is dead, and that may leave a neighbour with only two roads, both of which you must now use.',
    'There is no quick test for whether such a trip exists, unlike the seven bridges, where counting roads settles it. On a big map this is one of the hard problems of computing.',
    'Sir William Rowan Hamilton sold this as a game in 1857. The map is a dodecahedron, flattened.',
  ],
};

export const CHOMP: World<null> = {
  id: 'chomp', name: 'chomp', stage: 4, need: 1,
  Face: ChompFace, deal: () => null, title: () => 'chomp',
  pose: () => [
    'A bar of chocolate, four rows of six squares. The top-left square is poisoned.',
    'You and the mouse take turns. A bite is any square, together with every square below it and to its right.',
    'Whoever is left with the poisoned square loses. You bite first. The mouse never makes a mistake.',
  ],
  Play: ChompScene,
  why: [
    'The first to bite can always win, and the proof is a piece of cheek. Suppose the second player had a winning plan. Take just the bottom-right square. Whatever winning reply they make, you could have made that bite yourself to begin with. So they cannot have had one.',
    'The proof says nothing about what the winning bite is. For most bars nobody knows a rule; it has to be searched.',
    'Two shapes are worth knowing. An L with equal arms is lost for whoever must bite: the other copies every bite on the other arm. And two rows, the top one square longer, is lost too.',
    'On this bar the winning first bite leaves the top row whole and two squares in each row below.',
    'David Gale gave it this form in 1974.',
  ],
};

export const LANGFORD: World<null> = {
  id: 'langford', name: 'Langford’s pairs', stage: 4, need: 1,
  Face: LangfordFace, deal: () => null, title: () => 'Langford’s pairs',
  pose: () => [
    'Two each of the numbers 1 to 7, to be set out in a row of fourteen.',
    'Between the two 1s there must be exactly one other number. Between the two 2s, exactly two. And so on, up to seven between the two 7s.',
  ],
  Play: LangfordScene,
  why: [
    'The big numbers have the fewest places to go: the two 7s span nine places, so the left one can only start in the first six. Place them first and the small ones fit round them.',
    'One answer: 7 3 6 2 5 3 2 4 7 6 5 1 4 1. There are twenty-six, counting mirror images once.',
    'It cannot always be done. Count the places of all the pairs and compare odd with even: it only balances when the largest number is a multiple of four, or one less. So 3, 4, 7 and 8 work; 5 and 6 never do.',
    'Dudley Langford noticed it in 1958, watching his son stack coloured blocks.',
  ],
};

export const GUARD: World<null> = {
  id: 'guard', name: 'five queens', stage: 4, need: 1,
  Face: GuardFace, deal: () => null, title: () => 'five queens',
  pose: () => [
    'A chessboard and five queens.',
    'Place them so that every one of the sixty-four squares has a queen on it or is attacked by one.',
  ],
  Play: GuardScene,
  why: [
    'A queen in a corner covers twenty-two squares; one in the middle covers twenty-eight. Five of the best still overlap a great deal, so where they overlap is the whole question.',
    'Rows and columns are easy to cover and mostly wasted: five queens hold five rows and five columns outright. The squares that escape lie where the three unheld rows cross the three unheld columns, nine of them, and the diagonals must catch all nine.',
    'So choose the queens for their diagonals. Unlike the eight queens, they are allowed to attack each other here, and in many answers they do.',
    'Four queens can never do it. Five can, in 4,860 ways.',
  ],
};

export const COCONUTS: World<null> = {
  id: 'coconuts', name: 'the monkey and the coconuts', stage: 4, need: 1,
  Face: CoconutFace, deal: () => null, title: () => 'the coconuts',
  pose: () => [
    'Five sailors and a monkey are shipwrecked with a pile of coconuts, to be shared in the morning.',
    'In the night one sailor wakes. He gives one coconut to the monkey, finds the rest divides exactly by five, hides his fifth and puts the others back.',
    'Each of the other four does exactly the same, one after another: one to the monkey, a fifth hidden, the rest put back.',
    'In the morning the pile that is left divides exactly by five.',
    'What is the smallest the pile can have been?',
  ],
  Play: CoconutScene,
  why: [
    'Lend the pile four extra coconuts, painted blue.',
    'Now the first sailor finds a pile that divides by five with nothing over. He takes his fifth, and what he leaves is exactly what he left before, plus the four blue ones. (The monkey’s coconut is, in effect, one of his.) So the blue four pass down the line untouched.',
    'With them in, each sailor simply leaves four fifths. For that to work five times running, the padded pile must divide by five, five times: by 3,125.',
    'So the real pile is 3,125 less the four blue ones: 3,121. In the morning 1,020 are left, 204 each.',
  ],
};

export const PEGS: World<PegBoard> = {
  id: 'pegs', name: 'peg solitaire', stage: 5, need: 1,
  Face: CrossFace, deal: () => PEG_ENGLISH, title: () => 'peg solitaire',
  pose: () => [
    'Thirty-three holes in a cross, a peg in every one but the middle.',
    'A peg jumps over the peg next to it, up, down or sideways, into the empty hole beyond. The peg it jumped is taken off.',
    'Leave just one peg.',
  ],
  Play: PegScene,
  why: [
    'Thirty-one jumps, and almost every way of playing them strands a peg. What works is to stop thinking in single jumps.',
    'Learn a few packages: short runs of jumps that clear a whole block and put the working peg back where it began. Three pegs in a line with a peg and a hole alongside can be removed that way; so can a two-by-three block.',
    'Then the board is just a handful of blocks: clear each arm of the cross in turn, then the middle.',
    'There is a reason the last peg can only stand in the middle or the middle of an edge. Colour the holes in three colours along the diagonals; every jump changes the count of each colour by one, so the three counts always flip together, and only a few holes fit the final pattern.',
  ],
};

export const REVE: World<null> = {
  id: 'reve', name: 'the Reve’s puzzle', stage: 5, need: 1,
  Face: () => <Glyph>🧀</Glyph>, deal: () => null, title: () => 'the Reve’s puzzle',
  pose: () => [
    'Four stools. On the first, six cheeses in a pile, the largest at the bottom.',
    'Move the whole pile to the last stool, one cheese at a time, never putting a cheese on a smaller one.',
    'You have seventeen moves.',
  ],
  Play: ReveScene,
  why: [
    'With three stools, six cheeses take sixty-three moves. The fourth stool is a place to park.',
    'Park the three smallest together on a spare stool, using all four stools: five moves.',
    'Now move the three largest across using the three stools that are free. That is the ordinary tower: seven moves.',
    'Bring the three small ones over on top: five more. Seventeen.',
    'Henry Dudeney set it in 1907 as the Reve’s puzzle from the Canterbury pilgrims. That this way of splitting the pile is the best possible was only proved in 2014.',
  ],
};

export const CODE: World<null> = {
  id: 'code', name: 'the code', stage: 5, need: 1,
  Face: () => <Glyph>🔒</Glyph>, deal: () => null, title: () => 'the code',
  pose: () => [
    'A lock with a code of four colours, chosen from six. A colour may appear more than once.',
    'After each guess you are told two things: how many are the right colour in the right place (a black dot), and how many more are a right colour in the wrong place (a white dot). Not which ones.',
    'You have seven guesses. Do not count on luck: the lock will never happen to be kind.',
  ],
  Play: CodeScene,
  why: [
    'There are 1,296 codes. Each reply rules some out, and the lock always gives the reply that rules out fewest. So a guess is only as good as its worst reply.',
    'That changes what a good guess is. It need not be a code that could still be right; it is the one that splits what remains into the smallest pieces.',
    'A first guess of two colours, two of each (1 1 2 2) can leave at most 256. One colour four times, or four different colours, leaves more.',
    'After that, keep a note of what is still possible and choose each guess to cut it as evenly as you can. Donald Knuth showed in 1977 that five guesses are always enough.',
  ],
};

export const QUEEN: World<null> = {
  id: 'queen', name: 'the cornered queen', stage: 5, need: 1,
  Face: () => <Glyph>♛↙</Glyph>, deal: () => null, title: () => 'cornered queen',
  pose: () => [
    'A queen stands near the top right of a board. The star is the bottom-left corner.',
    'You and the owl take turns to move her. She may go any distance, but only left, down, or diagonally down and left.',
    'Whoever moves her onto the star wins. You move first. The owl never makes a mistake.',
  ],
  Play: WythoffScene,
  why: [
    'Any square on the bottom row, the left column or the long diagonal is fatal to leave her on: the other player goes straight to the star.',
    'So look for squares that touch none of those lines. The nearest is one across and two up, or two across and one up. Leave her there and the owl must step onto a fatal line.',
    'Now those squares are targets, and every square in line with them is fatal too. The next safe pair is three and five, then four and seven, then six and ten.',
    'The pattern: the gaps go one, two, three, four, and each pair starts with the smallest number not yet used. From the start, five squares down puts her on seven and four.',
    'Willem Wythoff found it in 1907. The safe squares lie along two lines whose slopes are the golden ratio.',
  ],
};

export const BUS: World<null> = {
  id: 'bus', name: 'the wizards on the bus', stage: 6, need: 1,
  Face: () => <Glyph>🚌</Glyph>, deal: () => null, title: () => 'two wizards',
  pose: () => [
    'Two wizards ride a bus. The first says: “I have some children, more than none. Their ages are whole numbers of years, at least one. Add the ages up and you get the number of this bus. Multiply them and you get my own age.”',
    'The second, who can see the bus number, says: “Perhaps if you told me your age, and how many children you have, I could work out their ages?”',
    '“No,” says the first. “You could not.”',
    '“Aha!” says the second. “Now I know how old you are.”',
    'What is the number of the bus, and how old is the first wizard?',
  ],
  Play: BusScene,
  why: [
    'The “no” is the only fact there is. It means: for this bus number there are two different families with the same number of children and the same product.',
    'On a small bus that never happens. Try every way of splitting 11 or less into ages and no two families of the same size share a product.',
    'On bus 12 it happens once: ages 2, 2, 2, 6 and 1, 3, 4, 4 both add to 12 and both multiply to 48. So on bus 12 the “no” pins the age at 48.',
    'On bus 13 it happens twice, with products 48 and 36, and on every larger bus more often still, because any clash can be carried up by adding a child aged one. There, “no” would leave the second wizard guessing.',
    'She was not guessing. So it was the number 12, and he is 48. John Conway made it up on a bus.',
  ],
};

export const TABLE: World<null> = {
  id: 'table', name: 'the spinning table', stage: 6, need: 1,
  Face: () => <Glyph>🥛</Glyph>, deal: () => null, title: () => 'the spinning table',
  pose: () => [
    'A square table in the dark, with a glass at each corner. Each is either the right way up or upside down; you cannot see which.',
    'On a turn you reach for two glasses, either two side by side or two across from each other. You feel which way up they are, and may turn over one, both or neither.',
    'If all four glasses then stand the same way, a bell rings and you have won. If not, the table spins, and you cannot tell how far.',
    'Ring the bell within five turns. Luck will not do it: the glasses are always arranged as badly for you as they can be.',
  ],
  Play: TableScene,
  why: [
    'You can never choose which pair you get, only whether it is a side or a diagonal. So each turn must make progress whichever pair comes to hand.',
    'Turn one, across: stand both up. Turn two, side by side: stand both up. Now at least three are up. If there is no bell, exactly one is down.',
    'Turn three, across. If one of them is down, stand it up and the bell rings. If both are up, turn one of them down: now two neighbours are down and two are up.',
    'Turn four, side by side: turn both over, whatever they are. If they matched, all four now match. If not, the two that are down now sit across from each other.',
    'Turn five, across: turn both over. They are either the two up or the two down, and either way all four match.',
    'Martin Gardner published it in 1979. No plan can promise the bell in four.',
  ],
};
