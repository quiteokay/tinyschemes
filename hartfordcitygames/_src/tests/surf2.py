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

Q="""()=>{const B=e=>document.querySelector(e).getBoundingClientRect(),s=B('.ptb'),p=B('.sp'),g=B('#msg'),h=B('#mine'),o=B('#opps'),w=document.body.classList.contains('wide');const btn=[...document.querySelectorAll('#mid [data-r=deck],#mid [data-r=disc],#mid .sl,#msg button,#mine button')].every(e=>{const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e===t||e.contains(t)});return {order:w?(p.bottom<=s.top+1):(o.bottom<=s.top+3&&s.bottom<=p.top+1&&p.bottom<=g.top+1&&g.bottom<=h.top+1),table:Math.round(s.height),handOK:h.bottom<=innerHeight+1,tappable:btn}}"""

try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    m=phone(b,E,'m',375,667); m.goto(U('mom/')); m.evaluate("localStorage.setItem('golf.surf','\"textured-glass\"');localStorage.setItem('golf.lang','\"de\"')"); m.reload(); m.click('.tile[data-g=shanghai]'); m.click('#adda'); m.locator('.pets [data-k=rabbit]').click(); m.click('[data-a=solo]'); m.click('#go'); m.wait_for_timeout(900); m.screenshot(path='t/z0.png')
    for n in (1,2,3):
        c=m.locator('#coach button:visible'); 
        if c.count(): c.last.click(); m.wait_for_timeout(500)
    m.screenshot(path='t/z1.png')
    m.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); m.reload(); m.wait_for_timeout(400); m.click('#go') if m.locator('#go').is_visible() else None; m.wait_for_timeout(600)
    print('table view',m.locator('#table').is_visible(), m.locator('.ptb').count())
    if not m.locator('.ptb').count(): m.click('.tile[data-g=shanghai]'); m.click('#go'); m.wait_for_timeout(600)
    m.set_viewport_size({'width':375,'height':560}); m.evaluate(MK); m.wait_for_timeout(600); m.screenshot(path='t/z2.png'); ok('scroll hint',m.evaluate("document.querySelector('#mid').classList.contains('more')"))
    m.evaluate("document.querySelector('.mel').scrollTop=9999"); m.wait_for_timeout(300); ok('hint gone at end',not m.evaluate("document.querySelector('#mid').classList.contains('more')"))
    m.set_viewport_size({'width':375,'height':667}); m.click('#table [data-a=set]:visible'); m.wait_for_timeout(300); m.screenshot(path='t/z3.png'); m.click('[data-a=surfs]'); m.wait_for_timeout(300); m.screenshot(path='t/z4.png')
    IM="async()=>{const i=new Image();i.src=getComputedStyle(document.documentElement).getPropertyValue('--surf').replace(/^\\s*url\\(\"?|\"?\\)\\s*$/g,'');try{await i.decode();return i.naturalWidth}catch(e){return 0}}"
    m.evaluate("navigator.serviceWorker.register('/hartfordcitygames/sw.js',{scope:'/hartfordcitygames/'}).then(()=>navigator.serviceWorker.ready).then(()=>1)"); m.wait_for_timeout(800); m.reload(); m.wait_for_timeout(1200); print('sw',m.evaluate("!!navigator.serviceWorker.controller")); m.context.set_offline(True); m.reload(); m.wait_for_timeout(600); ok('offline picture',m.evaluate(IM)==884); m.context.close()
    m=phone(b,E,'m',402,752); m.context.route('**/surface-*',lambda r:r.abort()); m.goto(U('mom/')); m.evaluate("localStorage.setItem('golf.tutDone.sh','true');localStorage.setItem('golf.surf','\"family-oak\"')"); m.reload(); m.click('.tile[data-g=shanghai]'); m.click('#adda'); m.locator('.pets [data-k=rabbit]').click(); m.click('[data-a=solo]'); m.click('#go'); m.wait_for_timeout(600); m.evaluate(MK); m.wait_for_timeout(500); m.screenshot(path='t/z5.png')
    print([e for e in E if 'surface' not in str(e)][:5]); b.close()
finally: br.kill()
import cv2,numpy as np
def g(i):
    x=cv2.imread(f't/z{i}.png'); x=cv2.resize(x,(330,int(x.shape[0]*330/x.shape[1])),interpolation=cv2.INTER_AREA)[:620]; return cv2.copyMakeBorder(x,0,620-x.shape[0],2,2,cv2.BORDER_CONSTANT)
cv2.imwrite('t/s_c.png',np.hstack([g(i) for i in range(6)]))
