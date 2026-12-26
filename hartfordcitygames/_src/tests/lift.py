import sys,time; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
QC="const c=s=>s[0]==='*'?52+(+s[1]||0):'shdc'.indexOf(s[1])*13+'A23456789TJQK'.indexOf(s[0])+(s[2]?54:0);const H=s=>s?s.split(' ').map(c):[];"
SET="(o)=>{"+QC+"let S=__g.G.clone(__g.T);S.n+=20;S.hole=o.hole||1;S.scores=S.seats.map(()=>Array(S.hole-1).fill(0));S.phase='play';S.turn=o.turn||0;S.need=o.need||'play';delete S.nb;delete S.q;S.want=0;S.fresh=o.fresh===undefined?1:o.fresh;S.may={};S.tk+=1;S.from=o.from===undefined?-1:o.from;S.down=S.seats.map((_,i)=>(o.down||[])[i]||0);S.buys=S.seats.map(()=>0);S.hands=S.seats.map((_,i)=>H(o.h[i]));S.melds=(o.m||[]).map(([t,x])=>Object.assign(t==='S'?{t:'S',r:'A23456789TJQK'.indexOf(x[0]),c:H(x)}:{t:'R',lo:o.lo,s:0,c:H(x)},{o:0}));S.disc=H(o.d);const u=new Set([].concat(S.disc,...S.hands,...S.melds.map(m=>m.c)));S.deck=[...Array(108).keys()].filter(x=>!u.has(x));__g.set(S,true)}"

try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'m',402,752); m.goto(U('mom/')); m.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); m.click('.tile[data-g=shanghai]'); m.click('[data-a=solo]'); m.click('#go'); m.wait_for_timeout(900)
    cd=m.context.new_cdp_session(m); T=lambda t,x=0,y=0: cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
    IDS="[...document.querySelectorAll('#mine .pc')].map(e=>+e.dataset.c)"; ids=lambda:m.evaluate(IDS)
    def pos(c): return m.evaluate("c=>{const r=document.querySelector('#mine [data-c=\"'+c+'\"]').getBoundingClientRect();return [r.left+12,r.top+16]}",c)
    def dragto(c,to,shot=None):
        x,y=pos(c); X,Y=pos(to); T('touchStart',x,y)
        for k in range(1,13): T('touchMove',x+(X-x)*k/12,y+(Y-y)*k/12); m.wait_for_timeout(16)
        if shot: m.screenshot(path=shot)
        T('touchEnd'); m.wait_for_timeout(450)

    G="()=>{const d=document.querySelector('#mine .dr').getBoundingClientRect(),g=document.querySelector('.ghost .pc').getBoundingClientRect(),n=[...document.querySelectorAll('#mine .pc')],k=n.findIndex(e=>e.classList.contains('dr')),R=e=>e.getBoundingClientRect();return {k,off:Math.round(g.left+g.width/2-(d.left+d.width/2)),lift:Math.round(d.top-g.top),clear:!n[k+1]||R(n[k+1]).left>=d.right-1,left:Math.round(R(n[0]).left),right:Math.round(R(n[n.length-1]).right)}}"
    names='As 2h 3d 4c 5s 6h 7d 8c 9s Th Jd Qc Kd Tc Td1 3s 8h Ks'.split(); s=0
    for n in (3,9,13,15,18):
        m.evaluate(SET,{'hole':5,'need':'play','fresh':0,'h':[' '.join(names[:n]),'2s 6h1','3h 9d'],'d':'7s'}); m.wait_for_timeout(400); a=ids(); x,y=pos(a[1]); last=a[-1] if n<16 else a[n//2-1]; X,Y=pos(last); T('touchStart',x,y); seen=[]; bad=0
        for k in range(1,41):
            T('touchMove',x+(X-x)*k/40,y); m.wait_for_timeout(20)
            if m.locator('.ghost').count()==0: continue
            g=m.evaluate(G); seen.append(g['k']); bad+=(not -3<=g['left']) or g['right']>402
            if k==20: m.wait_for_timeout(250); g=m.evaluate(G); ok(f'{n} cards, half way {g}',abs(g['off'])<45 and g['lift']>25 and g['clear']); m.screenshot(path=f't/l{s}.png'); s+=1
        back=sum(b<a_ for a_,b in zip(seen,seen[1:])); ok(f'moves forward only {seen[::6]}',back==0 and bad==0); m.wait_for_timeout(220); T('touchEnd'); m.wait_for_timeout(60); 
        if n==9: m.screenshot(path='t/l_land.png')
        m.wait_for_timeout(400); w=a[:]; w.insert(w.index(last),w.pop(1)); ok('landed at the end, all shown',ids()==w and m.locator('.fly').count()==0 and m.evaluate("[...document.querySelectorAll('#mine .pc')].every(e=>e.style.visibility!=='hidden')"))
    # above the discard pile and a box
    m.evaluate(SET,{'hole':1,'need':'play','fresh':0,'h':['3s 5h 8d Jc 2h 9c Kd','2s 6h1','3h 9d'],'d':'7s'}); m.wait_for_timeout(400); a=ids(); x,y=pos(a[2]); q=m.locator('#mid [data-r=disc]').bounding_box(); T('touchStart',x,y); 
    for k in range(1,13): T('touchMove',x+(q['x']+30-x)*k/12,y+(q['y']+50-y)*k/12); m.wait_for_timeout(16)
    m.wait_for_timeout(250); ok('discard pile lit',m.locator('[data-r=disc].aim').count()==1); m.screenshot(path='t/l5.png'); T('touchEnd'); m.wait_for_timeout(700); ok('thrown',m.evaluate("__g.T.disc.slice(-1)[0]")==a[2] and m.locator('.aim,.ghost,.fly').count()==0)
    print(E); b.close()
finally: br.kill()
import cv2,numpy as np
f=lambda x:(lambda i:i[int(i.shape[0]*.4):])(cv2.imread(f't/{x}.png'))
A=[cv2.resize(f(x),(480,539),interpolation=cv2.INTER_AREA) for x in ('l0','l1','l3','l4','l_land','l5')]
cv2.imwrite('t/s_l.png',np.vstack([np.hstack(A[:3]),np.hstack(A[3:])]))
