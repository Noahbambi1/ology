import { COINS_NINE, COINS_TWELVE, BIRTHDAY_RUN, BOX_COUNT, BOX_NIGHTS, boxesNextNight, boxesNoPlan, zebraDeal, type ZebraDeal, WIZARDS, WIZARD_RUN, birthdayDeal, wizardDeal, type BirthdayDeal, type WizardDeal, type OddPuzzle } from '@ology/core';
import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react';
import { dealForStreak, dealKnaves, induction, mergeSaves, saveIsEmpty, type InductionPuzzle, type KnavesPuzzle, type SaveData } from '@ology/core';
import { clearCode, cloudForget, cloudRestore, cloudSave, loadCode, loadEmail, loginFinish, storeCode, storeEmail } from './cloud.js';
import Scene from './Scene.js';
import Sandbox from './Sandbox.js';
import KnavesScene from './KnavesScene.js';
import KnavesSandbox from './KnavesSandbox.js';
import GuardsScene from './GuardsScene.js';
import GuardsSandbox from './GuardsSandbox.js';
import RiverScene from './RiverScene.js';
import JugsScene from './JugsScene.js';
import HanoiScene from './HanoiScene.js';
import CoinsScene from './CoinsScene.js';
import TorchScene from './TorchScene.js';
import FlockScene from './FlockScene.js';
import QueensScene from './QueensScene.js';
import RopesScene from './RopesScene.js';
import { Burst } from './tools.js';
import GlassesScene from './GlassesScene.js';
import HorsesScene from './HorsesScene.js';
import BridgesScene from './BridgesScene.js';
import LockersScene from './LockersScene.js';
import Feedback, { Bubble } from './Feedback.js';
import { setTelemetry, track } from './telemetry.js';
import EggsScene from './EggsScene.js';
import WineScene from './WineScene.js';
import KnightScene, { KnightPiece } from './KnightScene.js';
import PiratesScene from './PiratesScene.js';
import BirthdayScene from './BirthdayScene.js';
import { CARDS, CASKETS, CENSUS, GUARINI, LAMPS, LOSHU, NIMW, PEBBLES, POND, RING, TAVERN, TELEGRAM } from './worldsA.js';
import { BUS, CHOMP, COCONUTS, CODE, GUARD, ICOSIAN, LANGFORD, PEGS, QUEEN, REVE, TABLE, TRIANGLE } from './worldsB.js';
import HouseScene, { HouseFace } from './HouseScene.js';
import ZebraScene from './ZebraScene.js';
import SumScene from './SumScene.js';
import BoxesScene, { type BoxesDeal } from './BoxesScene.js';
import WizardsScene, { Wizard, WizardsSandbox } from './WizardsScene.js';
import { HatPlanScene, Hatter, type HatPlanDeal } from './HatsScene.js';
import { ON_THE_WAY, STAGES } from './catalogue.js';
import Profile, { AVATARS } from './Profile.js';
import { buzz, loadSave, recordAttempt, recordCrack, setHaptics, storeSave, type Save } from './player.js';
import { Crown, Dragon, GateKid, Goat, HorseHead, ZebraHead, Hourglass, Jug, Sheep, Snail, WobbleDefs } from './art.js';
import { ISLE, MUD, type SceneSkin } from './skins.js';
import { isMuted, setMuted, sfx, unlock } from './sound.js';
import './mud.css';

/**
 * The game shell. See ADR-0007.
 *
 * A world is one skin of a core. Its puzzle is posed once, in words, and then played
 * cold: every attempt is a fresh deal, and the world is cracked by winning `NEED` deals
 * in a row. A second skin is never announced as the same puzzle; the Codex says so only
 * after the player has cracked both (ADR-0005). Progress lives on the device.
 */

const NEED = 3;

interface PlayProps<P> {
  puzzle: P;
  /** True when winning this deal completes the run. */
  cracks: boolean;
  onResult(won: boolean): void;
  onAgain(): void;
  onDone(): void;
}

/** Everything the shell needs to know about a world. It knows nothing about its puzzle. */
export interface World<P = unknown> {
  readonly id: string;
  readonly name: string;
  /** Difficulty tier, 1 (easiest) to 6. Nothing else: any kind of puzzle can be in any stage. */
  readonly stage: number;
  /** Wins in a row to crack it. Dealt puzzles take 3; a fixed puzzle is solved once. */
  readonly need?: number;
  /** The picture on its home card. */
  readonly Face: ComponentType;
  deal(streak: readonly P[]): P;
  title(puzzle: P): string;
  /** The puzzle, as it is told. */
  pose(puzzle: P): readonly string[];
  readonly Play: ComponentType<PlayProps<P>>;
  /** A thinking tool for the first meeting with a core, not for a rematch. */
  readonly Sandbox?: ComponentType;
  /** Why it works. The Codex shows it only once the world is cracked. */
  readonly why: readonly string[];
}

function inductionWorld(skin: SceneSkin, opts: { stage: number; sandbox: boolean }): World<InductionPuzzle> {
  return {
    id: skin.id,
    stage: opts.stage,
    name: skin.name,
    Face: () => <skin.Front who={1} marked />,
    deal(streak) {
      const [lo, hi] = skin.crowd;
      const n = lo + Math.floor(Math.random() * (hi - lo + 1));
      return dealForStreak(Math.random, n, streak, NEED);
    },
    title: (p) => skin.crowdName(p.n),
    pose: (p) => skin.pose(p.n),
    Play: (props) => <Scene skin={skin} {...props} />,
    Sandbox: opts.sandbox ? () => <Sandbox skin={skin} /> : undefined,
    why: skin.why,
  };
}

/** The two guards. Nothing is dealt: the core only ever narrows the world (see guards.ts). */
const CAVE: World<null> = {
  id: 'cave',
  name: 'the cave',
  stage: 1,
  need: 1,
  Face: () => <Dragon side={0} told={null} />,
  deal: () => null,
  title: () => 'two dragons',
  pose: () => [
    'Two doors. Behind one is the dragons’ gold. Behind the other is a very long drop.',
    'Two dragons guard them. One always tells the truth. The other always lies.',
    'They know which of them is which. You do not, and you cannot tell by looking.',
    'You may ask one dragon one question, in your own words. It will say yes or no, or point.',
    'Then walk through a door.',
  ],
  Play: GuardsScene,
  Sandbox: GuardsSandbox,
  why: [
    'Asking a dragon about a door is useless: you cannot tell a true “yes” from a lying one.',
    'So ask one dragon which door the other would point to. Whichever you ask, the answer has passed through exactly one liar, so it is always wrong. Take the other door.',
    'Asking a dragon what it would say itself works too: the liar lies about its own lie, and the two cancel.',
    'Luck never helped. If your question left two possibilities open, the cave was always the one you did not want.',
  ],
};

const CASTLE: World<KnavesPuzzle> = {
  id: 'castle',
  name: 'the castle',
  stage: 2,
  Face: () => <GateKid who={0} nature="knight" />,
  deal: (streak) => dealKnaves(Math.random, 3, streak),
  title: () => 'three at the gate',
  pose: () => [
    'Three people stand at the castle gate. Each one is either a knight or a knave.',
    'Knights always tell the truth. Knaves always lie.',
    'They all know what each other is. You do not, and you cannot tell by looking.',
    'Each of them says one thing.',
    'Work out who is a knight and who is a knave. Only one answer fits everything they say.',
  ],
  Play: KnavesScene,
  Sandbox: KnavesSandbox,
  why: [
    'Nobody can say “I am a knave”: a knight would be lying and a knave would be telling the truth. So when a statement amounts to that, something else in it has to give.',
    'Pick one person and suppose they are a knight. Then what they said is true — follow what that forces about the others, and what those others said in turn.',
    'If you end up needing someone to be both, the supposition was wrong and your person is a knave. Only one arrangement ever survives.',
  ],
};

const RIVER: World<null> = {
  id: 'river',
  name: 'the river',
  stage: 1,
  need: 1,
  Face: Goat,
  deal: () => null,
  title: () => 'the crossing',
  pose: () => [
    'A farmer has to get a wolf, a goat and a cabbage across a river.',
    'The boat holds the farmer and one other thing.',
    'Left alone together, the wolf eats the goat. Left alone together, the goat eats the cabbage.',
    'Get all three across.',
  ],
  Play: RiverScene,
  why: [
    'The goat is the trouble: it cannot be left with either of the others. So it goes first.',
    'The move nobody tries is bringing something back. Take the wolf over, and bring the goat back with you.',
    'Then the cabbage goes over to the wolf, and the last trip fetches the goat.',
  ],
};

