import { formatFormal, parseFormal, readQuestion } from '@ology/core';
import { SYSTEM } from './prompt.js';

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
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors(req) },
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

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
    if (pathname === '/api/ask' && req.method === 'POST') return ask(req, env, ctx);
    if (pathname === '/api/health') return json(req, { ok: true });
    return json(req, { error: 'not-found' }, 404);
  },
} satisfies ExportedHandler<Env>;
