import sys,time; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
QC="const c=s=>s[0]==='*'?52+(+s[1]||0):'shdc'.indexOf(s[1])*13+'A23456789TJQK'.indexOf(s[0])+(s[2]?54:0);const H=s=>s?s.split(' ').map(c):[];"
SET="(o)=>{"+QC+"let S=__g.G.clone(__g.T);S.n+=20;S.hole=o.hole||1;S.scores=S.seats.map(()=>Array(S.hole-1).fill(0));S.phase='play';S.turn=o.turn||0;S.need=o.need||'play';delete S.nb;delete S.q;S.want=0;S.fresh=o.fresh===undefined?1:o.fresh;S.may={};S.tk+=1;S.from=o.from===undefined?-1:o.from;S.down=S.seats.map((_,i)=>(o.down||[])[i]||0);S.buys=S.seats.map(()=>0);S.hands=S.seats.map((_,i)=>H(o.h[i]));S.melds=(o.m||[]).map(([t,x])=>Object.assign(t==='S'?{t:'S',r:'A23456789TJQK'.indexOf(x[0]),c:H(x)}:{t:'R',lo:o.lo,s:0,c:H(x)},{o:0}));S.disc=H(o.d);const u=new Set([].concat(S.disc,...S.hands,...S.melds.map(m=>m.c)));S.deck=[...Array(108).keys()].filter(x=>!u.has(x));__g.set(S,true)}"
MK="""()=>{const c=s=>{if(s==='*')return 52;if(s==='*1')return 53;if(s==='*2')return 106;if(s==='*3')return 107;const r='A23456789TJQK'.indexOf(s[0]),u='shdc'.indexOf(s[1]);return u*13+r+(s[2]?54*(+s[2]):0)},H=s=>s.split(' ').map(c);
let S=__g.G.clone(__g.T);S.n+=20;S.hole=2;S.scores=[[0],[60],[5],[0]];S.phase='play';S.turn=0;S.need='play';S.want=0;S.fresh=0;S.may={};S.tk++;S.from=2;S.down=[1,1,1,1];S.buys=[0,0,0,0];S.hands=[H('9s Js'),H('4c'),H('3c 5c'),H('6c')];
const R=(o,s,lo,x)=>({t:'R',o,s,lo,c:H(x)}),T=(o,x)=>({t:'S',o,r:'A23456789TJQK'.indexOf(x[0]),c:H(x)});
S.melds=[T(1,'2s1 2h 2h1 2c 2d 2d1 2c1'),R(1,2,1,'Ad * 3d 4d 5d 6d 7d *1'),T(2,'Ks Kc Kc1'),R(2,2,11,'Jd Qd Kd *2'),T(0,'Ts Ts1 Td Th Th1'),R(0,0,1,'As 2s 3s 4s 5s 6s 7s 8s *3'),T(3,'8h 8d 8s1 8h1 8c 8d1 8c1'),R(3,0,11,'Js1 Qs Ks1 As1')];S.disc=H('6h');S.log=[[1,'draw'],[1,'toss',53],[2,'take',53],[2,'lay',53],[2,'toss',c('6h')],[3,'draw'],[3,'toss',c('6h')],[0,'draw']];
const u=new Set([].concat(S.disc,...S.hands,...S.melds.map(m=>m.c)));S.deck=[...Array(108).keys()].filter(x=>!u.has(x));__g.set(S,true);return __g.G.valid(S)}"""

