// Scores a Workers AI model on typed hat-line plans, against a local `wrangler dev`.
//   node eval/run-plans.mjs [model] [base]
// Two plans count as the same when the six say the same words on every line-up.
import { readFileSync } from 'node:fs';
import { parsePlan, planSame, planJudge } from '@ology/core';

const model = process.argv[2] || undefined;
const base = process.argv[3] ?? 'http://localhost:8787';
const cases = JSON.parse(readFileSync(new URL('./plans.json', import.meta.url)));
let right = 0, gifted = 0;
const wrong = [];
for (const [text, want] of cases) {
  const r = await fetch(`${base}/api/plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(model ? { 'X-Ask-Model': model } : {}), 'X-Eval': '1' },
    body: JSON.stringify({ text }),
  });
  const j = await r.json();
  const got = j.formal ?? j.cant ?? `error:${j.error}`;
  const a = parsePlan(got), b = parsePlan(want);
  if (b && !a) { /* a cant where a plan was wanted */ }
  const ok = a && b ? planSame(a, b) : got === want;
  // The failure that matters most: a win handed to a plan that did not earn it.
  const wins = (p) => !!p && planJudge(p, Math.random).won;
  if (wins(a) && !wins(b)) gifted++;
  if (ok) right++; else wrong.push(`  ${text}\n      want ${want}\n      got  ${got}`);
}
console.log(`${model ?? 'default'}: ${right}/${cases.length}, wins handed out wrongly: ${gifted}`);
if (wrong.length) console.log(wrong.join('\n'));
