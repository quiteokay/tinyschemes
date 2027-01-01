# TinySchemes for iPhone

A SwiftUI app with the games of tinyschemes.com inside. iPhone only (it also runs on iPads, in the size of a phone), iOS 17 or newer, in English. The translations into German, Spanish, Chinese and Arabic wait in `translations/`.

- Home, Play, Friends, scores, settings, Report, Hide player, Game Center and messages are native (`TinySchemes/`). Home, Play and Friends show the same as the website's three tabs, in the same order.
- The games are the same pages as on the website, built into `_web/` and shown in a web view. Nothing is loaded from a website. Online tables go through the same game server as before.
- Alone against the computer, the game server's own rules run on the phone (`tools/local.js`), so that works without internet.
- Open tables work as on the website: people you've played with see them, everybody else needs an invite or the code. The app never lists strangers' tables.
- The app needs nothing from the game server that the website doesn't use too. So it works with the live server, without merging this branch.

## Build it

1. Xcode 26 or newer. Open `ios/TinySchemes.xcodeproj`.
2. Target TinySchemes, **Signing & Capabilities**: pick your team (needs the paid Apple Developer Program, because of messages, Game Center and links). The bundle ID is `com.tinyschemes.app`.
3. Pick your iPhone and press Run.

What to do for the App Store is in [APP-STORE.md](APP-STORE.md).

## After every change to the games

    python3 ios/tools/bundle.py

Then commit `ios/_web`, and upload a new version: the app doesn't get updates from the website. The check on GitHub fails if this was forgotten.

A new game needs one more thing: a line in `TinySchemes/Catalog.swift` (same row and numbers as `ROWS` and `GM` on the website).

`WITHOUT` in `tools/bundle.py` keeps a game out of the app. Harbor & Hearth is in there until its makeover.

`tools/names.json` can give a game another name in the app only, for example `{"Golf": {"en": "…", "de": "…", "es": "…", "zh": "…", "ar": "…", "was": {"de": "Golf", …}}}`. It's empty right now.

## Tests

| What | How |
| --- | --- |
| The app on a simulated iPhone | `FRIEND=1 node ios/tools/devserver.mjs 8799`, then Test in Xcode (⌘U) |
| The games as the app shows them | `python3 ios/tests/web.py` |
| The app icons people can pick (Profile > App icon) are the ready ants | `python3 ios/tools/icons.py --check` |
| English everywhere, and the games' names | `python3 ios/tests/texts.py` |
| What the server does for the app | `app.test.mjs` and `know.test.mjs` in `hartfordcitygames/_src/server`, see the top of each file |

`devserver.mjs` runs the real server code on your computer, without Cloudflare. GitHub runs the first, third and fourth for every pull request that touches the app (`.github/workflows/ios.yml`), and puts pictures of every screen on the branch [ios-pictures](https://github.com/quiteokay/tinyschemes/tree/ios-pictures).

## How app and games talk

`tools/bridge.js` runs in every page before the games do. The page sends small messages (`state`, `result`, `share`, `toast`, …), the app calls `IOSAPP.go('new' | 'join' | 'home' | 'hide' | 'report' | …)`. The games' half is at the end of `hartfordcitygames/_src/src/app.js`, the app's in `Games.swift` and `Shelf.swift`.

## Messages: "It's your turn"

The game server sends them through Apple (`server/src/push.js`), only to people who switched them on and aren't at the table. It needs three secrets in Cloudflare, see APP-STORE.md. Without them nothing is sent and everything else works. **Never put the key into this repository, it's public.**

## Reports

Every report arrives by email at games@tinyschemes.com. The link in it locks that player out for everybody, and lets them back in.

## Xcode Cloud

It can build the app and send it to TestFlight without a Mac. The project is ready for it: the scheme `TinySchemes` is shared, signing is automatic, and nothing has to be installed first (the games are already in `_web`).

- **Start condition:** Branch Changes on `ios-app` only. `main` has no `ios/` folder, so a build there fails.
- **Action:** one Archive for iOS with the scheme `TinySchemes`, and its distribution set to **TestFlight and App Store**. Builds made with "TestFlight (Internal Testing Only)" can never go to friends outside the team. No Test action: the tests need the game server on the same Mac, and GitHub runs them already (`.github/workflows/ios.yml`).
- **Post-action:** TestFlight Internal Testing for your own group. Friends outside the team get a build through a group for external testing: for that one, turn on **Clean** under Environment, and Apple reviews the first build.
- **Build number:** Xcode Cloud counts by itself, from 1, and ignores `CURRENT_PROJECT_VERSION`. Every upload of a version needs a number of its own, so if an upload from your Mac already has one, raise the next number in App Store Connect > Xcode Cloud > Settings > Build Number.
