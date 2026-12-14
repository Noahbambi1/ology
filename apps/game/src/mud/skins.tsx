import type { ComponentType, ReactNode } from 'react';
import {
  BlueEye, Boat, Cloud, IsleBack, IsleFront, IsleMini, KidBack, KidFront, KidMini, MudFace, Palm, Sun,
} from './art.js';

/**
 * A skin owns nouns and art and nothing else (ADR-0005). The scene asks the core what
 * happens; the skin only decides what that looks and reads like. Ids match the skins of
 * the `induction` core.
 */

const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const word = (n: number) => WORDS[n - 1] ?? String(n);

export interface SceneSkin {
  readonly id: 'mud' | 'isle';
  /** Short name for menus. */
  readonly name: string;
  readonly Front: ComponentType<{ who: number; marked: boolean }>;
  readonly Back: ComponentType<{ who: number }>;
  readonly Mini: ComponentType<{ marked: boolean }>;
  /** What hangs on the sign next to "≥1". */
  readonly SignFace: ComponentType;
  readonly signLabel: string;
  /** Scenery behind everything. `ground` is the height of the ground strip in px. */
  backdrop(ground: number): ReactNode;
  /** Scenery in front of the ground strip. */
  foreground?(ground: number): ReactNode;
  /** Rounds are nights: the sky goes dark instead of everyone hopping on the spot. */
  readonly nightly: boolean;
  /** Round-number hints in the thought bubbles. Removed once the idea should be owned. */
  readonly scaffold: boolean;
  crowd(n: number): string;
  readonly stay: { icon: string; label: string };
  readonly step: { icon: string; label: string };
  readonly t: {
    announce: string;
    unmarkedSelf: string;
    markedSelf: string;
    whenThey(seen: number): string;
    whenI(round: number): string;
    seeNone: string;
    soYou: string;
    see(n: number): string;
    silence: string;
    ruledOut: string;
    theyKnew: string;
    oneWent: string;
    went(n: number): string;
    resolved: string;
    leftBehind: string;
    late: string;
    early: string;
    wasUnmarked: string;
    won: string;
    aria(who: number, marked: boolean): string;
    ariaYou: string;
    ariaYouRevealed: string;
  };
}

const went = (n: number) => (n === 2 ? 'both of them, together' : `all ${word(n)} of them, together`);

export const MUD: SceneSkin = {
  id: 'mud',
  name: 'mud',
  Front: ({ who, marked }) => <KidFront who={who} muddy={marked} />,
  Back: KidBack,
  Mini: ({ marked }) => <KidMini muddy={marked} />,
  SignFace: MudFace,
  signLabel: 'Sign: at least one muddy',
  backdrop: () => (
    <>
      <Cloud width={96} style={{ left: '7%', top: '13%' }} />
      <Cloud width={72} style={{ right: '9%', top: '7%' }} />
    </>
  ),
  nightly: false,
  scaffold: true,
  crowd: (n) => `${word(n)} ${n === 1 ? 'kid' : 'kids'}`,
  stay: { icon: '✋', label: 'stay put' },
  step: { icon: '→', label: 'step out' },
  t: {
    announce: 'at least one of you is muddy',
    unmarkedSelf: "i'm clean",
    markedSelf: "i'm muddy",
    whenThey: (seen) => (seen === 0 ? 'nobody is' : `they go on ${seen}`),
    whenI: (round) => `i go on ${round}`,
    seeNone: "you can't see a single muddy kid",
    soYou: 'so it has to be you',
    see: (n) => `you can see ${word(n)} muddy ${n === 1 ? 'kid' : 'kids'}`,
    silence: 'nobody moved',
    ruledOut: "if you were clean, they'd have gone",
    theyKnew: 'they knew right away — they saw nobody',
    oneWent: 'they stepped out',
    went,
    resolved: "that only happens if you're clean",
    leftBehind: 'they went without you. you already knew',
    late: 'you waited one beat too long',
    early: 'too soon — nothing had ruled anything out yet',
    wasUnmarked: 'you were clean all along',
    won: 'you knew!',
    aria: (who, marked) => `Kid ${who}, ${marked ? 'muddy' : 'clean'}`,
    ariaYou: 'You, seen from behind',
    ariaYouRevealed: 'You, muddy',
  },
};

export const ISLE: SceneSkin = {
  id: 'isle',
  name: 'the island',
  Front: IsleFront,
  Back: IsleBack,
  Mini: IsleMini,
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
  scaffold: false,
  crowd: (n) => `${word(n)} islanders`,
  stay: { icon: '🌙', label: 'stay the night' },
  step: { icon: '⛵', label: 'take the boat' },
  t: {
    announce: 'someone here has blue eyes',
    unmarkedSelf: 'brown eyes',
    markedSelf: 'blue eyes',
    whenThey: () => '',
    whenI: () => '',
    seeNone: "you can't see any blue eyes",
    soYou: "so they're yours",
    see: (n) => (n === 1 ? 'you can see one pair of blue eyes' : `you can see ${word(n)} pairs of blue eyes`),
    silence: 'morning. nobody left',
    ruledOut: "if yours were brown, they'd have gone",
    theyKnew: 'gone at first light — they saw no blue eyes',
    oneWent: 'they left',
    went,
    resolved: 'that only happens if yours are brown',
    leftBehind: 'they left without you. you already knew',
    late: 'you stayed one night too long',
    early: 'too soon — nothing had ruled anything out yet',
    wasUnmarked: 'your eyes were brown all along',
    won: 'you knew!',
    aria: (who, marked) => `Islander ${who}, ${marked ? 'blue' : 'brown'} eyes`,
    ariaYou: 'You, seen from behind',
    ariaYouRevealed: 'You, blue eyes',
  },
};
