// Writes the game's own list of puzzles into hq_catalog, so Liveform Studios HQ never
// needs names handed over. The list is read from the game's code itself (WORLDS in
// apps/game/src/mud/Game.tsx), so it cannot drift. Run by `npm run deploy`.
//   node catalog.mjs           print the SQL
//   node catalog.mjs --remote  apply it to the live database
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'ology-catalog-'));
const out = join(dir, 'worlds.mjs');
await build({
  entryPoints: [join(here, '../game/src/mud/Game.tsx')], outfile: out, bundle: true, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'silent',
  loader: { '.css': 'empty', '.svg': 'empty', '.png': 'empty' }, external: ['virtual:*'],
  define: { 'import.meta.env': '{}', __BUILD__: '"0"' },
});
const { WORLDS } = await import(pathToFileURL(out).href);
if (!Array.isArray(WORLDS) || WORLDS.length < 52) throw new Error(`expected the game's worlds, got ${WORLDS?.length}`);

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const title = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const seen = {};
const rows = WORLDS.map((w) => `(${q(w.id)}, 'puzzle', ${q(title(w.name))}, ${q(w.stage)}, ${(seen[w.stage] = (seen[w.stage] ?? 0) + 1)}, 'live', strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`);
const sql = `INSERT INTO hq_catalog (id, kind, name, grp, sort, status, updated_at) VALUES\n${rows.join(',\n')}\nON CONFLICT(id) DO UPDATE SET name = excluded.name, grp = excluded.grp, sort = excluded.sort, status = 'live', updated_at = excluded.updated_at\n  WHERE name <> excluded.name OR grp <> excluded.grp OR sort <> excluded.sort OR status <> 'live';\n`
  + `UPDATE hq_catalog SET status = 'retired', updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE kind = 'puzzle' AND status <> 'retired' AND id NOT IN (${WORLDS.map((w) => q(w.id)).join(', ')});\n`;

if (!process.argv.includes('--remote')) { console.log(sql); process.exit(0); }
const file = join(dir, 'catalog.sql');
writeFileSync(file, sql);
execFileSync('npx', ['wrangler', 'd1', 'execute', 'ology', '--remote', '--profile', 'personal', '--yes', '--file', file], { cwd: here, stdio: 'inherit' });
console.log(`hq_catalog: ${WORLDS.length} puzzles`);
