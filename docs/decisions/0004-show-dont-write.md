# ADR-0004 — Pictographic puzzle grammar over written premises

Date: 2026-12-14
Status: accepted

## Context

The first prototype presented puzzles as prose: a title, a paragraph of flavour, and
statements written as English sentences. It worked, and it read as a quiz rather than a
game. The reference points for feel — Doodle Jump, The Incredible Machine — contain
almost no words and are understood by watching them move.

Prose premises also carry real costs: they gate the game behind reading ability and
fluent English, they are slow to parse on a phone, and every new skin multiplies the
localisation surface.

## Decision

Puzzle premises are communicated visually.

- Statements render as symbol strings inside speech bubbles, e.g. a portrait, a `≠`, and
  the speaker's own portrait, rather than "Boris and I are not the same kind".
- Rules are taught by one animated demonstration cycle rather than an instructions panel.
- Text is reserved for: the puzzle's real name (worth knowing, it is a named problem),
  and the post-solve explanation, which is the teaching payload and is allowed to use words.

## Consequences

- Each core needs a designed visual grammar, consistent across its skins so a returning
  player reads it instantly while the story is new.
- Some puzzles will resist pictographic treatment. When a premise genuinely needs a
  sentence, use one rather than inventing an obscure icon; note it as a grammar gap.
- Accessibility: every pictogram needs a text alternative for screen readers. Visual-only
  is a rendering choice, not an information choice.
