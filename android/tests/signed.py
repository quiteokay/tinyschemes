#!/usr/bin/env python3
"""Installs a signed app on the connected (simulated) phone and looks whether it runs, with the real game server: android/tests/signed.py APP.apk PICTURES
The other tests use the debug build. This one is for the small, signed build that people get."""
import os, re, subprocess, sys, time
import xml.etree.ElementTree as ET
apk, pics = sys.argv[1:3]; os.makedirs(pics, exist_ok=True)
def adb(*a): return subprocess.run(['adb', *a], capture_output=True).stdout
def look():
    adb('shell', 'uiautomator', 'dump', '/sdcard/w.xml'); s = adb('exec-out', 'cat', '/sdcard/w.xml').decode('utf-8', 'replace')
    try: return list(ET.fromstring(s).iter('node'))
    except ET.ParseError: return []
def picture(n): open(f'{pics}/{n}.png', 'wb').write(adb('exec-out', 'screencap', '-p'))
def find(what, seconds=90):
    """By its words, or by its test tag"""
    end = time.time() + seconds
    while time.time() < end:
        for n in look():
            if n.get('text', '').startswith(what) or n.get('resource-id') == what: return n
        time.sleep(1)
    picture('failed'); log = adb('logcat', '-d', '-s', 'AndroidRuntime:E', 'TinySchemes:V').decode('utf-8', 'replace')[-2500:]
    print('::error::' + f'{what} isn’t there. On the screen: {[n.get("text") for n in look() if n.get("text")][:30]}\n{log}'.replace('%', '%25').replace('\n', '%0A')); sys.exit(1)
def tap(what):
    find(what); time.sleep(1.5); a, b, c, d = map(int, re.findall(r'\d+', find(what).get('bounds'))); adb('shell', 'input', 'tap', str((a + c) // 2), str((b + d) // 2)); time.sleep(1)
for _ in range(2):  # the second time as an update
    r = subprocess.run(['adb', 'install', '-r', apk], capture_output=True, text=True); assert 'Success' in r.stdout, r.stdout + r.stderr
adb('shell', 'am', 'start', '-n', 'com.tinyschemes.app/.MainActivity')
find('Play Tiny'); time.sleep(3); picture('1 home')
tap('me'); find('Save account or log in'); picture('2 profile')  # only there once the real server has answered
adb('shell', 'input', 'keyevent', 'BACK'); tap('quick.tiny'); find('Next'); time.sleep(3); picture('3 the lesson')
print('::notice::the signed app runs')
