// What the testers did and said: `npm run stats -w @ology/api` (add a number for days, default 14).
// Reads the live database with the `personal` wrangler profile. Local development is left out.
import { execFileSync } from 'node:child_process';

const days = Number(process.argv[2]) || 14;
const since = `at >= strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-${days} days') AND host != 'dev'`;

function query(sql) {
  const out = execFileSync('npx', ['wrangler', 'd1', 'execute', 'ology', '--remote', '--profile', 'personal', '--json', '--command', sql], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return JSON.parse(out.slice(out.indexOf('[')))[0].results;
}
function show(title, rows) {
  console.log(`\n${title}`);
  if (rows.length === 0) console.log('  (nothing yet)'); else console.table(rows);
}

show(`Players, last ${days} days`, query(`SELECT COUNT(DISTINCT player) AS players, SUM(kind = 'launch') AS launches, SUM(kind = 'crack') AS cracks, COUNT(*) AS events FROM events WHERE ${since}`));
show('By puzzle (players who opened it, cracked it, left without cracking; tries)', query(`
  SELECT puzzle,
    COUNT(DISTINCT CASE WHEN kind = 'open' THEN player END) AS opened,
    COUNT(DISTINCT CASE WHEN kind = 'crack' THEN player END) AS cracked,
    SUM(kind = 'win') AS wins, SUM(kind = 'loss') AS losses,
    ROUND(AVG(CASE WHEN kind = 'crack' THEN n END), 1) AS tries_to_crack,
    ROUND(AVG(CASE WHEN kind = 'leave' THEN ms END) / 1000) AS avg_seconds,
    COUNT(DISTINCT CASE WHEN kind = 'sandbox' THEN player END) AS used_sandbox
  FROM events WHERE ${since} AND puzzle IS NOT NULL GROUP BY puzzle ORDER BY opened DESC, puzzle`));
show('By day', query(`SELECT substr(at, 1, 10) AS day, COUNT(DISTINCT player) AS players, SUM(kind = 'crack') AS cracks FROM events WHERE ${since} GROUP BY day ORDER BY day DESC LIMIT 14`));
show('Feedback, newest first', query(`SELECT substr(at, 1, 16) AS at, substr(player, 1, 6) AS who, host, build, COALESCE(puzzle, '(game)') AS about, COALESCE(feel, '') AS feel, text FROM feedback WHERE ${since} ORDER BY id DESC LIMIT 50`));
