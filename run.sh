#!/bin/bash
# what a run does; job.json says which branch and which mode
set -o pipefail; T=$PWD/tool; O=$PWD/out; S=$PWD/site/hartfordcitygames/_src; M=$(jq -r .mode "$T/job.json"); BAD=0
t() { local n=$1; shift; if timeout 600 "$@" >"$O/$n.txt" 2>&1; then echo "ok   $n"; else echo "FAIL $n"; tail -15 "$O/$n.txt"; BAD=1; fi; }
echo "$(git -C site log --oneline -1), mode $M"; cd "$S"
if [ "$M" = rules ]; then
  t build python3 build.py --dev
  for x in engine shanghai lang goal; do t $x node tests/$x.test.js; done
  for x in $(ls server/*.test.mjs | grep -vE "/(test|flap|ident|race).test"); do t "rules-$(basename "$x" .test.mjs)" node "$x"; done
fi
exit $BAD
