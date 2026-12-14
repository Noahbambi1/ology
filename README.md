# Ology

A puzzle game that teaches the major patterns of logical reasoning by making you use
them. Every puzzle is a real, named problem from logic, mathematics or computer science.
You are never told the method; you are put somewhere the method is the only way out.

Working title.

## Why it exists

Most puzzle games test whether you can find an answer. This one tests whether you
understand *why* the answer is the answer, which is a different thing. Guessing is made
expensive and understanding is made the cheaper path — through mastery gates, forced
predictions, timing-as-answer, and eventually puzzle construction.

The design, the stage arc and the reasoning behind every structural choice are in
[`docs/GAME-DESIGN.md`](docs/GAME-DESIGN.md) and [`docs/decisions/`](docs/decisions).

## Layout

```
packages/core   pure TypeScript puzzle logic — no UI imports, heavily property-tested
apps/game       React + Vite client; the web build is the source of truth
docs            game design document and architecture decision records
```

The split is deliberate. A puzzle with two solutions, or none, teaches the player that
the method does not work, and that is not visible by looking at the UI. All generation,
verification and canonical solving lives in `@ology/core` and is asserted over tens of
thousands of generated puzzles in CI. See
[ADR-0002](docs/decisions/0002-pure-core.md).

## Running it

```bash
npm install
npm run dev        # the game at http://localhost:5173 (the old plain client is at /#workshop)
npm test           # property tests for every puzzle generator
npm run build      # typecheck + production build
npm run typecheck
```

Node 22 or newer.

## Current state

The game is a doodle world. Each puzzle is posed once in plain words, the way it would
be told to a person, and then played cold: no hints, a fresh line-up every attempt, and
three right in a row to crack it
([ADR-0007](docs/decisions/0007-posed-cold.md)). Puzzles are grouped into six stages by difficulty alone, easiest first
([the catalogue](docs/PUZZLES.md)). Nine are built: the river crossing, the water jugs, the tower of Hanoi, the nine coins
and the two guards in stage 1; knights and knaves, the bridge and the torch and the muddy
children in stage 2; the blue-eyed islanders in stage 3. The other cores are correct but still plain,
and live at `/#workshop` until each is rebuilt the same way.

Four logic cores, each with multiple skins, across four stages of ten levels.

| Core | Teaches | Skins |
|---|---|---|
| `knaves` | Deduction | knights and knaves · the guarded doors · the diagnostic array |
| `grid` | Elimination | the dinner party · the expedition · the server farm |
| `induction` | Common knowledge | muddy children · blue-eyed islanders · prison roll call · relay array |
| `parity` | Strategy | the line · the airlock queue · the tape readers |

Levels are deterministic: `(stage, index)` derives a seed, which derives the puzzle, so
level 4 of stage 2 is the same puzzle on every device and every replay. A bug report
needs only a level number. See [ADR-0003](docs/decisions/0003-metagame-stages-and-levels.md).

What is **not** built yet is tracked in [`docs/ROADMAP.md`](docs/ROADMAP.md). The short
version: stages 5 and 6 are designed but unimplemented, the pictographic grammar is only
applied to one core, and there is no native shell yet.

## Adding a skin

A skin supplies nouns, art and story and contains no logic, so adding one cannot
introduce a logic bug. Add an entry to the `SKINS` array in the relevant
`packages/core/src/puzzles/*.ts`. The progression test will fail if a core ever appears
in only one skin across the authored levels, because the Codex merge could then never
fire. See [ADR-0005](docs/decisions/0005-skins-and-isomorphism.md).

## Adding a puzzle core

1. Write `packages/core/src/puzzles/<name>.ts` implementing `PuzzleKind`:
   `generate`, `verify`, `solve`, `explain`.
2. Add property tests asserting solvability and — where it applies — uniqueness.
   Do not skip this; it is the whole reason the package exists.
3. Register it in `packages/core/src/index.ts`.
4. Add a view in `apps/game/src/puzzles/` and register it in `App.tsx`.
5. Place it in a stage in `packages/core/src/progression.ts`.

## Licence

Not yet chosen.
