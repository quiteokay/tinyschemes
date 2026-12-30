# HC Games server

Guests, live tables and win totals for Hartford City Games. Runs on Cloudflare Workers with Durable Objects: one per guest, and one shared space.
The app uses it together with the public relays in `src/net.js` (see `src/net2.js`), so either can fail.

- Every phone becomes a guest by itself: a random id plus a secret kept on the phone. Only a hash of it is stored here. No password.
- Adding an email (6-digit code, sent with Resend) turns a guest into a saved account that can sign in on other devices. Needs the secret `RESEND_KEY` in Cloudflare; without it the app doesn't offer it.
- A guest's player id is visible to everybody at a table, so it belongs to the first phone that has it: a second one gets 409 and picks a new id (`Srv.taken`). The Home Screen copy on iPhones brings a pass that works once (`?h=`, `/api/pass`). The family's links are exempt, they are meant for several devices.
- Limits: 60 new guests per network and hour, 60 new tables per player and day. Phones can only follow tables they know the code of; invitations (`open/`) are rebuilt by the server. Test: `node ident.test.mjs`, on phones: `python3 tests/ident.py`.
- As before, whoever has a family link plays as that person. A saved player can't be saved again with another email, but the family link itself still works for anyone who has it.
- The server checks who may write what. It does not deal the cards yet: phones in a game still hold the whole game, so a technical player could look at other hands.
- Tram Dash races (`src/race.js`) run only here, not over the relays: one Durable Object per race is the referee. It keeps the clock, gives each square to whoever got there first, and decides who goes on. Rules test: `node race.test.mjs`.
- Flappy Flock (`flap` in `src/party.js`): each phone flies its own bird and reports its flaps and its crash; the table passes the flaps on, keeps scores and decides when the computers crash. Test: `node flap.test.mjs`.

Local: `npm install`, `npx wrangler dev --port 8799 --var DEV:1`, then `npm test`. Simulated phones: `python3 build.py --dev`, then `python3 t/server.py`.
Online: Cloudflare deploys this folder whenever the repository changes.

Feedback from Settings goes by email from feedback@ to games@tinyschemes.com, with the game attached (`game.json`). At most 40 a day, so sign-in codes always get through. Test: `python3 tests/feedback.py`.

Café Spies (`src/spies.js`, phones: `party/cafe.js`) is the first beta game with secrets: `view()` decides what each phone is told, so never send its whole state with `tell`. Games under way wait 3 days (`stay`). Rules: `node server/spies.test.mjs`, between phones: `python3 tests/cafe.py`.

Names (`src/rude.js`, also built into the app): rude ones become "Player" for everybody else, the second Mochi at a table is Mochi 2. The word lists are encoded; `node names.test.mjs words` prints them. Tests: `node names.test.mjs`, on phones: `python3 tests/names.py`.

Double Solitaire (`src/sol.js`, phones: `party/sol.js`): Klondike for 1 to 4 at once, each with their own deck and seven piles, the piles in the middle shared. Nobody waits for a turn; the table takes moves in the order they come, so the first to a spot gets it. Phones are never told face-down cards or what is in a stock (`view()`). It ends when someone has all 52 up, when nobody can move (`stuck()`), or after 30 minutes. Rules and computers: `node server/sol.test.mjs`, two phones on the local server: `node server/sol.live.mjs`.
