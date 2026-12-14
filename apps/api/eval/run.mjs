// Scores a Workers AI model on real phrasings, against a local `wrangler dev`.
//   node eval/run.mjs [model] [base]
// Two formulas count as the same when the dragon would reply the same in every world.
import { readFileSync } from 'node:fs';
import { GUARDS_WORLDS, askReply, parseFormal, readQuestion } from '@ology/core';

const model = process.argv[2] || undefined;
const base = process.argv[3] ?? 'http://localhost:8787';
const cases = JSON.parse(readFileSync(new URL('./phrasings.json', import.meta.url)));
const same = (a, b) => {
  if (a === 'cant' || b === 'cant') return a === b;
  const x = parseFormal(a), y = parseFormal(b);
  return !!x && !!y && [0, 1].every((to) => GUARDS_WORLDS.every((w) => askReply(w, to, x) === askReply(w, to, y)));
};
let right = 0, read = 0;
const wrong = [];
for (const [text, want] of cases) {
  if (readQuestion(text)) read++;
  const r = await fetch(`${base}/api/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(model ? { 'X-Ask-Model': model } : {}), 'X-Eval': String(Math.random()) },
    body: JSON.stringify({ text }),
  });
  const j = await r.json();
  const got = j.formal ?? (j.cant ? 'cant' : `error:${j.error}`);
  if (same(got, want)) right++; else wrong.push(`  ${text}\n      want ${want}\n      got  ${got}`);
}
console.log(`${model ?? 'default'}: ${right}/${cases.length} (the plain reader alone read ${read})`);
if (wrong.length) console.log(wrong.join('\n'));
