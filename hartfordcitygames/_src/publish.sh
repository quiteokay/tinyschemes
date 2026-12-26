#!/bin/bash
# Publish: bash hartfordcitygames/_src/publish.sh "message". Several sessions work on this game, so it stops if GitHub has something newer: merge that first (git pull), bump V in build.py, test, publish.
set -e; cd "$(dirname "$0")"; R=$(git rev-parse --show-toplevel); git fetch -q origin main
if ! git merge-base --is-ancestor origin/main HEAD; then echo "STOP: GitHub has newer commits. Merge them first:"; git log --oneline HEAD..origin/main; exit 1; fi
NEW=$(sed -n "s/^V='\([^']*\)'.*/\1/p" build.py); LIVE=$(git show origin/main:hartfordcitygames/version.json | sed 's/.*"\([0-9.]*\)"}.*/\1/'); [ "$NEW" != "$LIVE" ] || { echo "STOP: v$NEW is already live. Raise V in build.py"; exit 1; }
python3 build.py; ! grep -q "__g=\|__VER__" dist/hartfordcitygames/index.html
cd "$R"; for d in golf family hartfordcitygames; do mkdir -p $d; find $d -mindepth 1 -maxdepth 1 ! -name _src -exec rm -rf {} +; cp -r hartfordcitygames/_src/dist/$d/. $d/; done; rm -rf hartfordcitygames/_src/dist
git add -A golf family hartfordcitygames; git diff --cached --diff-filter=D --name-only | sed 's/^/removed: /'; git commit -qm "$1"; git push -q origin HEAD:main; echo "published v$NEW"
