#!/bin/bash
# Publish: bash hartfordcitygames/_src/publish.sh "message". Several chats work on this game, so it stops if GitHub has something newer (merge that first), if the version is already live, if a test fails, or if files would disappear.
# Changed the connection, server or accounts? FULL=yes also plays a game between two phones.
# Files that really should go: REMOVE=yes bash hartfordcitygames/_src/publish.sh "message"
set -e; cd "$(dirname "$0")"; R=$(git rev-parse --show-toplevel); git fetch -q origin main
if ! git merge-base --is-ancestor origin/main HEAD; then echo "STOP: GitHub has newer commits. Merge them first:"; git log --oneline HEAD..origin/main; exit 1; fi
NEW=$(sed -n "s/^V='\([^']*\)'.*/\1/p" build.py); LIVE=$(git show origin/main:hartfordcitygames/version.json | sed 's/.*"\([0-9.]*\)"}.*/\1/'); [ "$NEW" != "$LIVE" ] || { echo "STOP: v$NEW is already live. Raise V in build.py"; exit 1; }
bash tests/quick.sh || { echo "STOP: not published. Details in hartfordcitygames/_src/t/log-<test>.txt"; exit 1; }
python3 build.py; ! grep -q "__g=\|__VER__" dist/hartfordcitygames/index.html
# app/ and the three files at the top are the public app, tinyschemes.com itself
cd "$R"; T="index.html sw.js app.webmanifest"; for f in $T; do cp hartfordcitygames/_src/dist/$f $f; done; D="golf family hartfordcitygames app"; for d in $D; do mkdir -p $d; find $d -mindepth 1 -maxdepth 1 ! -name _src -exec rm -rf {} +; cp -r hartfordcitygames/_src/dist/$d/. $d/; done; rm -rf hartfordcitygames/_src/dist
git add -A $D $T
# compared with what is online, so files lost in an earlier merge count too
GONE=$(git diff --cached --no-renames --diff-filter=D --name-only origin/main)
if [ -n "$GONE" ] && [ "$REMOVE" != yes ]; then
  git reset -q; git checkout -q . ':(exclude)hartfordcitygames/_src'; git clean -fdq -e _src $D sw.js app.webmanifest
  echo "STOP: these files are online and would disappear. Another chat may have added them. If they really should go, run it again with REMOVE=yes"; echo "$GONE"; exit 1
fi
[ -z "$GONE" ] || echo "$GONE" | sed 's/^/removed: /'
git commit -qm "$1"; git push -q origin HEAD:main; echo "published v$NEW"
