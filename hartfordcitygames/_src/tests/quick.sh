#!/bin/bash
# The quick set, run by publish.sh: rules of both card games, every text in every language, start screen, a full round. FULL=yes adds two phones playing together (for changes to the connection or accounts).
# One short line per test. A test that fails is tried once more on its own before it counts. Details: t/log-<test>.txt
cd "$(dirname "$0")/.."; mkdir -p t
python3 -c "import playwright" 2>/dev/null || { echo "STOP: the tests need Playwright: pip install playwright, then playwright install chromium"; exit 1; }
if grep -lq "broker()" tests/round.py || [ "$FULL" = yes ]; then [ -d tests/node_modules/aedes ] || (cd tests && npm i --no-save --no-package-lock --silent aedes@0.51 ws >/dev/null 2>&1) || { echo "STOP: couldn't install the test relay (npm i aedes@0.51 ws in tests/)"; exit 1; }; fi
python3 build.py --dev || exit 1
# what a bad result looks like: failed checks, errors on the page, phones that disagree
BADLY='^FAIL|^Traceback|STUCK|errors:? \[.+\]|failed to agree: [1-9]|were missed: [1-9]'
one() { case $1 in engine|shanghai|lang) c="node tests/$1.test.js";; *) c="python3 tests/$1.py";; esac; timeout 240 $c >t/log-$1.txt 2>&1 && ! grep -qE "$BADLY" t/log-$1.txt && { [ $1 != smoke ] || ! grep -qvE "(^| )\[\]$" t/log-smoke.txt; }; }
S=$SECONDS; L="engine shanghai lang smoke round"; declare -A P; for t in $L; do one $t & P[$t]=$!; done
F=""; for t in $L; do wait ${P[$t]} || F="$F $t"; done
[ "$FULL" = yes ] && { one multi || F="$F multi"; L="$L multi"; }
B=""; for t in $F; do one $t || { B="$B $t"; echo "FAILED: $t"; { grep -E "$BADLY|Error" t/log-$t.txt || tail -3 t/log-$t.txt; } | head -5 | cut -c1-300; }; done
[ -z "$B" ] && echo "tests ok: $L ($((SECONDS-S)) s)" || exit 1
