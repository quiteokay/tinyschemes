#!/bin/bash
# what a run does; job.json says which branch and which mode: rules (no installs), browser (the site's tests in a real browser, and pictures), publish (publish.sh against a local copy, the finished commit comes back as a bundle)
set -o pipefail; T=$PWD/tool; O=$PWD/out; S=$PWD/site/hartfordcitygames/_src; M=$(jq -r .mode "$T/job.json"); BAD=0
t() { local n=$1; shift; local s=$SECONDS; if timeout 600 "$@" >"$O/$n.txt" 2>&1 && ! grep -qE '^FAIL|^Traceback' "$O/$n.txt"; then echo "ok   $n ($((SECONDS-s)) s)"; else echo "FAIL $n"; grep -E '^FAIL' "$O/$n.txt" | head -20; tail -12 "$O/$n.txt" | cut -c1-600; BAD=1; fi; }
echo "$(git -C site log --oneline -1), mode $M"; cd "$S"
if [ "$M" = rules ]; then
  t build python3 build.py --dev
  for x in engine shanghai lang goal; do t $x node tests/$x.test.js; done
  for x in $(ls server/*.test.mjs | grep -vE "/(test|flap|ident|race).test"); do t "rules-$(basename "$x" .test.mjs)" node "$x"; done
  exit $BAD
fi
# Anthony said yes to these on Dec 31, for all test runs here: Playwright with Chromium, wrangler, ws, aedes, and OpenCV for the tests that put their pictures side by side
{ pip install playwright opencv-python-headless && playwright install --with-deps chromium && (cd server && npm install --no-audit --no-fund) && (cd tests && npm i --no-save --no-package-lock aedes@0.51 ws); } >"$O/install.txt" 2>&1 || { echo "FAIL install"; tail -20 "$O/install.txt"; exit 1; }
# browser tests also run before publishing, if job.json names any
if [ "$M" = browser ] || [ "$(jq -r '.tests // [] | length' "$T/job.json")" != 0 ]; then
  python3 build.py --dev || exit 1; mkdir -p t
  up() { rm -rf server/.wrangler; (cd server && exec npx wrangler dev --port 8799 --var DEV:1 >>"$O/wrangler.txt" 2>&1) & for i in $(seq 60); do curl -s -o /dev/null http://127.0.0.1:8799/ && return; sleep 1; done; }
  down() { pkill -f "wrangler dev"; pkill workerd; sleep 2; }
  # "clean": a new, empty local server for every test. Without it they share one, with what the earlier tests left behind
  C=$(jq -r '.clean // false' "$T/job.json"); [ "$C" = true ] || up
  n=0; for x in $(jq -r ".tests[]" "$T/job.json"); do n=$((n+1)); [ "$C" = true ] && up; t "$n-$x" env OLD="$PWD/../.." python3 tests/$x.py; [ "$C" = true ] && down; done
  mkdir -p "$O/t"; cp t/learn-*.png "$O/t/" 2>/dev/null; for f in $(jq -r '.pics[]?' "$T/job.json"); do cp t/$f "$O/t/"; done; pkill -f "wrangler dev"
fi
if [ "$M" = publish ]; then
  [ $BAD = 0 ] || { echo "not made: a test failed"; exit $([ "$(jq -r '.report // false' "$T/job.json")" = true ] && echo 0 || echo 1); }
  cd "$T/.."; git clone -q --bare site copy.git; git -C copy.git update-ref refs/heads/main "$(git -C site rev-parse origin/main)"; cd site; git checkout -q -B main; git remote set-url origin "$PWD/../copy.git"; git config user.name Claude; git config user.email noreply@anthropic.com
  FULL=yes bash hartfordcitygames/_src/publish.sh "$(jq -r .message "$T/job.json")" || exit 1
  git -C "$T/../copy.git" bundle create "$O/main.bundle" "$(git rev-parse HEAD~1)..main" && git log --oneline -3
fi
[ $BAD = 1 ] && echo "RESULT: something failed" || echo "RESULT: all ok"
# "report": looking into tests that may fail. What failed is in log.txt, the run itself doesn't end red
[ "$(jq -r '.report // false' "$T/job.json")" = true ] && exit 0
exit $BAD
