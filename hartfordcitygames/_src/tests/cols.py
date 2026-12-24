import sys; sys.path.insert(0,'t')
from lib import *
v6=open('t/v6.py').read(); exec(v6[v6.index('QC='):v6.index('try:')]); sp=open('t/space.py').read(); exec(sp[sp.index('MK='):sp.index('try:')])
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
def L(h):
    v=[int(x)/255 for x in h]; v=[x/12.92 if x<=.03928 else ((x+.055)/1.055)**2.4 for x in v]; return .2126*v[0]+.7152*v[1]+.0722*v[2]
import re
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'m',402,752); m.goto(U('mom/')); m.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); m.click('.hero [data-a=set]'); m.wait_for_timeout(200); m.screenshot(path='t/c0.png')
    for i,k in enumerate(('green','blue','purple','red','teal','black')):
        m.click(f'[data-a=col][data-k={k}]'); bg=[int(x) for x in re.findall(r'\d+',m.evaluate("getComputedStyle(document.body).backgroundColor"))[:3]]; ok(f'{k} white text contrast {1.05/(L(bg)+.05):.1f}',1.05/(L(bg)+.05)>=4.5)
    m.click('#ov .dnb'); m.reload(); m.wait_for_timeout(400); ok('remembered, status bar too',m.evaluate("document.querySelector('meta[name=theme-color]').content")=='#1d2024'); m.click('.tile[data-g=shanghai]'); m.click('#adda'); m.locator('.pets [data-k=rabbit]').click(); m.click('[data-a=solo]'); m.wait_for_timeout(200); m.screenshot(path='t/c1.png'); m.click('#go'); m.wait_for_timeout(700)
    m.evaluate(MK); m.wait_for_timeout(500); m.screenshot(path='t/c2.png')
    for i,k in enumerate(('purple','blue','red')): m.evaluate(f"localStorage.setItem('golf.col','\"{k}\"')"); m.click('#table [data-a=set]:visible'); m.click(f'[data-a=col][data-k={k}]'); m.click('#ov .dnb'); m.wait_for_timeout(300); m.screenshot(path=f't/c{3+i}.png')
    print(E); b.close()
finally: br.kill()
