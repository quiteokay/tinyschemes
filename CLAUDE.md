# tinyschemes.com

The live website: whatever is on `main` is online about a minute later. Several Claude chats work here at the same time, and the Teeny admin app and a GitHub workflow also commit to it.

## Rules for every chat
1. Start with `git pull`. Your copy, and anything you remember from earlier, may be out of date.
2. Never replace whole folders with your own copy, never `git reset` or force-push over newer commits. If GitHub has something newer, merge it, keep both sides, and test again.
3. Don't remove files you didn't add, unless Anthony asked for it.
4. Only change the files your task needs. Big or risky work goes on a branch.
5. If something was overwritten by mistake: put it back first, then tell Anthony.

## Hartford City Games (`hartfordcitygames/`, with `golf/` and `family/` as old addresses)
The family really plays this. Everything outside `hartfordcitygames/_src/` is built; edit only `_src/`.
- Build for tests: `cd hartfordcitygames/_src && python3 build.py --dev`, then e.g. `python3 tests/smoke.py`.
- Publish, the only way: raise `V` in `build.py`, commit any merge, then `bash hartfordcitygames/_src/publish.sh "what changed"`. It stops if GitHub is newer, if the version is already live, or if files would disappear.
- Pushing also redeploys the game server (`_src/server/`) on Cloudflare.
- `src/app.js` is one shared scope: before adding a top-level name, search whether it exists.
- Every new text needs German in `src/i18n.js`.
