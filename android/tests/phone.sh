#!/bin/bash
# Tries the app on the connected (simulated) phone: android/tests/phone.sh APP.apk TEST.apk PICTURES test1 test2 ...
# For Android Studio: start an emulator first. Needs adb and node
here=$(cd "$(dirname "$0")/../.." && pwd); app=$1; test=$2; pics=$3; shift 3; mkdir -p "$pics"; log=/tmp/test.log; : > $log
LOG=1 RATINGS_EMAIL=owner@example.com FRIEND=1 node --no-warnings "$here/ios/tools/devserver.mjs" 8799 > /tmp/server.log 2>&1 & srv=$!
adb install -r "$app" > /dev/null && adb install -r "$test" > /dev/null || echo "could not install" >> $log
for a in window_animation_scale transition_animation_scale animator_duration_scale; do adb shell settings put global $a 1; done
adb reverse tcp:8799 tcp:8799 > /dev/null
adb logcat -c
if [ "$*" = store ]; then # pictures for the Play Store: 9 to 16, and nothing but the time at the top
  adb shell wm size 1080x1920; adb shell wm density 420; adb shell settings put global sysui_demo_allowed 1; d="adb shell am broadcast -a com.android.systemui.demo -e command"
  for c in "enter" "clock -e hhmm 1200" "notifications -e visible false" "battery -e level 100 -e plugged false" "network -e wifi show -e level 4 -e mobile hide"; do $d $c > /dev/null; done; sleep 5
fi
for t in "$@"; do
  adb shell pm clear com.tinyschemes.app > /dev/null
  timeout 900 adb shell am instrument -w -r -e class com.tinyschemes.app.AppTest#$t com.tinyschemes.app.test/androidx.test.runner.AndroidJUnitRunner >> $log 2>&1
  adb pull /sdcard/Android/data/com.tinyschemes.app/files/. "$pics" > /dev/null 2>&1
  adb shell am force-stop com.tinyschemes.app
done
adb logcat -d -s TinySchemes:V AndroidRuntime:E chromium:I > /tmp/phone.log
kill $srv 2> /dev/null || echo "::error::the game server on this computer had stopped: $(tail -c 1500 /tmp/server.log | tr '\n' ' ')"
[ "$*" != offWhilePlaying ] || echo "::notice::asked and switched: $(grep -E "GET /now|teeny/switch" /tmp/server.log | cut -c1-60 | tr "\n" ";")"
