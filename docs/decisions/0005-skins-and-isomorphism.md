# ADR-0005 — Skins are separate from cores, and the isomorphism is a reward

Date: 2026-12-14
Status: accepted

## Context

The muddy children, the blue-eyed islanders and a prison roll call are the same problem.
So are many pairs in the literature. A player who learns "the one about round counting"
has learned a surface feature, not the structure.

How these ideas are actually taught is by re-encountering them in a new guise and being
made to re-derive them.

## Decision

A **core** owns the logic. A **skin** supplies nouns, art and story and contains no logic.
Skins rotate between attempts so the player meets the same structure under a different
surface.

The Codex records which skins of which cores have been solved. On the second distinct skin
of a core, the entry **merges** and names the shared structure for the first time.

## Consequences

- Adding a skin is content work, not engineering work, and cannot introduce a logic bug.
- The isomorphism reveal is earned: it only fires after the player has solved the structure
  twice without being told the two were related.
- Codex entries must be titled by the *structure*, not by whichever skin was solved first,
  or the merge is spoiled in advance.
- Skins must be genuinely different in surface. Two skins that differ only in character
  names do not exercise re-derivation and are not worth building.
