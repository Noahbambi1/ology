/**
 * A player's save as it travels to the backup and back: what is cracked, what has been
 * read, and the per-puzzle numbers. No name and nothing typed. Two saves of the same
 * player (two devices, or a device and the backup) merge so that nothing earned is lost.
 */
export interface SaveData {
  readonly cracked: readonly string[];
  readonly posed: readonly string[];
  /** The highest stage ever open (1 to 6). */
  readonly top: number;
  readonly stats: {
    readonly attempts: Readonly<Record<string, number>>;
    readonly wins: Readonly<Record<string, number>>;
    readonly crackedIn: Readonly<Record<string, number>>;
    readonly days: readonly string[];
  };
}

const ID = /^[a-z0-9-]{1,32}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const MAX_IDS = 400;

const idList = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && ID.test(x)))].slice(0, MAX_IDS) : [];
const counts = (v: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  for (const [k, n] of Object.entries(v as Record<string, unknown>).slice(0, MAX_IDS)) {
    if (ID.test(k) && typeof n === 'number' && Number.isFinite(n) && n >= 0) out[k] = Math.min(Math.floor(n), 1_000_000);
  }
  return out;
};

/** Anything at all in, a well-formed save out (or null when it is not an object). */
export function cleanSave(v: unknown): SaveData | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const o = v as { cracked?: unknown; posed?: unknown; top?: unknown; stats?: { attempts?: unknown; wins?: unknown; crackedIn?: unknown; days?: unknown } };
  const top = typeof o.top === 'number' && Number.isFinite(o.top) ? Math.max(1, Math.min(6, Math.floor(o.top))) : 1;
  const days = Array.isArray(o.stats?.days) ? [...new Set(o.stats.days.filter((d): d is string => typeof d === 'string' && DAY.test(d)))].sort().slice(-400) : [];
  return { cracked: idList(o.cracked), posed: idList(o.posed), top, stats: { attempts: counts(o.stats?.attempts), wins: counts(o.stats?.wins), crackedIn: counts(o.stats?.crackedIn), days } };
}

const both = (a: Readonly<Record<string, number>>, b: Readonly<Record<string, number>>, pick: (x: number, y: number) => number) => {
  const out: Record<string, number> = { ...a };
  for (const [k, n] of Object.entries(b)) out[k] = k in out ? pick(out[k], n) : n;
  return out;
};

/** Two saves of one player become one: every crack kept, the larger counts, every day played. */
export function mergeSaves(a: SaveData, b: SaveData): SaveData {
  return {
    cracked: [...new Set([...a.cracked, ...b.cracked])].slice(0, MAX_IDS),
    posed: [...new Set([...a.posed, ...b.posed])].slice(0, MAX_IDS),
    top: Math.max(a.top, b.top),
    stats: {
      attempts: both(a.stats.attempts, b.stats.attempts, Math.max),
      wins: both(a.stats.wins, b.stats.wins, Math.max),
      crackedIn: both(a.stats.crackedIn, b.stats.crackedIn, Math.min),
      days: [...new Set([...a.stats.days, ...b.stats.days])].sort().slice(-400),
    },
  };
}

export const saveIsEmpty = (s: SaveData): boolean => s.cracked.length === 0 && s.posed.length === 0;
