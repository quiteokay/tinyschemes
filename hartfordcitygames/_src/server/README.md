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
- Flock Party (`flap` in `src/party.js`): each phone flies its own bird and reports its flaps and its crash; the table passes the flaps on, keeps scores and decides when the computers crash. Test: `node flap.test.mjs`.
- Cake Parade (`src/cake.js`, `src/cakewalk.js`, phones: `party/cake.js`, beta): the whole table is one team, 2 to 8 people, no computers. The cake is a row of points with a soft piece of cake between neighbours; every point is led by one player, and all of them have to get home, so nobody can win alone, nor all but one. The table moves the cake 30 times a second (`tick`, called ten times a second while `busy`) and is the only one to say what has bumped into what; phones run the same `cakewalk.js` (`build.py` puts it into the page) half a round trip ahead, so a thumb is followed at once. 12 levels in `LEVELS`: positions and sizes in a blanket 360 wide. The ants of a phone that is gone listen to everybody; with fewer than two people everything waits (`enough`, `back`). Tests: `node cake.test.mjs` plays every level with every team size (`cake.plan.mjs` finds the way), and from `_src` `node tests/cake.test.mjs` whole games between phones over slow connections, without a browser; `python3 tests/cake.py` in one. The card: `public/draw-cake.py`, then `public/ants.py`.

Local: `npm install`, `npx wrangler dev --port 8799 --var DEV:1`, then `npm test`. Simulated phones: `python3 build.py --dev`, then `python3 t/server.py`.
Online: Cloudflare deploys this folder whenever the repository changes.

Feedback from Settings goes by email from feedback@ to games@tinyschemes.com, with the game attached (`game.json`). At most 40 a day, so sign-in codes always get through. Test: `python3 tests/feedback.py`.

Café Spies (`src/spies.js`, phones: `party/cafe.js`) is the first beta game with secrets: `view()` decides what each phone is told, so never send its whole state with `tell`. Games under way wait 3 days (`stay`). Rules: `node server/spies.test.mjs`, between phones: `python3 tests/cafe.py`.

Names (`src/rude.js`, also built into the app): rude ones become "Player" for everybody else, the second Mochi at a table is Mochi 2. The word lists are encoded; `node names.test.mjs words` prints them. Tests: `node names.test.mjs`, on phones: `python3 tests/names.py`.

Hiding and reporting (public app): `/api/hide` works both ways, the server never shows them each other's tables. `/api/report` sends an email to games@ with a link that locks a player out (`/ban`, sealed with a hash of `RESEND_KEY`). Tables started in the iPhone app carry `f: 1`: other home pages only show them to people who know somebody there.

"It's your turn" (`src/push.js`): needs the secrets `APNS_KEY` (text of the .p8 file from Apple), `APNS_KEY_ID` and `APNS_TEAM_ID` in Cloudflare; without them the app doesn't offer it. One notification per table until the player has been back. Test for all of this, with its own server and a stand-in for Apple: `node app.test.mjs`; on phones: `python3 tests/people.py`.
