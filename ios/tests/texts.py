#!/usr/bin/env python3
"""Is every text of the app there in all five languages? python3 ios/tests/texts.py"""
import json, os, re, sys
IOS = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = IOS + '/TinySchemes'; LANGS = ('de', 'es', 'zh-Hans', 'ar'); LIT = r'"((?:[^"\\]|\\.)*)"'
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
have = json.load(open(SRC + '/Localizable.xcstrings', encoding='utf-8'))['strings']; bad = 0; spec = lambda s: sorted(re.findall(r'%(?:\d\$)?(@|lld)', s))
def fail(*a):
    global bad; bad += 1; print('FAIL', *a)
for t, f in want.items():
    if t not in have: fail(f, 'not translated:', t); continue
    L = have[t].get('localizations', {})
    for l in LANGS:
        v = L.get(l, {}).get('stringUnit', {}).get('value', '')
        if not v: fail(l, 'missing:', t)
        elif spec(v) != spec(t): fail(l, 'other values than in English:', t, '|', v)
        elif re.search('[—–]', v): fail(l, 'has a dash:', v)
for t in have:
    if t not in want: fail('no longer used:', t)
for l in ('de', 'es', 'zh', 'ar'):  # the games have the same names as in the games themselves
    lang = json.load(open(IOS + '/../hartfordcitygames/_src/src/lang/%s.json' % l, encoding='utf-8'))
    for n in re.findall(r'Game\(id: "\w+", name: tr\("([^"]+)"\)', open(SRC + '/Catalog.swift', encoding='utf-8').read()):
        v = have[n]['localizations']['zh-Hans' if l == 'zh' else l]['stringUnit']['value']
        if v != lang.get(n, n): fail(l, 'another name than in the game:', v, lang.get(n))
print(len(want), 'texts,', 'ALL OK' if not bad else '%d wrong' % bad); sys.exit(bool(bad))
