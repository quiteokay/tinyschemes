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

try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; bad=[]; got=[]
    m=phone(b,E,'m',402,752); m.on('response',lambda r:(got.append(r.url),bad.append(r.url) if r.status>=400 else None)); m.goto(U('mom/')); m.evaluate("navigator.serviceWorker.register('/hartfordcitygames/sw.js',{scope:'/hartfordcitygames/'}).then(()=>navigator.serviceWorker.ready).then(()=>1)"); m.wait_for_timeout(1500)
    pics={u.split('/')[-1] for u in got if '/img/' in u}; ok(f'{len(pics)} pictures fetched on the home screen',len([x for x in pics if x.startswith('back-')])==8 and len([x for x in pics if x.startswith('surface')])==2)
    m.reload(); m.wait_for_timeout(1500); n=m.evaluate("caches.open('art').then(k=>k.keys()).then(a=>a.length)"); ok(f'{n} saved on the phone',n>=40)
    net=[]; m.context.on('request',lambda r:net.append(r.url) if r.service_worker and '/img/' in r.url else None); m.reload(); m.wait_for_timeout(1200); ok(f'second opening downloads {len(net)}',len(net)==0)
    m.context.set_offline(True); m.reload(); m.wait_for_timeout(700); ok('offline all there',m.evaluate("Promise.all([...document.images].map(i=>i.decode().then(()=>1,()=>0))).then(a=>a.every(x=>x))")); m.context.set_offline(False)
    # a sheet opened: painted straight away
    m.click('.hero [data-a=set]'); m.click('[data-a=backs]'); ok('card designs ready at once',m.evaluate("[...document.querySelectorAll('.bk img')].every(i=>i.complete&&i.naturalWidth>0)")); m.click('#ov [data-a=close]') 
    if m.locator('#ov [data-a=close]:visible').count(): m.click('#ov [data-a=close]')
    print('404',bad); m.context.close()
    Q="""()=>{const t=document.querySelector('#toast').getBoundingClientRect(),hit=s=>[...document.querySelectorAll(s)].some(e=>{const r=e.getBoundingClientRect();return r.width&&t.left<r.right&&t.right>r.left&&t.top<r.bottom&&t.bottom>r.top});return {opp:hit('#opps'),deck:hit('#mid .pile'),msg:hit('#msg'),melds:hit('.mld'),inside:t.left>=0&&t.right<=innerWidth,h:Math.round(t.height)}}"""
    k=0
    for (w,h,z) in [(402,752,0),(375,553,2),(844,390,0)]:
      m=phone(b,E,'m',w,h); m.goto(U('mom/')); m.evaluate(f"localStorage.setItem('golf.tutDone.sh','true');localStorage.setItem('golf.size','{z}');localStorage.setItem('golf.surf','\"family-oak\"')"); m.reload(); m.click('.tile[data-g=shanghai]'); m.click('#adda'); m.locator('.pets [data-k=bear]').click(); m.click('#go'); m.wait_for_timeout(600)
      TAKE="()=>{const S=__g.G.clone(__g.T);S.turn=0;S.need='play';S.fresh=0;__g.set(S,true)}"
      m.evaluate(SET,{'hole':3,'turn':0,'need':'draw','h':['3s 5h 8d','2s 6h 7d Kc','3h 9d Ts','4c 5c Jd'],'d':'Kc'}); m.wait_for_timeout(300)
      for st in ('empty','full'):
        if st=='full': m.evaluate(MK); m.wait_for_timeout(500)
        # the biggest message there is: tapping a card of the table without one picked / another player's pick up
        m.evaluate("()=>{const S=__g.G.clone(__g.T);S.turn=1;S.need='draw';S.want=0;S.n++;__g.set(S,true)}"); m.wait_for_timeout(200)
        m.evaluate("()=>__g.toast('Bear picked up the K♣ and laid down!',5000)"); m.wait_for_timeout(350); r=m.evaluate(Q); ok(f'{w}x{h} {st} {r}',not r['opp'] and not r['deck'] and not r['msg'] and r['inside']); m.screenshot(path=f't/p{k}.png'); k+=1
      m.context.close()
    m=phone(b,E,'m',402,752); m.goto(U('mom/')); m.click('.tile[data-g=golf]'); m.click('#go'); m.wait_for_timeout(700); m.evaluate("()=>__g.toast('Grandma’s app needs an update',5000)"); m.wait_for_timeout(300); r=m.evaluate(Q); ok(f'golf {r}',not r['opp']); m.screenshot(path='t/p6.png')
    print(E); b.close()
finally: br.kill()
import cv2,numpy as np
def g(i):
    x=cv2.imread(f't/p{i}.png'); x=cv2.resize(x,(330,int(x.shape[0]*330/x.shape[1])),interpolation=cv2.INTER_AREA)[:620]; return cv2.copyMakeBorder(x,0,620-x.shape[0],2,2,cv2.BORDER_CONSTANT)
cv2.imwrite('t/s_e.png',np.hstack([g(i) for i in (0,1,2,3,5,6)]))
