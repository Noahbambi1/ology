import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

/**
 * The player. Guest-first: a profile exists from the first launch, on this device, with
 * no sign-in. Signing in (Apple, Google, Game Center, Play Games) will later attach this
 * same save to an account and sync it; see docs/PLATFORM.md. Until then `CloudSave` has
 * no implementation and the save stays on the device. (Anonymous play events are sent
 * while `share` is on: see telemetry.ts.)
 */

export interface Player {
  /** Random, made on this device. Becomes the guest id an account is later linked to. */
  readonly id: string;
  readonly name: string;
  /** Index into AVATARS in Profile.tsx. */
  readonly avatar: number;
  readonly since: string;
  readonly haptics: boolean;
  /** Share anonymous play stats with the maker. On for testers; the profile turns it off. */
  readonly share: boolean;
}

export interface Stats {
  /** Per puzzle id. */
  readonly attempts: Readonly<Record<string, number>>;
  readonly wins: Readonly<Record<string, number>>;
  /** Attempts it had taken when the puzzle was first cracked. */
  readonly crackedIn: Readonly<Record<string, number>>;
  /** Calendar days played, yyyy-mm-dd, oldest first. */
  readonly days: readonly string[];
}

export interface Save {
  readonly player: Player;
  readonly stats: Stats;
}

/** What a cloud backend has to provide. Nothing implements it yet. */
export interface CloudSave {
  signIn(provider: 'apple' | 'google' | 'game-center' | 'play-games'): Promise<{ accountId: string; name: string }>;
  signOut(): Promise<void>;
  pull(): Promise<{ save: Save; cracked: string[] } | null>;
  push(data: { save: Save; cracked: string[] }): Promise<void>;
}

const KEY = 'ology/v1/player';
const NAMES = ['Curious Fox', 'Patient Snail', 'Bold Goat', 'Quiet Dragon', 'Sharp Hare', 'Wise Tortoise'];

const today = () => new Date().toISOString().slice(0, 10);

function fresh(): Save {
  const pickN = Math.floor(Math.random() * NAMES.length);
  const id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `g-${Date.now()}-${Math.random()}`;
  return {
    player: { id, name: NAMES[pickN], avatar: pickN, since: today(), haptics: true, share: true },
    stats: { attempts: {}, wins: {}, crackedIn: {}, days: [] },
  };
}

export function loadSave(): Save {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const v = JSON.parse(raw) as Save;
      if (v?.player?.id && v.stats) return { player: { ...fresh().player, ...v.player }, stats: { ...fresh().stats, ...v.stats } };
    }
  } catch { /* a broken save is a new player */ }
  const made = fresh();
  storeSave(made);
  return made;
}

export function storeSave(s: Save): void {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: play on */ }
}

export function recordAttempt(s: Save, puzzle: string, won: boolean): Save {
  const day = today();
  const { stats } = s;
  return {
    ...s,
    stats: {
      ...stats,
      attempts: { ...stats.attempts, [puzzle]: (stats.attempts[puzzle] ?? 0) + 1 },
      wins: won ? { ...stats.wins, [puzzle]: (stats.wins[puzzle] ?? 0) + 1 } : stats.wins,
      days: stats.days[stats.days.length - 1] === day ? stats.days : [...stats.days, day].slice(-400),
    },
  };
}

export function recordCrack(s: Save, puzzle: string): Save {
  if (s.stats.crackedIn[puzzle] !== undefined) return s;
  return { ...s, stats: { ...s.stats, crackedIn: { ...s.stats.crackedIn, [puzzle]: s.stats.attempts[puzzle] ?? 1 } } };
}

/** Days in a row played, ending today or yesterday. */
export function dayStreak(days: readonly string[], now = new Date()): number {
  const has = new Set(days);
  const d = new Date(now);
  const iso = () => d.toISOString().slice(0, 10);
  if (!has.has(iso())) d.setUTCDate(d.getUTCDate() - 1);
  let n = 0;
  while (has.has(iso())) { n++; d.setUTCDate(d.getUTCDate() - 1); }
  return n;
}

export interface Achievement { readonly id: string; readonly name: string; readonly how: string; readonly got: boolean }

export function achievements(
  s: Save,
  cracked: readonly string[],
  stages: readonly { n: number; ids: readonly string[] }[],
): Achievement[] {
  const has = (id: string) => cracked.includes(id);
  const stageDone = (n: number) => {
    const st = stages.find((x) => x.n === n);
    return !!st && st.ids.length > 0 && st.ids.every(has);
  };
  const { crackedIn, attempts, days } = s.stats;
  return [
    { id: 'first', name: 'First crack', how: 'Crack any puzzle', got: cracked.length >= 1 },
    { id: 'clean', name: 'First try', how: 'Crack a puzzle without losing once', got: Object.entries(crackedIn).some(([id, n]) => n === (s.stats.wins[id] ?? 0) || n === 1) },
    { id: 'stubborn', name: 'Stubborn', how: 'Crack a puzzle that beat you ten times', got: Object.entries(crackedIn).some(([id]) => (attempts[id] ?? 0) - (s.stats.wins[id] ?? 0) >= 10) },
    { id: 'stage1', name: 'Warmed up', how: 'Crack everything in stage 1', got: stageDone(1) },
    { id: 'stage2', name: 'Tricky customer', how: 'Crack everything in stage 2', got: stageDone(2) },
    { id: 'stage3', name: 'Hard headed', how: 'Crack everything in stage 3', got: stageDone(3) },
    { id: 'noluck', name: 'Luck never helps', how: 'Crack the cave and the nine coins', got: has('cave') && has('vault') },
    { id: 'twice', name: 'Same puzzle twice', how: 'Crack mud and the island', got: has('mud') && has('isle') },
    { id: 'streak3', name: 'Three days running', how: 'Play three days in a row', got: dayStreak(days) >= 3 },
    { id: 'streak7', name: 'A whole week', how: 'Play seven days in a row', got: dayStreak(days) >= 7 },
  ];
}

/* ---------------------------------------------------------------- haptics */

let hapticsOn = true;
export const setHaptics = (on: boolean) => { hapticsOn = on; };

/** A small physical tick. Real haptics in the apps; the vibration motor on the web where it exists. */
export function buzz(kind: 'tap' | 'win' | 'lose'): void {
  if (!hapticsOn) return;
  try {
    if (Capacitor.isNativePlatform()) {
      if (kind === 'tap') void Haptics.impact({ style: ImpactStyle.Light });
      else void Haptics.notification({ type: kind === 'win' ? NotificationType.Success : NotificationType.Error });
    } else if ('vibrate' in navigator) {
      navigator.vibrate(kind === 'tap' ? 8 : kind === 'win' ? [20, 40, 30] : 60);
    }
  } catch { /* no motor, no matter */ }
}

export const isNative = () => Capacitor.isNativePlatform();
export const platformName = () => Capacitor.getPlatform();
