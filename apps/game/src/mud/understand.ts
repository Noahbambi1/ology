import { parseFormal, readQuestion, type Asked } from '@ology/core';

/**
 * Turns the words the player typed into a question the cave can answer.
 *
 * The core's plain reader goes first: instant, and it works with no connection. Anything
 * it cannot read goes to the Ology Worker, where a language model translates it into the
 * same formal syntax. Either way the result is only ever a question. The reply, and
 * whether the player lives, are worked out on the device by the core.
 */

// Served by the Worker itself the call is same-origin. Everywhere else (GitHub Pages, the
// phone apps, local development) it calls out, and the Worker allows those origins.
const WORKER = 'https://ology.noah-9d2.workers.dev';
const API = typeof location !== 'undefined' && location.origin === WORKER ? '' : WORKER;

export type Understood =
  | { readonly ok: true; readonly q: Asked }
  /** Not a question a dragon can answer. */
  | { readonly ok: false; readonly why: 'cant' }
  /** Could not reach the translator, or asked too fast. */
  | { readonly ok: false; readonly why: 'offline' | 'slow' };

export async function understand(text: string): Promise<Understood> {
  const local = readQuestion(text);
  if (local) return { ok: true, q: local };
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 12000);
    const res = await fetch(`${API}/api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: ctl.signal,
    });
    clearTimeout(timer);
    if (res.status === 429) return { ok: false, why: 'slow' };
    if (!res.ok) return { ok: false, why: 'offline' };
    const body = (await res.json()) as { formal?: unknown; cant?: unknown };
    const q = typeof body.formal === 'string' ? parseFormal(body.formal) : null;
    return q ? { ok: true, q } : { ok: false, why: 'cant' };
  } catch {
    return { ok: false, why: 'offline' };
  }
}
