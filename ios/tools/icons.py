#!/usr/bin/env python3
"""The ready ants (READY in hartfordcitygames/_src/src/ants.js) as app icons people can pick in the app.

    python3 ios/tools/icons.py            draws them again, after a change to the ants (needs playwright and pillow; CHROMIUM: another browser)
    python3 ios/tools/icons.py --check    are there as many icons as ants, with the same names everywhere, full and without transparency?
    python3 ios/tools/icons.py --app X    the same for a finished app (X: the path to TinySchemes.app, built for a real iPhone)
"""
import json, os, plistlib, re, struct, subprocess, sys

IOS = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ROOT = os.path.dirname(IOS)
ART = ROOT + '/hartfordcitygames/_src/src/ants.js'; ASSETS = IOS + '/TinySchemes/Assets.xcassets'
READY = [(n, 'ants' + k) for n, k in re.findall(r"\['([^']+)', '([a-z]{5})'\]", re.search(r'var READY = \[(.*?)\]\.map', open(ART).read()).group(1))]
NAMES = ['Icon-' + n.title().replace(' ', '') for n, _ in READY]


def png(path):  # width, height, kind (2: colors without transparency)
    d = open(path, 'rb').read(33)
    return struct.unpack('>II', d[16:24]) + (d[25],)


def check():
    bad = []
    for n in NAMES:
        p = f'{ASSETS}/{n}.appiconset/icon.png'
        if not os.path.exists(p) or png(p) != (1024, 1024, 2): bad.append(f'{n}: needs a picture of 1024 x 1024 without transparency')
    there = sorted(x[:-11] for x in os.listdir(ASSETS) if x.startswith('Icon-'))
    if there != sorted(NAMES): bad.append(f'the asset catalog has {there}')
    for m in re.findall(r'ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = "([^"]*)"', open(IOS + '/TinySchemes.xcodeproj/project.pbxproj').read()) or ['']:
        if m.split() != NAMES: bad.append('the project lists ' + m)
    swift = re.findall(r'AppIcon\(name: tr\("([^"]+)"\), ant: "(\w+)"\)', open(IOS + '/TinySchemes/Icons.swift').read())
    if swift != READY: bad.append(f'Icons.swift has {swift}')
    return bad


def app(path):
    bad = []; I = plistlib.load(open(path + '/Info.plist', 'rb')); A = I.get('CFBundleIcons', {}).get('CFBundleAlternateIcons', {})
    if sorted(A) != sorted(NAMES): bad.append(f'the app’s Info.plist has {sorted(A)}')
    if not I.get('CFBundleIcons', {}).get('CFBundlePrimaryIcon', {}).get('CFBundleIconFiles'): bad.append('no usual icon')
    # the App Store looks for every one of them in the finished catalog (ITMS-90895 and 90890)
    car = json.loads(subprocess.run(['xcrun', 'assetutil', '--info', path + '/Assets.car'], capture_output=True, text=True, check=True).stdout)
    # Xcode keeps one big picture of each and the phone makes the sizes, so each has to be there in the same way as the usual icon
    kinds = lambda n: sorted({(x.get('AssetType'), x.get('PixelWidth') or 0, x.get('Idiom')) for x in car if x.get('Name') == n})
    if not any(w >= 1024 for _, w, _ in kinds('AppIcon')): bad.append(f'the usual icon is in the catalog as {kinds("AppIcon")}')
    for n in NAMES:
        if A.get(n, {}).get('CFBundleIconName') != n: bad.append(f'{n}: the Info.plist says {A.get(n)}')
        if kinds(n) != kinds('AppIcon'): bad.append(f'{n}: in the catalog as {kinds(n)}, the usual icon as {kinds("AppIcon")}')
    return bad


def draw():
    from PIL import Image
    from playwright.sync_api import sync_playwright
    import io
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM')); m = b.new_page(viewport={'width': 1024, 'height': 1024}); m.add_script_tag(content=open(ART).read())
        for (name, ant), n in zip(READY, NAMES):
            # the ants are made for a round picture. A square one with round corners has more room, so they can be a little bigger
            m.evaluate("a=>{document.body.style.margin=0;document.body.innerHTML=Ants.svg(a).replace('viewBox=\"0 0 400 400\"','viewBox=\"18 18 364 364\"').replace('width=\"256\" height=\"256\"','width=\"1024\" height=\"1024\" style=\"display:block\"')}", ant)
            d = f'{ASSETS}/{n}.appiconset'; os.makedirs(d, exist_ok=True); Image.open(io.BytesIO(m.screenshot())).convert('RGB').save(d + '/icon.png', optimize=True)
            json.dump({'images': [{'filename': 'icon.png', 'idiom': 'universal', 'platform': 'ios', 'size': '1024x1024'}], 'info': {'author': 'xcode', 'version': 1}}, open(d + '/Contents.json', 'w'), indent=2)
        b.close()


if '--app' in sys.argv: bad = app(sys.argv[sys.argv.index('--app') + 1])
elif '--check' in sys.argv: bad = check()
else: draw(); bad = check()
print('\n'.join('FAIL ' + x for x in bad) or f'{len(NAMES)} app icons, ALL OK'); sys.exit(bool(bad))
