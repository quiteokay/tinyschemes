# TinySchemes for Android

A Kotlin app (Jetpack Compose) with the games of tinyschemes.com inside. Android 8 or newer, phones and tablets, in English. Package name `com.tinyschemes.app`.

- Home, Play, Friends, Scores, Profile, settings, Report and Hide player are Android's own (`app/src/main/java/com/tinyschemes/app/`). They show the same as the iPhone app (`ios/TinySchemes/`), in the same words.
- The games are the same files as in the iPhone app: Gradle takes them straight from `ios/_web`, made by `ios/tools/bundle.py`. Nothing is loaded from a website, so the app goes on working if the website goes away. Online tables go through the game server.
- Alone against the computer the rules run on the phone (`ios/tools/local.js`), so that works without internet.
- The only permission is internet. Photos for the back of the cards come through Android's photo picker, which needs none.

What to do for Google Play is in [PLAY-STORE.md](PLAY-STORE.md).

## Different from the iPhone

| | |
| --- | --- |
| Back | Android's Back answers a question in a game with no, closes a window in it, or goes home (`assets/app/android.js`) |
| Scores and medals | stay on the phone. There is no Google version of Game Center in it |
| App icon | one, and it takes the phone's colors if somebody uses themed icons. Android closes an app that changes its icon, so there is no choice of 16 |
| "It's your turn" | not yet: it needs a Google project (Firebase), and the server needs a second way to send |
| Everyone's ratings | not in the app, that list is in Teeny |
| Backup | nothing goes into Google's cloud backup; moving straight to a new phone takes everything along |

## Build it

Android Studio: File > Open, and pick this folder (`android`, not the one above). Or with Gradle 9.5 or newer and JDK 21: `gradle assembleDebug`.

## After every change to the games

`python3 ios/tools/bundle.py`, commit `ios/_web`, and raise `versionCode` in `app/build.gradle.kts` for the next upload. A new game also needs its line in `Catalog.kt`: `python3 android/tests/same.py` says whether the list is the same as on the iPhone.

## Tests

GitHub builds every push to `android-next`, runs Google's own checks (lint), tries the app on simulated phones with the real game server next to it, and puts pictures of every screen on the branch [android-pictures](https://github.com/quiteokay/tinyschemes/tree/android-pictures): `.github/workflows/android.yml`. The tests are in `app/src/androidTest`, `tests/phone.sh` runs them on a connected phone or emulator.

## How app and games talk

`assets/app/android.js` and `ios/tools/bridge.js` run in every page before the games do. The page sends small messages (`state`, `result`, `share`, `toast`, …), the app calls `IOSAPP.go('new' | 'join' | 'home' | 'report' | …)`. The games' half is at the end of `hartfordcitygames/_src/src/app.js`, the app's in `Games.kt` and `Shelf.kt`.

The pages have the address `https://android.tinyschemes.com`. Nothing exists there and nothing is asked from there: it's the name by which the game server knows the app (`ORIGINS` in `server/wrangler.jsonc`).

**Never put a key or password into this repository, it's public.** `keystore.properties`, `*.jks` and `*.keystore` are in `.gitignore`.
