# Ology — game design

> Working title. Named for the suffix: the study of a thing. Each puzzle here is a small proven
> result used to build larger ones.

## What this is

A puzzle game that teaches the major patterns of logical reasoning by making the player
*use* them, not read about them. Every puzzle is a real, named problem from the
literature of logic, mathematics or computer science. The player is never told the
method; they are put in a position where the method is the only way out.

It is a game first and a teaching tool second, on the theory that the second only works
if the first is true.

## The thesis

Most puzzle games test whether you can find an answer. This one tests whether you
understand *why* the answer is the answer. Those are different, and the difference is
the entire design problem.

Guessing must be made expensive, and understanding must be made the cheaper path.

## Core principles

**1. Show, don't write.**
A puzzle's premise is communicated visually. A speech bubble contains a portrait, a
symbol and another portrait, not a sentence. Rules are learned by watching one
demonstration cycle, not by reading instructions. The target is a game that needs no
localisation because it has almost no words.

**2. The player must prove understanding, not produce an answer.**
Mechanisms for this, applied per puzzle as appropriate:
- *Mastery gates* — a stage unlocks only after 80% of its levels are solved, so a lucky
  guess cannot carry you.
- *Commitment* — on some puzzles the player must declare a prediction before the puzzle
  runs. Getting the prediction wrong voids the attempt even if the final answer is right.
- *Timing as an answer* — in the common-knowledge family, the player's move is *when*
  they act. Acting early is a guess; acting late is a failure to act on information held.
- *Construction* — late levels hand the player the setter's seat. Building a puzzle with
  a required property is strictly harder than solving one, and cannot be faked.

**3. The same logic wears different clothes.**
Each logic *core* has several *skins* — different nouns, art and story over identical
structure. The muddy children, the blue-eyed islanders and a prison roll call are one
puzzle. Skins rotate so the player cannot pattern-match on surface features and must
re-derive the structure. This mirrors how these ideas are actually taught.

**4. The isomorphism is earned, never announced.**
When the player has solved two skins of the same core, the Codex merges the entries and
names the shared structure. The reveal lands because they did the work twice without
knowing the two were related.

**5. Difficulty comes from structure, not fiddliness.**
Harder means more participants, more rounds of iteration, removed scaffolding, or an
adversarial variant that breaks a memorised procedure. It never means a timer, smaller
hit targets, or more arithmetic.

## Metagame (v1)

Deliberately plain. The elaborate version comes later.

- **Stages**, each containing **10 levels**.
- Each level is a distinct puzzle. Within a stage, puzzles may draw on different logic
  cores; sometimes two levels share a core deliberately, because recognising that is
  part of the skill.
- Levels within an unlocked stage can be attempted in any order.
- Completing **80% of a stage (8 of 10)** unlocks the next.
- Difficulty rises across stages.

Levels are **stable entities**, not random rolls: level *n* of stage *s* is derived from
a deterministic seed, so it is the same puzzle on every device and every replay. This is
what makes "try any puzzle in the stage" a coherent promise, and it makes bug reports
reproducible.

> **Design note, parked:** the metagame itself should eventually be a puzzle — the
> structure that contains the levels should be a thing the player has to figure out.
> Candidate spines explored: a continuous descent where depth is difficulty and the world
> visibly stops obeying its own rules at the bottom; a workbench; a constellation that
> draws its own lines as cores merge. Not committed. See
> [ADR-0003](decisions/0003-metagame-stages-and-levels.md).

## The arc

> **Superseded by [ADR-0008](decisions/0008-stages-are-difficulty.md):** a stage is a
> difficulty tier only. See [PUZZLES.md](PUZZLES.md) for which puzzle is in which stage.
> The table below is kept as a map of what kinds of reasoning exist, not as the stages.

Six stages are designed. Stages 1–4 teach machinery that works. Stages 5–6 are where it
bends, then breaks.

