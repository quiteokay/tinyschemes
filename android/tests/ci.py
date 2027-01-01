#!/usr/bin/env python3
"""For the check on GitHub: says in a few lines what went wrong: python3 android/tests/ci.py build|test LOG"""
import os, re, sys
what, src = sys.argv[1:3]
def say(kind, s): print('::%s::%s' % (kind, s.replace('%', '%25').replace('\r', '').replace('\n', '%0A')))
log = open(src, encoding='utf-8', errors='replace').read().replace(os.getcwd() + '/', '') if os.path.exists(src) else ''
if what == 'build':
    bad = sorted(set(re.findall(r'^e: .*$', log, re.M)), key=log.index); warn = sorted(set(re.findall(r'^w: .*$', log, re.M)))
    cut = lambda l: re.sub(r'^([ew]): file://\S*/java/com/tinyschemes/app/', r'\1: ', l)
    for i in range(0, min(len(bad), 60), 10): say('error', '\n'.join(map(cut, bad[i:i + 10])))
    i = log.find('What went wrong')
    if i >= 0: say('error', log[i:i + 3500])
    lint = re.findall(r'^\S+:\d+: (?:Error|Warning): .*$', log, re.M)
    if lint: say('warning', '\n'.join(lint[:25]))
    if warn: say('notice', 'Warnings:\n' + '\n'.join(map(cut, warn[:30])))
else:
    done = re.findall(r'INSTRUMENTATION_STATUS: test=(\w+)\nINSTRUMENTATION_STATUS_CODE: (-?\d+)', log); end = [(t, c) for t, c in done if c != '1']
    say('notice', 'Tests:\n' + '\n'.join('%s %s' % (t, 'passed' if c == '0' else 'FAILED') for t, c in end))
    for s in re.findall(r'INSTRUMENTATION_STATUS: stack=(.*?)\nINSTRUMENTATION_STATUS: ', log, re.S)[:6]: say('error', s[:2500])
    started = {t for t, c in done if c == '1'} - {t for t, c in end}
    if started: say('error', 'Never finished: ' + ', '.join(started))
    if not done: say('error', log[-3000:] or 'no log')
    sys.exit(0 if end and not started and all(c == '0' for _, c in end) else 1)