const JUGS: World<null> = {
  id: 'well',
  name: 'the well',
  stage: 1,
  need: 1,
  Face: () => <span className="fit"><Jug size={3} level={0.66} /></span>,
  deal: () => null,
  title: () => 'two jugs',
  pose: () => [
    'You have two jugs and a well. The small jug holds exactly 3. The big jug holds exactly 5. Neither has any marks.',
    'You can fill a jug at the well, empty one on the ground, or pour one into the other until it runs out or the other is full.',
    'Get exactly 4 into the big jug.',
    'The well is low: you get 8 moves.',
  ],
  Play: JugsScene,
  why: [
    'Fill the 5 and pour it into the 3: what is left in the 5 is exactly 2. The jugs measure differences, not just their own sizes.',
    'Empty the 3 and move the 2 into it. Now the 3 has room for exactly 1.',
    'Fill the 5 again and top up the 3. One leaves the 5, and 4 stays behind.',
  ],
};

const TEMPLE: World<null> = {
  id: 'temple',
  name: 'the tower',
  stage: 1,
  need: 1,
  Face: () => (
    <span className="fit tower" aria-hidden="true"><i style={{ width: 22, background: '#ffd23f' }} /><i style={{ width: 40, background: '#ff9f43' }} /><i style={{ width: 58, background: '#ff5d73' }} /></span>
  ),
  deal: () => null,
  title: () => 'the tower',
  pose: () => [
    'In a temple stand three pegs. On the first is a tower of four discs, the biggest at the bottom.',
    'Move the whole tower to the last peg.',
    'One disc at a time. A bigger disc may never sit on a smaller one.',
    'You have until sunset: 20 moves.',
  ],
  Play: HanoiScene,
  why: [
    'To move the biggest disc, everything above it has to be parked on the spare peg first. That is the same puzzle, one disc smaller.',
    'So: move the top three to the middle, move the big one across, move the three on top of it. Each of those threes is solved the same way with twos.',
    'It doubles each time: 1, 3, 7, 15 moves. The smallest disc moves every other turn.',
  ],
};

const VAULT: World<OddPuzzle> = {
  id: 'vault',
  name: 'the nine coins',
  stage: 2,
  need: 1,
  Face: () => <span className="fit"><span className="coin big">?</span></span>,
  deal: () => COINS_NINE,
  title: () => 'nine coins',
  pose: () => [
    'Nine gold coins. They look the same, but one is a fake, and the fake is a little lighter.',
    'You have a balance with two pans. It shows which side is lighter, or that they are level. Nothing else.',
    'You may weigh twice.',
    'Then name the fake.',
  ],
  Play: CoinsScene,
  why: [
    'A weighing has three answers, not two: left rises, right rises, or level. Level tells you about the coins you left off.',
    'So split nine into three threes and weigh two of them. Whatever happens, the fake is in one known three.',
    'Do it again with that three: one against one, one left off.',
    'Luck never helped. The scale always fell the way that kept the most coins under suspicion.',
  ],
};

const BRIDGE: World<null> = {
  id: 'bridge',
  name: 'the night bridge',
  stage: 2,
  need: 1,
  Face: Snail,
  deal: () => null,
  title: () => 'the night bridge',
  pose: () => [
    'Four animals must cross a rope bridge at night. They have one lamp, and it will burn for 17 minutes.',
    'The bridge holds two at a time, and nobody crosses without the lamp, so someone has to carry it back.',
    'The hare crosses in 1 minute, the fox in 2, the tortoise in 5, the snail in 10. Two together go at the pace of the slower one.',
    'Get all four across before the lamp goes out.',
  ],
  Play: TorchScene,
  why: [
    'The obvious plan uses the hare as a ferry: it walks each of the others over and runs back. That takes 19.',
    'The waste is that the tortoise and the snail each cost a slow trip. Send them together and you pay for the snail only once.',
    'Hare and fox cross, hare returns. Tortoise and snail cross, fox returns. Hare and fox cross. 2 + 1 + 10 + 2 + 2 = 17.',
  ],
};

const FLOCK: World<null> = {
  id: 'flock',
  name: 'wolves and sheep',
  stage: 2,
  need: 1,
  Face: Sheep,
  deal: () => null,
  title: () => 'wolves and sheep',
  pose: () => [
    'Three sheep and three wolves need to cross a river.',
    'The raft carries one or two of them. It cannot cross empty.',
    'Wherever the wolves outnumber the sheep, on either bank, the sheep get eaten.',
    'Get all six across.',
  ],
  Play: FlockScene,
  why: [
    'The wolves can never outnumber the sheep, so the safe positions are few: equal numbers on a bank, or all the sheep together.',
    'Start by moving wolves, not sheep: two wolves over, one back, two more over, one back. Now all three sheep are on one side with one wolf.',
    'Two sheep cross, and one sheep and one wolf come back. That backwards-looking trip is the one nobody tries. After it the rest falls out: two sheep over, then ferry the wolves.',
  ],
};

const COURT: World<null> = {
  id: 'court',
  name: 'the eight queens',
  stage: 3,
  need: 1,
  Face: () => <span className="fit crown"><Crown /></span>,
  deal: () => null,
  title: () => 'eight queens',
  pose: () => [
    'A chessboard and eight queens.',
    'A queen takes anything in her row, her column, or on either of her diagonals, however far away.',
    'Place all eight so that no queen can take another.',
  ],
  Play: QueensScene,
  why: [
    'There are eight rows and eight queens, so every row holds exactly one. The same goes for columns. That turns it into choosing one column per row.',
    'Work a row at a time. When a row has no safe square left, the mistake is above you: go back one row and move that queen along.',
    'There are 92 ways to do it. None of them has a queen in a corner-to-corner line with another, and none is symmetrical enough to guess.',
  ],
};

const CELLAR: World<null> = {
  id: 'cellar',
  name: 'the burning ropes',
  stage: 3,
  need: 1,
  Face: () => <span className="fit flame" aria-hidden="true"><span className="fl" /></span>,
  deal: () => null,
  title: () => 'two ropes',
  pose: () => [
    'You have two ropes and a box of matches. There is no clock.',
    'Each rope takes exactly one hour to burn from end to end. But they burn unevenly: half a rope is not half an hour.',
    'Ring the bell when exactly 45 minutes have passed.',
  ],
  Play: RopesScene,
  why: [
    'A rope lit at both ends is gone in half the time, however unevenly it burns: the two flames share the hour between them.',
    'So light the first rope at both ends and the second at one end. When the first is gone, 30 minutes have passed, and the second has 30 minutes left in it.',
    'Now light the second rope’s other end. Its 30 minutes become 15. When it goes out: 45.',
  ],
};

const KITCHEN: World<null> = {
  id: 'kitchen',
  name: 'the two hourglasses',
  stage: 2,
  need: 1,
  Face: () => <span className="fit glassface"><Hourglass top={0.6} bottom={0.4} label="face" running={false} /></span>,
  deal: () => null,
  title: () => 'two hourglasses',
  pose: () => [
    'A four-minute hourglass and a seven-minute hourglass. There is no clock.',
    'You can turn a glass over whenever you like. Turning takes no time.',
    'Ring the bell exactly nine minutes after you first turn one.',
  ],
  Play: GlassesScene,
  why: [
    'Start both. When the four runs out, turn it. When the seven runs out, seven minutes have gone and the four has been running again for three: it has one minute left.',
    'That one minute is the prize. But you also need one more after it, so turn the seven over the moment it runs out.',
    'When the four runs out it is minute eight, and the seven has let exactly one minute of sand fall. Turn the seven back over: that one minute runs back. Nine.',
    'A glass that is stopped part-way is a measure of whatever has already fallen. Turning it back gives you that time again.',
  ],
};

