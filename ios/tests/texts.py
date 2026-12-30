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
for k in ('turn', 'join'):  # these come from the game server, see hartfordcitygames/_src/server/src/push.js
    want['push.%s.title' % k] = 'push'
    for g in json.loads(re.search(r"KNOWN = (\[[^\]]+\])", open(IOS + '/../hartfordcitygames/_src/server/src/push.js', encoding='utf-8').read())[1].replace("'", '"')) + ['any']: want['push.%s.%s' % (k, g)] = 'push'
if '--list' in sys.argv: print(json.dumps(list(want), ensure_ascii=False, indent=0)); sys.exit()
have = json.load(open(SRC + '/Localizable.xcstrings', encoding='utf-8'))['strings']; bad = 0; spec = lambda s: sorted(re.findall(r'%(?:\d\$)?(@|lld)', s))
def fail(*a):
    global bad; bad += 1; print('FAIL', *a)
for t, f in want.items():
    if t not in have: fail(f, 'not translated:', t); continue
    L = have[t].get('localizations', {})
    for l in LANGS + (('en',) if t.startswith('push.') else ()):
        v = L.get(l, {}).get('stringUnit', {}).get('value', '')
        if not v: fail(l, 'missing:', t)
        elif not t.startswith('push.') and spec(v) != spec(t): fail(l, 'other values than in English:', t, '|', v)
        elif re.search('[—–]', v): fail(l, 'has a dash:', v)
for t in have:
    if t not in want: fail('no longer used:', t)
names = json.load(open(IOS + '/tools/names.json', encoding='utf-8'))
for n in names.values():  # the same name as in the game itself
    for l in ('de', 'es', 'zh', 'ar'):
        v = have[n['en']]['localizations']['zh-Hans' if l == 'zh' else l]['stringUnit']['value']
        if v != n[l]: fail(l, 'another name than in the game:', v, n[l])
print(len(want), 'texts,', 'ALL OK' if not bad else '%d wrong' % bad); sys.exit(bool(bad))
