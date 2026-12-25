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
    b=p.chromium.launch(); E=[]
    for i,(w,h,z) in enumerate([(402,752,0),(390,664,0),(375,667,2),(320,568,0),(844,390,0)]):
        m=phone(b,E,'m',w,h); m.goto(U('anthony/')); m.evaluate(f"localStorage.setItem('golf.tutDone.sh','true');localStorage.setItem('golf.size','{z}')"); m.reload(); m.click('.tile[data-g=shanghai]'); m.click('#adda'); m.locator('.pets [data-k=rabbit]').click(); m.click('[data-a=solo]'); m.click('#go'); m.wait_for_timeout(700)
        v=m.evaluate(MK); m.wait_for_timeout(600); q=m.evaluate("()=>{const e=document.querySelector('.mel'),b=e.getBoundingClientRect(),n=[...e.children].filter(c=>c.getBoundingClientRect().bottom<=b.bottom+3).length;return {fit:n+' of '+e.children.length,area:Math.round(b.height),squeezed:e.classList.contains('cr'),arrow:document.querySelector('#mid').classList.contains('more'),handOK:document.querySelector('#mine').getBoundingClientRect().bottom<=innerHeight+1}}"); ok(f'{w}x{h} size {z} {q}',v and q['handOK'] and (q['arrow'] or q['fit']=='8 of 8')); m.screenshot(path=f't/sp{i}.png'); (m.click('.log'),m.wait_for_timeout(300),m.screenshot(path='t/sq0.png'),m.click('#ov [data-a=close]'),m.click('#table [data-a=set]:visible'),m.wait_for_timeout(300),m.screenshot(path='t/sq1.png'),m.evaluate("document.querySelector('.sheet').scrollTop=9999"),m.wait_for_timeout(200),m.screenshot(path='t/sq2.png'),ok('  Done stays on screen',m.evaluate("document.querySelector('.dnb').getBoundingClientRect().top>=0")),m.click('#ov [data-a=close]')) if i==0 else 0
        m.click('#mine [data-c="8"]'); m.wait_for_timeout(300); ok('  run that takes the 9 is in view',m.evaluate("()=>{const g=document.querySelector('.mld.glow').getBoundingClientRect(),b=document.querySelector('.mel').getBoundingClientRect();return g.top>=b.top-3&&g.bottom<=b.bottom+3}")); m.context.close()
    print(E); b.close()
finally: br.kill()
