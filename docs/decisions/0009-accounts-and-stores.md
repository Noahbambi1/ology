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

**One backend, three sign-in buttons.** When accounts are added:

- Firebase Authentication with *Sign in with Apple* and *Sign in with Google*. It is the
  one mainstream option that is free at this scale and has first-class web, iOS and
  Android support, including anonymous accounts that upgrade in place: the guest id
  becomes the account, so nothing is lost on sign-in.
- Apple requires Sign in with Apple wherever another third-party sign-in is offered on
  iOS, so both are needed from day one.
- Cloud save is one small document per player in Firestore (the `Save` plus the cracked
  list). Merge rule on conflict: union of cracked puzzles, larger counters. Progress is
  monotonic, so merging can never lose anything.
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
| Sign in with Apple / Google, cloud save | proposed here, needs a Firebase project |
| Game Center / Play Games achievements, leaderboards | after store accounts exist |
| Daily puzzle + reminder notification | not started |
| Rate-the-app prompt, share a result | not started |
| Purchases | undecided; nothing in the design depends on them |

## Needs Noah

These create accounts or publish something, so they are his to do or approve:

1. **A place to host the web build**, so a phone can install it. `deploy.yml` publishes to
   GitHub Pages but only runs when the repo variable `DEPLOY_PAGES` is `true`. Pages on a
   private repo needs a paid GitHub plan, and the site itself is public either way.
2. **Apple Developer Program** (99 USD a year): needed for TestFlight and for a real
   iPhone build that lasts more than seven days.
3. **Google Play Console** (25 USD once). New personal accounts must run a closed test
   with twelve testers for fourteen days before going public.
4. **A Firebase project** for sign-in and cloud save.
5. **The bundle id**, `games.ology.app`. It cannot change after the first store upload,
   and "Ology" is still a working title.
