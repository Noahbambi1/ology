import { cleanSave, type SaveData } from '@ology/core';
import { API, sender } from './telemetry.js';

/**
 * The backup of a player's progress on the Ology Worker (POST /api/save, /api/restore).
 * It holds puzzle ids and counts under the device's random id: no name, nothing typed.
 * The Worker also sets a cookie with that id, so a browser that has cleared its storage
 * gets its progress back, and gives each save a short code for moving to another device.
 * Everything here may fail quietly: the save on the device is always the one played from.
 */

export interface Kept { readonly player: string; readonly code: string; readonly data: SaveData }

async function post(path: string, body: unknown): Promise<unknown> {
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 8000);
    const res = await fetch(`${API}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl.signal, body: JSON.stringify(body) });
    clearTimeout(t);
    return res.ok ? await res.json() : null;
  } catch { return null; }
}

/** Send this device's save; get back the merged save and its code. */
export async function cloudSave(data: SaveData, replace = false): Promise<{ code: string; data: SaveData } | null> {
  const from = sender();
  if (!from.player) return null;
  const r = (await post('/api/save', { ...from, data, replace })) as { code?: unknown; data?: unknown } | null;
  const back = cleanSave(r?.data);
  return typeof r?.code === 'string' && back ? { code: r.code, data: back } : null;
}

/** The save for a typed code, or (no code) the one this browser was last seen with. */
export async function cloudRestore(code?: string): Promise<Kept | null> {
  const r = (await post('/api/restore', code === undefined ? {} : { code })) as { player?: unknown; code?: unknown; data?: unknown } | null;
  const back = cleanSave(r?.data);
  return typeof r?.player === 'string' && typeof r.code === 'string' && back ? { player: r.player, code: r.code, data: back } : null;
}

const CODE_KEY = 'ology/v1/code';
export const loadCode = (): string | null => { try { return localStorage.getItem(CODE_KEY); } catch { return null; } };
export const storeCode = (c: string): void => { try { localStorage.setItem(CODE_KEY, c); } catch { /* optional */ } };
export const showCode = (c: string): string => `${c.slice(0, 4)}-${c.slice(4)}`;

/* ---- email sign-in: one save across devices. The address is typed, used to send a code,
   and kept only on this device (the Worker keeps a keyed hash of it). ---- */

/** Whether the Worker can send sign-in codes yet. */
export async function emailReady(): Promise<boolean> {
  try { const r = await fetch(`${API}/api/health`); return r.ok && ((await r.json()) as { email?: unknown }).email === true; } catch { return false; }
}
/** Ask for a code to be emailed. Resolves to whether the request went through. */
export async function loginStart(email: string): Promise<boolean> {
  const r = (await post('/api/login/start', { ...sender(), email })) as { ok?: unknown } | null;
  return r?.ok === true;
}
/** Sign in with the emailed code: the save for that address, 'wrong' for a bad code, null when it could not be reached. */
export async function loginFinish(email: string, code: string): Promise<Kept | 'wrong' | null> {
  const r = (await post('/api/login/finish', { ...sender(), email, code })) as { wrong?: unknown; player?: unknown; code?: unknown; data?: unknown } | null;
  if (r?.wrong === true) return 'wrong';
  const back = cleanSave(r?.data);
  return typeof r?.player === 'string' && typeof r.code === 'string' && back ? { player: r.player, code: r.code, data: back } : null;
}
/** Delete this player's backup and any address tied to it. */
export async function cloudForget(): Promise<boolean> {
  const r = (await post('/api/forget', sender())) as { ok?: unknown } | null;
  return r?.ok === true;
}
const EMAIL_KEY = 'ology/v1/email';
export const loadEmail = (): string | null => { try { return localStorage.getItem(EMAIL_KEY); } catch { return null; } };
export const storeEmail = (e: string | null): void => { try { if (e) localStorage.setItem(EMAIL_KEY, e); else localStorage.removeItem(EMAIL_KEY); } catch { /* optional */ } };
export const clearCode = (): void => { try { localStorage.removeItem(CODE_KEY); } catch { /* optional */ } };
