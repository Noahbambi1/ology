# ADR-0008 — A stage is a difficulty tier, nothing else

Date: 2026-12-14
Status: accepted. Replaces the themed stage table in `GAME-DESIGN.md`.

## Context

The design doc gave each of the six stages a theme (deduction, elimination, common
knowledge, strategy, the illegal move, the edge), and the home screen briefly showed
"level 1 · 2" style labels built on that. Noah corrected this more than once: stages are
difficulty. Stage 1 is the easiest and has many puzzles; stage 2 is harder and has many
puzzles; and so on up to the near impossible.

## Decision

- A stage is a difficulty tier, 1 to 6. Any kind of puzzle can sit in any stage.
- Every stage holds many puzzles. `docs/PUZZLES.md` is the catalogue and the assignment.
- A harder version of a puzzle is its own entry in a later stage, usually reskinned.
- There are no level numbers inside a stage. Any order within an open stage.
- A stage opens when 80% of the stage before it is cracked (ADR-0003's rule, applied to
  however many puzzles that stage has so far).
- Dealt puzzles are cracked by three wins in a row. A fixed puzzle (one river, one pair
  of jugs) is cracked by solving it once.

## Consequences

- The themes survive only as a way of talking about what a puzzle teaches; the Codex can
  still link puzzles that share a structure across stages.
- The first puzzle a new player meets is the easiest one in stage 1, the river crossing.
