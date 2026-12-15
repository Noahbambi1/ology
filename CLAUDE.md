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
apps/game         React client. The doodle game (src/mud): fifty-two worlds, grouped by stage.
                  Also the PWA setup and the Capacitor iOS/Android projects (ios/, android/).
                  The earlier plain client (all four cores) lives on at `#workshop`.
apps/api          the Cloudflare Worker `ology`: serves the built game and answers /api.
                  Live at https://ology.liveformstudios.com (the Liveform Studios Cloudflare account).
apps/desktop      the desktop app (Tauri 2) for Steam: one native window on the same web
                  build, no logic of its own. `npm run bundle -w @ology/desktop`.
prototypes/mud    the single-file prototype the app's Mud scene was ported from. Frozen.
docs/             design doc + ADRs
```

## Commands

```bash
npm install
npm test            # 159 property tests over the puzzle generators and the dealer
npm run dev         # apps/game at :5173 (the app imports core from dist: rebuild core
                    # with `npm run build -w @ology/core` after changing it)
npm run build
open prototypes/mud/index.html    # single file, no build

npm run deploy      # build, then publish the Worker (game + /api) to Cloudflare
npm run stats -w @ology/api      # what testers did and said (reads the live database)
npm run migrate -w @ology/api    # apply apps/api/migrations to the live database

# phone apps (from apps/game, after `npm run build` at the root)
LANG=en_US.UTF-8 npx cap sync       # copy the web build into ios/ and android/
npx cap open ios                    # Xcode; or xcodebuild -workspace ios/App/App.xcworkspace -scheme App
npx cap open android                # needs Android Studio / an SDK, not installed on this Mac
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
- **A stage is a difficulty tier and nothing else** (ADR-0008). Stage 1 is easiest, stage
  6 near impossible; each holds many puzzles of any kind. No themes per stage, no level
  numbers. `docs/PUZZLES.md` is the catalogue of every famous puzzle and its stage; keep
  it and `apps/game/src/mud/catalogue.ts` in step when building one. Noah has had to
  correct this several times: do not reintroduce themed stages.
- **Each puzzle gets its own look, in the mythology it is famous for**, and the style
  should evolve from puzzle to puzzle. Not every puzzle is about people (the two guards
  are dragons in a cave). Still chunky, bright and hand-drawn throughout.
- **Guest first** (ADR-0009). A player exists from first launch with no sign-in; the
  profile, stats and achievements live on the device (`player.ts`, `Profile.tsx`).
  Never show a sign-in button that does nothing. Accounts are Cloudflare only (one Worker + one D1 database, Apple and
  Google sign-in verified in the Worker; no Firebase, no auth service) and wait on Noah
  creating the accounts. Keep the stack simple.
- **Targets**: Google Play, the App Store and Steam (Noah, 14 Dec 2026). The Worker moved
  to Noah's own Cloudflare account (Liveform Studios) on 14 Dec 2026; `npm run deploy` uses
  the `personal` wrangler profile. Never deploy to the work account.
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
- `packages/core/src/puzzles/river.ts`, `jugs.ts` — fixed puzzles (wolf/goat/cabbage; a 3
  and a 5 make 4 within 8 moves). Solved once to crack. `RiverScene.tsx`, `JugsScene.tsx`.
- `hanoi.ts` (four discs, 20 moves), `torch.ts` (1, 2, 5, 10 in 17) — fixed, solved once.
  `coins.ts` — nine coins, two weighings; like the guards, the fake is never fixed: each
  weighing falls the way that keeps the most suspects, so one win is a proof.
  Scenes: `HanoiScene.tsx`, `CoinsScene.tsx`, `TorchScene.tsx`. In the coins scene the
  coins physically move (tap a pan to aim, tap or drag coins) and the pencil lets the
  player mark suspects and ruled-out coins; the game itself never marks anything.
- `flock.ts` (three sheep, three wolves, a raft for two), `queens.ts` (eight queens, 92
  answers, any one cracks it), `ropes.ts` (two uneven one-hour ropes, mark 45 minutes;
  the player can only light ends and wait, and no clock or burn progress is ever shown).
  Scenes: `FlockScene.tsx`, `QueensScene.tsx`, `RopesScene.tsx`.
