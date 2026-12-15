import { cleanSave, formatFormal, formatPlan, mergeSaves, parseFormal, parsePlan, readQuestion } from '@ology/core';
import { PLAN_SYSTEM, SYSTEM } from './prompt.js';

/**
 * The Ology Worker. It serves the built game (static assets, configured in wrangler.jsonc)
 * and answers /api.
 *
 * POST /api/ask { text } -> { formal } | { cant: true }
 *   Translates a typed question for the cave into the core's formal syntax. The plain
 *   reader in the core is tried first; the model only sees what the reader could not
 *   read. Whatever comes back is parsed by the core before it is sent on, so the only
 *   thing this endpoint can ever return is a well-formed question. It never knows or
 *   says what the answer is: the game works that out on the device.
 *
 * POST /api/plan { text } -> { formal } | { cant: 'none' | 'noback' | 'norest' | 'vague' }
 *   Translates a typed plan for the hat line into the core's plan syntax (hatPlan.ts). The
 *   model must not complete or repair a plan; whatever it returns is parsed by the core,
 *   and whether the plan works is decided on the device, against every line-up.
 *
 * POST /api/events { player, build, host, events: [{ kind, puzzle?, n?, ms? }] }
 *   Anonymous play events from testers: what was opened, won, lost, cracked, left.
 * POST /api/feedback { player, build, host, puzzle?, feel?, text }
 *   A note from a tester. `player` is the random id made on the device, nothing more.
 *
 * POST /api/save { player, build, host, data, replace? } -> { code, data }
 *   Backs up a player's progress (puzzle ids and counts; core/save.ts) and merges it with
 *   what is already kept, so two devices on one save never lose a crack. Also sets a
 *   cookie holding the player id, so a browser that has cleared its storage is recognised.
 * POST /api/restore { code? } -> { player, code, data } | { none: true }
 *   The save for a typed code, or else for the cookie.
 *
 * POST /api/login/start { player, build, host, email } -> { ok }
 *   Emails a six-digit code. Always answers ok, so it never says whether an address is known.
 * POST /api/login/finish { player, build, host, email, code } -> { player, code, data } | { wrong: true }
 *   Signs in: an address seen before returns its player and save; a new one is tied to the
 *   calling player. Only a keyed hash of the address is kept (migrations/0004_accounts.sql).
 * POST /api/forget { player, build, host } -> { ok }
 *   Deletes that player's backup and any address tied to it.
 */

const MAX_TEXT = 240;

// Where the game is allowed to call from when it is not served by this Worker:
// the GitHub Pages build, the phone apps (Capacitor), the desktop app (Tauri), and local
// development.
const ORIGINS = [
  /^https:\/\/noahbambi1\.github\.io$/,
  /^capacitor:\/\/localhost$/,
  /^tauri:\/\/localhost$/,
  /^https?:\/\/tauri\.localhost$/,
  /^https?:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/,
];

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') ?? '';
  if (!ORIGINS.some((re) => re.test(origin))) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

const json = (req: Request, body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors(req), ...extra },
  });

const tidy = (text: string) => text.normalize('NFKC').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();

