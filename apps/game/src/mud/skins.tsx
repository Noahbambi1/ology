import type { ComponentType, ReactNode } from 'react';
import { BlueEye, Boat, Cloud, IsleBack, IsleFront, KidBack, KidFront, MudFace, Palm, Sun } from './art.js';

/**
 * A skin owns nouns and art and nothing else (ADR-0005). The scene asks the core what
 * happens; the skin only decides what that looks and reads like. Ids match the skins of
 * the `induction` core.
 *
 * Words appear in exactly three places (ADR-0007): the posing, which states the puzzle
 * the way it is told to a person; the result line, which states a consequence and never
 * a reason; and the Codex, which is allowed to explain because it comes last.
 */

const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const word = (n: number) => WORDS[n - 1] ?? String(n);

export interface SceneSkin {
  readonly id: 'mud' | 'isle';
  /** Short name for menus. */
  readonly name: string;
  readonly Front: ComponentType<{ who: number; marked: boolean }>;
  readonly Back: ComponentType<{ who: number }>;
  /** What hangs on the sign next to "≥1". */
  readonly SignFace: ComponentType;
  readonly signLabel: string;
  /** Scenery behind everything. `ground` is the height of the ground strip in px. */
  backdrop(ground: number): ReactNode;
  /** Scenery in front of the ground strip. */
  foreground?(ground: number): ReactNode;
  /** Rounds are nights: the sky goes dark instead of everyone hopping on the spot. */
  readonly nightly: boolean;
  /** How many stand in the line, you included. A range is drawn from afresh each deal. */
  readonly crowd: readonly [min: number, max: number];
  crowdName(n: number): string;
  readonly stay: { icon: string; label: string };
  readonly step: { icon: string; label: string };
  /** The puzzle, as it is told. */
  pose(n: number): readonly string[];
  readonly t: {
    ask(round: number): string;
    wonStepped: string;
    wonResolved: string;
    lostUnmarked: string;
    lostEarly: string;
    lostLeftBehind: string;
    lostLate: string;
    cracked: string;
    aria(who: number, marked: boolean): string;
    ariaYou: string;
    ariaYouRevealed(marked: boolean): string;
  };
  /** Why it works. Shown by the Codex only once this skin is cracked. */
  readonly why: readonly string[];
}

export const MUD: SceneSkin = {
  id: 'mud',
  name: 'mud',
  Front: ({ who, marked }) => <KidFront who={who} muddy={marked} />,
  Back: KidBack,
  SignFace: MudFace,
  signLabel: 'Sign: at least one muddy',
  backdrop: () => (
    <>
      <Cloud width={96} style={{ left: '7%', top: '13%' }} />
      <Cloud width={72} style={{ right: '9%', top: '7%' }} />
    </>
  ),
  nightly: false,
  crowd: [3, 3],
  crowdName: (n) => `${word(n)} kids`,
  stay: { icon: '✋', label: 'stay put' },
  step: { icon: '→', label: 'step out' },
  pose: (n) => [
    `${word(n)[0].toUpperCase()}${word(n).slice(1)} kids have been playing outside. Some of them have mud on their foreheads.`,
    'Each kid can see the others, but not their own forehead. Nobody says a word.',
    'The teacher says, so everyone hears: “At least one of you is muddy.”',
    'Then the teacher asks, again and again: “If you know you are muddy, step out.” Each time, everyone answers at the same moment.',
    'Every kid is a perfect thinker, and every kid knows it. You are one of them.',
  ],
  t: {
    ask: (round) => (round === 1 ? 'the teacher asks' : `the teacher asks again · ${round}`),
    wonStepped: 'muddy. and you knew',
    wonResolved: "you're clean",
    lostUnmarked: "you're clean",
    lostEarly: "muddy — but you couldn't know that yet",
    lostLeftBehind: "you're muddy too. they knew",
    lostLate: 'muddy. you could have known',
    cracked: 'cracked it!',
    aria: (who, marked) => `Kid ${who}, ${marked ? 'muddy' : 'clean'}`,
    ariaYou: 'You, seen from behind',
    ariaYouRevealed: (marked) => `You, ${marked ? 'muddy' : 'clean'}`,
  },
  why: [
    'See no mud at all? “At least one” can only mean you.',
    'See one muddy kid who does not step out? Then they are not seeing a clean line — they must be looking at mud too, and the only place left for it is your forehead.',
    'Every time nobody moves, one more possibility dies. Wait once for each muddy face you can see. If they are still standing there, step out.',
  ],
};

export const ISLE: SceneSkin = {
  id: 'isle',
  name: 'the island',
  Front: IsleFront,
  Back: IsleBack,
  SignFace: BlueEye,
  signLabel: 'Sign: at least one pair of blue eyes',
  backdrop: (ground) => (
    <>
      <Sun style={{ left: '6%', top: '15%' }} />
      <Cloud width={84} style={{ right: '8%', top: '8%' }} />
      <Palm style={{ left: '1%', bottom: ground - 4 }} />
    </>
  ),
  foreground: (ground) => <Boat style={{ right: '7%', bottom: Math.max(4, ground * 0.2) }} />,
  nightly: true,
  crowd: [4, 6],
  crowdName: (n) => `${word(n)} islanders`,
  stay: { icon: '🌙', label: 'stay the night' },
  step: { icon: '⛵', label: 'take the boat' },
  // The crowd changes from deal to deal here, so the telling does not name a number.
  pose: () => [
    'A handful of people live on an island. Some have blue eyes and some have brown.',
    'There are no mirrors, and nobody ever speaks about eyes. Each islander can see everyone’s eyes but their own.',
    'A visitor says, so everyone hears: “At least one of you has blue eyes.”',
    'The custom is old and nobody breaks it: anyone who knows their own eyes are blue takes the boat at dawn. Each dawn, everyone decides at the same moment.',
    'Every islander is a perfect thinker, and every islander knows it. You are one of them.',
  ],
  t: {
    ask: (round) => (round === 1 ? 'the first night' : `night ${round}`),
    wonStepped: 'blue. and you knew',
    wonResolved: 'your eyes are brown',
    lostUnmarked: 'your eyes are brown',
    lostEarly: "blue — but you couldn't know that yet",
    lostLeftBehind: 'yours are blue too. they knew',
    lostLate: 'blue. you could have known',
    cracked: 'cracked it!',
    aria: (who, marked) => `Islander ${who}, ${marked ? 'blue' : 'brown'} eyes`,
    ariaYou: 'You, seen from behind',
    ariaYouRevealed: (marked) => `You, ${marked ? 'blue' : 'brown'} eyes`,
  },
  why: [],
};
