# TinySchemes for Android

A small Kotlin app that opens the live web app at https://tinyschemes.com/ in a WebView, the same
way the iPhone app does. The games are not copied or changed: whatever is live on the site is what
the app shows, so a game update needs no new app version.

What the app adds around the site:

| | |
|---|---|
| Sharing | The games call `navigator.share`, which Android's WebView doesn't have (they'd fall back to copying). The app answers it with the Android share sheet. |
| Vibration | `navigator.vibrate` (Flappy Flock, Tram Dash) goes to the phone's motor, as "media" vibration, so it follows the phone's setting for vibration in media and games. |
| Sound | The games' Web Audio plays as media: the volume buttons set it, and it stops while the app is in the background. |
| Installed app | The page sees `(display-mode: standalone)` as true, so it stops offering "Add to Home Screen". `window.TinySchemesApp.platform` is `"android"`, and the user agent ends in `TinySchemesApp/1.0`, if the site ever wants to tell. |
| Status bar | Follows the page's `theme-color`: cream at home, the table's colour in a game. |
| Back button | Closes an open sheet first (like tapping outside it), then goes back a page, then puts the app in the background with the game still running. |
| Links | tinyschemes.com links open in the app (App Links, once the site has `assetlinks.json`, see below). Every other link opens in its own app or the browser. |
| Splash screen | The ant in a yellow circle on cream, with the handwritten logo on Android 12 and later. |
| Icon | The ant on yellow, drawn from the site's own `ant.svg`, plus a one-colour version for Android's themed icons. |
| Offline | If the first page can't load, a cream screen with the ant and "Try again". After the first visit the site's service worker usually works offline anyway. |

`assets/bridge.js` is the page side of this; `NativeBridge.kt` is the phone side. They only talk to
pages on tinyschemes.com.

Package name: `com.tinyschemes.app`. Minimum Android 8.0 (API 26), targets Android 16 (API 36), which
Play Console requires for new apps.

## 1. Build and try it

1. Install [Android Studio](https://developer.android.com/studio) and open this `android/` folder
   (File > Open). Let it sync; it downloads Gradle, the Android SDK and the libraries. If it offers
   newer versions of the Android Gradle plugin or libraries, taking them is fine.
2. Plug in an Android phone with USB debugging on (or start an emulator), then press Run.

Debug builds can be inspected from Chrome on the computer at `chrome://inspect`.

## 2. Make the upload key (once)

Play Console wants every upload signed with your own upload key. Google then re-signs the app with
its own key (Play App Signing).

In Android Studio: Build > Generate Signed App Bundle or APK > Android App Bundle > Create new.
Save the `.jks` file somewhere safe outside this repo, with its passwords in your password manager.
Losing it means asking Google to reset it.

Optional, so `./gradlew bundleRelease` signs by itself: create `android/keystore.properties` (it is in
`.gitignore`, never commit it):

```
storeFile=/full/path/to/tinyschemes-upload.jks
storePassword=...
keyAlias=upload
keyPassword=...
```

## 3. Build the bundle

Either Build > Generate Signed App Bundle in Android Studio, or:

```
cd android
./gradlew bundleRelease
```

The file is `app/build/outputs/bundle/release/app-release.aab`. Raise `versionCode` in
`app/build.gradle.kts` by one before every new upload.

## 4. Internal testing in Play Console

1. In Play Console, create the app: name TinySchemes, app (not game) or game as you prefer, free.
2. Testing > Internal testing > Create new release. Accept Play App Signing when asked, upload the
   `.aab`, and roll it out to internal testing.
3. Testers: add the family's Google account emails (or a Google Group), save, and send them the
   opt-in link from the same page. They accept it once, then install TinySchemes from the Play Store.
4. Play Console will also ask for the store listing basics, the app's content rating questionnaire,
   target audience, and the data safety form. The privacy page is already on the site:
   https://tinyschemes.com/app/privacy/

Ideas for the listing: short description "Making giant distances a little tinier." and
"Keep in touch. Keep it fun." in the full description. The 512 x 512 icon is `app/icon-512.png` at
the top of the repo.

## 5. Make tinyschemes.com links open in the app

Android only opens tinyschemes.com links in the app after it finds this file on the site:
`https://tinyschemes.com/.well-known/assetlinks.json` (served as JSON, with no redirect).

1. In Play Console, open the app's App signing page (under App integrity). Copy the SHA-256 certificate
   fingerprint of the **app signing key**, and also the one of the **upload key**.
2. Put them in `assetlinks.example.json` (next to this file) and publish it on the site as
   `/.well-known/assetlinks.json`.
3. GitHub Pages skips folders that start with a dot when it builds the site with Jekyll. If the site
   uses that default build, it also needs a `_config.yml` at the top of the repo with:

   ```
   include: [".well-known"]
   ```

4. To check it: open the file in a browser, then on a phone with the Play build installed run
   `adb shell pm get-app-links com.tinyschemes.app` (it should say `verified`), or open a
   tinyschemes.com link from Messages.

Until then links still open in the browser, and the app works normally from its icon. To test links
with a build from Android Studio, add the debug key's fingerprint too (`./gradlew signingReport`).

## Good to know

- The app keeps its own storage, separate from Chrome. Someone who played as a guest in Chrome starts
  as a new guest in the app, unless they've added an email to their account and sign in.
- Every tinyschemes.com page opens inside the app, including /hartfordcitygames/ and /christmasiest/.
