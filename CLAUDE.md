# tinyschemes.com

The live website: whatever is on `main` is online about a minute later. Several Claude chats work here at the same time. Teeny (teeny.tinyschemes.com, repository quiteokay/teeny) is Anthony's admin page for TinySchemes: it only talks to the game server and no longer edits the trip pages or anything else here (since Jan 1, 2027).

## Rules for every chat
1. Start with `git pull`. Your copy, and anything you remember from earlier, may be out of date.
2. Never replace whole folders with your own copy, never `git reset` or force-push over newer commits. If GitHub has something newer, merge it, keep both sides, and test again. Pull again right before publishing: other chats often publish while you work. If one of them took your version number, use the next one.
3. Don't remove files you didn't add, unless Anthony asked for it.
4. Only change the files your task needs. Big or risky work goes on a branch.
5. If something was overwritten by mistake: put it back first, then tell Anthony.

## Tiny Schemes, the public app (tinyschemes.com itself: `index.html`, `sw.js`, `app.webmanifest`, `app/`)
The same games for friends, without the family. Also built from `hartfordcitygames/_src/`, together with the family's app: never edit those files directly.
- `_src/public/build.py` makes it from the family's code: other name, texts (`public/texts.json`), styles (`public/style.css`), and `window.TINY` (`PUB` in `app.js`) for what works differently.
- Nothing of the family may show up there: no names, faces or card designs. The build prints a warning, and `tests/public.py` checks it (needs the local server).
- Changed a text that mentions Grandma, Grandpa or the family? Give it a version in `public/texts.json` too (`old` and `new` are enough, see "English only for now").
- Both apps share one server and one space. Nobody sees strangers' tables since v0.83: both apps only get tables of people you have sat or played with, the family's app also those with one of the family (`near` in `server/src/index.js`). Others need the code. The privacy page and the notes for the stores' reviewers say so: keep it true. The family's win history only goes to the family.

### The iPhone app
- Links to `tinyschemes.com/` and invites (`/?t=CODE`) open the app, if it's installed: `.well-known/apple-app-site-association` (Apple team ID and bundle ID) and `_config.yml`, which puts that folder online. Leave both there.
Two chats built it at the same time. Don't start a third one.
- The one to continue, unless Anthony says otherwise: branch `ios-app`, folder `ios/`. It is further along.
- `hartfordcitygames/_src/ios/` is the other one. Not finished, never built on a Mac.
- v0.52 on `main` already has Hide and Report for players, `/api/push`, the page `/app/support/` and tables marked `f: 1`. `ios-app` has its own versions of most of this, so merging it needs care: `server/src/index.js`, `party.js`, `race.js`, `push.js`, `src/app.js`, `src/net2.js`, `party/core.js`, `tram/index.html`.

## Hartford City Games (`hartfordcitygames/`, with `golf/` and `family/` as old addresses)
The family really plays this. Everything outside `hartfordcitygames/_src/` is built; edit only `_src/`.
- Build for tests: `cd hartfordcitygames/_src && python3 build.py --dev`, then e.g. `python3 tests/smoke.py`.
- Publish, the only way: raise `V` in `build.py`, commit any merge, then `bash hartfordcitygames/_src/publish.sh "what changed"`. It stops if GitHub is newer, if the version is already live, if a test fails, or if files would disappear.
- It runs the quick tests by itself (about a minute, `tests/quick.sh`), so don't run them again before. Changed the connection, server or accounts? Put `FULL=yes` in front (3 minutes) and also run `tests/server.py` and `tests/account.py`, see `server/README.md`.
- A test fails? Find out why. Don't skip it or change it just to get through. If the game was changed on purpose and the test is out of date, update the test.
- Pushing also redeploys the game server (`_src/server/`) on Cloudflare.
- `src/app.js` is one shared scope: before adding a top-level name, search whether it exists.

