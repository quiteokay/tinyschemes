import sys; sys.path.insert(0,'t')
from lib import *
import json
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
IDS='family egypt throwback mom petra classic corn christmas'.split()
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; bad=[]; m=phone(b,E,'m',390,760); m.on('response',lambda r:bad.append(r.url) if r.status>=400 else None); m.goto(U('mom/')); m.wait_for_timeout(400)
    m.click('.hero [data-a=set]'); m.click('[data-a=backs]'); m.wait_for_timeout(600); m.screenshot(path='t/k0.png'); ok('8 designs + photo, titles below',m.evaluate("[...document.querySelectorAll('.bk button')].map(b=>b.innerText.trim()).join()")=='Family,Egypt,Throwback,Mom,Petra,Classic,Corn,Christmas,+\nYour photo'); ok('all loaded, true shape',m.evaluate("[...document.querySelectorAll('.bk img')].every(i=>i.naturalWidth===320&&Math.abs(i.clientHeight/i.clientWidth-1.4)<.02)")); m.click('[data-a=close]')
    m.click('.tile[data-g=golf]'); m.click('#go'); m.wait_for_timeout(500); m.evaluate("()=>{const S=__g.G.clone(__g.T);S.phase='play';S.up=S.up.map(()=>9);S.turn=0;S.need='src';S.n=5;__g.set(S,true)}")
    for i,k in enumerate(IDS):
        m.click('#table [data-a=set]:visible'); m.click('[data-a=backs]'); m.click(f'[data-a=back][data-k={k}]'); m.click('#ov [data-a=close]'); m.wait_for_timeout(350); m.screenshot(path=f't/k{i+1}.png'); ok(k+' in golf',k in m.evaluate("getComputedStyle(document.querySelector('#mine .card:not(.up)')).backgroundImage"))
    m.click('[data-a=pause]'); m.click('#sh-pause [data-a=home]'); m.click('.tile[data-g=shanghai]'); m.click('#go'); m.wait_for_timeout(600)
    for i,k in enumerate(IDS):
        m.click('#table [data-a=set]:visible'); m.click('[data-a=backs]'); m.click(f'[data-a=back][data-k={k}]'); m.click('#ov [data-a=close]'); m.wait_for_timeout(300); m.screenshot(path=f't/l{i}.png',clip={'x':0,'y':125,'width':390,'height':125})
    m.reload(); m.wait_for_timeout(400); ok('choice remembered',m.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--back')").find('christmas')>0)
    m.evaluate("()=>{const c=document.createElement('canvas');c.width=360;c.height=504;const x=c.getContext('2d');x.fillStyle='#38a';x.fillRect(0,0,360,504);localStorage.setItem('golf.photo',JSON.stringify(c.toDataURL('image/jpeg')));localStorage.setItem('golf.back','\"photo\"')}"); m.reload(); m.wait_for_timeout(400); ok('own photo still kept and used','data:image' in m.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--back')"))
    print('missing',bad,E); b.close()
finally: br.kill()
import cv2,numpy as np
cv2.imwrite('t/s_a.png',np.hstack([cv2.resize(cv2.imread(f't/k{i}.png'),(390,760),interpolation=cv2.INTER_AREA) for i in (0,1,2,5)]))
cv2.imwrite('t/s_b.png',np.hstack([np.vstack([cv2.imread(f't/l{i}.png') for i in range(c,c+4)]) for c in (0,4)]))
