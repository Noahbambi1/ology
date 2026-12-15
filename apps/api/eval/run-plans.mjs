// Scores a Workers AI model on typed hat-line plans, against a local `wrangler dev`.
//   node eval/run-plans.mjs [model] [base]
// Two readings count as the same when the back says the same word for every five hats.
import { readFileSync } from 'node:fs';
import { parseSignal, signalJudge, signalSame } from '@ology/core';

const model = process.argv[2] || undefined;
const base = process.argv[3] ?? 'http://localhost:8787';
const cases = JSON.parse(readFileSync(new URL('./plans.json', import.meta.url)));
let right = 0, gifted = 0, robbed = 0;
const wrong = [];
for (const [text, want] of cases) {
  const r = await fetch(`${base}/api/plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(model ? { 'X-Ask-Model': model } : {}), 'X-Eval': '1' },
    body: JSON.stringify({ text }),
  });
  const j = await r.json();
  const got = j.formal ?? j.cant ?? `error:${j.error}`;
  const a = parseSignal(got), b = parseSignal(want);
  const ok = a && b ? signalSame(a, b) : !a && !b && got === want;
  const sound = (p) => !!p && signalJudge(p).sound;
  // The failures that matter: a sound signal read where none was written, and a sound one lost.
  if (sound(a) && !sound(b)) gifted++;
  if (sound(b) && !ok) robbed++;
  if (ok) right++; else wrong.push(`  ${text}\n      want ${want}\n      got  ${got}`);
}
console.log(`${model ?? 'default'}: ${right}/${cases.length}; sound signals handed out wrongly: ${gifted}; sound signals misread: ${robbed}`);
if (wrong.length) console.log(wrong.join('\n'));