const MINT: World<OddPuzzle> = {
  id: 'mint',
  name: 'the twelve coins',
  stage: 3,
  need: 1,
  Face: () => <span className="fit"><span className="coin big c2">12</span></span>,
  deal: () => COINS_TWELVE,
  title: () => 'twelve coins',
  pose: () => [
    'Twelve coins. Eleven are true. One is odd: it weighs a little more or a little less than the rest, and you do not know which.',
    'You have the balance. It shows which side is lighter, or that they are level.',
    'You may weigh three times.',
    'Then name the odd coin, and say whether it is heavy or light.',
  ],
  Play: CoinsScene,
  why: [
    'There are 24 things it could be: twelve coins, each heavy or light. Three weighings have 27 outcomes, so there is just enough room, and none to waste.',
    'Weigh four against four. Level: the odd one is among the other four, and you now own eight coins you know are true. Tilted: one of four is heavy or one of four is light, eight suspicions.',
    'The trick from here is to move coins, not just remove them. Swap some suspects across the pans, take some off, and bring true coins on. Then the way the balance changes tells you which group the odd coin was in: it tips the other way (it was one you swapped), goes level (one you took off), or stays (one you left alone).',
    'Each weighing must split what is left into three nearly equal parts. Any plan that does not, loses to a balance that always falls the worst way.',
  ],
};

const TOWN: World<null> = {
  id: 'town',
  name: 'the seven bridges',
  stage: 1,
  need: 1,
  Face: () => (
    <span className="fit">
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <rect x="4" y="4" width="72" height="72" rx="14" fill="#6cc4f5" stroke="#2f2a24" strokeWidth="3.5" />
        <path d="M6 20 H74 M6 60 H74" stroke="#9fdc6b" strokeWidth="14" />
        <ellipse cx="36" cy="40" rx="15" ry="9" fill="#9fdc6b" stroke="#2f2a24" strokeWidth="3" />
        <path d="M30 27 V33 M42 27 V33 M30 47 V53 M42 47 V53 M51 40 H66" stroke="#b9814a" strokeWidth="6" />
      </svg>
    </span>
  ),
  deal: () => null,
  title: () => 'seven bridges',
  pose: () => [
    'A town on a river: two banks, an island and the east land, joined by seven bridges.',
    'The townsfolk have tried for years to take a walk that crosses every bridge exactly once. Nobody has managed it.',
    'The king will build one more bridge, wherever you ask.',
    'Then take the walk: every bridge, once each. Start wherever you like.',
    'Tap two pieces of land and the bridge is built between them. Then tap the land you set off from, and each bridge to cross it.',
  ],
  Play: BridgesScene,
  why: [
    'Count the bridges touching each piece of land. Every time you pass through a place you use two of its bridges: one in, one out. So a place you only pass through needs an even number.',
    'Only two places are allowed an odd number: where you start, and where you stop. The old town had four odd places, which is why nobody ever managed the walk.',
    'One new bridge makes two of them even. Two odd places are left, and the walk must start at one and end at the other. Start anywhere else and you get stuck.',
    'Euler worked this out in 1736, about this very town, and it began the study of networks.',
  ],
};

const HALL: World<null> = {
  id: 'hall',
  name: 'the hundred lockers',
  stage: 3,
  need: 1,
  Face: () => (
    <span className="fit">
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <g stroke="#2f2a24" strokeWidth="3.2" strokeLinejoin="round">
          <rect x="8" y="10" width="20" height="60" rx="4" fill="#4db5f0" />
          <rect x="30" y="10" width="20" height="60" rx="4" fill="#2f2a24" />
          <path d="M30 10 L44 16 V64 L30 70 Z" fill="#ffd23f" />
          <rect x="52" y="10" width="20" height="60" rx="4" fill="#4db5f0" />
          <path d="M13 22 h10 M57 22 h10" strokeLinecap="round" />
        </g>
      </svg>
    </span>
  ),
  deal: () => null,
  title: () => '100 lockers',
  pose: () => [
    'A hall of one hundred lockers, all shut, and one hundred students.',
    'The first student opens every locker. The second changes every second locker: shuts it if it is open, opens it if it is shut. The third changes every third locker, the fourth every fourth, and so on, until the hundredth student changes only locker 100.',
    'You may watch the first twelve students. Then the lights go out.',
    'Chalk every locker that will be open at the very end.',
  ],
  Play: LockersScene,
  why: [
    'A locker is changed once for every number that divides its number. Locker 12 is changed by students 1, 2, 3, 4, 6 and 12: six times, so it ends shut.',
    'Dividers come in pairs: 2 with 6, 3 with 4, 1 with 12. Pairs make an even count, and an even number of changes leaves a locker shut.',
    'Unless one divider is paired with itself. That only happens for a square: 16 has 1 and 16, 2 and 8, and 4 on its own. An odd count, so it ends open.',
    'So the open ones are 1, 4, 9, 16, 25, 36, 49, 64, 81 and 100. Twelve students were enough to see 1, 4 and 9 settle; the rest is the reason.',
  ],
};

const DERBY: World<null> = {
  id: 'derby',
  name: 'the twenty-five horses',
  stage: 3,
  need: 1,
  Face: () => <span className="fit nagface"><HorseHead coat="#c9793a" /></span>,
  deal: () => null,
  title: () => '25 horses',
  pose: () => [
    'Twenty-five horses. No two are equally fast, and each runs the same every time.',
    'The track has five lanes and there is no stopwatch: a race tells you the order the five finished in, and nothing more.',
    'You may run seven races.',
    'Then name the three fastest horses of all, in order.',
  ],
  Play: HorsesScene,
  why: [
    'Five heats first, so every horse has run. Anyone who came fourth or fifth in a heat is out: three horses are already known to be faster.',
    'Race the five heat winners. The winner of that race is the fastest horse of all. The heats whose winners came fourth and fifth are out entirely.',
    'Now count who can still be second or third. From the fastest horse’s heat: its second and third. From the runner-up’s heat: the runner-up and its second. From the third winner’s heat: only the winner. That is five horses.',
    'One more race between those five, and its first two are second and third overall. Seven races. Each one was chosen for what it could still rule out.',
  ],
};

const NEST: World<null> = {
  id: 'nest',
  name: 'the two eggs',
  stage: 4,
  need: 1,
  Face: () => (
    <span className="fit">
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <g stroke="#2f2a24" strokeWidth="3.4" strokeLinejoin="round">
          <ellipse cx="28" cy="42" rx="17" ry="23" fill="#fff7e6" transform="rotate(-10 28 42)" />
          <ellipse cx="54" cy="46" rx="16" ry="21" fill="#ffe0bd" transform="rotate(12 54 46)" />
          <path d="M8 66 Q40 80 72 66" fill="none" stroke="#b9814a" strokeWidth="7" strokeLinecap="round" />
        </g>
      </svg>
    </span>
  ),
  deal: () => null,
  title: () => 'two eggs',
  pose: () => [
    'A house a hundred floors tall, and two eggs exactly alike.',
    'From some floor up, an egg breaks when dropped. Below that it survives, and can be used again. It may break from floor 1. It may survive floor 100.',
    'A broken egg is gone. You may make fourteen drops.',
    'Name the highest floor an egg survives.',
  ],
  Play: EggsScene,
  why: [
    'Halving the house feels right and fails: the first egg breaks at 50, and the last egg must then creep up from floor 1, one floor at a time.',
    'So the first egg takes big steps and the second egg walks the gap. The catch: every step the first egg survives has cost a drop, so the next gap must be one floor smaller to keep the total the same.',
    'Steps of 14, then 13, then 12: floors 14, 27, 39, 50, 60, 69, 77, 84, 90, 95, 99. Wherever the first egg breaks, the drops already used plus the floors left to walk come to fourteen at most.',
    '14 + 13 + … + 1 is 105, just enough to cover a hundred floors. With thirteen drops the same sum is 91, and no plan can work.',
  ],
};