### English only for now (Anthony, Dec 31, 2026, since v0.74)
TinySchemes shows English to everybody, whatever the phone or an earlier setting says, and has only the English privacy and help pages. **Write new texts in English only. Don't translate anything** until Anthony says otherwise. No native speaker had checked the translations.
- The translations are paused, not gone: `src/lang/*.json`, `public/texts.json`, `public/pages.py`, `src/pages/privacy.html`, `server/src/crumbfacts.js`. Leave them there. Don't add a new text to only some of the four files in `src/lang/`: that stops publishing.
- The family's app keeps its languages. Texts written during the pause simply show in English there.
- The switch is `public/langs.json`: `[]` now. The tests of the public app follow it (`OTHER` in `tests/lib.py` and `tests/on.mjs`).
- To look at the other languages without publishing them: `ALL_LANGS=yes python3 build.py --dev`, and `ALL_LANGS=yes` in front of a test.
- To bring them back, only when Anthony asks: 1. find what was written since v0.74 (`git log -p` on the texts; with `ALL_LANGS=yes` the build stops at entries in `texts.json` without a translation, and the tests list texts that stay English), and translate it in all four files (`src/i18n.js` explains the format), in `texts.json`, `pages.py`, `privacy.html` and `crumbfacts.js`. 2. `["de","es","zh","ar"]`, or only some of them, in `public/langs.json`. 3. Run the tests of every game, raise `V`, publish. Phones then show the language they had before.