async function sha(text: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** One model call. Returns the formal line, or null when the model said it cannot. */
export async function translate(env: Env, text: string, model: string = env.ASK_MODEL): Promise<string | null> {
  const out = (await env.AI.run(model as Parameters<Ai['run']>[0], {
    messages: [
      { role: 'system', content: SYSTEM },
      { role: 'user', content: `${text} =>` },
    ],
    temperature: 0,
    max_tokens: 600,
  } as never)) as { response?: unknown; choices?: { message?: { content?: unknown } }[] };
  const raw = typeof out.response === 'string' ? out.response : out.choices?.[0]?.message?.content;
  if (typeof raw !== 'string') { console.warn('ask: unexpected model output', JSON.stringify(out).slice(0, 300)); return null; }
  // The first line that parses. Models sometimes wrap the formula in a word or two.
  for (const line of raw.split('\n')) {
    const candidate = line.replace(/^.*=>/, '').replace(/[`"'.]/g, '').trim();
    const q = parseFormal(candidate);
    if (q) return formatFormal(q);
  }
  return null;
}

async function ask(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  let body: unknown;
  try { body = await req.json(); } catch { return json(req, { error: 'bad-request' }, 400); }
  const given = (body as { text?: unknown } | null)?.text;
  if (typeof given !== 'string') return json(req, { error: 'bad-request' }, 400);
  const text = tidy(given).slice(0, MAX_TEXT);
  if (text.length < 2) return json(req, { cant: true });

  const read = readQuestion(text);
  if (read) return json(req, { formal: formatFormal(read) });

  // Same words, same translation: keep it, so a question is only ever paid for once.
  const key = new Request(`https://ask.cache/${env.ASK_MODEL}/${await sha(text.toLowerCase())}`);
  // Local development only: try another model without redeploying (and without the cache).
  const trial = env.DEV === '1' ? req.headers.get('X-Ask-Model') : null;
  const hit = trial ? undefined : await caches.default.match(key);
  if (hit) return json(req, await hit.json());

  const who = req.headers.get('CF-Connecting-IP') ?? 'unknown';
  if (!trial && !(await env.ASKS.limit({ key: who })).success) return json(req, { error: 'slow-down' }, 429);

  let formal: string | null;
  try {
    formal = await translate(env, text, trial ?? undefined);
  } catch (e) {
    console.error('ask: model failed', e instanceof Error ? e.message : e);
    return json(req, { error: 'unavailable' }, 503);
  }
  const result = formal ? { formal } : { cant: true };
  if (trial) return json(req, result);
  ctx.waitUntil(caches.default.put(key, new Response(JSON.stringify(result), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=2592000' },
  })));
  return json(req, result);
}

const PLAN_CANT = new Set(['none', 'noback', 'norest', 'vague']);
const MAX_PLAN = 700;

async function plan(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  let body: unknown;
  try { body = await req.json(); } catch { return json(req, { error: 'bad-request' }, 400); }
  const given = (body as { text?: unknown } | null)?.text;
  if (typeof given !== 'string') return json(req, { error: 'bad-request' }, 400);
  const text = tidy(given).slice(0, MAX_PLAN);
  if (text.length < 8) return json(req, { cant: 'none' });

  // The prompt is part of the key: a changed prompt must not serve old readings.
  const key = new Request(`https://plan.cache/${(await sha(PLAN_SYSTEM)).slice(0, 12)}/${env.ASK_MODEL}/${await sha(text.toLowerCase())}`);
  const trial = env.DEV === '1' ? req.headers.get('X-Ask-Model') : null;
  const fresh = env.DEV === '1' && req.headers.has('X-Eval');
  const hit = trial || fresh ? undefined : await caches.default.match(key);
  if (hit) return json(req, await hit.json());
  if (!trial && !fresh && !(await env.ASKS.limit({ key: req.headers.get('CF-Connecting-IP') ?? 'unknown' })).success) return json(req, { error: 'slow-down' }, 429);

  let result: { formal: string } | { cant: string } = { cant: 'vague' };
  try {
    const out = (await env.AI.run((trial ?? env.ASK_MODEL) as Parameters<Ai['run']>[0], {
      messages: [{ role: 'system', content: PLAN_SYSTEM }, { role: 'user', content: `${text} =>` }],
      temperature: 0,
      max_tokens: 300,
    } as never)) as { response?: unknown; choices?: { message?: { content?: unknown } }[] };
    const raw = typeof out.response === 'string' ? out.response : out.choices?.[0]?.message?.content;
    if (typeof raw === 'string') {
      // The first line that is a plan or one of the four words.
      for (const line of raw.split('\n')) {
        const candidate = line.replace(/^.*=>/, '').replace(/[`"']/g, '').replace(/\.\s*$/, '').trim();
        const read = parsePlan(candidate);
        if (read) { result = { formal: formatPlan(read) }; break; }
        if (PLAN_CANT.has(candidate.toLowerCase())) { result = { cant: candidate.toLowerCase() }; break; }
      }
    }
  } catch (e) {
    console.error('plan: model failed', e instanceof Error ? e.message : e);
    return json(req, { error: 'unavailable' }, 503);
  }
  if (!trial && !fresh) ctx.waitUntil(caches.default.put(key, new Response(JSON.stringify(result), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'max-age=2592000' },
  })));
  return json(req, result);
}

const KINDS = new Set(['launch', 'open', 'win', 'loss', 'crack', 'leave', 'sandbox']);
const HOSTS = new Set(['web', 'pages', 'ios', 'android', 'desktop', 'dev']);
const FEELS = new Set(['too easy', 'just right', 'too hard', 'confusing', 'broken', 'love it', 'idea']);
const ID = /^[A-Za-z0-9-]{1,64}$/;
const PUZZLE = /^[a-z0-9-]{1,32}$/;
const BUILD = /^[a-z0-9 .-]{1,24}$/;
const whole = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(Math.floor(v), max) : null);

/** Who is writing: the same three fields on every tester call. Null if any is off. */
function sender(body: unknown): { player: string; build: string; host: string } | null {
  const b = body as { player?: unknown; build?: unknown; host?: unknown } | null;
  if (typeof b?.player !== 'string' || !ID.test(b.player)) return null;
  if (typeof b.build !== 'string' || !BUILD.test(b.build)) return null;
  if (typeof b.host !== 'string' || !HOSTS.has(b.host)) return null;
  return { player: b.player, build: b.build, host: b.host };
}

async function events(req: Request, env: Env): Promise<Response> {
  let body: unknown;
  try { body = await req.json(); } catch { return json(req, { error: 'bad-request' }, 400); }
  const from = sender(body);
  const list = (body as { events?: unknown } | null)?.events;
  if (!from || !Array.isArray(list) || list.length === 0 || list.length > 40) return json(req, { error: 'bad-request' }, 400);
  if (!(await env.EVENTS.limit({ key: req.headers.get('CF-Connecting-IP') ?? 'unknown' })).success) return json(req, { error: 'slow-down' }, 429);

  const add = env.DB.prepare('INSERT INTO events (player, build, host, kind, puzzle, n, ms) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const rows = [];
  for (const e of list as { kind?: unknown; puzzle?: unknown; n?: unknown; ms?: unknown }[]) {
    if (typeof e?.kind !== 'string' || !KINDS.has(e.kind)) continue;
    const puzzle = typeof e.puzzle === 'string' && PUZZLE.test(e.puzzle) ? e.puzzle : null;
    rows.push(add.bind(from.player, from.build, from.host, e.kind, puzzle, whole(e.n, 100000), whole(e.ms, 86400000)));
  }
  if (rows.length > 0) await env.DB.batch(rows);
  return json(req, { ok: true, kept: rows.length });
}

async function feedback(req: Request, env: Env): Promise<Response> {
  let body: unknown;
  try { body = await req.json(); } catch { return json(req, { error: 'bad-request' }, 400); }
  const from = sender(body);
  const b = body as { puzzle?: unknown; feel?: unknown; text?: unknown } | null;
  if (!from) return json(req, { error: 'bad-request' }, 400);
  const feel = typeof b?.feel === 'string' && FEELS.has(b.feel) ? b.feel : null;
  const text = typeof b?.text === 'string' ? b.text.normalize('NFKC').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim().slice(0, 2000) : '';
  if (!feel && text.length === 0) return json(req, { error: 'empty' }, 400);
  if (!(await env.NOTES.limit({ key: req.headers.get('CF-Connecting-IP') ?? 'unknown' })).success) return json(req, { error: 'slow-down' }, 429);
  const puzzle = typeof b?.puzzle === 'string' && PUZZLE.test(b.puzzle) ? b.puzzle : null;
  await env.DB.prepare('INSERT INTO feedback (player, build, host, puzzle, feel, text) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(from.player, from.build, from.host, puzzle, feel, text).run();
  return json(req, { ok: true });
}

/* ---------------------------------------------------------------- saves */

const COOKIE = 'ology_player';
const remember = (player: string) => ({ 'Set-Cookie': `${COOKIE}=${player}; Path=/api; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax` });
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // no I, L, O, 0 or 1: nothing to misread
function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return [...bytes].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
}
const readCode = (v: unknown): string | null => {
  if (typeof v !== 'string') return null;
  const c = v.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return c.length === 8 && [...c].every((ch) => CODE_CHARS.includes(ch)) ? c : null;
};

async function save(req: Request, env: Env): Promise<Response> {
  let body: unknown;
  try { body = await req.json(); } catch { return json(req, { error: 'bad-request' }, 400); }
  const from = sender(body);
  const given = cleanSave((body as { data?: unknown } | null)?.data);
  if (!from || !given) return json(req, { error: 'bad-request' }, 400);
  if (!(await env.EVENTS.limit({ key: req.headers.get('CF-Connecting-IP') ?? 'unknown' })).success) return json(req, { error: 'slow-down' }, 429);

  const row = await env.DB.prepare('SELECT code, data FROM saves WHERE player = ?').bind(from.player).first<{ code: string; data: string }>();
  let kept = null;
  try { kept = row ? cleanSave(JSON.parse(row.data)) : null; } catch { /* a broken row is replaced */ }
  // "Start over" in the profile replaces; everything else merges.
  const data = kept && (body as { replace?: unknown }).replace !== true ? mergeSaves(kept, given) : given;
  const code = row?.code ?? newCode();
  await env.DB.prepare(
    `INSERT INTO saves (player, code, data, build) VALUES (?, ?, ?, ?)
     ON CONFLICT(player) DO UPDATE SET data = excluded.data, build = excluded.build, at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')`,
  ).bind(from.player, code, JSON.stringify(data), from.build).run();
  return json(req, { code, data }, 200, remember(from.player));
}

async function restore(req: Request, env: Env): Promise<Response> {
  let body: unknown = null;
  try { body = await req.json(); } catch { /* no body: go by the cookie */ }
  const typed = (body as { code?: unknown } | null)?.code;
  const who = req.headers.get('CF-Connecting-IP') ?? 'unknown';
  let row: { player: string; code: string; data: string } | null = null;
  if (typed !== undefined) {
    // Typed codes are guessable in principle, so they share the slow feedback limit.
    if (!(await env.NOTES.limit({ key: who })).success) return json(req, { error: 'slow-down' }, 429);
    const code = readCode(typed);
    if (!code) return json(req, { none: true });
    row = await env.DB.prepare('SELECT player, code, data FROM saves WHERE code = ?').bind(code).first();
  } else {
    if (!(await env.EVENTS.limit({ key: who })).success) return json(req, { error: 'slow-down' }, 429);
    const id = (req.headers.get('Cookie') ?? '').split(/;\s*/).map((c) => c.split('=')).find(([k]) => k === COOKIE)?.[1];
    if (!id || !ID.test(id)) return json(req, { none: true });
    row = await env.DB.prepare('SELECT player, code, data FROM saves WHERE player = ?').bind(id).first();
  }
  let data = null;
  try { data = row ? cleanSave(JSON.parse(row.data)) : null; } catch { /* unreadable: nothing to give back */ }
  if (!row || !data) return json(req, { none: true });
  return json(req, { player: row.player, code: row.code, data }, 200, remember(row.player));
}

/* ---------------------------------------------------------------- email sign-in */

const EMAIL = /^[^\s@<>"',;]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
const emailOn = (env: Env) => env.EMAIL_ON === '1' && !!env.EMAIL_PEPPER && (!!env.EMAIL || env.DEV === '1');
async function keyed(env: Env, text: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.EMAIL_PEPPER), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const readEmail = (v: unknown): string | null => {
  const e = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return e.length <= 254 && EMAIL.test(e) ? e : null;
};
const now = () => Math.floor(Date.now() / 1000);

async function loginStart(req: Request, env: Env): Promise<Response> {
  if (!emailOn(env)) return json(req, { error: 'unavailable' }, 503);
  let body: unknown;
  try { body = await req.json(); } catch { return json(req, { error: 'bad-request' }, 400); }
  const from = sender(body);
  const email = readEmail((body as { email?: unknown } | null)?.email);
  if (!from || !email) return json(req, { error: 'bad-request' }, 400);
  if (!(await env.NOTES.limit({ key: req.headers.get('CF-Connecting-IP') ?? 'unknown' })).success) return json(req, { error: 'slow-down' }, 429);

  const who = await keyed(env, email);
  // One code a minute per address, whoever asks.
  const last = await env.DB.prepare('SELECT sent FROM logins WHERE email = ?').bind(who).first<{ sent: number }>();
  if (last && now() - last.sent < 60) return json(req, { ok: true });
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
  await env.DB.prepare(
    'INSERT INTO logins (email, code, tries, sent, expires) VALUES (?, ?, 0, ?, ?) ON CONFLICT(email) DO UPDATE SET code = excluded.code, tries = 0, sent = excluded.sent, expires = excluded.expires',
  ).bind(who, await keyed(env, `${who}:${code}`), now(), now() + 600).run();
  if (env.DEV === '1') return json(req, { ok: true, dev: code });   // local development: no email is sent
  try {
    await env.EMAIL.send({
      to: email, from: { email: env.EMAIL_FROM, name: 'Ology' },
      subject: `${code} is your Ology code`,
      text: `Your Ology sign-in code is ${code}\n\nType it into the game to keep your progress on this device. It works for ten minutes.\n\nIf you did not ask for this, ignore this email: nothing happens without the code.`,
      html: `<p>Your Ology sign-in code is</p><p style="font:700 28px/1 monospace;letter-spacing:4px">${code}</p><p>Type it into the game to keep your progress on this device. It works for ten minutes.</p><p style="color:#777">If you did not ask for this, ignore this email: nothing happens without the code.</p>`,
    });
  } catch (e) {
    console.error('login: send failed', (e as { code?: string })?.code ?? (e instanceof Error ? e.message : e));
    await env.DB.prepare('DELETE FROM logins WHERE email = ?').bind(who).run();
    return json(req, { error: 'unavailable' }, 503);
  }
  return json(req, { ok: true });
}

async function loginFinish(req: Request, env: Env): Promise<Response> {
  if (!emailOn(env)) return json(req, { error: 'unavailable' }, 503);
  let body: unknown;
  try { body = await req.json(); } catch { return json(req, { error: 'bad-request' }, 400); }
  const from = sender(body);
  const b = body as { email?: unknown; code?: unknown } | null;
  const email = readEmail(b?.email);
  const code = typeof b?.code === 'string' ? b.code.replace(/\D/g, '') : '';
  if (!from || !email) return json(req, { error: 'bad-request' }, 400);
  if (!(await env.EVENTS.limit({ key: req.headers.get('CF-Connecting-IP') ?? 'unknown' })).success) return json(req, { error: 'slow-down' }, 429);

  const who = await keyed(env, email);
  const row = await env.DB.prepare('SELECT code, tries, expires FROM logins WHERE email = ?').bind(who).first<{ code: string; tries: number; expires: number }>();
  if (!row || row.expires < now() || row.tries >= 5) return json(req, { wrong: true, over: true });
  if (code.length !== 6 || row.code !== (await keyed(env, `${who}:${code}`))) {
    await env.DB.prepare('UPDATE logins SET tries = tries + 1 WHERE email = ?').bind(who).run();
    return json(req, { wrong: true });
  }
  await env.DB.prepare('DELETE FROM logins WHERE email = ?').bind(who).run();

  // An address seen before signs in to its own player; a new one is tied to this device's.
  const known = await env.DB.prepare('SELECT player FROM accounts WHERE email = ?').bind(who).first<{ player: string }>();
  const player = known?.player ?? from.player;
  if (!known) await env.DB.prepare('INSERT INTO accounts (email, player) VALUES (?, ?)').bind(who, player).run();
  let kept = await env.DB.prepare('SELECT code, data FROM saves WHERE player = ?').bind(player).first<{ code: string; data: string }>();
  if (!kept) {
    kept = { code: newCode(), data: JSON.stringify(cleanSave({})) };
    await env.DB.prepare('INSERT INTO saves (player, code, data, build) VALUES (?, ?, ?, ?)').bind(player, kept.code, kept.data, from.build).run();
  }
  let data = null;
  try { data = cleanSave(JSON.parse(kept.data)); } catch { /* unreadable: start from empty */ }
  return json(req, { player, code: kept.code, data: data ?? cleanSave({}) }, 200, remember(player));
}

async function forget(req: Request, env: Env): Promise<Response> {
  let body: unknown;
  try { body = await req.json(); } catch { return json(req, { error: 'bad-request' }, 400); }
  const from = sender(body);
  if (!from) return json(req, { error: 'bad-request' }, 400);
  if (!(await env.NOTES.limit({ key: req.headers.get('CF-Connecting-IP') ?? 'unknown' })).success) return json(req, { error: 'slow-down' }, 429);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM accounts WHERE player = ?').bind(from.player),
    env.DB.prepare('DELETE FROM saves WHERE player = ?').bind(from.player),
  ]);
  return json(req, { ok: true }, 200, { 'Set-Cookie': `${COOKIE}=; Path=/api; Max-Age=0; HttpOnly; Secure; SameSite=Lax` });
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    if (pathname === '/api/ask' && req.method === 'POST') return ask(req, env, ctx);
    if (pathname === '/api/plan' && req.method === 'POST') return plan(req, env, ctx);
    if (pathname === '/api/events' && req.method === 'POST') return events(req, env);
    if (pathname === '/api/feedback' && req.method === 'POST') return feedback(req, env);
    if (pathname === '/api/save' && req.method === 'POST') return save(req, env);
    if (pathname === '/api/restore' && req.method === 'POST') return restore(req, env);
    if (pathname === '/api/login/start' && req.method === 'POST') return loginStart(req, env);
    if (pathname === '/api/login/finish' && req.method === 'POST') return loginFinish(req, env);
    if (pathname === '/api/forget' && req.method === 'POST') return forget(req, env);
    if (pathname === '/api/health') return json(req, { ok: true, email: emailOn(env) });
    return json(req, { error: 'not-found' }, 404);
  },
} satisfies ExportedHandler<Env>;
