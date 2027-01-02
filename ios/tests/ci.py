#!/usr/bin/env python3
"""For the check on GitHub: says in a few lines what went wrong, and gives the pictures their names."""
import json, os, re, subprocess, sys
what, src = sys.argv[1:3]; here = os.getcwd() + '/'
def say(kind, s): print('::%s::%s' % (kind, s.replace('%', '%25').replace('\r', '').replace('\n', '%0A')))
if what == 'pictures':
    out = sys.argv[3]; os.makedirs(out, exist_ok=True); n = 0
    for t in json.load(open(src + '/manifest.json')):
        test = re.sub(r'.*/|\(\)$|^test', '', t.get('testIdentifier', 'x').split('/')[-1]).replace('test', '')
        for a in t['attachments']:
            f = src + '/' + a['exportedFileName']
            if not f.endswith(('.png', '.heic', '.jpeg', '.jpg')): continue
            name = re.sub(r'_\d+_[0-9A-F-]{36}\.\w+$', '', a.get('suggestedHumanReadableName', a['exportedFileName'])); name = re.sub(r'[^\w .-]', '', name)
            subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '82', f, '--out', '%s/%s - %s.jpg' % (out, test, name)], stdout=subprocess.DEVNULL); n += 1
    print(n, 'pictures'); sys.exit()
log = open(src, encoding='utf-8', errors='replace').read().replace(here, '') if os.path.exists(src) else ''
bad = sorted(set(re.findall(r'^.*?error: .*$', log, re.M)))
for b in bad[:8]: say('error', b)
if what == 'build':
    warn = sorted(set(re.findall(r'^\S+\.swift.*?warning: .*$', log, re.M)))
    if warn: say('notice', 'Warnings:\n' + '\n'.join(warn[:30]))
    print(log[-3000:] if bad else 'built'); sys.exit()
done = re.findall(r"^Test Case '-\[\S+ (\w+)\]' (passed|failed) \((.*?) seconds", log, re.M); say('notice', 'Tests:\n' + '\n'.join('%s %s (%s s)' % d for d in done))
page = sorted(set(re.findall(r'^.*TinySchemes(?: page)?:.*$', log, re.M)))
if page: say('notice', 'The app said:\n' + '\n'.join(page[:20]))
if bad:
    seen = [l[7:] for l in log.split('\n') if l.startswith('SCREEN ')]
    if seen: say('warning', 'On the screen then:\n' + '\n'.join(re.sub(r', 0x\w+', '', l) for l in seen if 'Window' in l or 'label:' in l or 'identifier:' in l)[:9000])
started = re.findall(r"^Test Case '-\[\S+ (\w+)\]' started", log, re.M); lost = [t for t in started if t not in [d[0] for d in done]]
if lost: say('warning', 'Never finished: ' + ', '.join(lost) + '\n' + '\n'.join(l[:300] for l in log.split('\n') if re.search(r'Restarting after|crash|exceeded|unexpected exit|signal |Lost connection|TEST EXECUTE|Failing tests|encountered an error', l))[:3000])
if bad or lost or not done:
    for part in re.split(r"(?=^Test Case '.*' started)", log, flags=re.M):
        if 'error: ' in part or part.startswith('Test Case') and not re.search(r"' (passed|failed)", part): say('warning', '\n'.join(part[:part.find('error: ') + 400 if 'error: ' in part else None].split('\n')[-30:])[-3500:])
    if not done: say('warning', log[-2500:])
