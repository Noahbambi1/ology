# ADR-0003 — Stages of ten levels, 80% to advance, deterministic seeds

Date: 2026-12-14
Status: accepted (v1 — deliberately provisional)

## Context

An elaborate metagame was explored early: a continuous spatial spine (a descent where
depth is difficulty and the world stops obeying its own rules at the bottom; alternatives
were a workbench and a constellation). All of them are more interesting than a grid of
levels, and all of them are a large amount of work to build before a single puzzle is
proven fun.

## Decision

Ship the plain structure first.

- Stages, each of 10 levels.
- A level is one puzzle; levels within a stage may draw on different cores, and may
  deliberately repeat a core, since noticing the repeat is part of the skill.
- Any level in an unlocked stage can be attempted in any order.
- 8 of 10 solved unlocks the next stage.
- Difficulty rises across stages.

Levels are addressed by a deterministic seed derived from `(stage, index)`. The same level
is the same puzzle on every device, every replay, forever.

## Consequences

- "Try any puzzle in the stage" is coherent, because the ten puzzles are fixed objects
  rather than rolls of a die.
- Bug reports are reproducible from a level number alone.
- Content can be tuned per level without a content pipeline, by changing the seed.
- Progress state is small: a set of solved `(stage, index)` pairs.

## Parked

The metagame itself should eventually be a puzzle — the structure containing the levels
should be something the player has to work out, not just navigate. Revisit once the puzzle
library is deep enough to carry a game on its own.
