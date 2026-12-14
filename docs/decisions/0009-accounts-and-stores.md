# ADR-0009 — Guest first; one account system across iOS, Android and web

Date: 2026-12-14
Status: the guest half is built. The account half is proposed and waits on Noah (see
"Needs Noah" at the end).

## Context

Ology is to ship as an iOS app, an Android app and a web app, phone first, and behave the
way store games do: you open it and play, your progress follows you, there are
achievements, and updates arrive on their own.

## Decision

**Guest first.** A player exists from the first launch with no sign-in: a random id, a
name, a picture, stats and achievements, all on the device (`apps/game/src/mud/player.ts`).
This is how mobile games work now, and both stores require it in effect: Apple rejects
apps that force an account for features that do not need one. Signing in is never a gate;
it is an offer to keep your progress safe.

**Cloudflare for everything, and as little of it as possible.** Noah ruled out Firebase
on 14 Dec 2026: one provider, simple stack. When accounts are added:

- *(Built 14 Dec 2026: the Worker `ology` is in the Liveform Studios Cloudflare account (Noah's own, since the move on 14 Dec 2026), serves
  the game at https://ology.liveformstudios.com and has one endpoint, `/api/ask`, which
  translates typed questions for the cave with Workers AI. The D1 database `ology` exists
  since the first tester build, holding only anonymous play events and feedback notes;
  the `players` and `saves` tables below are still to come.)*
- **One Worker** serves the built web app as static assets and answers a small JSON API
  under `/api`. One deploy, one domain, no CORS. It replaces GitHub Pages as the host.
- **One D1 database** (SQLite). Two tables: `players` (id, name, avatar, apple_sub,
  google_sub, created) and `saves` (player_id, json, updated).
- **Guests are accounts from the start.** The device's random guest id and a secret it
  generates are registered with the Worker on first sync, so cloud save works before
  anyone signs in.
- **Sign in with Apple and Sign in with Google**, with no auth service in between: the
  app gets an identity token from the provider, the Worker checks its signature against
  the provider's public keys and attaches that identity to the player row. Signing in on
  a second device finds the same row. Apple requires its button wherever Google's is
  offered on iOS, so both ship together.
- **Sessions** are a signed token from the Worker, kept in Capacitor Preferences on the
  phone and localStorage on the web.
- Merge rule on conflict: union of cracked puzzles, larger counters. Progress only ever
  grows, so merging cannot lose anything.
- Not used: Durable Objects, KV, R2, queues, or any third-party auth library. Add one
  only when a feature cannot be built without it.
- `CloudSave` in `player.ts` is the seam. Nothing implements it yet, and nothing leaves
  the device.

**Game Center and Play Games on top, not instead.** They give the store-native
achievements popups and leaderboards, and silent sign-in on the device. They cannot be the
account system because neither exists on the other platform or the web. The achievements
in `player.ts` are derived from the save, so they can be mirrored to both services by id.

**Updates.** Web: a service worker (`vite-plugin-pwa`, `src/update.ts`) checks on open,
on return to the app and every half hour, and swaps versions only when the player is not
mid-puzzle. Installed to a phone's home screen, that is an auto-updating app today with no
store involved. Store builds update through the stores (TestFlight and Play internal
testing while testing). Live over-the-air web updates inside the store apps (Capgo or
similar) are possible later, since the apps are a Capacitor shell around the web build.

## The typical game features, and where each stands

| Feature | State |
|---|---|
| Play instantly as a guest | built |
| Profile: name, picture | built |
| Stats, day streak | built |
| Achievements (ten, derived from the save) | built, local |
| Settings: sound, vibration, start over | built |
| Haptics | built (native in the apps, vibration motor on Android web) |
| App icon, splash, portrait lock, offline play | built |
| Auto-update | built for web/PWA; stores handle the apps |
| Sign in with Apple / Google, cloud save | designed here, needs a Cloudflare account |
| Game Center / Play Games achievements, leaderboards | after store accounts exist |
| Daily puzzle + reminder notification | not started |
| Rate-the-app prompt, share a result | not started |
| Purchases | undecided; nothing in the design depends on them |

## Needs Noah

These create accounts or publish something, so they are his to do or approve:

1. ~~A place to host the web build.~~ Done: the repo is public and `deploy.yml` publishes
   to GitHub Pages on every push to `main`. This moves to the Worker when it exists.
2. **Apple Developer Program** (99 USD a year): needed for TestFlight and for a real
   iPhone build that lasts more than seven days.
3. **Google Play Console** (25 USD once). New personal accounts must run a closed test
   with twelve testers for fourteen days before going public.
4. **A Cloudflare account** (the free plan covers this), then `wrangler login` on this
   Mac. Sign in with Apple also needs the Apple Developer account from step 2, and Sign
   in with Google a free Google Cloud OAuth client.
5. **The bundle id**, `games.ology.app`. It cannot change after the first store upload,
   and "Ology" is still a working title.