const FEAST: World<null> = {
  id: 'feast',
  name: 'the poisoned wine',
  stage: 4,
  need: 1,
  Face: () => (
    <span className="fit">
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <g stroke="#2f2a24" strokeWidth="3.4" strokeLinejoin="round">
          <path d="M33 6 H47 V28 Q60 36 60 48 V70 Q60 76 54 76 H26 Q20 76 20 70 V48 Q20 36 33 28 Z" fill="#7a2f52" />
          <rect x="25" y="46" width="30" height="20" rx="4" fill="#fff7e6" />
          <path d="M34 52 l12 8 m0 -8 l-12 8" strokeLinecap="round" />
        </g>
      </svg>
    </span>
  ),
  deal: () => null,
  title: () => 'the poisoned wine',
  pose: () => [
    'Sixteen bottles for the king’s feast tomorrow. One of them is poisoned, and they all look the same.',
    'You have four mice. A mouse that sips the poison is dead by morning; the smallest sip will do. A mouse can sip from as many bottles as you like.',
    'There is only tonight: choose who sips what, then wait.',
    'In the morning, name the poisoned bottle.',
  ],
  Play: WineScene,
  why: [
    'One mouse per bottle would need sixteen mice. But a mouse can taste many bottles, and a bottle can be tasted by many mice. What you read in the morning is not one dead mouse: it is which set of mice died.',
    'Four mice can die in sixteen different combinations, from none of them to all of them. Sixteen bottles, sixteen combinations: give every bottle its own.',
    'That is counting in twos. The red mouse sips every second bottle, the blue one two in every four, the green one four in every eight, the yellow one the last eight. One bottle is sipped by no mouse at all, and that is fine: if everyone lives, it is that one.',
    'Ten mice would do for a thousand bottles the same way.',
  ],
};

const YARD: World<HatPlanDeal> = {
  id: 'yard',
  name: 'the hat line',
  stage: 4,
  need: 3,
  Face: () => <span className="fit hatface"><Hatter who={3} hat={null} /></span>,
  // A run opens with the plan being told; each line after it puts the player somewhere new.
  deal: (streak) => {
    const prev = streak[streak.length - 1]?.me;
    let me = Math.floor(Math.random() * 6);
    while (me === prev) me = Math.floor(Math.random() * 6);
    return { me, first: streak.length === 0 };
  },
  title: () => 'six in a line',
  pose: () => [
    'Six prisoners will stand in a line, all facing the same way. Each gets a black hat or a white one, and sees only the hats in front.',
    'Starting from the back, each says one word: black or white. Anyone who names their own hat walks free.',
    'Tonight they can agree a plan. A good one always frees the five in front, whatever the hats.',
    'The plan is yours. Tell them what the one at the back should say. The others are sharp: knowing that, each will work out whatever can be worked out.',
    'Then you stand in the line yourself.',
  ],
  Play: HatPlanScene,
  why: [
    'The one at the back sees every hat but their own, and cannot know their own. So they spend their word on the others: it says whether they see an odd or an even number of black hats. Say “black” for odd, “white” for even; the other way round works as well.',
    'The next in line counts the black hats in front. If the count is odd and the back said odd, their own hat is white. If the two disagree, their own hat is the black one that makes the difference.',
    'Everyone after that does the same, and also counts every “black” said behind them (not counting the back’s word), because each of those was a real black hat.',
    'One word carries one fact, odd or even, and that fact is enough for five people. A wrong word misleads the next in line, and then the two mistakes cancel.',
  ],
};

const SHIP: World<null> = {
  id: 'ship',
  name: 'the pirates and the gold',
  stage: 4,
  need: 1,
  Face: () => (
    <span className="fit">
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <g stroke="#2f2a24" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
          <path d="M12 40 H68 V66 Q68 72 62 72 H18 Q12 72 12 66 Z" fill="#b9814a" />
          <path d="M12 40 Q12 18 40 18 Q68 18 68 40 Z" fill="#8a5a2b" />
          <path d="M12 40 H68" /><rect x="34" y="34" width="12" height="14" rx="2" fill="#ffd23f" />
          <circle cx="26" cy="30" r="5" fill="#ffd23f" /><circle cx="40" cy="26" r="5" fill="#ffd23f" /><circle cx="54" cy="30" r="5" fill="#ffd23f" />
        </g>
      </svg>
    </span>
  ),
  deal: () => null,
  title: () => 'five pirates',
  pose: () => [
    'Five pirates have a hundred gold coins to share. The oldest proposes a split, and all five vote on it.',
    'If at least half say aye, it stands. If not, the proposer goes overboard, and the next oldest proposes to those who are left.',
    'Every pirate wants three things, in this order: to stay alive, to get as much gold as possible, and to see someone go overboard. Every pirate reasons perfectly, and knows the others do.',
    'You are the oldest. Keep as much gold as you can.',
  ],
  Play: PiratesScene,
  why: [
    'Start at the end. With two pirates left, the older one takes all hundred: his own vote is half.',
    'So with three left, the youngest knows he gets nothing if it comes down to two. One coin buys his vote: 99, 0, 1.',
    'With four left, the proposer needs one more vote. The second youngest would get nothing in the round of three, so one coin buys him: 99, 0, 1, 0.',
    'With five, you need two more votes. The two who would get nothing from the round of four each take one coin gladly: 98, 0, 1, 0, 1.',
    'Offering a pirate what he would get anyway is not enough: for the same gold he would rather watch you go overboard.',
  ],
};

const TOUR: World<null> = {
  id: 'tour',
  name: 'the knight’s tour',
  stage: 5,
  need: 1,
  Face: () => <span className="fit"><KnightPiece /></span>,
  deal: () => null,
  title: () => 'the knight’s tour',
  pose: () => [
    'A knight alone on a chessboard.',
    'It jumps the way a knight does: two squares one way and one to the side.',
    'Start wherever you like. Visit every one of the sixty-four squares, each exactly once.',
  ],
  Play: KnightScene,
  why: [
    'A knight in the middle has eight ways out; one in a corner has two. The squares that are hard to reach are the ones that get stranded.',
    'So visit the awkward squares while you still can. At each jump, go to the square that has the fewest ways onward from it. This is Warnsdorff’s rule, from 1823.',
    'It keeps the open middle for last, where there is always another way through. Followed with care it almost never fails.',
    'Euler studied the same question in 1759. There are trillions of tours, and yet a knight that wanders freely almost always traps itself.',
  ],
};

const PARTY: World<BirthdayDeal> = {
  id: 'party',
  name: 'Cheryl’s birthday',
  stage: 3,
  need: BIRTHDAY_RUN,
  Face: () => (
    <span className="fit">
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <g stroke="#2f2a24" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
          <path d="M12 44 H68 V70 Q68 74 64 74 H16 Q12 74 12 70 Z" fill="#ff8fa0" />
          <path d="M12 54 q7 8 14 0 q7 8 14 0 q7 8 14 0 q7 8 14 0" fill="none" stroke="#fff7e6" strokeWidth="5" />
          <path d="M28 44 V30 M40 44 V26 M52 44 V30" strokeWidth="5" stroke="#4db5f0" />
          <path d="M28 24 q-4 -6 0 -10 q4 4 0 10 M40 20 q-4 -6 0 -10 q4 4 0 10 M52 24 q-4 -6 0 -10 q4 4 0 10" fill="#ffd23f" strokeWidth="2.4" />
        </g>
      </svg>
    </span>
  ),
  deal: (streak) => birthdayDeal(Math.random, streak),
  title: () => 'Cheryl’s birthday',
  pose: () => [
    'Cheryl shows Albert and Bernard ten dates. One of them is her birthday.',
    'She whispers only the month to Albert, and only the day to Bernard.',
    'Albert: “I don’t know when it is. But I know Bernard doesn’t know either.”',
    'Bernard: “I didn’t know at first. Now I do.”',
    'Albert: “Then so do I.”',
    'When is Cheryl’s birthday?',
  ],
  Play: BirthdayScene,
  why: [
    'Albert has only the month, so of course he doesn’t know. The news is that he is sure Bernard doesn’t either.',
    'Bernard would know at once if his day appeared only once among the ten. For Albert to be sure that is not so, his month must contain no such lonely day. Strike out every month that does: the whole month goes.',
    'Bernard heard that and now knows. So among the dates left, his day appears exactly once. Strike out every day that still appears twice.',
    'Albert heard that and knows too. So among what is left, his month appears exactly once. One date remains.',
    'Nobody said a date. Each sentence only said what someone could or could not work out, and that was enough.',
  ],
};

