# ADR-0001 — React + Vite + Capacitor for web and mobile

Date: 2026-12-14
Status: accepted

## Context

The game must ship to web, iOS and Android from one codebase. The team is one developer
whose working languages are TypeScript and C#. The game is turn-based, has no realtime
networking, no 3D, and no demanding per-frame simulation. Its visual load is SVG figures,
CSS transitions and a camera that pans between puzzles.

## Options considered

**React Native / Expo.** Real native views and the strongest app-store story. Costs: all
SVG and animation work is rewritten against `react-native-svg` and Reanimated, and the web
build via `react-native-web` is a lossy second-class target. Buys native feel we do not
need for a turn-based puzzle game.

**PWA only.** Simplest to build and deploy, installable, offline-capable. Gives up app
store presence entirely, which forecloses a distribution channel that is hard to add later.

**React + Vite + Capacitor.** One TypeScript codebase. Web is the primary build; Capacitor
wraps the identical app for the stores. DOM, CSS and SVG skills transfer directly, and the
existing prototype ports almost line for line.

## Decision

React + Vite + Capacitor.

## Consequences

- The web build is the source of truth. Native is a shell around it.
- Animation uses CSS transitions and the Web Animations API, not a native animation library.
- Capacitor is *not* added until there is something worth shipping to a store; the
  repository is structured so adding it is additive. `ios/` and `android/` are gitignored
  from the start since they are generated.
- If the game ever needs 60fps gesture-driven interaction, this decision should be revisited.
