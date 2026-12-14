# ADR-0006 — The Mud prototype sets the bar for presentation and teaching

Date: 2026-12-14
Status: accepted; rule 1 ("start at n = 1") and the ghost-world bubbles are superseded by
[ADR-0007](0007-posed-cold.md)

## Context

The first client was correct and plain: cards, prose premises, a Submit button. Played
cold, it failed in two ways at once. It did not teach — a player landing on "The
diagnostic array" with three symbol cards and two buttons has no idea what is being
asked of them. And it did not feel like a game; it felt like a form with a theme.

Both failures trace to the same root: the game started at the hard case and explained
it in words.

## What the prototype changed

`prototypes/mud/` rebuilds one puzzle — the muddy children — and establishes four rules
the rest of the game should follow.

**1. Start at n = 1 and add exactly one idea per level.**
Level 1 is one child, alone, plus the announcement. There is nothing to deduce, so the
player learns what an announcement *does* by watching it eliminate one of two candidate
worlds. Level 2 teaches that an immediate move means that mover saw nothing. Level 3 is
the first time silence itself carries the information. Every later level is those three
ideas with more participants. Each level is the proof of the next one.

**2. There is one rule underneath, and the game never states it.**
*Hold still once for every muddy face you can see, then step forward.* This holds for
every configuration — the number of participants is irrelevant, only the visible marks
matter. The two ghost worlds floating above the player exist to make that discoverable
rather than readable.

**3. The smallest possible action vocabulary.**
Two buttons: hold still, step forward. A clean player never declares anything; the level
resolves around them, which is also what happens in the real puzzle. Timing *is* the
answer, so stepping early reads as a guess and the game says so.

**4. The asymmetry lives in the art, not in a sentence.**
The player is drawn from behind. Everyone else faces them. You see every forehead but
your own, and nobody had to write that down. On success you turn around.

## Decision

Every puzzle core is rebuilt to this standard before any new core is added. A core is
not done when it is correct; it is done when a player who has never heard of the problem
can learn it without being told.

Breadth is explicitly deprioritised until the first core clears this bar.

## Consequences

- `apps/game` is a reference implementation of the *logic*, not of the presentation, and
  will be rebuilt against this standard.
- Every core needs an authored teaching ladder — a hand-built sequence of trivial-to-hard
  cases — not just a difficulty parameter. This is content design work, not engineering.
- Levels at the bottom of a ladder may have no real decision in them. That is correct;
  they are the proof the player needs for the level above.
- Verify the ladder's underlying rule holds across every authored level before building
  the presentation. For the muddy children this was checked for all twelve levels first.
