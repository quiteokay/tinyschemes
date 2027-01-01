#!/usr/bin/env python3
"""Is the list of games the same as in the iPhone app? Same names, lines, numbers and orders: python3 android/tests/same.py"""
import os, re, sys
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); read = lambda p: open(os.path.join(R, p), encoding='utf-8').read()
def games(s, swift):
    out = []
    for m in re.finditer(r'Game\((?:id: )?"(\w+)", (?:name: tr\()?"([^"]+)"\)?, (?:line: tr\()?"([^"]+)"\)?(.*?)\),?$', s, re.M):
        more = m[4].replace('...', '..').replace(': ', ' = ').replace('tr("', '"').replace('")', '"').replace('best = .low', 'best = Best.LOW').replace('best = .high', 'best = Best.HIGH')
        out.append((m[1], m[2], m[3], more))
    return out
def orders(s): return [re.findall(r'"(\w+)"', x) for x in re.findall(r'(?:static let|val) (?:first|solo|pair) = (?:\[|listOf\()(.*?)(?:\]|\))\.map', s)]
def rows(s): return re.findall(r'Row\((?:name: tr\()?"([^"]+)"', s)
a, b = read('ios/TinySchemes/Catalog.swift'), read('android/app/src/main/java/com/tinyschemes/app/Catalog.kt'); bad = 0
for what, f in (('games', lambda s: games(s, 0)), ('orders', orders), ('rows', rows)):
    x, y = f(a), f(b); print('ok  ' if x == y and x else 'FAIL', what, len(x))
    if x != y: bad = 1; [print('  iPhone:', p, '\n  Android:', q) for p, q in zip(x, y) if p != q]; print(len(x), len(y))
for g, *_ in games(b, 0):
    if not os.path.exists(os.path.join(R, 'ios/_web/app/tiles/%s.webp' % g)): print('FAIL no picture for', g); bad = 1
sys.exit(bad)