- `coins.ts` also holds the general heavy-or-light form (`OddPuzzle`, `weighOdd`,
  `accuseOdd`): the nine coins is `COINS_NINE`, the twelve is `COINS_TWELVE`, and one
  `CoinsScene` plays both. `glasses.ts` / `GlassesScene.tsx` — the two hourglasses.
- `horses.ts` / `HorsesScene.tsx` — the twenty-five horses. Races are honest against a
  hidden order; the verdict is not: an answer wins only if the races prove it
  (`horsesJudge`), otherwise an unbeaten rival turns out faster.
- Home is the **stage selector** (small tiles: thumbnails, a bar, "4 / 6 cracked", or what
  a locked stage still needs); a tile opens that stage's own screen with big cards and its
  Codex. Leaving a puzzle returns to its stage. Entry animations never start from
  invisible, so a stalled animation clock cannot hide the screen.
- `bridges.ts` / `BridgesScene.tsx` — Königsberg. The seven cannot be walked, so the king
  builds an eighth wherever the player asks; then the walk exists only from an odd land.
  `lockers.ts` / `LockersScene.tsx` — the player watches twelve students, then chalks the
  lockers that end open; only the exact ten squares win.
- `eggs.ts` / `EggsScene.tsx` — the two eggs (100 floors, 14 drops). Each drop breaks or
  not, whichever leaves more drops needed, so halving loses. `wine.ts` / `WineScene.tsx` —
  the poisoned wine at a playable size (16 bottles, 4 mice): the poison goes to whichever
  bottles the plan cannot tell apart.
