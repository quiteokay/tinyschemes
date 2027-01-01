#!/usr/bin/env python3
"""The app is in English only for now: is that so everywhere, and are its texts in order? python3 ios/tests/texts.py
--missing lists what would need a translation, if the languages in ios/translations come back"""
import json, os, re, sys
IOS = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = IOS + '/TinySchemes'; LIT = r'"((?:[^"\\]|\\.)*)"'
def used(s):
    for m in re.finditer(r'\btr\(', s):
        i, deep, inside = m.end(), 1, False; a = i
        while deep:  # up to the closing bracket
            c = s[i]
            if inside: i += c == '\\'; inside = c != '"'
            else: deep += (c == '(') - (c == ')'); inside = c == '"'
            i += 1
        part = s[a:i - 1]; first = re.match(LIT, part)
        # tr("…", values) or tr(yes ? "…" : "…")
        for t in [first[1]] if first else re.findall(r'(?:\?|:)\s*' + LIT, part): yield t.replace('\\"', '"')
want = {}
for f in sorted(os.listdir(SRC)):
    if f.endswith('.swift'):
        for t in used(open(SRC + '/' + f, encoding='utf-8').read()): want.setdefault(t, f)
if '--list' in sys.argv: print(json.dumps(list(want), ensure_ascii=False, indent=0)); sys.exit()
have = json.load(open(IOS + '/translations/Localizable.xcstrings', encoding='utf-8'))['strings']; bad = 0
if '--missing' in sys.argv: print('\n'.join(t for t in want if t not in have)); sys.exit()
def fail(*a):
    global bad; bad += 1; print('FAIL', *a)
for t, f in want.items():
    if re.search('[—–]', t): fail(f, 'has a dash:', t)
    if re.search('[ÄÖÜäöüß¿¡\u0600-\u06ff\u4e00-\u9fff]', t): fail(f, 'not English?', t)
for f in os.listdir(SRC):
    if f.endswith(('.xcstrings', '.lproj', '.strings')): fail('the app has another language:', f)
if re.search(r'knownRegions = \(\s*en,\s*Base,\s*\);', open(IOS + '/TinySchemes.xcodeproj/project.pbxproj', encoding='utf-8').read()) is None: fail('the project knows another language than English')
import plistlib  # the version for tests may also reach the test server on this Mac. Nothing else is different
one, two = (plistlib.load(open(IOS + '/Support/' + f, 'rb')) for f in ('Info.plist', 'Info-Debug.plist'))
if two.pop('NSAppTransportSecurity', 0) != {'NSAllowsLocalNetworking': True} or one != two: fail('Info.plist and Info-Debug.plist differ')
pages = open(IOS + '/_web/index.html', encoding='utf-8').read(), open(IOS + '/_web/app/party/index.html', encoding='utf-8').read()
for n in re.findall(r'Game\(id: "\w+", name: tr\("([^"]+)"\)', open(SRC + '/Catalog.swift', encoding='utf-8').read()):  # the same names as in the games themselves
    if n not in pages[0]: fail('another name than in the game:', n)
print(len(want), 'texts,', 'ALL OK' if not bad else '%d wrong' % bad); sys.exit(bool(bad))
