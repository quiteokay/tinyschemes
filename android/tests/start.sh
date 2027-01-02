#!/bin/bash
# Starts a simulated phone on one of GitHub's machines: IMAGE=system-images;... KIND=pixel_9 android/tests/start.sh
set -E; mkdir -p $ANDROID_AVD_HOME; touch /tmp/{sdk,avd,emu}.log
trap 'echo "::error::line $LINENO: $(tail -qc 900 /tmp/sdk.log /tmp/avd.log /tmp/emu.log | tr "\n\r" "  ")"; exit 1' ERR
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules > /dev/null && sudo udevadm control --reload-rules && sudo udevadm trigger --name-match=kvm
T=$ANDROID_HOME/cmdline-tools/latest/bin
$T/sdkmanager --install emulator "$IMAGE" < /dev/null > /tmp/sdk.log 2>&1 || { echo "::error::$(tail -c 1500 /tmp/sdk.log | tr '\n' ' ')"; exit 1; } # its licenses are accepted on GitHub's machines already; a new one would stop here
[ $KIND = small ] && D=small_phone || D=$KIND
echo no | $T/avdmanager create avd -n phone -k "$IMAGE" -d $D > /tmp/avd.log 2>&1 || echo no | $T/avdmanager create avd -n phone -k "$IMAGE" -d pixel_5 >> /tmp/avd.log 2>&1
echo 'hw.keyboard=no' >> $ANDROID_AVD_HOME/phone.avd/config.ini
nohup $ANDROID_HOME/emulator/emulator -avd phone -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 4096 -cores 4 > /tmp/emu.log 2>&1 &
A=$ANDROID_HOME/platform-tools; echo "$A" >> $GITHUB_PATH
for i in $(seq 90); do [ "$($A/adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 4; done
[ "$i" = 90 ] && { echo "::error::no phone: $(tail -c 1500 /tmp/emu.log /tmp/avd.log | tr '\n' ' ')"; exit 1; }
sleep 15; echo "::notice::$($A/adb shell getprop ro.build.version.release) $($A/adb shell wm size) web view $($A/adb shell dumpsys webviewupdate | grep -m1 'Current WebView')"
