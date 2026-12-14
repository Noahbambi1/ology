# Ology — working context

A puzzle game that teaches patterns of logical reasoning by making the player use them,
never by explaining them. Every puzzle is a real named problem from logic, maths or CS.

Read `docs/GAME-DESIGN.md` for the full design and `docs/decisions/` for why things are
the way they are. **ADR-0007 is the most important one**: the puzzle is posed cold and
the player does the thinking. It replaced the walkthrough ladder of ADR-0006 after that
was built, played and rejected by Noah as "solving the game for the player".

## Layout

```
packages/core     pure TS puzzle logic, no UI imports, property-tested. The crown jewels.
apps/game         React client. The doodle game (src/mud): castle, muddy children, islanders.
                  The earlier plain client (all four cores) lives on at `#workshop`.
prototypes/mud    the single-file prototype the app's Mud scene was ported from. Frozen.
docs/             design doc + ADRs
```

## Commands

```bash
npm install
npm test            # 42 property tests over the puzzle generators and the dealer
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
- **Show, don't write**: premises are communicated visually. (ADR-0004) Words are allowed
  in three places only: the posing, the one-line result, the Codex. (ADR-0007)
- **Cores vs skins**: a core owns logic, a skin owns nouns and art. The Codex names the
  shared structure only after the player has solved two skins of it. (ADR-0005)
- **Two verbs, timing is the answer, you are drawn from behind.** (ADR-0006, what survives)
- **Posed cold.** State the real puzzle in plain words at a real size, then go quiet. No
  hints, no bubbles, no explaining captions, no n=1 on-ramp. Consequences, never reasons.
  Fresh deal every attempt; three in a row cracks it. A sandbox for thinking on the first
  meeting with a core. The explanation comes last, in the Codex. (ADR-0007)
- **Sizes**: the muddy children is three kids. Bigger line-ups belong to later, harder
  stages, normally in a different skin (the island deals four to six).

## Art direction

References are **Doodle Jump** and **The Incredible Machine**. That means hand-drawn,
chunky, bright, high-contrast, on paper. Thick dark outlines, wobbly strokes, saturated
shirt colours, chunky buttons with hard drop shadows, comic thought bubbles.

It explicitly does **not** mean the moody, muted, thin-serif night scene that the first
version of the prototype used. That was tried and rejected. If a change starts drifting
elegant and restrained, it is going the wrong way.

## The common-knowledge core — what is known

Player is index 0. `k` marked in total, `seen` = marked faces the player can see.

**The rule the game never states:** *stay put once for every marked face you can see,
then step out.* If the player is marked they step on round `seen + 1`. If not, the marked
ones go on round `seen` and the deal resolves around the player. Two verbs only.

## Current state and the immediate next task

- `packages/core/src/puzzles/play.ts` — `playRound` (the two-verb judge),
  `dealForStreak` (fresh deals; a completed run of three always holds two earned steps of
  different lengths, which is tested to defeat every fixed habit), `sandboxRound`.
  Exhaustively tested for every line-up of up to seven.
- `packages/core/src/puzzles/knavesPlay.ts` — `dealKnaves` (one answer only, never all
  one kind, never the previous answer, and never an answer any listed surface habit in
  `KNAVES_HABITS` would give), `judgeKnaves`, `couldSay` (the sandbox).
- `apps/game/src/mud/` (folder name is historical; it holds the whole doodle game):
  - `Game.tsx` — shell: home cards, the posing sheet, the run of three, cracking,
    unlocking, the Codex, saved progress (`ology/v2/progress`). A world is a `World`
    object (deal, pose, Play, Sandbox, why); the shell knows nothing about its puzzle.
    Order: castle, mud, island. A new player lands on the posing of the first one.
  - `KnavesScene.tsx` / `KnavesSandbox.tsx` — the castle: three people say one thing
    each, the player labels all three and locks it in; they are unmasked. The sandbox
    is two people in the open and a statement: could Red say it, yes or no.
  - `Scene.tsx` — stages one deal in a given skin: asks the question, shows who moves,
    turns the player round at the end. Timing and staging only; the core decides.
  - `Sandbox.tsx` — set up a line-up, watch from outside, ask as often as you like.
  - `skins.tsx` — `MUD` and `ISLE`: nouns, the posing text, result lines, art, scenery.
  - `art.tsx` doodles, `sound.ts` synthesised sound, `mud.css` the world.
- The island opens when Mud is cracked, is never announced as the same puzzle, has no
  sandbox, and its rounds are nights. The Codex shows Mud's reasoning once Mud is
  cracked, and the "same puzzle" line once both are.
- **Mud art rule:** hair is never brown and stays on top of the head; mud is the only
  brown in that scene. On the island the mark is eye colour.
- **Layout rule:** `place()` stacks the scene up from the ground. Nothing floats.
- **Sound:** synthesised in code. A stay must never be confusable by ear with a step.

**Next:** Noah to play the castle and judge it. Then `seating` or `crossing`, the same
way: a posing, an unbeatable dealer verified in the core first, consequences only, a
sandbox. A second skin of `knaves` (four people) is the castle's harder rematch. See
`docs/ROADMAP.md`.

The previous moody version is in git history if a comparison is ever useful.

## Conventions

- Prefer editing in place over regenerating files.
- Property-test every new generator; assert uniqueness where it applies.
- Every core needs a dealer that no fixed habit can beat. Prove that in the core's tests
  *before* building presentation.
- Honour `prefers-reduced-motion`; every animation needs a static resting state.

## Open

- Name. "Ology" is a working title; the podcast *Ologies* shares search results.
- Licence not chosen.