MANY="""(cnt)=>{let S=__g.G.clone(__g.T);const n=S.seats.length;S.n+=20;S.hole=4;S.scores=S.seats.map(()=>[0,0,0]);S.phase='play';S.turn=0;S.need='play';S.want=0;S.fresh=0;S.may={};S.tk++;S.down=S.seats.map(()=>1);S.melds=[];for(let k=0;k<cnt;k++){const r=k%13,b=k<13?[0,1,2]:[3,54,55];S.melds.push({t:'S',o:k%n,r:r,c:b.map(q=>q<4?q*13+r:54+(q-54)*13+r)})}
const u=new Set([].concat(...S.melds.map(m=>m.c)));const left=[...Array(108).keys()].filter(x=>!u.has(x));S.hands=S.seats.map((_,i)=>left.splice(0,i?1:3));S.disc=left.splice(0,5);S.deck=left;__g.set(S,true);return __g.G.valid(S)}"""
R="""()=>{const B=e=>e.getBoundingClientRect(),p=B(document.querySelector('.ptb')),d=B(document.querySelector('.dps')),m=[...document.querySelectorAll('.mld')].map(B),hit=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1,dk=document.querySelector('.ptb').classList.contains('dk');let o=0;m.forEach((a,i)=>{if(hit(a,d)&&!dk)o++;m.forEach((b,j)=>{if(j>i&&hit(a,b))o++})});return {n:m.length,docked:dk,overlaps:o,inside:dk||m.every(a=>a.left>=p.left&&a.right<=p.right&&a.top>=p.top&&a.bottom<=p.bottom),pile:Math.round(d.width/2),mp:document.querySelector('.mel').style.getPropertyValue('--mp'),arrow:document.querySelector('#mid').classList.contains('more')}}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; k=0
    for (w,h,z,np) in [(402,752,0,4),(390,664,0,6),(375,667,2,4),(320,568,0,4),(844,390,0,4)]:
      m=phone(b,E,'m',w,h); m.goto(U('mom/')); m.evaluate(f"localStorage.setItem('golf.tutDone.sh','true');localStorage.setItem('golf.size','{z}');localStorage.setItem('golf.surf',JSON.stringify('family-oak'))"); m.reload(); m.click('.tile[data-g=shanghai]')
      while m.locator('.seat').count()<np: m.click('#adda'); m.locator('.pets button:not([disabled])').first.click()
      m.click('[data-a=solo]'); m.click('#go'); m.wait_for_timeout(500)
      for cnt in (3,6,9,12,16):
        v=m.evaluate(MANY,cnt); m.wait_for_timeout(200); r=m.evaluate(R); ok(f'{w}x{h} {r}',(v or np==6) and r['overlaps']==0 and r['inside'])
        if (w,cnt) in ((402,12),(320,6),(375,9),(844,12)): m.wait_for_timeout(400); m.screenshot(path=f't/q{k}.png'); k+=1
      m.context.close()
    m=phone(b,E,'m',402,752); m.goto(U('mom/')); m.evaluate("localStorage.setItem('golf.tutDone.sh','true');localStorage.setItem('golf.surf',JSON.stringify('family-oak'))"); m.reload(); m.click('.tile[data-g=shanghai]'); m.click('#adda'); m.locator('.pets [data-k=bear]').click(); m.click('[data-a=solo]'); m.click('#go'); m.wait_for_timeout(500)
    m.evaluate(SET,{'hole':3,'turn':0,'need':'draw','fresh':1,'h':['3s 5h 8d','2s 6h1 7d Kc','3h 9d Ts','4c 5c Jd'],'d':'Kh 4d 9s 6c Qh'}); m.wait_for_timeout(500); ok('one rectangle, nothing else lit',m.locator('.dps.on').count()==1 and m.locator('#mid .glow').count()==0); m.screenshot(path='t/q4.png')
    t=m.evaluate("()=>new Promise(r=>{const a=performance.now(),i=setInterval(()=>{if(__g.T.need==='play'||performance.now()-a>8000){clearInterval(i);r(Math.round(performance.now()-a))}},5);document.querySelector('[data-r=deck]').click()})"); print('deck tap, only computers:',t,'ms', m.evaluate("__g.T.last.t"))
    m.wait_for_timeout(600); m.click('#mine .pc >> nth=0',position={'x':8,'y':20}); m.click('#mid [data-r=disc]'); m.wait_for_timeout(190); m.screenshot(path='t/q5.png'); m.context.close()
    # two people
    a,m=[phone(b,E,x,402,752) for x in ('anthony','mom')]
    for x,w in ((a,'anthony/'),(m,'mom/')): x.goto(U(w)); x.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); x.reload(); x.wait_for_timeout(500)
    a.click('.tile[data-g=shanghai]'); m.wait_for_timeout(1500); m.click('#cards [data-a=join]'); a.wait_for_timeout(2500); a.click('#go'); a.wait_for_timeout(1000)
    CL="()=>new Promise(r=>{const a=performance.now(),i=setInterval(()=>{if(__g.T.need==='play'||performance.now()-a>9000){clearInterval(i);r(Math.round(performance.now()-a))}},5);document.querySelector('[data-r=deck]').click()})"
    ME=a.evaluate("__g.seat()"); N=a.evaluate("__g.T.seats.length"); st=lambda:a.evaluate(SET,{'hole':1,'turn':ME,'need':'draw','h':['3s 5h 8d Jc','2s 6h 7d Tc','3h 9d Ts 4c','6s 8s Qd 2c'][:N],'d':'Ks1'})
    st(); a.wait_for_timeout(1000); t=a.evaluate(CL); ok(f'after 1 s Mom still has her time: {t} ms',3500<t<5500)
    st(); a.wait_for_timeout(6200); t=a.evaluate(CL); ok(f'after 6 s: {t} ms',t<100); print(E); b.close()
finally: br.kill()
import cv2,numpy as np
def g(i):
    x=cv2.imread(f't/q{i}.png'); x=cv2.resize(x,(330,int(x.shape[0]*330/x.shape[1])),interpolation=cv2.INTER_AREA)[:620]; return cv2.copyMakeBorder(x,0,620-x.shape[0],2,2,cv2.BORDER_CONSTANT)
cv2.imwrite('t/s_q.png',np.hstack([g(i) for i in range(6)]))
