# Ology — working context

A puzzle game that teaches patterns of logical reasoning by making the player use them,
never by explaining them. Every puzzle is a real named problem from logic, maths or CS.

Read `docs/GAME-DESIGN.md` for the full design and `docs/decisions/` for why things are
the way they are. **ADR-0006 is the most important one** — it sets the bar for
presentation and teaching, and it was earned the hard way.

## Layout

```
packages/core     pure TS puzzle logic, no UI imports, property-tested. The crown jewels.
prototypes/mud    one puzzle built properly. The reference for how everything should feel.
apps/game         React client. Logic is correct; presentation is superseded by the prototype.
docs/             design doc + ADRs
```

## Commands

```bash
npm install
npm test            # 30 property tests over the puzzle generators
npm run dev         # apps/game at :5173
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

`prototypes/mud/index.html` is the doodle restyle (v2). The mechanics landed; the style
was just rebuilt against the references above. Two known faults, both open:

1. **The mud reads as hair.** This is the critical one. A muddy kid and a clean kid are
   not reliably distinguishable at a glance, and that distinction is the entire puzzle.
   The hair and the mud are currently similar browns in similar positions. Fix by making
   the hair clearly a hair shape confined to the top of the head, and the mud a distinctly
   different, irregular splotch below the hairline with drips and speckles.
2. **Too much dead paper.** The kids are small and low, the thought bubbles are high, and
   the middle of the screen is empty. Scale the kids up, tighten the vertical rhythm, and
   plant the `≥1` sign in the ground behind the line rather than floating it.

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
- No git remote yet. Create a private GitHub repo and
  `git remote add origin … && git push -u origin main`.
- Licence not chosen.
