# Roadmap

Ordered roughly by what unblocks what. Nothing here has a date.

## Done

- Pure core package with four logic cores, property-tested in CI.
- Deterministic level seeding; stages of ten levels with an 80% unlock gate.
- React client: stage select, level grid, four playable puzzle views, local progress.
- Codex merge reveal when a second skin of a core is solved.
- Pictographic claim grammar for `knaves`.
- Game design document and five architecture decision records.
- The muddy children rebuilt as a doodle scene in `apps/game/src/mud`, judged by the core
  (`play.ts`, exhaustively tested). The app boots into it; the plain client moved to
  `#workshop`. (First built as a twelve-level ladder; replaced by ADR-0007.)

- A second skin of the common-knowledge core, the blue-eyed islanders, a home screen with
  one card per world, and the Codex reveal once both are cracked.

- **Posed cold (ADR-0007).** The ladders, hint bubbles and explaining captions are gone.
  Each puzzle is stated in words once, then played on fresh deals with consequences only;
  three in a row cracks it. Mud is three kids with a sandbox; the island deals four to six.

- **Knights and knaves rebuilt (ADR-0007).** "The castle": three at the gate, one statement
  each, label all three, lock it in. A dealer no surface habit beats (`knavesPlay.ts`), a
  two-person sandbox, its own Codex entry. The shell now takes any world.

- **The two guards (stage 1, level 1).** "The cave": two dragons, two doors, one question.
  The core never fixes the world in advance, so only a question that settles the door
  wins (`guards.ts`). Knights and knaves is now level 2 and opens after it. Home cards
  show stage and level.

- **Stages are difficulty (ADR-0008).** Home screen grouped into six stages; a stage opens
  at 80% of the one before. Full catalogue in `PUZZLES.md`. Two more stage 1 puzzles
  built: the river (wolf, goat, cabbage) and the well (water jugs).

- **Three more:** the tower of Hanoi and the nine coins (stage 1), the bridge and the
  torch (stage 2). Nine of the catalogue's 39 are built.

- **Three more:** wolves and sheep (stage 2), the burning ropes and the eight queens
  (stage 3). Twelve built.

