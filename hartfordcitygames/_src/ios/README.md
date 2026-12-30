# TinySchemes for iPhone and iPad

The games are part of the app (folder `Web`, the same pages as tinyschemes.com). They talk to the same game server, so people in the app and on the website play together. The start screen, settings, notifications, Game Center, sharing and vibration are the iPhone's own.

`Web` and `Fonts` are made from the games and not kept in Git: run `python3 ios/bundle.py` in `_src` before opening the project, and for every new version. Then raise the build number.

- `TinySchemes/Game.swift`: the web view and what connects it to the iPhone. `Bridge.swift` runs in every page. The other end is "the iPhone app around this page" in `src/app.js`: `front()` tells the start screen what to show, `window.TinyApp` is what the app may call
- `HomeView.swift`, `SettingsView.swift`, `Look.swift`: the app's own screens
- `Notices.swift`: "It's your turn", sent by `server/src/push.js`
- `Scores.swift`: Game Center, only after the player has opened it
- `tools/assets.py`: icon, pictures, all texts (Localizable.xcstrings), Info.plist, permissions. `tools/project.py`: the Xcode project file
- `.github/workflows/ios.yml` (branch `ios-app`): builds the app on a Mac at GitHub and takes pictures of it
