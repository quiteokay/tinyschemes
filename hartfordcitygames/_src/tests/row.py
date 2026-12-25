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

ALL='As 2h 3d 4c 5s 6h 7d 8c 9s Th Jd Qc Kd Tc Td1 3s 8h Ks'.split()
Q="()=>{const c=[...document.querySelectorAll('#mine .pc')],R=[...document.querySelectorAll('#mine .hr')],b=c.map(e=>e.querySelector('b').getBoundingClientRect()),r=c.map(e=>e.getBoundingClientRect());let hid=0;b.forEach((x,i)=>{const n=r[i+1];if(n&&Math.abs(n.top-r[i].top)<20&&x.right>n.left+2)hid++});return {rows:R.length,step:Math.round((r[1]||r[0]).left-r[0].left),hidden:hid,inside:r[0].left>=0&&r.every(q=>q.right<=innerWidth+1&&q.bottom<=innerHeight+1),mel:(document.querySelector('.mld .pc.m')||{}).clientWidth}}"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; k=0
    for (w,h,z) in [(402,752,0),(375,667,0),(402,752,2),(320,568,0),(844,390,0)]:
        m=phone(b,E,'m',w,h); m.goto(U('mom/')); m.evaluate(f"localStorage.setItem('golf.tutDone.sh','true');localStorage.setItem('golf.size','{z}')"); m.reload(); m.click('.tile[data-g=shanghai]'); m.click('[data-a=solo]'); m.click('#go'); m.wait_for_timeout(600)
        for n in (3,9,10,12,13,15,18):
            m.evaluate(SET,{'hole':5,'need':'play','fresh':0,'h':[' '.join(ALL[:n]),'2s 4h','4d'],'d':'9h'}); m.wait_for_timeout(250); r=m.evaluate(Q); ok(f'{w}x{h} size{z} {n} cards {r}',r['inside'] and r['hidden']==0)
            if (w,z)in((402,0),(402,2)) and n in (10,13,15): m.screenshot(path=f't/w{k}.png'); k+=1
        m.context.close()
    m=phone(b,E,'m',402,752); m.goto(U('anthony/')); m.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); m.click('.tile[data-g=shanghai]'); m.click('#adda'); m.locator('.pets [data-k=rabbit]').click(); m.click('[data-a=solo]'); m.click('#go'); m.wait_for_timeout(700); m.evaluate(MK); m.wait_for_timeout(500); m.screenshot(path='t/w6.png'); print(m.evaluate(Q)); m.context.close()
    # cancelling
    m=phone(b,E,'m2'); a=phone(b,E,'a'); m.goto(U('mom/')); a.goto(U('anthony/')); a.wait_for_timeout(500); a.click('.tile[data-g=shanghai]'); [a.locator('#lobby [data-a=unseat]').first.click() for _ in range(2)]; m.wait_for_timeout(1500); m.click('#cards [data-a=join]'); m.wait_for_timeout(2500); a.click('#go'); a.wait_for_timeout(1200)
    G={'turn':0,'need':'draw','h':['2s 5h 9d Kc','3h 7s 7d Jc'],'d':'7h'}; a.evaluate(SET,G); m.wait_for_timeout(700); m.click('[data-a=mayi]'); m.wait_for_timeout(200); m.screenshot(path='t/w7.png'); a.click('#mid [data-r=deck]'); a.wait_for_timeout(2000); ok('deck waits 3 s after a May I',a.evaluate('__g.T.want')==1); m.click('[data-a=unmay]'); a.wait_for_timeout(1400); ok('cancelled: no cards, turn goes on',a.evaluate("__g.T.hands[1].length===4&&__g.T.need==='play'")); 
    a.evaluate(SET,G); m.wait_for_timeout(700); m.click('[data-a=mayi]'); a.click('#mid [data-r=deck]'); a.wait_for_timeout(4200); ok('not cancelled: gets 3 cards',m.evaluate("__g.T.hands[1].length")==7); print(E); b.close()
finally: br.kill()
