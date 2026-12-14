/**
 * Progress lives on the device. No account is required to play (a non-goal in the GDD),
 * so this is the whole persistence layer for now.
 *
 * Storage can be absent or throw (private browsing, a locked-down WebView), so every
 * access is guarded and the game plays correctly with no persistence at all.
 */

const KEY = 'ology/v1/progress';

export interface Progress {
  /** Level keys, "stage:index". */
  readonly solved: readonly string[];
  /** Level keys the player has opened but not yet solved. Used to mark "seen". */
  readonly attempted: readonly string[];
  /** Skin ids solved per core, which drives the Codex merge. */
  readonly skins: Readonly<Record<string, readonly string[]>>;
}

export const EMPTY: Progress = { solved: [], attempted: [], skins: {} };

export function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<Progress>;
    return {
      solved: Array.isArray(parsed.solved) ? parsed.solved : [],
      attempted: Array.isArray(parsed.attempted) ? parsed.attempted : [],
      skins: parsed.skins && typeof parsed.skins === 'object' ? parsed.skins : {},
    };
  } catch {
    return EMPTY;
  }
}

export function save(progress: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // Persistence is best-effort. The session still plays.
  }
}

export function withSolved(
  progress: Progress,
  levelKey: string,
  kindId: string,
  skinId: string,
): Progress {
  const solved = progress.solved.includes(levelKey)
    ? progress.solved
    : [...progress.solved, levelKey];
  const forKind = progress.skins[kindId] ?? [];
  const skins = forKind.includes(skinId)
    ? progress.skins
    : { ...progress.skins, [kindId]: [...forKind, skinId] };
  return { ...progress, solved, skins };
}

export function withAttempted(progress: Progress, levelKey: string): Progress {
  if (progress.attempted.includes(levelKey)) return progress;
  return { ...progress, attempted: [...progress.attempted, levelKey] };
}

export function reset(): Progress {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  return EMPTY;
}
