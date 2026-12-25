import sys; sys.path.insert(0,'t')
from lib import *
import cv2,numpy as np
port=serve(); ok=lambda n,c:print('ok  ' if c else 'FAIL',n)
Q="const c=s=>s[0]==='*'?52+(+s[1]||0):'shdc'.indexOf(s[1])*13+'A23456789TJQK'.indexOf(s[0])+(s[2]?54:0);const H=s=>s?s.split(' ').map(c):[];"
EN="(o)=>{"+Q+"const S=__g.G.clone(__g.T);S.hole=o.hole;S.phase=o.hole===7?'done':'holeend';S.scores=S.seats.map((_,j)=>Array(o.hole).fill(20+j*30));S.out=1;S.hands=o.h.map(H);S.down=o.d;S.n+=60;__g.set(S,true)}"
with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    for k,(w,h,z,l,o) in enumerate([(402,752,0,'en',{'hole':7,'h':['7h 8h 8d 9s 9h 9d Ts Td Js Jd Qs Qd Ks Kd','','2s 3s 4s 5s 7s 7h Th Th1 Jh Kh *'],'d':[0,1,0]}),(402,752,0,'en',{'hole':2,'h':['As 2s 3s Kd Qd 4h 4d 9c 4s','','5h Kc'],'d':[0,1,1]}),(375,667,2,'de',{'hole':4,'h':['7h 7d 7c 2c 2h 9s Jd Jc Kd','','5h 5s 5d 8h 8c 8s Ks Kh Kc'],'d':[0,1,0]})]):
        m=phone(b,E,'m',w,h); m.goto(f'http://127.0.0.1:{port}/hartfordcitygames/anthony/?relay=ws://127.0.0.1:1'); m.evaluate(f"localStorage.setItem('golf.tutDone.sh','true');localStorage.setItem('golf.size','{z}');localStorage.setItem('golf.lang',JSON.stringify('{l}'))"); m.reload(); m.click('.tile[data-g=shanghai]'); m.click('[data-a=solo]'); m.click('#go'); m.wait_for_timeout(500); m.evaluate(EN,o); m.wait_for_timeout(300)
        if m.locator('[data-a=scores]').count(): m.click('[data-a=scores]')
        m.wait_for_timeout(3500); r=m.evaluate("[...document.querySelectorAll('.shr')].map(e=>[e.querySelectorAll('.gap').length,e.querySelector('.nm').innerText.replace(/\\n/g,', '),[...e.querySelectorAll('.fan')].every(f=>f.getBoundingClientRect().right<=innerWidth-16)])"); print(r); ok('gaps match the words and all fits',all(x[2] and (x[0]==0 or str(x[0])+' ' in x[1].split(', ')[-1]) for x in r)); m.screenshot(path=f't/hd{k}.png'); m.context.close()
    print(E); b.close()
def g(i):
    x=cv2.imread(f't/hd{i}.png'); x=cv2.resize(x,(480,int(x.shape[0]*480/x.shape[1])),interpolation=cv2.INTER_AREA)[:900]; return cv2.copyMakeBorder(x,0,900-x.shape[0],2,2,cv2.BORDER_CONSTANT)
cv2.imwrite('t/s_h.png',np.hstack([g(i) for i in range(3)]))