## Good to know since v0.54
- Tutorials: Golf and Shanghai have theirs in `src/app.js`, Picnic Heist, Lemonade Lane, Café Spies, Moth Ahoy and Crawly Sixes in `party/learn.js`. Those run on the phone alone by the real rules: `build.py` puts the files from `server/src` into the page. Changed the rules, the buttons or the texts of one of these games? Play its tutorial through: `node tests/learn.test.mjs heist` (needs jsdom, no browser), and `tests/learn.py` in a browser.
- Ask questions with `ask(text, yes, fn)` from `src/i18n.js` (all pages have it), never with the browser's `confirm`.
- Go (`party/go.js`, lessons in `party/goschool.js`, rules in `server/src/goban.js`, public app only): the page and the table use the same rules file. Computers only play on 9 × 9 and think on the phone (`gobot.js`), never on the server. Changed a rule, a lesson or the computer? `node server/go.test.mjs`, `node tests/go.test.mjs` (jsdom), and `tests/go.py` in a browser. A finished table stays for whoever wasn't there (`late` in `server/src/party.js`).
- The public start screen has rows: a new game needs a place in `ROWS` in `public/build.py`, and a line in `GM` in `src/app.js` (how many players, alone, waits for days). A tile with the class `pub` in `src/index.html` is only in the public app: the family's gets no new games.
- The public game pages are stored per version (`sw.js`): a change without a new version number never reaches players.
- Hatch Night (`party/hatch.js`, `server/src/hatchwalk.js`) is a story for exactly two. Changed a scene? `node server/hatch.test.mjs` finds dead ends and ways to do it alone, `node tests/hatch.test.mjs` plays the whole story on two pretend phones (each about a minute, no browser).
- Crumb of Truth (`party/crumb.js`, `server/src/crumb.js`): new sentences go at the end of `server/src/crumbfacts.js`, each with a page that proves it, in English only for now. `node server/crumb.test.mjs` finds answers that give the truth away.
- The Android app (since Jan 1, 2027): branch `android-next`, folder `android/`, with the same games inside as the iPhone app (`ios/_web`). One chat builds it, don't start a second one.
- The public app has three tabs since v0.56 (Home, Play, Friends). Plan with Anthony, one after the other (1 and 2, favorites, groups and invites, are done since v0.57): 3. notifications, each kind opt-in. 4. game nights. 5. history and days-together moments. No public matchmaking, streaks or leaderboards.
- Days together are counted on the server (`days`), since v0.56. `tests/tabs.py` and `server/know.test.mjs` check all this. For `tests/server.py` set `OLD=` to the repo folder. Give a browser test a clean local server (delete `server/.wrangler`): tables that earlier tests left open show up in the family's app.
- App-wide settings are in the public app's Profile (the picture in the corner). What belongs to one game is behind the gear inside that game.
- Family members can use the public app too (`golf.fam` is shared in one browser). There they have their own name and picture (`golf.pubme`).
- Your own ant (`src/ants.js`, in all pages): people in the public app make their own ant. It travels as `ants` + one letter per part (`antsabcde`), because the server only lets short lower-case words through as a picture. New hats, faces and so on go at the end of their list, nothing is ever moved or taken out. Always get a picture's address from `pic()` (`url()` in Tram Dash), it can be a drawing (`data:`) instead of a file. `node tests/ants.test.mjs` checks it (jsdom, no browser). The animals are only computer players there now, and stay with people who picked one before.
- Going back, since v0.66: every page has an arrow (`BACK_I` in `src/i18n.js`) at the top left, in Arabic at the top right. Small windows keep their ✕ at the top right. In the Home Screen app on iPhones a swipe from that edge does the same (`SWIPE` in `src/app.js`, iOS has none of its own there because the address never changes: keep it that way, no `pushState` on iPhones). Arrow, swipe and Android's Back all end in `stepBack()`.
- A new game gets the arrow from `party/core.js` by itself. The swipe is off while it's being played, unless the game says `calm: true` (or a function): only for games where nothing is dragged and nobody hurries. `python3 tests/back.py` tries all of it with real touches.
- Ratings, since v0.67 (public app only): Anthony wants them quiet, private and never in the middle of a game. A new game needs its lines in `NAMES`, `AT` and `UNIT`, see the end of `server/README.md`. Other players never see stars or averages. The list of all games and the notes are only in Teeny, the admin page (repository quiteokay/teeny, `#ratings`), with a sign-in of its own, never in the app.
- Texts use the serial (Oxford) comma in lists of three or more: "Ann, Ben, and Cleo" (Anthony, Jan 1, 2027). Names go through `list()`, which does it. Not in the German and Spanish texts.
- "New to you" keeps a game until it was really started once (`golf.begun`, set in `going()`), opening its waiting room isn't enough.
- Somebody new, since v0.78 (public app only): Home starts with two big buttons, "Play Tiny" and "Play with a friend" (`startCard()` in `src/app.js`), until a game has really started once (`newcomer()`). "Play Tiny" is the Golf tutorial, then a game of three holes (`len: 3` in its state, `nOf()` says how many a game has). That game stays on one phone and out of the win totals; older versions don't know `len`, so never let others join one. `tests/start.py` plays all of it.
- Privacy, help and deleting an account (public app): `public/privacy.html` (English, a file of its own since v0.83), `public/pages.py` (help), `public/delete.html`, and `public/terms.html` (`/app/terms/`, since v0.87). Anthony approved the terms word for word (Jan 1, 2027): change them only after Anthony has read the new text. The stores' forms point to `/app/privacy/`, `/app/support/` and `/app/delete/`, and the iPhone app has the privacy page inside: never move them. Store something new, keep something longer, or send something to somebody else? Say it on the privacy page in the same version, and tell the chats of the apps: the answers in the stores' forms have to match. Tests: `tests/delete.py`, `server/app.test.mjs` and `server/reports.test.mjs` (reports).
- Anthony can switch a game off for everybody, put a message on Home, and ask old versions to update, in Teeny (`#controls`), since v0.90: `server/src/now.js`, and `nowAsk()` and what stands around it in `src/app.js`. Public app and both store apps only, the family's app never notices. A new game can be switched by itself once it's in `NAMES`; any new way to start a game or list games has to ask `isOff(g)` or `resting(g)`. Without an answer from the server everything works. Keep every game on while a store reviews an app (hidden features get an app denied). `node server/now.test.mjs`, and `tests/now.py` in a browser.
- A report (`/api/report`) brings what that player wrote and drew at the table (`server/src/told.js`), by email and into Teeny, which can lock a player out and keeps reports for half a year (`server/src/reports.js`). A new game in which people write or draw needs a line there, and the word filter (`Names.rude`) on the server.