const SPIRE: World<WizardDeal> = {
  id: 'spire',
  name: 'three hats in a row',
  stage: 2,
  need: WIZARD_RUN,
  Face: () => <span className="fit hatface"><Wizard who={0} hat={null} /></span>,
  deal: (streak) => wizardDeal(Math.random, streak),
  title: () => 'three wizards',
  pose: (d) => [
    'Five hats: three red, two blue. Three wizards each wear one, and the other two are locked away.',
    'The wizards stand in a line, facing the same way. Each sees only the hats in front.',
    'From the back, each is asked the colour of their own hat. They answer truthfully: the colour if they can be sure of it, and “I can’t know” if they cannot. Each hears the answers before theirs, and each reasons perfectly.',
    d.me === WIZARDS - 1 ? 'You are the wizard at the back. Give the answer a perfect wizard gives.' : d.me === 0 ? 'You are the wizard at the front. Give the answer a perfect wizard gives.' : 'You are the wizard in the middle. Give the answer a perfect wizard gives.',
  ],
  Play: WizardsScene,
  Sandbox: WizardsSandbox,
  why: [
    'The back wizard sees two hats. Only two blue ones exist, so two blue in front means red on top. Anything else, and the back cannot know.',
    'So “I can’t know” from the back is news: the two in front are not both blue. If the middle wizard then sees blue ahead, their own must be red.',
    'And if the middle also cannot know, the front hat is not blue either, or the middle would have had it. The front wizard, who sees nothing at all, is red.',
    'It runs the other way too. When someone behind you is sure, ask what they must have seen to be sure. A sure wizard at the back saw two blue hats, and one of them is yours.',
  ],
};

const HOUSE: World<null> = {
  id: 'house',
  name: 'the house in one stroke',
  stage: 1,
  need: 1,
  Face: () => <span className="fit"><HouseFace /></span>,
  deal: () => null,
  title: () => 'one stroke',
  pose: () => [
    'A house: a square, its two diagonals, and a roof. Eight lines.',
    'Draw all of it in one stroke. Your finger never leaves the paper, and no line is drawn twice.',
  ],
  Play: HouseScene,
  why: [
    'Count the lines that meet at each corner. The roof’s peak has two. The top corners have four each. The bottom corners have three each.',
    'Every time the crayon passes through a corner it uses two lines there: one in, one out. So a corner you only pass through needs an even number.',
    'An odd corner is left with one line over. That can only be the first line of the drawing or the last.',
    'The house has exactly two odd corners, the bottom two. Start at one and you will finish at the other. Start anywhere else and you are stuck before the end.',
    'This is the same counting that settles the seven bridges of Königsberg.',
  ],
};

const STREET: World<ZebraDeal> = {
  id: 'street',
  name: 'the zebra puzzle',
  stage: 3,
  need: 1,
  Face: () => <span className="fit nagface"><ZebraHead /></span>,
  deal: () => zebraDeal(Math.random),
  title: () => 'four houses',
  pose: () => [
    'Four houses in a row, each a different colour. In each lives a different pet, and each household has its own drink.',
    'The clues on the board are all true. Read them like this:',
    'A + B: the same house. A ⇄ B: next door to each other, either way round. A ▸ B: A is the house directly to the left of B. A number: that house, counting from the left.',
    'Fill in all four houses.',
  ],
  Play: ZebraScene,
  why: [
    'No single clue says much. The numbered clue pins one thing down, and every other clue has to be hung from it.',
    'Look for the clue with the fewest places it can still go. A “directly left of” pair fits a row of four in only three ways, and fewer once one house is taken.',
    'When a clue has two places left, try one and follow it. If another clue breaks, it was the other place: a contradiction is as good as a fact.',
    'Each thing you place closes doors for the rest. That is why a handful of clues is enough for twelve answers.',
    'The famous version has five houses, five kinds of thing and fifteen clues, and never mentions the zebra at all.',
  ],
};

const CHALK: World<null> = {
  id: 'chalk',
  name: 'sum and product',
  stage: 4,
  need: 1,
  Face: () => (
    <span className="fit" aria-hidden="true">
      <svg viewBox="0 0 80 64">
        <g stroke="#2f2a24" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          <rect x="4" y="4" width="72" height="50" rx="6" fill="#b9814a" /><rect x="10" y="10" width="60" height="38" rx="3" fill="#2f5d50" />
          <rect x="46" y="52" width="16" height="6" rx="2" fill="#fffdf4" />
        </g>
        <g stroke="#fffdf4" strokeWidth="4.5" strokeLinecap="round"><path d="M18 29 H34 M26 21 V37" /><path d="M47 22 L61 36 M61 22 L47 36" stroke="#ffd23f" /></g>
      </svg>
    </span>
  ),
  deal: () => null,
  title: () => 'sum and product',
  pose: () => [
    'I have picked two different whole numbers, both greater than 1. Together they add up to no more than 100.',
    'I whisper their sum to Sam, and their product to Pat.',
    'Pat: “I don’t know the numbers.”',
    'Sam: “I knew you didn’t.”',
    'Pat: “Then now I know them.”',
    'Sam: “Then so do I.”',
    'What are the two numbers?',
  ],
  Play: SumScene,
  why: [
    'Pat doesn’t know: so the product can be split in more than one way. Two primes are out, for a start.',
    'Sam knew that already. So however Sam’s sum splits in two, the product never gives the game away. That rules out any sum that could be two primes, which leaves very few: 11, 17, 23, 27, 29, 35, 37, 41, 47, 53.',
    'Pat can make that same list. Pat now knows, so only one way of splitting the product gives a sum on the list.',
    'Sam can work out which pairs let Pat do that. Sam now knows too, so the sum has exactly one such pair. Of the ten sums, only 17 does: 4 and 13.',
    'Nobody ever says a number. Four remarks about who knows what are enough.',
  ],
};

const GAOL: World<BoxesDeal> = {
  id: 'gaol',
  name: 'the prisoners and the boxes',
  stage: 5,
  need: BOX_NIGHTS,
  Face: () => (
    <span className="fit">
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <g stroke="#2f2a24" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
          <path d="M12 34 H68 V68 H12 Z" fill="#c98f55" /><path d="M8 22 H72 V34 H8 Z" fill="#e0a868" />
          <path d="M12 46 H68 M12 57 H68" stroke="#2f2a2444" />
          <text x="40" y="60" textAnchor="middle" fontSize="24" fontWeight="700" fill="#2f2a24" stroke="none">7</text>
        </g>
      </svg>
    </span>
  ),
  // A run is three nights with one plan: whatever the player's looks pinned down carries on.
  deal: (streak: readonly BoxesDeal[]) => {
    const prev = streak[streak.length - 1];
    const plan = prev ? prev.memo.plan : boxesNoPlan();
    const me = prev ? boxesNextNight(plan, prev.me, Math.random) : 1 + Math.floor(Math.random() * BOX_COUNT);
    return { me, night: streak.length + 1, plan, memo: { plan } };
  },
  title: () => 'ten boxes',
  pose: (d) => [
    'Ten prisoners, numbered one to ten. In a room stand ten boxes, numbered on the lid. Inside each is one prisoner’s number, shuffled by the warden.',
    'One at a time, each prisoner goes in alone and may open five boxes. Everything is then put back as it was, and nobody can pass on a word. If every one of the ten finds their own number, all go free. If even one fails, none do.',
    'Guessing frees them about one night in a thousand. The prisoners agreed on a plan that frees them more than one night in three.',
    `Three nights running it works for the nine before you. Each night the boxes are shuffled afresh, you get a new number, and you are the last one in. Tonight you are number ${d.me}.`,
    'Find your number all three nights.',
  ],
  Play: BoxesScene,
  why: [
    'The plan: open the box with your own number on the lid. Then open the box whose number you just found. Keep going.',
    'Any fixed way of turning a number into a box works just as well (one box along, a table learnt by heart), as long as all ten use the same one. The room went by whichever you used.',
    'The boxes point to one another in loops. Starting at your own lid puts you on the loop that must come back round to your own number: the box that holds it is the last one before the loop closes.',
    'So you find your number within five boxes exactly when your loop is no longer than five. And if no loop in the room is longer than five, every prisoner succeeds together.',
    'That is the trick. The plan does not improve any one prisoner’s chance, which stays at a half. It makes them all win or lose on the same nights.',
    'With ten boxes, no long loop happens about 35 nights in 100. In the famous version, a hundred prisoners opening fifty boxes each, it is still 31 in 100, where guessing would need a number with thirty noughts.',
  ],
};

