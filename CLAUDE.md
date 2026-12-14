# Ology — working context

A puzzle game that teaches patterns of logical reasoning by making the player use them,
never by explaining them. Every puzzle is a real named problem from logic, maths or CS.

Read `docs/GAME-DESIGN.md` for the full design and `docs/decisions/` for why things are
the way they are. **ADR-0006 is the most important one** — it sets the bar for
presentation and teaching, and it was earned the hard way.

## Layout

```
packages/core     pure TS puzzle logic, no UI imports, property-tested. The crown jewels.
apps/game         React client. The doodle game (src/mud): muddy children + islanders.
                  The earlier plain client (all four cores) lives on at `#workshop`.
prototypes/mud    the single-file prototype the app's Mud scene was ported from. Frozen.
docs/             design doc + ADRs
```

## Commands

```bash
npm install
npm test            # 38 property tests over the puzzle generators and the two ladders
npm run dev         # apps/game at :5173 (the app imports core from dist: rebuild core
                    # with `npm run build -w @ology/core` after changing it)
npm run build
open prototypes/mud/index.html    # single file, no build
```

Node 22+. Workspaces, so run from the repo root.

## Decided — do not re-litigate

- **Stack**: React + Vite + Capacitor. Web build is the source of truth. (ADR-0001)
- **Core is pure**: all generation/verification/solving in `packages/core`, zero UI
  imports, property-tested. A puzzle with two solutions or none is worse than no puzzle,
  and that is invisible from the UI. (ADR-0002)
- **Metagame v1 is deliberately plain**: stages of 10 levels, 8 of 10 unlocks the next,
  any order within a stage. Levels are deterministic from `(stage, index)` seeds.
  (ADR-0003)
- **Show, don't write**: premises are communicated visually. (ADR-0004)
- **Cores vs skins**: a core owns logic, a skin owns nouns and art. The Codex names the
  shared structure only after the player has solved two skins of it. (ADR-0005)
- **The Mud prototype sets the bar.** No new core until the first one clears it. (ADR-0006)

## Art direction

References are **Doodle Jump** and **The Incredible Machine**. That means hand-drawn,
chunky, bright, high-contrast, on paper. Thick dark outlines, wobbly strokes, saturated
shirt colours, chunky buttons with hard drop shadows, comic thought bubbles.

It explicitly does **not** mean the moody, muted, thin-serif night scene that the first
version of the prototype used. That was tried and rejected. If a change starts drifting
elegant and restrained, it is going the wrong way.

## The muddy children core — what is known

Player is index 0. `k` muddy total, `m` = muddy faces the player can see.

**The rule the game never states:** *stay put once for every muddy face you can see,
then step out.* Verified across all twelve authored levels. The crowd size is
irrelevant — only `m` matters. The two thought bubbles exist to make that discoverable
rather than readable.

- If the player is muddy: `k = m+1`, they step out on round `m+1`.
- If the player is clean: `k = m`, the muddy ones go on round `m`, and the level
  resolves around the player without them ever declaring anything.
- Two actions only: stay put, step out. Timing *is* the answer.

Levels start at n=1 and add exactly one idea each. Level 1 teaches what the announcement
does; level 2 teaches that an immediate move means that mover saw nobody; level 3 is the
first time silence itself is the information. Every later level is those three ideas with
more kids.

## Current state and the immediate next task

The common-knowledge core is in the real app in **two skins**, to the ADR-0006 standard:

- `packages/core/src/puzzles/ladder.ts` — `MUD_LADDER` (12 levels) and `ISLE_LADDER`
  (8 levels), plus `playLadderRound`, the two-verb round judge. Tested exhaustively for
  every line-up of up to seven: the unstated rule always wins, every deviation loses.
- `apps/game/src/mud/` (the folder name is historical; it holds the whole doodle game):
  - `Game.tsx` — the shell: home screen with one card per world, unlocking, saved
    progress, and the Codex card. A brand-new player skips the menu and lands in level 1.
  - `MudScene.tsx` — stages one level in whichever skin it is given. Timing and staging
    only; it asks the core who moves and whether the player was right.
  - `skins.tsx` — `MUD` and `ISLE`: nouns, captions, art components, scenery. No logic.
  - `art.tsx` doodles, `sound.ts` synthesised sound, `mud.css` the world.
- **The island is deliberately harder to read off:** no round-number hints in the
  thought bubbles (`scaffold: false`), and rounds are nights (the sky darkens) instead
  of hops. It opens only when the Mud ladder is finished and is never announced as the
  same puzzle. The Codex card appears on the home screen once both ladders are done.
- **Mud art rule:** hair is never brown and stays on top of the head. Mud is the only
  brown in that scene. On the island the mark is eye colour: big blue vs brown irises.
- **Layout rule:** `place()` stacks the scene up from the ground — kids, thought bubbles
  on the player's head, the `≥1` sign on a planted post. Nothing floats.
- **Sound:** all synthesised in code. A stay (thump, or two soft falling notes at night)
  must never be confusable by ear with a step (bright rising slide). Audio stays locked
  until the first touch. Mute button top-right, remembered on the device.

**Next, in order:** rebuild `knaves` to the same standard, starting from its own n=1
ladder verified in the core first; then `grid`, then `parity`. The home screen is plain
cards for now; flowing navigation is still open. See `docs/ROADMAP.md`.

The previous moody version is in git history if a comparison is ever useful.

## Conventions

- Prefer editing in place over regenerating files.
- Property-test every new generator; assert uniqueness where it applies.
- Every core needs an authored teaching ladder, not just a difficulty parameter. Verify
  the ladder's underlying rule holds across every level *before* building presentation.
- Honour `prefers-reduced-motion`; every animation needs a static resting state.
- Levels at the bottom of a ladder may contain no real decision. That is correct — they
  are the proof the player needs for the level above.

## Open

- Name. "Ology" is a working title; the podcast *Ologies* shares search results.
- Licence not chosen.
