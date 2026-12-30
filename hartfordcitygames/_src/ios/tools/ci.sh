#!/bin/bash
# Run by GitHub on a Mac (.github/workflows/ios.yml): builds the app, tries it in simulators and prints small pictures into the log. Never fails, so nobody gets an email; the last lines say how it went
cd "$(dirname "$0")/../.."; O=/tmp/out; mkdir -p $O; say() { echo "@@ $*"; }
xcodebuild -version; python3 -m pip install -q --break-system-packages fonttools brotli 2>&1 | tail -1; python3 ios/bundle.py || say "bundle FAILED"
B="xcodebuild -project ios/TinySchemes.xcodeproj -scheme TinySchemes -derivedDataPath /tmp/dd CODE_SIGNING_ALLOWED=NO"
$B -configuration Debug -destination 'generic/platform=iOS Simulator' build >$O/sim.log 2>&1 && say "simulator build ok" || say "simulator build FAILED"; grep -E "error:|warning:" $O/sim.log | grep -v "appintents\|Metadata" | sort -u | head -60
$B -configuration Release -destination 'generic/platform=iOS' build >$O/dev.log 2>&1 && say "iPhone build ok" || say "iPhone build FAILED"; grep -E "error:" $O/dev.log | sort -u | head -20
A=$(ls -d /tmp/dd/Build/Products/Debug-iphonesimulator/TinySchemes.app 2>/dev/null) || exit 0; du -sh "$A"; ls "$A" | head -30; plutil -p "$A/Info.plist" | grep -v "DT\|Build" | head -50
pic() { xcrun simctl io "$D" screenshot $O/$1.png >/dev/null 2>&1; sips -Z ${2:-900} -s format jpeg -s formatOptions 60 $O/$1.png --out $O/$1.jpg >/dev/null 2>&1; echo "@@PIC $1 $(base64 -i $O/$1.jpg | tr -d '\n')"; }
go() { # name, seconds, code for the games, more settings
  xcrun simctl terminate "$D" com.tinyschemes.app >/dev/null 2>&1; [ -n "$3" ] && export SIMCTL_CHILD_TINY_DO="$3" || unset SIMCTL_CHILD_TINY_DO; (xcrun simctl launch --console-pty "$D" com.tinyschemes.app $4 >$O/$1.txt 2>&1 &); sleep $2; pic $1 $5; say "$1: $(grep -v '^com.tiny\|^$' $O/$1.txt | cut -c1-300 | head -12 | tr '\n' '~')"; }
xcrun simctl list devices available | grep -E "iPhone|iPad|--" | head -30
want() { D=$(xcrun simctl list devices available | grep -E "$1" | head -1 | grep -oE "[0-9A-F-]{36}"); [ -n "$D" ] || return 1; xcrun simctl boot "$D"; xcrun simctl bootstatus "$D" -b >/dev/null 2>&1; xcrun simctl ui "$D" appearance light; xcrun simctl status_bar "$D" override --time 9:41 --batteryState charged --batteryLevel 100 --wifiBars 3 >/dev/null 2>&1; xcrun simctl install "$D" "$A"; say "device $1 $D"; }
. ios/tools/try.sh
say "finished"
