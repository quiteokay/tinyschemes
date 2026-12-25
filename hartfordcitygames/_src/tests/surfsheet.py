import sys; sys.path.insert(0,'t')
from lib import *
import cv2,numpy as np
port=serve(); ok=lambda n,c:print('ok  ' if c else 'FAIL',n)
Q="""()=>[...document.querySelectorAll('.sfd.t')].map(e=>{const g=getComputedStyle(e);return [g.backgroundSize,g.backgroundPosition,g.backgroundRepeat,g.backgroundImage.slice(-40)].join()})"""
G="""()=>[...document.querySelectorAll('.sfd .pc')].every(e=>{const b=e.querySelector('b').getBoundingClientRect(),s=e.querySelector('.su').getBoundingClientRect(),r=e.getBoundingClientRect();return b.top-r.top<5&&s.top>=b.bottom-3})"""
with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; seen=[]; 
    for col,z in (('black',0),('green',2)):
        m=phone(b,E,'m',402,752); m.goto(f'http://127.0.0.1:{port}/hartfordcitygames/anthony/?relay=ws://127.0.0.1:1'); m.evaluate(f"localStorage.setItem('golf.col',JSON.stringify('{col}'));localStorage.setItem('golf.size','{z}')"); m.reload(); m.click('.hero [data-a=set]'); m.click('[data-a=surfs]')
        for k in ('classic','family-oak','textured-glass','classic'):
            m.click(f'[data-a=surf][data-k={k}]'); m.wait_for_timeout(300); q=m.evaluate(Q); seen.append(str(q)); ok(f'{col} size{z} {k}: numbers clear of suits',m.evaluate(G)); m.screenshot(path=f't/ss_{k}_{z}.png')
        m.context.close()
    ok('previews never change with the choice: '+seen[0][:70],len(set(seen))==1 and 'cover' in seen[0]); print(E); b.close()
cv2.imwrite('t/ss.png',np.hstack([cv2.imread(f't/ss_{k}_{z}.png')[:1160] for k,z in (('classic',0),('family-oak',0),('classic',2))]))
