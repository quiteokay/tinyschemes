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

Q="""()=>{const B=e=>document.querySelector(e).getBoundingClientRect(),s=B('.ptb'),p=B('.con,#mid .log'),d=B('.dps'),g=B('#msg'),h=B('#mine'),o=B('#opps'),w=document.body.classList.contains('wide');const btn=[...document.querySelectorAll('#mid [data-r=deck],#mid [data-r=disc],#mid .sl,#msg button,#mine button')].every(e=>{const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e===t||e.contains(t)});return {center:Math.abs(d.left+d.right-s.left-s.right)<3&&Math.abs(d.top+d.bottom-s.top-s.bottom)<3,order:(o.bottom<=s.top+3&&s.bottom<=p.top+1&&(w||p.bottom<=g.top+1&&g.bottom<=h.top+1)),table:Math.round(s.height),handOK:h.bottom<=innerHeight+1,tappable:btn}}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; bad=[]; k=0
    for (w,h,z,np) in [(402,752,0,4),(390,664,0,6),(375,667,2,6),(320,568,0,6),(375,553,0,4),(844,390,0,4),(820,1180,0,4)]:
        m=phone(b,E,'m',w,h); m.on('response',lambda r:bad.append(r.url) if r.status>=400 else None); m.goto(U('mom/')); m.evaluate(f"localStorage.setItem('golf.tutDone.sh','true');localStorage.setItem('golf.size','{z}');localStorage.setItem('golf.surf','\"family-oak\"')"); m.reload(); m.click('.tile[data-g=shanghai]')
        while m.locator('.seat').count()<np: m.click('#adda'); m.locator('.pets button:not([disabled])').first.click()
        m.click('[data-a=solo]'); m.click('#go'); m.wait_for_timeout(500)
        for hole,hand,may in ((1,'3s 5h 8d Jc 2h 9c Kd 4s Ah',0),(5,'As 2h 3d 4c 5s 6h 7d 8c 9s Th Jd Qc',0),(7,'As 2h 3d 4c 5s 6h 7d 8c 9s Th Jd Qc Kd Tc Td1 3s 8h Ks',0)):
            m.evaluate(SET,{'hole':hole,'need':'play','fresh':0,'h':[hand]+['2s 4h']+['']*(np-2),'d':'9h'}); m.wait_for_timeout(250); r=m.evaluate(Q); ok(f'{w}x{h} size{z} {np}p round {hole} {r}',r['order'] and r['handOK'] and r['tappable'])
        m.screenshot(path=f't/x{k}.png'); k+=1; m.context.close()
    for su in ('family-oak','textured-glass'):
        m=phone(b,E,'m',402,752); m.goto(U('anthony/')); m.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); m.reload(); m.click('.tile[data-g=shanghai]'); m.click('#adda'); m.locator('.pets [data-k=rabbit]').click(); m.click('[data-a=solo]'); m.click('#go'); m.wait_for_timeout(700)
        if su=='textured-glass': m.evaluate("localStorage.setItem('golf.col','\"black\"')"); 
        m.click('#table [data-a=set]:visible'); 
        if su=='textured-glass': m.click('[data-a=col][data-k=black]')
        m.click('[data-a=surfs]'); m.wait_for_timeout(300); m.click(f'[data-a=surf][data-k={su}]'); m.wait_for_timeout(400); m.screenshot(path=f't/y0{su[0]}.png'); m.click('#ov .dnb'); m.screenshot(path=f't/y1{su[0]}.png'); m.evaluate(MK); m.wait_for_timeout(500); m.screenshot(path=f't/y2{su[0]}.png'); print(m.evaluate("[...document.querySelectorAll('.mld')].filter(e=>e.getBoundingClientRect().bottom<=document.querySelector('.mel').getBoundingClientRect().bottom+3).length"),'of 8 visible')
        m.reload(); m.wait_for_timeout(300); ok('remembered',su in m.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--surf')")); m.click('.tile[data-g=golf]'); m.click('#go'); m.wait_for_timeout(500); m.evaluate("()=>{const S=__g.G.clone(__g.T);S.phase='play';S.up=S.up.map(()=>9);S.turn=0;S.need='card';S.held={c:3,from:'deck'};S.n=5;__g.set(S,true)}"); m.wait_for_timeout(500); m.screenshot(path=f't/y3{su[0]}.png'); ok('golf hand fits',m.evaluate("document.querySelector('#mine').getBoundingClientRect().bottom<=innerHeight+1")); m.click('#bar [data-a=set]'); m.click('[data-a=surfs]'); m.click('[data-a=surf][data-k=classic]'); ok('back to classic',not m.evaluate("document.body.classList.contains('tex')")); m.context.close()
    print(bad,E); b.close()
finally: br.kill()
import cv2,numpy as np
f=lambda x:cv2.resize(cv2.imread(f't/{x}.png'),(330,617),interpolation=cv2.INTER_AREA)
cv2.imwrite('t/s_a.png',np.hstack([f(x) for x in ('y0f','y1f','y2f','y3f','y2t','y3t')]))
g=lambda x:cv2.copyMakeBorder((lambda i:i[:700])(cv2.resize(cv2.imread(f't/{x}.png'),(330,int(cv2.imread(f't/{x}.png').shape[0]*330/cv2.imread(f't/{x}.png').shape[1])))),0,max(0,700-int(cv2.imread(f't/{x}.png').shape[0]*330/cv2.imread(f't/{x}.png').shape[1])),2,2,cv2.BORDER_CONSTANT)
cv2.imwrite('t/s_b.png',np.hstack([g(f'x{i}') for i in (1,2,3,4,5,6)]))