- `hatPlan.ts` / `HatPlanScene` in `HatsScene.tsx` — the hat line, with the plan told by
  the player (Noah, 15 Dec 2026). History, so it is not retried: a hidden plan was a guess
  (its mirror image is as good); a plan set by the first word was "too obvious"; a fully
  typed plan the six follow to the letter was too strict to translate ("the translator
  doesn't interpret the plan unless I say exactly the right phrase"). What stands: the
  player types only what the one at the back says ("the back prisoner calls black if he
  sees even black hats is sufficient; the user still needs to get their own hat right").
  `POST /api/plan` (prompt `PLAN_SYSTEM` in `apps/api/src/prompt.ts`) reads that one rule
  into the plan syntax (`parseSignal`: `back: EXPR`), or says none / noback / vague; it
  must never supply a rule. The other five are perfect reasoners who know the rule
  (`signalRun`: each names their hat when the back's word, the hats in front and the words
  behind settle it). `signalWords` says the rule back ("the six heard"). Then the player
  stands in the line: three lines in a row, a new place each time. For a signal that can
  fail, `signalDeal` picks a line-up the player's own word cannot rescue; for a sound one,
  only the right word frees all five. A run opens with the plan (the typed text is kept);
  a loss goes back to it. `apps/api/eval/run-plans.mjs` scores a model on `plans.json`.
  No sandbox. The full-plan functions (`parsePlan`, `planRun`, …) and `hatLine.ts` remain
  tested but the world does not use them; `Line`/`Hatter` are the shared drawing. To try
  a local Worker from the dev game: `localStorage['ology/dev/api'] = 'http://localhost:8793'`.
  (`parity.ts` is the older workshop core, where the plan is given.)
  A scene must capture `cracks` when it judges: the prop flips once the shell has counted
  the win.
- `pirates.ts` / `PiratesScene.tsx` — five pirates, a hundred coins. The crew votes by
  the perfect-reasoning rule (aye only for strictly more than they would get next round);
  only 98, 0, 1, 0, 1 wins. A failed or short split keeps its coins for the next try.
  `knight.ts` / `KnightScene.tsx` — the knight's tour on the full board, any start; dots
  show legal jumps only, every move can be taken back.
- `birthday.ts` / `BirthdayScene.tsx` — Cheryl's birthday. `birthdayDeal` deals ten fresh
  dates where each of the three statements strikes something out and one date is left;
  three right in a row. Tapping a date strikes it out (the player's pencil only).
  `wizards.ts` / `WizardsScene.tsx` — three hats in a row (three red, two blue). The
  player is one wizard and gives the answer a perfect reasoner gives: red, blue, or
  "I can't know". `wizardDeal` stands them in all three places per run and beats every
  habit in `WIZARD_HABITS`. Sandbox: the line from the side, with everyone's answer.
- `house.ts` / `HouseScene.tsx` — the house in one stroke (stage 1): eight lines, drawn
  by dragging or tapping corners; only the two bottom corners work as a start.
  `zebra.ts` / `ZebraScene.tsx` — the zebra puzzle at four houses, three kinds. A fresh
  street each time with one answer; clues are pictures (+ same house, ⇄ next door,
  ▸ directly left of, a number), explained in the posing. A wrong street shows the clues
  it breaks. `sumProduct.ts` / `SumScene.tsx` — sum and product (4 and 13); the scratch
  pad lists every way to make a number as a sum and as a product, and a wrong pair is
  told which of the four lines it breaks. `boxes.ts` / `BoxesScene.tsx` — the prisoners
  and the boxes at ten boxes, five looks, three nights in a row. Every valid plan counts
  (Noah, 15 Dec 2026: "build for all valid plans"): no pairing of numbers with boxes is
  assumed. The box the player opens for a number, the first time it comes up, becomes
  their plan for that number (`BoxRoom.plan`), and they are held to it for the rest of
  the run (`boxesNextNight` carries it on and prefers a number already pinned; slips
  prefer pinned numbers too). Each box shows whatever hides their number longest, so only
  a consistent plan wins; a box off the plan holds a loop of one. `boxesRoom` gives a fair
  room and pairing for the reveal.
- **Fifty-two, then polish (Noah, 14 Dec 2026):** the target was 100 puzzles, then cut
  to 52 the same day, with something in every hard stage. That is reached. It is a pause,
  not a cap ("the list can grow until the world runs out of logic puzzles"): harden and
  perfect these 52 first, and add more only when Noah says. Next is the refinement pass, making each UI smooth. The last
  twenty-four were built lean, in two batches (`batchB.ts`, `worldsB.tsx`
  follow the same pattern as A; in B the code and the spinning table have no fixed answer:
  each reply is the worst one still consistent): `packages/core/src/puzzles/batchA.ts` (twelve small cores),
  `apps/game/src/mud/BatchA.tsx` (their scenes) and `worldsA.tsx` (their worlds and
  Codex text). Card faces for these are a `Glyph` (a letter, number or emoji) until the
  polish pass draws them. Opponents (the crow, the fox) play perfectly, so a win is proof.
- **Hardening pass (from 14 Dec 2026):** stage by stage, look at every puzzle at phone and
  desktop size, then rebuild what is bare. Stage 1 is done: the three lean ones (frogs and
  toads, four cards, last stone) moved out of `BatchA.tsx` into `Warmups.tsx` with their
  own scenes (a pond with hopping, a card table with real flips, a drawn crow on a wall)
  and drawn card faces. Stage 2 is done too: Portia's caskets, nim, the three jugs, the
  magic square and the four knights moved into `Tricky.tsx` (Belmont with chests that
  open, the fox's matches on a table, jugs on a bar that tip and fill, a turtle's shell,
  a framed board with knights that land). A new scene's static children sit under the
  paper grid overlay unless lifted (`position: relative; z-index: 2`). Stage 3 is done:
  lights out, the census taker, send more money, Josephus, the Icosian game and the peg
  boards moved into `Parlour.tsx` (a lantern garden, a doorstep with a clipboard, an
  airmail telegram, a ring of soldiers with a spear that counts, Hamilton's wooden board
  with a cord, wooden peg boards; `PegScene` there also plays stage 5's English board).
  `BatchA.tsx` now holds only the shared bits (`Cap`, `useLater`, `Glyph`). Stage 4 is
  done: chomp, Langford's pairs, five queens and the coconuts moved into `Knotty.tsx` (a
  chocolate bar on foil with a drawn mouse, blocks on a shelf with an arc joining each
  pair, a framed board with drawn crowns, a beach at night with sailors, monkey and pile).
  Stages 5 and 6 are done: Reve's puzzle, the code, the cornered queen, the wizards on
  the bus and the spinning table moved into `Summit.tsx` (cheeses on dairy stools, a
  padlocked door with gems, the owl's framed board with a queen that slides, a drawn bus
  whose plate shows the typed number, a table in a dark room with tumblers and a bell).
  `BatchB.tsx` is gone and every card face is drawn (the zebra card too: `ZebraHead` in `art.tsx`). Short class names such as `.sun`
  and `.open` are already taken globally: prefix a new scene's classes.
- **Start again is in the top bar of every puzzle** (Noah, 14 Dec 2026): the round arrow
  beside the sound button calls the shell's `again` (a fresh deal, the scene remounted). A
  new scene gets it for free. Opponents (crow, fox, owl, mouse) take a winning move when
  one exists and otherwise vary their move at random, so no fixed script beats them.
- **Progress is backed up (15 Dec 2026).** `packages/core/src/save.ts` is the save as it
  travels (`cleanSave`, `mergeSaves`: puzzle ids and counts, never the name). The Worker
  keeps one row per player in `saves` (migration `0003_saves.sql`; `POST /api/save` merges,
  `POST /api/restore` returns the save for a typed code or for the `ology_player` cookie it
  sets, which outlives cleared browser storage on the web). `cloud.ts` and the block above
  `toggleSound` in `Game.tsx` sync on launch and a few seconds after each crack. The
  profile shows the eight-character save code and takes one from another device (the
  device then adopts that player id). It follows the profile's sharing switch: off means
  nothing is sent. "Start over" replaces the backup. Still guest first: sign-in is optional.
- **Email sign-in (15 Dec 2026, on).** Profile: type an address, get a
  six-digit code by email, type it; the device takes that address's player id and save.
  Worker: `POST /api/login/start`, `/api/login/finish`, `/api/forget` (delete backup and
  address); tables `accounts` and `logins` (migration `0004_accounts.sql`). The address is
  never stored, only an HMAC of it under the `EMAIL_PEPPER` secret. Codes go out through
  the Cloudflare Email Service binding `EMAIL` (`send_email` in `wrangler.jsonc`), from
  signin@liveformstudios.com (sending enabled on the domain 15 Dec 2026). `EMAIL_ON` = "0"
  switches it off: the profile hides the form while `/api/health` says `email: false`.
  Locally (`DEV=1`) no email is sent and
  `/api/login/start` returns the code.
- **A stage never locks again.** `Progress.top` records the highest stage ever open, and
  a stage the player has already played in stays open; adding puzzles to a lower stage
  must not shut a tester out.
- **Emoji are used as glyphs** in the zebra puzzle (pets, drinks); everything else is drawn.
- **Testers (14 Dec 2026).** `telemetry.ts` sends anonymous play events (launch, open,
  win, loss, crack, leave, sandbox: the device's random id, build and host, never a name
  or typed text) to `POST /api/events`, and `Feedback.tsx` sends notes to
  `POST /api/feedback`; both land in the D1 database `ology` (`apps/api/migrations`).
  Sharing can be turned off in the profile. Feedback opens from the speech bubble on home
  and stage screens, the round pill after any result, the posing sheet, and the profile's
  test-build note. Local development reports as host `dev`, which the stats leave out.
  No sign-in, greeting page or tutorial. For outside testers (Noah, 14 Dec 2026) the very
  first posing sheet carries one welcome note (test build, no hints, where to send notes),
  and the win that first cracks a puzzle shows its "why it works" in a sheet before the
  stage screen. The Codex is no longer a list under the cards (Noah: "it should appear in
  the top corner of the level"): each cracked card carries a "why" button in its top
  corner that opens the same sheet (`whyOf` in `Game.tsx`); the mud and island sheets add
  the "same puzzle" line once both are cracked.
  The Liveform Studios HQ (`~/Development/studios`, hq.liveformstudios.com, behind Access)
  reads this database live (SELECT only). It takes puzzle names and stages from `hq_catalog`
  and daily numbers from the view `hq_daily` (migration `0002_hq_feed.sql`; contract in
  `studios/docs/hq-feed.md`). `apps/api/catalog.mjs` fills `hq_catalog` from `WORLDS` in
  `Game.tsx` itself and runs at the end of `npm run deploy`, so a new puzzle reaches the HQ
  with no hand-off. Do not change the `events` or `feedback` tables: the HQ reads them too.
- **CSS names are global** (one `mud.css`): scope a new scene's classes under its
  `.skin-…`, and give keyframes a new name. An unscoped `.board` once broke the mud sign,
  and reused keyframe names (`mud-hop`, `mud-turn`, `mud-bob`) silently replaced others.
- `tools.tsx` — what every scene shares: `useUndo` (every step-by-step puzzle can take a
  move back, also after a loss), `EndDeck`, and `Burst` (confetti, the CRACKED stamp, the
  loss flash; thrown by the shell in `Game.tsx`, so a new scene gets it for free).
- The three crossings (river, wolves and sheep, night bridge) are drawn upright: far bank
  up the screen, near bank at the bottom. A phone is too narrow for a side-on river.
- **Tools, not hints** (Noah, 14 Dec 2026): give the player tools to work it out (undo,
  pencil marks, the race card, the queens' reach), never the reasoning. And every puzzle
  should feel alive: things move when touched, wins and losses land.
- `player.ts` / `Profile.tsx` — the guest player. `src/update.ts` — the PWA updater; it
  reloads into a new version only when `document.body.dataset.at` is not `play`.
- iOS needs deployment target 15 and the UIScene lifecycle (`SceneDelegate` in
  `AppDelegate.swift`); without it the app exits at launch on iOS 27.
- `packages/core/src/puzzles/ask.ts` — the cave's question is typed freely (Noah: a
  builder or menu "will still give the answer away"; do not bring one back). A typed
  sentence becomes an `Asked` in a tiny formal syntax (`parseFormal`): by the core's own
  strict English reader (`readQuestion`) when it can, else by a Workers AI model behind
  `POST /api/ask` (`apps/api`, prompt in `src/prompt.ts`). The model only translates. The
  reply (`askHear`) and the verdict (`askChooseDoor`) are decided by the core on the
  device, adversarially, so a mistranslation can never hand out a win. `apps/api/eval`
  scores a model on real phrasings; llama-3.3-70b-fast got 38 of 40 and answers in ~1s.
- `packages/core/src/puzzles/guards.ts` — the two guards. Nothing is dealt: the world is
  only narrowed by what the player's one question pins down, and if a losing world is
  still possible when they pick a door, that is the world (`chooseDoor`). So luck never
  helps. `settlesDoor` says which of the 24 questions work (8 do).
- `packages/core/src/puzzles/knavesPlay.ts` — `dealKnaves` (one answer only, never all
  one kind, never the previous answer, and never an answer any listed surface habit in
  `KNAVES_HABITS` would give), `judgeKnaves`, `couldSay` (the sandbox).
- `apps/game/src/mud/` (folder name is historical; it holds the whole doodle game):
  - `Game.tsx` — shell: home cards, the posing sheet, the run of three, cracking,
    unlocking, the Codex, saved progress (`ology/v2/progress`). A world is a `World`
    object (deal, pose, Play, Sandbox, why); the shell knows nothing about its puzzle.
    Each world has a `stage`; a stage opens at 80% of the one before. Stage 1: river,
    well, tower, house in one stroke, frogs and toads, four cards, seven bridges, cave. Stage 2: last stone (moved up from stage 1 on 15 Dec 2026 after a tester found the crow too hard), Portia's caskets, nim, three jugs, magic square, four knights, castle, nine coins, night bridge, two hourglasses, wolves and sheep, three hats in a row, mud. Stage 3: island, burning ropes, eight queens, hundred lockers, twenty-five horses, twelve coins, Cheryl's birthday, Josephus, census taker, send more money, lights out, zebra puzzle, Icosian game, peg triangle. Stage 4: poisoned wine, two eggs, hat line, pirates and the gold, sum and product, five queens, Langford's pairs, monkey and coconuts, chomp. Stage 5: knight's tour, prisoners and the boxes, Reve's puzzle, cornered queen, peg solitaire, the code. Stage 6: the wizards on the bus, the spinning table. A new player lands on the river.
  - `GuardsScene.tsx` / `GuardsSandbox.tsx` — the cave: tap a dragon, type one question,
    hear yes or no (or see it point), walk through a door. One win cracks it. A question
    the dragon cannot answer gets a growl and is not used up. The sandbox is the cave
    with the lights on: swap liar and gold, ask anything. `understand.ts` is the client
    side of the translation; `AskBox.tsx` the shared input and wording.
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

**Next:** the refinement pass over the fifty-two, one puzzle at a time, each with its own look. See `docs/ROADMAP.md`.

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