// A stage is a difficulty tier. Within a stage the order is easiest first.
export const WORLDS: readonly World<any>[] = [ // eslint-disable-line @typescript-eslint/no-explicit-any
  RIVER,
  JUGS,
  TEMPLE,
  HOUSE,
  POND,
  CARDS,
  TOWN,
  CAVE,
  PEBBLES,
  CASTLE,
  VAULT,
  BRIDGE,
  KITCHEN,
  FLOCK,
  CASKETS,
  NIMW,
  TAVERN,
  LOSHU,
  GUARINI,
  SPIRE,
  inductionWorld(MUD, { stage: 2, sandbox: true }),
  inductionWorld(ISLE, { stage: 3, sandbox: false }),
  CELLAR,
  COURT,
  HALL,
  DERBY,
  MINT,
  PARTY,
  RING,
  CENSUS,
  TELEGRAM,
  LAMPS,
  STREET,
  ICOSIAN,
  TRIANGLE,
  FEAST,
  NEST,
  YARD,
  SHIP,
  CHALK,
  GUARD,
  LANGFORD,
  COCONUTS,
  CHOMP,
  TOUR,
  GAOL,
  REVE,
  QUEEN,
  PEGS,
  CODE,
  BUS,
  TABLE,
];

/* ---------------------------------------------------------------- progress */

const KEY = 'ology/v2/progress';
interface Progress {
  readonly cracked: readonly string[];
  /** Worlds whose posing has been read at least once. */
  readonly posed: readonly string[];
  /** The highest stage that has ever been open. A stage never locks again when puzzles are added below it. */
  readonly top?: number;
}
const EMPTY: Progress = { cracked: [], posed: [] };

function loadProgress(): Progress {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Progress> | null;
    const ids = (v: unknown) =>
      Array.isArray(v) ? v.filter((x): x is string => WORLDS.some((w) => w.id === x)) : [];
    return raw ? withTop({ cracked: ids(raw.cracked), posed: ids(raw.posed), top: typeof raw.top === 'number' ? raw.top : 1 }) : EMPTY;
  } catch {
    return EMPTY;
  }
}
function saveProgress(p: Progress) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage is optional */ }
}

const cracked = (p: Progress, id: string) => p.cracked.includes(id);
const inStage = (n: number) => WORLDS.filter((w) => w.stage === n);
/** A stage opens when most of the one before it is cracked: 80%, rounded down, at least one. */
const stageOpen = (p: Progress, n: number): boolean => {
  if (n <= 1 || n <= (p.top ?? 1)) return true;
  // Anyone who has already played in this stage or a later one has been let in before.
  if (WORLDS.some((w) => w.stage >= n && (p.posed.includes(w.id) || p.cracked.includes(w.id)))) return true;
  const prev = inStage(n - 1);
  if (prev.length === 0) return stageOpen(p, n - 1);
  const need = Math.max(1, Math.floor(prev.length * 0.8));
  return stageOpen(p, n - 1) && prev.filter((w) => cracked(p, w.id)).length >= need;
};
/** How many more of the stage before must be cracked to open stage n (0 when that is met). */
const stageLacks = (p: Progress, n: number): number => {
  const prev = inStage(n - 1);
  if (n <= 1 || prev.length === 0) return 0;
  return Math.max(0, Math.max(1, Math.floor(prev.length * 0.8)) - prev.filter((w) => cracked(p, w.id)).length);
};
/** Record the highest stage now open, so it stays open. */
function withTop(p: Progress): Progress {
  let top = p.top ?? 1;
  while (top < 6 && stageOpen(p, top + 1)) top++;
  return top === (p.top ?? 1) ? p : { ...p, top };
}
const needOf = (w: World) => w.need ?? NEED;

type Screen =
  | { at: 'home' }
  | { at: 'stage'; n: number }
  | { at: 'me' }
  | {
      at: 'play';
      world: number;
      puzzle: unknown;
      /** The deals won so far in this run. */
      streak: readonly unknown[];
      attempt: number;
      sandbox: boolean;
      posing: boolean;
      /** The explanation, shown once: straight after the win that first cracks the puzzle. */
      why?: boolean;
    };

const enter = (world: number, posing: boolean): Screen => ({
  at: 'play', world, puzzle: WORLDS[world].deal([]), streak: [], attempt: 0, sandbox: false, posing,
});

