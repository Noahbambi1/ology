# ADR-0002 — Puzzle logic lives in a pure, framework-free package

Date: 2026-12-14
Status: accepted

## Context

The value of this game is in the correctness of its puzzles. A puzzle with two solutions,
or none, is worse than no puzzle: it teaches the player that the method does not work.

Generators are subtle. During prototyping, the knaves generator needed a full brute-force
uniqueness check over 2^n assignments to be trustworthy, and the grid generator needed a
minimisation pass to avoid redundant clues. Neither is verifiable by looking at the UI.

## Decision

All puzzle logic lives in `packages/core`, a package with zero UI imports. It exports,
per puzzle kind: `generate`, `verify`, and `solve` (a canonical solution). The UI consumes
it and renders; it never computes.

Every kind is covered by property tests that generate many thousands of puzzles and assert
structural invariants — uniqueness of solution, solvability, and that the canonical
solution passes the verifier.

## Consequences

- Correctness is testable in CI without a browser.
- A second frontend (native, a CLI, a Discord bot) is cheap.
- Generators must be deterministic given a seed, which ADR-0003 relies on.
- Slight friction: the UI cannot take shortcuts by peeking at generator internals.
