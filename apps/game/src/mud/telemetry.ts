import { Capacitor } from '@capacitor/core';

/**
 * What testers do and say, sent to the Ology Worker.
 *
 * Play events are anonymous: the random id made on this device, the build, and what
 * happened to which puzzle (opened, won, lost, cracked, left). No name, nothing typed, and
 * nothing at all if the player turns sharing off in their profile. Feedback is only ever
 * sent when the player presses send. Losing an event is fine: nothing here may ever get
 * in the way of play.
 */

// Served by the Worker itself the call is same-origin. Everywhere else (GitHub Pages, the
// phone apps, the desktop app, local development) it calls out, and the Worker allows those origins.
export const WORKER = 'https://ology.liveformstudios.com';
/** In local development only, `localStorage['ology/dev/api']` points the game at a local Worker. */
const devApi = (): string | null => { try { return import.meta.env.DEV ? localStorage.getItem('ology/dev/api') : null; } catch { return null; } };
export const API = devApi() ?? (typeof location !== 'undefined' && location.origin === WORKER ? '' : WORKER);

export type EventKind = 'launch' | 'open' | 'win' | 'loss' | 'crack' | 'leave' | 'sandbox';
export type Feel = 'too easy' | 'just right' | 'too hard' | 'confusing' | 'broken' | 'love it' | 'idea';
interface Ev { kind: EventKind; puzzle?: string; n?: number; ms?: number }

function host(): string {
  if (Capacitor.isNativePlatform()) return Capacitor.getPlatform() === 'android' ? 'android' : 'ios';
  if (typeof location === 'undefined') return 'dev';
  if ('__TAURI_INTERNALS__' in globalThis || location.protocol === 'tauri:' || location.hostname === 'tauri.localhost') return 'desktop';
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return 'dev';
  return location.hostname.endsWith('github.io') ? 'pages' : 'web';
}

let who = '';
let sharing = true;
let queue: Ev[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

const from = () => ({ player: who, build: __APP_VERSION__, host: host() });
/** Who is calling: the same three fields on every call to the Worker. */
export const sender = from;

function flush(): void {
  if (timer) { clearTimeout(timer); timer = null; }
  if (queue.length === 0 || !who) return;
  const events = queue.splice(0, 40);
  try {
    // keepalive lets the last batch out while the page is being closed.
    void fetch(`${API}/api/events`, {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...from(), events }),
    }).catch(() => { /* offline: let it go */ });
  } catch { /* no fetch, no matter */ }
}

/** Who is playing, and whether they share play stats. Called by the shell. */
export function setTelemetry(player: string, share: boolean): void {
  who = player;
  sharing = share;
  if (!share) queue = [];
}

export function track(kind: EventKind, puzzle?: string, n?: number, ms?: number): void {
  if (!sharing) return;
  queue.push({ kind, puzzle, n, ms });
  if (queue.length >= 20) return flush();
  if (!timer) timer = setTimeout(flush, 4000);
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  addEventListener('pagehide', flush);
}

/** A note from the player. Resolves to whether it arrived. */
export async function sendFeedback(note: { puzzle?: string; feel?: Feel; text: string }): Promise<boolean> {
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 10000);
    const res = await fetch(`${API}/api/feedback`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal,
      body: JSON.stringify({ ...from(), ...note }),
    });
    clearTimeout(t);
    return res.ok;
  } catch { return false; }
}