export default function Game() {
  const [progress, setProgress] = useState(loadProgress);
  // A brand-new player gets no menu at all: straight to the puzzle.
  const [screen, setScreen] = useState<Screen>(() =>
    loadProgress().posed.length === 0 ? enter(0, true) : { at: 'home' });
  const [muted, setMutedState] = useState(isMuted);
  const [save, setSaveState] = useState<Save>(loadSave);
  const setSave = useCallback((fn: (s: Save) => Save) => {
    setSaveState((prev) => { const next = fn(prev); storeSave(next); return next; });
  }, []);
  useEffect(() => { setHaptics(save.player.haptics); }, [save.player.haptics]);
  // Anonymous play stats for the maker (telemetry.ts). Set before the effects below run.
  setTelemetry(save.player.id, save.player.share);
  useEffect(() => { track('launch'); }, []);
  const playing = screen.at === 'play' ? WORLDS[screen.world].id : null;
  const visit = useRef({ tries: 0 });
  const fresh = useRef<string | null>(null);   // the puzzle cracked for the first time on this visit
  useEffect(() => {
    if (!playing) return;
    const began = Date.now();
    visit.current = { tries: 0 };
    track('open', playing);
    return () => track('leave', playing, visit.current.tries, Date.now() - began);
  }, [playing]);
  /** The feedback sheet: about one puzzle, or about the game. */
  const [fb, setFb] = useState<{ puzzle?: { id: string; name: string } } | null>(null);
  // Lets the updater know when it is safe to swap in a new version (see update.ts).
  useEffect(() => { document.body.dataset.at = screen.at; }, [screen.at]);

  // Browsers keep audio locked until the first touch; any touch will do.
  useEffect(() => {
    addEventListener('pointerdown', unlock, true);
    addEventListener('keydown', unlock, true);
    return () => {
      removeEventListener('pointerdown', unlock, true);
      removeEventListener('keydown', unlock, true);
    };
  }, []);

  const update = useCallback((fn: (p: Progress) => Progress) => {
    setProgress((prev) => {
      const next = withTop(fn(prev));
      saveProgress(next);
      return next;
    });
  }, []);
  /* The backup (cloud.ts). On launch: a device with nothing on it asks for the save this
     browser was last seen with; any other device sends its own and takes back the merge.
     After that, each new crack or first read is sent a few seconds later. */
  const [code, setCode] = useState<string | null>(loadCode);
  const asData = (p: Progress, s: Save): SaveData => ({ cracked: p.cracked, posed: p.posed, top: p.top ?? 1, stats: s.stats });
  const takeIn = useCallback((data: SaveData, player?: string) => {
    update((p) => { const m = mergeSaves(asData(p, { stats: data.stats } as Save), data); return { cracked: m.cracked.filter((id) => WORLDS.some((w) => w.id === id)), posed: m.posed.filter((id) => WORLDS.some((w) => w.id === id)), top: m.top }; });
    setSave((s) => ({ player: player ? { ...s.player, id: player } : s.player, stats: mergeSaves(asData(EMPTY, s), data).stats }));
  }, [update, setSave]);
  const live = useRef({ progress, save });
  live.current = { progress, save };
  const synced = useRef(false);
  useEffect(() => {
    if (!save.player.share) return;
    let off = false;
    void (async () => {
      const mine = asData(live.current.progress, live.current.save);
      if (saveIsEmpty(mine)) {
        const kept = await cloudRestore();
        if (off) return;
        if (kept && !saveIsEmpty(kept.data)) {
          takeIn(kept.data, kept.player); setCode(kept.code); storeCode(kept.code);
          // Someone with a save is not a new player: off the first-launch puzzle, to the stages.
          setScreen((sc) => (sc.at === 'play' && sc.posing && sc.streak.length === 0 ? { at: 'home' } : sc));
        }
      } else {
        const r = await cloudSave(mine);
        if (off || !r) return;
        takeIn(r.data); setCode(r.code); storeCode(r.code);
      }
      synced.current = true;
    })();
    return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [save.player.share]);
  useEffect(() => {
    if (!save.player.share || !synced.current && saveIsEmpty(asData(progress, save))) return;
    const t = setTimeout(() => {
      void cloudSave(asData(live.current.progress, live.current.save)).then((r) => { if (r) { setCode(r.code); storeCode(r.code); synced.current = true; } });
    }, 3000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress.cracked.length, progress.posed.length, save.player.share]);
  /** Typed in the profile: bring in the save behind a code from another device. */
  const redeemCode = async (typed: string): Promise<boolean> => {
    const kept = await cloudRestore(typed);
    if (!kept) return false;
    takeIn(kept.data, kept.player); setCode(kept.code); storeCode(kept.code);
    return true;
  };

  const [email, setEmail] = useState<string | null>(loadEmail);
  /** The emailed code, typed in the profile: sign in, take that address's save, send this device's up. */
  const signIn = async (address: string, typed: string): Promise<'in' | 'wrong' | 'fail'> => {
    const kept = await loginFinish(address, typed);
    if (kept === 'wrong') return 'wrong';
    if (!kept) return 'fail';
    takeIn(kept.data, kept.player); setCode(kept.code); storeCode(kept.code);
    setEmail(address); storeEmail(address);
    // Once this device has taken the account's player id, send up what only it had.
    setTimeout(() => { void cloudSave(asData(live.current.progress, live.current.save)); }, 600);
    return 'in';
  };
  const signOut = () => { setEmail(null); storeEmail(null); };
  /** Delete the backup and the address from the server. What is on this device stays. */
  const forgetMe = async (): Promise<boolean> => {
    const ok = await cloudForget();
    if (ok) { signOut(); setCode(null); clearCode(); synced.current = false; }
    return ok;
  };

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
    if (!next) sfx.tap();
  };

  const sound = (
    <button
      className={`snd${muted ? ' off' : ''}`}
      onClick={toggleSound}
      aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
      aria-pressed={!muted}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d="M4 9.5 H8 L13 5.5 V18.5 L8 14.5 H4 Z" fill="#fff" stroke="#2f2a24" strokeWidth="2.2" strokeLinejoin="round" />
        {muted
          ? <path d="M16 9 L21 15 M21 9 L16 15" stroke="#2f2a24" strokeWidth="2.4" strokeLinecap="round" />
          : <path d="M16 9 Q18.5 12 16 15 M18.5 6.5 Q23 12 18.5 17.5" fill="none" stroke="#2f2a24" strokeWidth="2.2" strokeLinecap="round" />}
      </svg>
    </button>
  );

  const [fx, setFx] = useState<{ id: number; kind: 'win' | 'crack' | 'lose' } | null>(null);
  useEffect(() => { if (screen.at !== 'play') setFx(null); }, [screen.at]);
  const Me = AVATARS[save.player.avatar % AVATARS.length];
  const [whyOf, setWhyOf] = useState<string | null>(null);
  const fbSheet = fb && <Feedback puzzle={fb.puzzle} onClose={() => setFb(null)} />;
  const fbBtn = (
    <button className="hbtn" onClick={() => { sfx.tap(); setFb({}); }} aria-label="Send feedback"><Bubble /></button>
  );

  /* ------------------------------------------------------------------ profile */
  if (screen.at === 'me') {
    return (
      <div className="mud">
        <WobbleDefs />
        <header className="hud">
          <div className="left">
            <button className="hbtn" onClick={() => { sfx.tap(); setScreen({ at: 'home' }); }} aria-label="Back to the puzzles">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5 L8 12 L15 19" fill="none" stroke="#2f2a24" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
          {sound}
        </header>
        <main className="home profile">
          <Profile
            save={save}
            cracked={progress.cracked}
            total={WORLDS.length}
            stages={STAGES.map((st) => ({ n: st.n, ids: inStage(st.n).map((w) => w.id) }))}
            muted={muted}
            onSave={(next) => setSave(() => next)}
            onSound={toggleSound}
            onFeedback={() => { sfx.tap(); setFb({}); }}
            onReset={() => {
              update(() => ({ cracked: [], posed: [] })); setSave((s) => ({ ...s, stats: { attempts: {}, wins: {}, crackedIn: {}, days: [] } }));
              if (save.player.share) void cloudSave({ cracked: [], posed: [], top: 1, stats: { attempts: {}, wins: {}, crackedIn: {}, days: [] } }, true);   // the backup starts over too
            }}
            code={save.player.share ? code : null}
            onCode={redeemCode}
            email={email}
            onSignIn={signIn}
            onSignOut={signOut}
            onForget={forgetMe}
          />
        </main>
        {fbSheet}
      </div>
    );
  }

  /* ------------------------------------------------------------------ home */
  if (screen.at === 'home') {
    return (
      <div className="mud">
        <WobbleDefs />
        <header className="hud">
          <div className="left">
            <button className="hbtn who" onClick={() => { sfx.tap(); setScreen({ at: 'me' }); }} aria-label={`Your profile: ${save.player.name}`}>
              <Me />
            </button>
          </div>
          <div className="right">{fbBtn}{sound}</div>
        </header>
        <main className="home">
          <h1 className="logo">Ology</h1>
          <div className="tiles6">
            {STAGES.map((st) => {
              const worlds = inStage(st.n);
              const isOpen = stageOpen(progress, st.n) && worlds.length > 0;
              const got = worlds.filter((w) => cracked(progress, w.id)).length;
              const lacks = stageLacks(progress, st.n);
              const why = worlds.length === 0 ? 'not built yet'
                : !stageOpen(progress, st.n) ? (lacks > 0 ? `crack ${lacks} more in stage ${st.n - 1}` : `open stage ${st.n - 1} first`) : '';
              return (
                <button key={st.n} className={`tile${isOpen ? '' : ' locked'}${isOpen && got === worlds.length ? ' done' : ''}`} disabled={!isOpen}
                  onClick={() => { sfx.tap(); setScreen({ at: 'stage', n: st.n }); }}
                  aria-label={isOpen ? `Stage ${st.n}, ${st.name}: ${got} of ${worlds.length} cracked` : `Stage ${st.n}, ${st.name}: locked, ${why}`}>
                  <b>stage {st.n}</b>
                  <span className="nm">{st.name}</span>
                  <span className="faces" aria-hidden="true">
                    {isOpen ? worlds.slice(0, 4).map((w) => <span key={w.id} className="mini"><span className="card bare"><span className="pic"><w.Face /></span></span></span>) : <span className="q">?</span>}
                  </span>
                  {isOpen ? (
                    <>
                      <span className="bar"><i style={{ width: `${(got / worlds.length) * 100}%` }} /></span>
                      <span className="cnt">{got} / {worlds.length} cracked</span>
                    </>
                  ) : <span className="cnt">{why}</span>}
                </button>
              );
            })}
          </div>
        </main>
        {fbSheet}
      </div>
    );
  }

  /* ------------------------------------------------------------------ one stage */
  if (screen.at === 'stage') {
    const st = STAGES.find((x) => x.n === screen.n) ?? STAGES[0];
    const worlds = inStage(st.n);
    const coming = ON_THE_WAY[st.n] ?? [];
    const got = worlds.filter((w) => cracked(progress, w.id)).length;
    const next = STAGES.find((x) => x.n === st.n + 1);
    const nextLacks = next ? stageLacks(progress, next.n) : 0;
    const whyWorld = WORLDS.find((w) => w.id === whyOf && cracked(progress, w.id));
    // The line that two worlds are one puzzle appears only when both are cracked.
    const samePuzzle = whyWorld && (whyWorld.id === 'mud' || whyWorld.id === 'isle') && cracked(progress, 'mud') && cracked(progress, 'isle')
      ? `${skinTitle('mud')} and ${skinTitle('isle').replace(/^The/, 'the')} are the same puzzle. You cracked it twice without being told.` : null;
    return (
      <div className="mud">
        <WobbleDefs />
        <header className="hud">
          <div className="left">
            <button className="hbtn" onClick={() => { sfx.tap(); setScreen({ at: 'home' }); }} aria-label="Back to all the stages">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M14 5 L7 12 L14 19" fill="none" stroke="#2f2a24" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
          <h1 className="chip stagechip">stage {st.n} · {st.name}</h1>
          <div className="right">{fbBtn}{sound}</div>
        </header>
        <main className="home onestage">
          <p className="stally">
            <b>{got} / {worlds.length}</b> cracked
            {next && inStage(next.n).length > 0 && (nextLacks > 0 ? <i> · {nextLacks} more to open stage {next.n}</i> : <i> · stage {next.n} is open</i>)}
          </p>
          <div className="cards big">
            {worlds.map((w) => {
              const isCracked = cracked(progress, w.id);
              return (
                <div key={w.id} className="cardwrap">
                  <button className={`card${isCracked ? ' done' : ''}`}
                    onClick={() => { sfx.tap(); setScreen(enter(WORLDS.indexOf(w), !progress.posed.includes(w.id))); }}
                    aria-label={`${w.name}${isCracked ? ', cracked' : ''}`}>
                    <span className="pic"><w.Face /></span>
                    <span className="name">{w.name}</span>
                    <span className={`medal${isCracked ? ' on' : ''}`} aria-hidden="true">{isCracked ? '★ cracked' : 'unsolved'}</span>
                  </button>
                  {isCracked && w.why.length > 0 && (
                    <button className="whybtn" onClick={() => { sfx.tap(); setWhyOf(w.id); }} aria-label={`Why it works: ${w.name}`}>
                      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                        <path d="M12 3 Q18 3 18 9 Q18 12 15.5 14 V16.5 H8.5 V14 Q6 12 6 9 Q6 3 12 3 Z" fill="#fff6c9" stroke="#2f2a24" strokeWidth="2.4" strokeLinejoin="round" />
                        <path d="M9.5 20 H14.5" stroke="#2f2a24" strokeWidth="2.6" strokeLinecap="round" />
                      </svg>
                      <span>why</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {coming.length > 0 && <p className="soon">on the way: {coming.join(' · ')}</p>}
        </main>
        {whyWorld && (
          <div className="pose" role="dialog" aria-modal="true" aria-label={`Why it works: ${whyWorld.name}`} onClick={(e) => { if (e.target === e.currentTarget) setWhyOf(null); }}>
            <div className="sheet whysheet">
              <h2>{whyWorld.name} · why it works</h2>
              {whyWorld.why.map((line, i) => <p key={i}>{line}</p>)}
              {samePuzzle && <p>{samePuzzle}</p>}
              <button className="act big" onClick={() => { sfx.tap(); setWhyOf(null); }} autoFocus>ok</button>
            </div>
          </div>
        )}
        {fbSheet}
      </div>
    );
  }

  /* ------------------------------------------------------------------ play */
  const world = WORLDS[screen.world];
  const { puzzle, streak } = screen;
  const patch = (p: Partial<Extract<Screen, { at: 'play' }>>) =>
    setScreen((prev) => (prev.at === 'play' ? { ...prev, ...p } : prev));

  const result = (won: boolean) => {
    const next = won ? [...streak, puzzle] : [];
    setFx((f) => ({ id: (f?.id ?? 0) + 1, kind: !won ? 'lose' : next.length >= needOf(world) ? 'crack' : 'win' }));
    patch({ streak: next });
    buzz(won ? 'win' : 'lose');
    const cracks = next.length >= needOf(world);
    const tries = (save.stats.attempts[world.id] ?? 0) + 1;
    visit.current.tries++;
    track(won ? 'win' : 'loss', world.id, tries);
    if (cracks && !progress.cracked.includes(world.id)) { track('crack', world.id, tries); fresh.current = world.id; }
    setSave((s) => { const t = recordAttempt(s, world.id, won); return cracks ? recordCrack(t, world.id) : t; });
    if (cracks) {
      update((p) => (p.cracked.includes(world.id) ? p : { ...p, cracked: [...p.cracked, world.id] }));
    }
  };
  const again = () => { setFx(null); patch({ puzzle: world.deal(streak), attempt: screen.attempt + 1 }); };
  const closePose = () => {
    sfx.tap();
    patch({ posing: false });
    update((p) => (p.posed.includes(world.id) ? p : { ...p, posed: [...p.posed, world.id] }));
  };

  return (
    <div className={`mud${fx?.kind === 'lose' ? ' lost' : ''}`}>
      <WobbleDefs />
      <header className={`hud${world.Sandbox ? ' crowded' : ''}`}>
        <div className="left">
          <button className="hbtn" onClick={() => { sfx.tap(); setScreen({ at: 'stage', n: world.stage }); }} aria-label="Back to the stage">
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M14 5 L7 12 L14 19" fill="none" stroke="#2f2a24" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button className="hbtn" onClick={() => { sfx.tap(); patch({ posing: true }); }} aria-label="Read the puzzle again">?</button>
        </div>
        <h1 className="chip">{screen.sandbox ? 'sandbox' : world.title(puzzle)}</h1>
        {!screen.sandbox && (
          <div className="run" role="img" aria-label={`${streak.length} of ${needOf(world)} in a row`} hidden={needOf(world) === 1}>
            {Array.from({ length: needOf(world) }, (_, i) => <i key={i} className={i < streak.length ? 'on' : ''} />)}
          </div>
        )}
        <div className="right">
          {!screen.sandbox && (
            <button className="hbtn" onClick={() => { sfx.tap(); again(); }} aria-label="Start again">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M19 12 A7 7 0 1 1 16.5 6.6" fill="none" stroke="#2f2a24" strokeWidth="3.2" strokeLinecap="round" />
                <path d="M13 3.6 L17.6 6.6 L14.4 11" fill="none" stroke="#2f2a24" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
          {world.Sandbox && (
            <button
              className={`hbtn${screen.sandbox ? ' on' : ''}`}
              onClick={() => { sfx.tap(); if (!screen.sandbox) track('sandbox', world.id); patch({ sandbox: !screen.sandbox, attempt: screen.attempt + 1 }); }}
              aria-label={screen.sandbox ? 'Back to the puzzle' : 'Open the sandbox'}
              aria-pressed={screen.sandbox}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                <path d="M4 20 L5 15 L16 4 L20 8 L9 19 Z" fill="#ffd23f" stroke="#2f2a24" strokeWidth="2.2" strokeLinejoin="round" />
                <path d="M14 6 L18 10" stroke="#2f2a24" strokeWidth="2.2" />
              </svg>
            </button>
          )}
          {sound}
        </div>
      </header>

      {screen.sandbox && world.Sandbox ? (
        <world.Sandbox />
      ) : (
        <world.Play
          key={`${world.id}:${screen.attempt}`}
          puzzle={puzzle}
          cracks={streak.length === needOf(world) - 1}
          onResult={result}
          onAgain={again}
          onDone={() => { if (fresh.current === world.id && world.why.length > 0) { fresh.current = null; patch({ why: true }); } else setScreen({ at: 'stage', n: world.stage }); }}
        />
      )}
      {fx && !screen.sandbox && <Burst key={fx.id} kind={fx.kind} />}
      {fx && !screen.sandbox && !screen.posing && (
        <button className="fbpill" onClick={() => { sfx.tap(); setFb({ puzzle: { id: world.id, name: world.name } }); }} aria-label={`Send feedback about ${world.name}`}><Bubble /></button>
      )}

      {screen.posing && (
        <div className="pose" role="dialog" aria-modal="true" aria-label="The puzzle">
          <div className="sheet">
            {progress.posed.length === 0 && progress.cracked.length === 0 && (
              <p className="hello">Welcome to Ology, an early test. {WORLDS.length} famous logic puzzles and no hints: the thinking is yours. If anything is broken or unclear, tap the speech bubble and say so.</p>
            )}
            {world.pose(puzzle).map((line, i) => <p key={i}>{line}</p>)}
            {needOf(world) > 1 && <p className="rule">Get it right {needOf(world)} times in a row.</p>}
            <button className="act big" onClick={closePose} autoFocus>ok</button>
            <button className="fblink" onClick={() => { sfx.tap(); patch({ posing: false }); setFb({ puzzle: { id: world.id, name: world.name } }); }}>something wrong or unclear? tell the maker</button>
          </div>
        </div>
      )}
      {screen.why && (
        <div className="pose" role="dialog" aria-modal="true" aria-label="Why it works">
          <div className="sheet whysheet">
            <h2>why it works</h2>
            {world.why.map((line, i) => <p key={i}>{line}</p>)}
            <button className="act big" onClick={() => { sfx.tap(); setScreen({ at: 'stage', n: world.stage }); }} autoFocus>ok</button>
          </div>
        </div>
      )}
      {fbSheet}
    </div>
  );
}

const skinTitle = (id: string) => induction.skins.find((k) => k.id === id)?.title ?? id;
