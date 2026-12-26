# HC Games server

Accounts, private groups and live tables for Hartford City Games. Runs on Cloudflare Workers with Durable Objects (one per person, one per group).
Not in use by the live game yet: that still runs on `net.js`. `net2.js` is the version that talks to this server.

- No email or password. An account is a random id plus a secret kept on the phone; only a hash of it is stored here.
- A second device signs in with a code that works once, for 10 minutes.
- Group invites can be replaced. A personal invite reserves a player (for example "mom") and works once.
- The server checks who may write what. It does not deal the cards yet: phones in a game still hold the whole game, so a technical player could look at other hands.

Local: `npm install`, `npx wrangler dev --port 8799 --var DEV:1`, then `npm test`. Real phones: `python3 build.py --dev --server`, then `python3 server/play.py`.
Online: `npx wrangler deploy`, or connect the repository in Cloudflare with this folder as the root directory.
