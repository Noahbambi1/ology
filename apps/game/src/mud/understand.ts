import { parseFormal, parsePlan, readQuestion, type Asked, type HatPlan } from '@ology/core';
import { API } from './telemetry.js';

/**
 * Turns the words the player typed into a question the cave can answer.
 *
 * The core's plain reader goes first: instant, and it works with no connection. Anything
 * it cannot read goes to the Ology Worker, where a language model translates it into the
 * same formal syntax. Either way the result is only ever a question. The reply, and
 * whether the player lives, are worked out on the device by the core.
 */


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

export type PlanRead =
  | { readonly ok: true; readonly plan: HatPlan }
  /** Not a plan the six can follow: nothing like one, a rule missing, or too loose to follow. */
  | { readonly ok: false; readonly why: 'none' | 'noback' | 'norest' | 'vague' }
  | { readonly ok: false; readonly why: 'offline' | 'slow' };

/**
 * Turns the plan the player typed for the hat line into one the six can follow. The model
 * on the Worker only translates; whether the plan works is decided here by the core.
 */
export async function understandPlan(text: string): Promise<PlanRead> {
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 20000);
    const res = await fetch(`${API}/api/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: ctl.signal,
    });
    clearTimeout(timer);
    if (res.status === 429) return { ok: false, why: 'slow' };
    if (!res.ok) return { ok: false, why: 'offline' };
    const body = (await res.json()) as { formal?: unknown; cant?: unknown };
    const plan = typeof body.formal === 'string' ? parsePlan(body.formal) : null;
    if (plan) return { ok: true, plan };
    const why = body.cant === 'none' || body.cant === 'noback' || body.cant === 'norest' ? body.cant : 'vague';
    return { ok: false, why };
  } catch {
    return { ok: false, why: 'offline' };
  }
}
