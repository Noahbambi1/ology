# ADR-0007 — The puzzle is posed cold; the player does the thinking

Date: 2026-12-14
Status: accepted. Supersedes rule 1 of ADR-0006 and amends ADR-0004.

## Context

ADR-0006 rebuilt the muddy children as a twelve-level ladder that started with one child
and added one idea per level, with two thought bubbles showing the two possible selves,
labelled with the round each would act on, and captions such as "if you were clean,
they'd have gone".

Played, it was smooth and it taught — and that was the problem. The ladder *is* the
proof by induction, performed for the player one step at a time. The bubbles printed the
answer ("I go on 3"). The captions narrated every inference. A player could finish all
twelve levels by following along and never once have to sit and think. The game was
solving the puzzle and letting the player watch.

The thesis of the whole project is that the player must do the reasoning. A walkthrough
with buttons does not meet it, however well staged.

## Decision

**1. Pose the puzzle the way it is posed to a person.**
The player's first sight of a puzzle is the real problem, at a real size, stated in a
few plain sentences — the same telling a person would get across a table. Then the game
goes quiet. For the muddy children that is three kids. Scaling up happens in a later,
harder stage and normally in a different skin, not by growing this one level by level.

**2. Give consequences, never reasons.**
While the player is playing there are no hints, no possibility bubbles, no round
numbers to count for them and no captions that explain. The only feedback is what truly
happens: who moves when the question is asked, and at the end the player's own face.
A wrong answer says what was true ("you're clean"; "muddy — but you couldn't know that
yet"), never why.

**3. Make guessing useless.**
Every attempt is a fresh deal, and a puzzle is cracked only by winning three deals in a
row. The core guarantees a completed run contains two earned steps of different lengths
(`dealForStreak`), which is tested to defeat every fixed habit: always stay, always step
first, step on the Nth ask.

**4. Offer a place to think, not a hint.**
The first meeting with a core has a sandbox: set up any line-up, watch from outside, ask
the question as often as you like. It answers with what perfect thinkers do and never
with why. Trying a smaller case is still the way into this puzzle — but it has to be the
player's own idea. A rematch in a second skin has no sandbox.

**5. The explanation comes last.**
Only after a puzzle is cracked does the Codex put the reasoning into words.

## What survives from ADR-0006

- The smallest possible action vocabulary: two verbs, and timing is the answer.
- The asymmetry lives in the art: you are drawn from behind and turn round at the end.
- One rule underneath, never stated during play.
- A core is done when a player who has never heard of the problem can crack it without
  being told — now with the emphasis on *crack*, not *be led through*.
- Every outcome is decided in the core and verified there before presentation is built.

## Amendment to ADR-0004 (show, don't write)

Words are allowed in exactly three places: the posing, the one-line result, and the
Codex. Everything between the posing and the result is still shown, not written.

## Consequences

- The authored ladders (`MUD_LADDER`, `ISLE_LADDER`) are deleted, along with the thought
  bubbles and all explanatory captions.
- "Authored teaching ladder" is no longer the unit of content for a core. The unit is: a
  posing, a dealer that cannot be beaten by habit, honest consequences, and (first
  meeting only) a sandbox.
- Some players will be stuck for a long time. That is the game working. The sandbox is
  the release valve; there is deliberately no hint button.
- Difficulty across the game comes from new skins at larger sizes and from the variants
  already in the `induction` core (no announcement, private announcement, "at least
  two"), not from a gentler on-ramp.