| Stage | Teaches | Example problems |
|---|---|---|
| 1 · Deduction | Statements constrain possible worlds | Knights and knaves, the two guards |
| 2 · Elimination | Iterated ruling-out until one case survives | Constraint grids, Einstein-style puzzles |
| 3 · Common knowledge | Silence and inaction carry information | Muddy children, blue-eyed islanders, cheating spouses |
| 4 · Strategy | Commit to a protocol before information arrives | Parity hats, 100 prisoners and the boxes, pirate division |
| 5 · The illegal move | The blocking constraint is one you invented | River crossings, Diffie–Hellman, the lockstitch, Königsberg |
| 6 · The edge | No answer, or several, or the question is malformed | Unexpected hanging, Newcomb, Sleeping Beauty, halting, Banach–Tarski, Bell |

**Stage 5** is unified by a single move: the solution requires doing something that looks
like going backwards or breaking the rules. You must carry the goat *back*. Two people
establish a shared secret while the eavesdropper hears everything. Howe put the eye at
the *point* of the needle and stopped imitating the human hand.

**Stage 6** cannot be scored on correctness, because correctness is not available. These
become *arguments*: the player takes a position and then defends it against the strongest
objection. Surviving the objection is the win condition. The unexpected hanging belongs
first, because it attacks the exact induction the player spent stage 3 mastering.

## Logic cores (implemented)

Each core is a pure module: generator, verifier, canonical solver. No UI imports.

### `induction` — common knowledge
*n* participants, *k* of them marked, each sees all marks but their own. An announcer
states publicly that at least *j* are marked. In each round every participant either
passes or declares. The *k* marked participants declare on round *k − j + 1*; nobody
declares before.

The player sees *m* marks and therefore cannot distinguish two worlds: *k = m* (they are
unmarked) or *k = m + 1* (they are marked). They must pass through round *m − j + 1* and
declare on round *m − j + 2*. Passing is a move that asserts "I still cannot tell", so
passing too long fails exactly as declaring too early does.

Variants that break a memorised procedure:
- **No announcement.** Correct play is to pass forever. Everyone already knows someone is
  marked, but it is not *common* knowledge, so the induction has no base case.
- **Private announcement.** Each participant is told individually. Everyone knows. It is
  still not common knowledge. Still silence forever.
- **"At least two."** The base case shifts and every round number moves with it.
- **A participant who acts late.** The chain is poisoned; the player should detect the
  inconsistency rather than follow it.

Skins: muddy children · blue-eyed islanders · prison roll call · relay array

### `knaves` — deduction
Each character is a truth-teller or a liar and makes a statement about the others. The
generator brute-forces all 2ⁿ assignments and rejects any puzzle without exactly one
consistent solution.

Skins: knights and knaves · the three doors · diagnostic modules

### `grid` — elimination
Subjects, categories and values in bijection, with clues. The generator produces a
candidate clue set, verifies uniqueness over all arrangements, then *minimises* it by
removing every clue that is not load-bearing. The result is a tight set with no redundancy.

Skins: the dinner party · the expedition · the server farm

### `parity` — strategy
Participants in a line, each seeing only those ahead. The one at the back announces the
parity of what they can see and is sacrificed to it; everyone ahead then deduces their own
state exactly. The protocol must be understood before any information arrives, which is
what makes it a strategy puzzle rather than a deduction puzzle.

Skins: the line · the airlock queue · the tape readers

## Visual direction

Minimal text. Strong pictographic grammar. Each core gets its own visual language, and
the language is consistent enough across skins that a returning player reads it instantly
while the surface story is new.

- Figures are silhouettes with one meaningful feature (the mark, the hat, the badge).
- Statements render as symbol strings inside speech bubbles: `[portrait] [≠] [self]`.
- State changes are animated, never cut. A round advancing, a possibility dying, a clue
  eliminating a row — these are transitions the eye can follow.
- Progress is diegetic wherever possible. Avoid HUD chrome that a real game wouldn't have.
- Honour `prefers-reduced-motion` throughout; every animation has a static resting state.

## Non-goals

- No timers, no lives, no energy mechanic, no ads.
- No procedurally meaningless content. Every puzzle traces to a real named problem.
- No hint that gives the answer. Hints reveal *structure* — they point at the method.
- No account required to play.

## Open questions

- Scoring: points with a streak multiplier are implemented, but it is not yet clear they
  earn their place. Medals for *Clean*, *Blind* and *Called it* may be the better
  motivator.
- Whether stage 6 arguments can be adjudicated offline, or need authored objection trees.
- How far the pictographic grammar scales before some puzzles genuinely need a sentence.
