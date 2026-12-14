# Ology — working context

A puzzle game that teaches patterns of logical reasoning by making the player use them,
never by explaining them. Every puzzle is a real named problem from logic, maths or CS.

Read `docs/GAME-DESIGN.md` for the full design and `docs/decisions/` for why things are
the way they are. **ADR-0006 is the most important one** — it sets the bar for
presentation and teaching, and it was earned the hard way.

## Layout

```
packages/core     pure TS puzzle logic, no UI imports, property-tested. The crown jewels.
apps/game         React client. Boots into the muddy children (src/mud), built to ADR-0006.
                  The earlier plain client (all four cores) lives on at `#workshop`.
prototypes/mud    the single-file prototype the app's Mud scene was ported from. Frozen.
docs/             design doc + ADRs
```

## Commands

```bash
npm install
npm test            # 37 property tests over the puzzle generators and the Mud ladder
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

The muddy children is in the real app, to the ADR-0006 standard:

- `packages/core/src/puzzles/ladder.ts` — the twelve authored levels (`MUD_LADDER`) and
  `playLadderRound`, the two-verb round judge. Tested exhaustively for every line-up of
  up to seven kids: the unstated rule always wins, every single deviation loses.
- `apps/game/src/mud/` — `MudScene` stages one level (timing and staging only; it asks
  the core who moves and whether the player was right), `MudGame` holds the ladder,
  level dots and saved progress, `art.tsx` is the doodle kids, `mud.css` the world.
- `apps/game/src/mud/sound.ts` — all sound is synthesised in code (no audio files). A
  stay is a low falling thump, a step a bright rising slide; they must never be
  confusable by ear. Audio stays locked until the first touch, so intro sounds before
  that are dropped. Mute button top-right, remembered on the device.
- **Art rule:** hair is never brown and stays on top of the head. Mud is the only brown
  on the page. Nothing else may be brown.
- **Layout rule:** `place()` stacks the scene up from the ground — kids, thought bubbles
  on the player's head, the `≥1` sign on a planted post. Nothing floats.

**Next, in order:** a second skin of
this core (blue-eyed islanders) so the Codex merge can fire; then rebuild `knaves` to the
same standard, starting from its own n=1 ladder. See `docs/ROADMAP.md`.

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
