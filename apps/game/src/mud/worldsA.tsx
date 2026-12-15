import { CASKETS_RUN, JOSEPHUS_RUN, WASON_RUN, casketsDeal, censusDeal, josephusDeal, wasonDeal, type CasketsDeal, type CensusDeal, type JosephusDeal, type WasonDeal } from '@ology/core';
import { CensusFace, CensusScene, JosephusScene, LampsFace, LightsScene, RingFace, SendFace, SendScene } from './Parlour.js';
import { CasketFace, CasketsScene, DecantScene, GuariniScene, JugsFace, KnightsFace, LoshuFace, LoshuScene, NimFace, NimScene, portiaSays } from './Tricky.js';
import { CardsFace, FrogsScene, PondFace, StonesFace, TakeScene, WasonScene, wasonRule } from './Warmups.js';
import type { World } from './Game.js';

/** The worlds for the scenes in BatchA.tsx. Game.tsx places them in their stages. */

const COUNT = ['', '', 'second', 'third'];
const NUM = ['', '', '', '', '', '', '', '', '', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen'];
let lastCensus: CensusDeal | undefined;

export const POND: World<null> = {
  id: 'pond', name: 'frogs and toads', stage: 1, need: 1,
  Face: PondFace, deal: () => null, title: () => 'frogs and toads',
  pose: () => [
    'Seven lily pads in a row. Three frogs on the left, three toads on the right, one empty pad between them.',
    'A frog only ever moves right, a toad only left. Each can step onto the empty pad beside it, or jump over one animal onto the empty pad beyond.',
    'Get the frogs to the right and the toads to the left.',
  ],
  Play: FrogsScene,
  why: [
    'The jam comes when two of the same kind end up side by side in the middle with nowhere to go: the one in front blocks the one behind.',
    'So never let that happen. Keep frogs and toads alternating in the middle of the row.',
    'In practice: after a step, the other side jumps as far as it can, and whenever there is a choice, pick the move that does not put two of a kind together.',
    'It takes fifteen hops for three and three: nine jumps and six steps. For n a side it is n times n plus two n.',
  ],
};

export const PEBBLES: World<null> = {
  id: 'pebbles', name: 'the last stone', stage: 2, need: 1,
  Face: StonesFace, deal: () => null, title: () => 'the last stone',
  pose: () => [
    'Twenty-one stones. You and the crow take turns, and each turn you take one, two or three.',
    'Whoever takes the last stone wins. You go first. The crow never makes a mistake.',
  ],
  Play: TakeScene,
  why: [
    'Work back from the end. Faced with four stones you have lost: whatever you take, the other takes the rest.',
    'So you want to hand over four. And the same goes for eight, twelve, sixteen and twenty: whatever they take, you take enough to make it four between you.',
    'Twenty-one is one more than twenty. Take one, then always top the crow’s take up to four.',
    'The crow plays the same rule, so one slip hands it the game.',
  ],
};

export const NIMW: World<null> = {
  id: 'nim', name: 'nim', stage: 2, need: 1,
  Face: NimFace, deal: () => null, title: () => 'nim',
  pose: () => [
    'Three rows of matches: three, four and five.',
    'You and the fox take turns. On your turn, take as many as you like, but all from one row.',
    'Whoever takes the last match wins. You go first. The fox never makes a mistake.',
  ],
  Play: NimScene,
  why: [
    'Two equal rows are lost for whoever must move: the other simply copies every move in the other row.',
    'The general rule is the same idea. Write each row as ones, twos and fours: 3 is 2+1, 4 is 4, 5 is 4+1. The position is balanced when every size appears an even number of times.',
    'Three, four, five has two 4s, two 1s and a single 2. Take two from the row of three, leaving 1, 4, 5: balanced.',
    'From a balanced position every move unbalances it, and from an unbalanced one there is always a move that balances it. Hand the fox a balanced position every time. Bouton proved it in 1901.',
  ],
};

export const LOSHU: World<null> = {
  id: 'loshu', name: 'the magic square', stage: 2, need: 1,
  Face: LoshuFace, deal: () => null, title: () => 'the magic square',
  pose: () => [
    'A turtle comes out of the river with nine plates on its shell, three by three. Put the numbers 1 to 9 on them, each once.',
    'Every row, every column and both diagonals must add up to the same total.',
  ],
  Play: LoshuScene,
  why: [
    'All nine numbers add up to 45, spread over three rows. So each line must make 15.',
    'The middle box sits in four lines: a row, a column and both diagonals. Those four lines use every number once and the middle three times more, so 60 is 45 plus three times the middle. The middle is 5.',
    'Then 9 cannot go in a corner: it would need three different pairs adding to 6, and only 1 and 5, 2 and 4 exist. So 9 sits on an edge, with 1 opposite.',
    'The rest follows. There is only one magic square of nine, turned and mirrored eight ways. In China it is the Lo Shu, said to have been found on the shell of a turtle.',
  ],
};

export const CARDS: World<WasonDeal> = {
  id: 'cards', name: 'the four cards', stage: 1, need: WASON_RUN,
  Face: CardsFace, deal: (streak) => wasonDeal(Math.random, streak), title: () => 'four cards',
  pose: (d) => [
    'Four cards lie on the table. Every card has a letter on one side and a number on the other. You can only see the side facing up.',
    `Someone makes a claim about these four cards: “${wasonRule(d)}”`,
    'They may be right, they may be wrong. Find out which, turning over as few cards as you can.',
    'Choose exactly the cards whose hidden side could prove the claim false. A card that could not prove it false, whatever is behind it, stays where it is.',
  ],
  Play: WasonScene,
  why: [
    'Take the claim “if a card has a vowel on one side, it has an even number on the other”. Only one kind of card can prove it wrong: a vowel with an odd number on its back.',
    'So there are two cards to turn. The vowel, because an odd number might be behind it. And the odd number, because a vowel might be behind it.',
    'The even number does not need turning, and this is the one most people get wrong. The claim says what is behind a vowel. It says nothing about what is behind an even number, so a consonant there breaks nothing.',
    'The consonant does not need turning either. The claim says nothing about consonants.',
    'Peter Wason set this in 1966. Fewer than one person in ten gets it right with letters and numbers.',
  ],
};

export const TAVERN: World<null> = {
  id: 'tavern', name: 'the three jugs', stage: 2, need: 1,
  Face: JugsFace, deal: () => null, title: () => 'three jugs',
  pose: () => [
    'An eight-pint jug full of ale, and two empty jugs that hold five pints and three. None has any marks.',
    'Share the ale equally: four pints and four. You can only pour one jug into another until the first is empty or the second is full.',
    'The innkeeper will stand eight pours and no more.',
  ],
  Play: DecantScene,
  why: [
    'With no marks, the only amounts you can ever be sure of come from filling and emptying. So think in fives and threes.',
    'Keep pouring the same way round: big jug into the five, the five into the three, the three back into the big one.',
    '8 0 0 → 3 5 0 → 3 2 3 → 6 2 0 → 6 0 2 → 1 5 2 → 1 4 3 → 4 4 0. Seven pours.',
    'Going round the other way (through the three first) also works, in eight. Tartaglia set this puzzle in the 1500s.',
  ],
};

export const GUARINI: World<null> = {
  id: 'guarini', name: 'the four knights', stage: 2, need: 1,
  Face: KnightsFace, deal: () => null, title: () => 'four knights',
  pose: () => [
    'A tiny board, three squares by three. Two white knights in the top corners, two black knights in the bottom corners.',
    'Make them change places: white at the bottom, black at the top. They move as knights do, one at a time, in any order, never two on a square.',
    'You have sixteen moves.',
  ],
  Play: GuariniScene,
  why: [
    'No knight can ever reach the middle square. And from each of the other eight squares a knight has exactly two jumps.',
    'So the eight outer squares are really a ring: follow the knight jumps and you go round all eight and come back.',
    'Unroll the board into that ring and the four knights are spaced evenly round it. They cannot pass each other, so the only way to swap is for all four to march the same way, half way round.',
    'Four knights, four jumps each: sixteen. Guarini di Forlì wrote it down in 1512.',
  ],
};

export const LAMPS: World<null> = {
  id: 'lamps', name: 'lights out', stage: 3, need: 1,
  Face: LampsFace, deal: () => null, title: () => 'lights out',
  pose: () => [
    'Twenty-five lamps in a square, all lit.',
    'Pressing a lamp flips it, and flips the lamps directly above, below, left and right of it.',
    'Put every lamp out.',
  ],
  Play: LightsScene,
  why: [
    'Two things make this tame. Pressing a lamp twice does nothing, and the order of presses makes no difference. So the only question is which lamps to press once.',
    'Chase the lights down. Decide the top row, then in each row below press exactly the lamps that sit under a lit one. That clears every row but the last.',
    'Whether the last row comes out dark depends only on what you did in the top row. So there are just a handful of top rows to try, not millions of patterns.',
    'From all lit, fifteen presses do it. Written as sums where 1 + 1 = 0, it is twenty-five equations in twenty-five unknowns.',
  ],
};

export const CASKETS: World<CasketsDeal> = {
  id: 'caskets', name: 'Portia’s caskets', stage: 2, need: CASKETS_RUN,
  Face: CasketFace, deal: (streak) => casketsDeal(Math.random, streak), title: () => 'three caskets',
  pose: (d) => [
    'Three caskets: gold, silver and lead. Portia’s portrait is in one of them.',
    'Each lid carries an inscription about where the portrait is.',
    `Portia says: “${portiaSays(d)}”`,
    'Open the casket with the portrait.',
  ],
  Play: CasketsScene,
  why: [
    'Do not ask which lid to believe. Ask where the portrait could be.',
    'There are only three places. Suppose it is in the gold casket, and count how many lids would then be true. Do the same for silver and for lead.',
    'Only one of the three counts will match what Portia said. That is the casket.',
    'Raymond Smullyan built a whole book of these on the caskets from The Merchant of Venice.',
  ],
};

export const CENSUS: World<CensusDeal> = {
  id: 'census', name: 'the census taker', stage: 3, need: 1,
  Face: CensusFace,
  deal: () => (lastCensus = censusDeal(Math.random, lastCensus)),
  title: () => 'three daughters',
  pose: (d) => [
    'A census taker asks a woman how old her three daughters are.',
    `“Multiply their ages together and you get ${d.product},” she says. “Add them and you get the number on the house next door.”`,
    'He walks over, reads the number, and comes back. “I still can’t tell.”',
    `“Of course,” she says. “I should have said: my ${d.clue} is asleep upstairs.”`,
    '“Thank you,” he says, and writes down all three ages. What are they?',
  ],
  Play: CensusScene,
  why: [
    'List every way three whole ages can multiply to her number, and add each one up.',
    'He could see the house number and still could not tell. So the sum must be one that two different sets of ages share. Only one sum does that.',
    'That leaves two candidates, and they differ in one thing: one has twins at the top, the other twins at the bottom.',
    'Her last remark is not small talk. “My eldest” means there is one eldest, not two; “my youngest” means there is one youngest. That picks between the two.',
  ],
};

export const TELEGRAM: World<null> = {
  id: 'telegram', name: 'send more money', stage: 3, need: 1,
  Face: SendFace, deal: () => null, title: () => 'send more money',
  pose: () => [
    'A telegram that is also a sum: SEND + MORE = MONEY.',
    'Each letter stands for one digit, the same wherever it appears. Different letters are different digits, and no number starts with a nought.',
    'Find the digit for every letter.',
  ],
  Play: SendScene,
  why: [
    'Two four-digit numbers make a five-digit one, so the extra digit in front is a carry. M is 1.',
    'Then S plus 1 (plus perhaps a carry) reaches ten or more. S is 9 or 8, and O comes out as 0, since 1 is taken.',
    'In the hundreds, E plus 0 gives N, so there must be a carry coming in: N is E plus 1, and S is 9.',
    'In the tens, N plus R (plus a carry) gives E plus ten. With N one more than E, R plus the carry is 9, so R is 8 and D plus E is at least twelve. That leaves 9567 + 1085 = 10652.',
    'Henry Dudeney published it in 1924. There is no other answer.',
  ],
};

export const RING: World<JosephusDeal> = {
  id: 'ring', name: 'Josephus', stage: 3, need: JOSEPHUS_RUN,
  Face: RingFace, deal: (streak) => josephusDeal(Math.random, streak), title: (d) => `a ring of ${d.n}`,
  pose: (d) => [
    `${NUM[d.n]} prisoners stand in a ring, in numbered seats.`,
    `The count starts at seat 1 and goes round in order. Every ${COUNT[d.k]} person still standing steps out${d.k === 2 ? ' (so seat 2 goes first)' : ' (so seat 3 goes first)'}, and the count carries on from the next person, round and round, skipping the empty seats.`,
    'The last one left goes free. Choose your seat.',
  ],
  Play: JosephusScene,
  why: [
    'You can always get there by walking the count round the ring on paper. The question is whether there is a quicker way.',
    'For every second person there is. If the ring is a power of two (4, 8, 16), seat 1 survives: each lap removes every other seat and comes back to seat 1 at the start of a ring half the size.',
    'For any other size, count out people until a power of two is left. The seat about to be counted “one” at that moment is the survivor: twice the number removed, plus one. Thirteen is 8 plus 5, so seat 11.',
    'For every third there is no neat formula, only a step-by-step rule: knowing the answer for a ring one smaller, move three seats on.',
    'The story is Josephus’s own, from the year 67: forty-one men, every third, and he made sure he was in seat 31.',
  ],
};