- **The cave, asked freely.** The question builder is gone: the player types one question
  in their own words (`ask.ts`, the Worker's `/api/ask`). Then the twelve coins (stage 3)
  and the two hourglasses (stage 2). Fourteen built. A desktop shell (`apps/desktop`,
  Tauri 2) for Steam.

- **Ready for first testers:** own Cloudflare account and address, a feedback button,
  anonymous play stats (`npm run stats -w @ology/api`), a test-build note in the profile.

- **Fifty-two built; puzzle-building stops here** (14 Dec 2026, down from a goal of 100).
  Batch B: Icosian game, peg triangle (3); five queens, Langford's pairs, coconuts, chomp
  (4); Reve's puzzle, cornered queen, peg solitaire, the code (5); the wizards on the bus,
  the spinning table (6). Next: the polish pass, puzzle by puzzle.

- **Goal: 100 puzzles, then polish** (14 Dec 2026). Batch A adds twelve lean ones: frogs
  and toads, four cards, last stone, caskets, nim, three jugs, magic square, four knights,
  Josephus, census taker, send more money, lights out. Forty built.

- The house in one stroke (1), the zebra puzzle (3), sum and product (4), the prisoners
  and the boxes (5). Twenty-eight built.

- Cheryl's birthday (stage 3) and three hats in a row (stage 2). Twenty-four built.

- **Stage 5 opens** with the knight's tour; the pirates and the gold joins stage 4.
  Twenty-two built.

- **Stage 4 opens:** the poisoned wine, the two eggs, the hat line.

- **Seven bridges (stage 1) and the hundred lockers (stage 3).** Idle movement for every
  character. Seventeen built.

- **Feel and tools.** Shared win/lose effects and screen transitions, undo on every
  step-by-step puzzle, the crossings redrawn upright for phones, the queens' reach, and
  the twenty-five horses (stage 3) with a race card and pencil. Fifteen built.

- **A game you can install (ADR-0009).** Guest player with a profile, stats, ten
  achievements and settings; vibration; app icon and splash; offline play and
  self-updating as a PWA; Capacitor projects for iOS (runs in the simulator) and Android
  (generated, not yet built: this Mac has no Android SDK). Accounts, cloud save and the
  stores wait on the decisions listed in ADR-0009.

## Next — make it feel like a game

Each remaining core gets the same treatment, one at a time (ADR-0007): a posing, a dealer
no habit can beat (proved in the core first), consequences only, a sandbox. Order: `knaves`, `grid`, `parity`.

The current client is correct and plain. It is not yet the thing described in the design
document, and the gap is mostly motion and presentation rather than logic.

- [ ] **Flowing navigation.** No hard screen swaps. Stage → level → puzzle should be one
      continuous camera move. This is the single biggest difference between what we have
      and what the design calls for.
- [ ] **Pictographic grammar for the remaining cores.** `grid` clues are still sentences;
      relational clues ("whoever has X also has Y") need a designed symbol. If a premise
      genuinely resists symbols, use a sentence and log it as a grammar gap rather than
      inventing an obscure icon.
- [ ] **Demonstration cycle instead of instructions.** Each core introduces itself by
      playing one round of itself, not by explaining.
- [ ] **A real Codex screen.** (A first Codex card now appears on the home screen after
      both common-knowledge worlds are cracked; it is not yet a screen of its own.) Entries, merge state, and the structures named. Currently
      the merge is a one-off card on the result screen and is not revisitable.
- [x] **Sound.** Sparse and diegetic, synthesised in code. Done for the muddy children;
      each rebuilt core adds its own to the same module.

## Then — content depth

- [ ] More skins per core. Two per core is the minimum for the merge to fire; four or
      five makes the rotation genuinely unpredictable.
- [ ] **Stage 5 — the illegal move.** New verbs: construction and experiment rather than
      declare-and-check. River crossings, Diffie–Hellman (paint-mixing over an open
      channel), the lockstitch, the bridges of Königsberg, poisoned bottles.
- [ ] **Stage 6 — the edge.** Cannot be scored on correctness. Becomes arguments: take a
      position, survive the strongest objection. The unexpected hanging goes first,
      because it attacks the induction learned in stage 3.
- [ ] **Construction levels.** "Build a configuration where silence lasts exactly five
      rounds." Setting a puzzle is strictly harder than solving one and cannot be faked.
- [ ] More adversarial variants for `induction`: a participant who acts late and poisons
      the chain, which the player should detect rather than follow.

## Then — shipping

- [ ] Capacitor shell for iOS and Android. Deliberately deferred until there is something
      worth putting in a store. See [ADR-0001](decisions/0001-stack.md).
- [ ] PWA manifest, offline support, installability.
- [ ] End-to-end tests driving real play, using `core.solve()` to produce correct input.
- [ ] Accessibility pass. Every pictogram already carries a label; needs a real screen
      reader run and a keyboard-only run.
- [ ] Analytics on where players fail, to find puzzles that are unfair rather than hard.

## Open questions

- **Scoring.** Points with a streak multiplier existed in the prototype and were dropped
  from the client. It is not clear they earn their place. Medals — *Clean* for first
  attempt, *Blind* for no scaffold, *Called it* for a correct prediction — may motivate
  better without implying a leaderboard the game does not want.
- **The metagame as a puzzle.** Parked but not abandoned. The structure containing the
  levels should eventually be something the player has to work out rather than navigate.
  Candidate spines explored: a continuous descent where depth is difficulty and the world
  stops obeying its own rules at the bottom; a workbench; a constellation that draws its
  own lines as cores merge. Revisit once the library is deep enough to carry a game on
  its own. See [ADR-0003](decisions/0003-metagame-stages-and-levels.md).
- **Name.** "Ology" is a working title. The podcast *Ologies* will share search results.
- **Licence.** Not chosen.
