import sys,time; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
QC="const c=s=>s[0]==='*'?52+(+s[1]||0):'shdc'.indexOf(s[1])*13+'A23456789TJQK'.indexOf(s[0])+(s[2]?54:0);const H=s=>s?s.split(' ').map(c):[];"
SET="(o)=>{"+QC+"let S=__g.G.clone(__g.T);S.n+=20;S.hole=o.hole||1;S.scores=S.seats.map(()=>Array(S.hole-1).fill(0));S.phase='play';S.turn=o.turn||0;S.need=o.need||'play';delete S.nb;delete S.q;S.want=0;S.fresh=o.fresh===undefined?1:o.fresh;S.may={};S.tk+=1;S.from=o.from===undefined?-1:o.from;S.down=S.seats.map((_,i)=>(o.down||[])[i]||0);S.buys=S.seats.map(()=>0);S.hands=S.seats.map((_,i)=>H(o.h[i]));S.melds=(o.m||[]).map(([t,x])=>Object.assign(t==='S'?{t:'S',r:'A23456789TJQK'.indexOf(x[0]),c:H(x)}:{t:'R',lo:o.lo,s:0,c:H(x)},{o:0}));S.disc=H(o.d);const u=new Set([].concat(S.disc,...S.hands,...S.melds.map(m=>m.c)));S.deck=[...Array(108).keys()].filter(x=>!u.has(x));__g.set(S,true)}"

try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'m',402,752); a=phone(b,E,'a',402,752); m.goto(U('mom/')); a.goto(U('anthony/')); a.wait_for_timeout(500); a.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); a.click('.tile[data-g=shanghai]'); m.wait_for_timeout(1500); m.click('#cards [data-a=join]'); m.wait_for_timeout(2500); a.click('#go'); a.wait_for_timeout(1500)
    cd=a.context.new_cdp_session(a); T=lambda t,x=0,y=0: cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
    def drop(c,sel,shot=None):
        r=a.locator(f'#mine [data-c="{c}"]').bounding_box(); q=a.locator(sel).bounding_box(); x,y,X,Y=r['x']+14,r['y']+18,q['x']+q['width']/2,q['y']+q['height']/2; T('touchStart',x,y)
        for k in range(1,13): T('touchMove',x+(X-x)*k/12,y+(Y-y)*k/12); a.wait_for_timeout(16)
        if shot: a.screenshot(path=shot)
        T('touchEnd'); a.wait_for_timeout(600)
    B={'turn':0,'need':'play','fresh':0,'hole':2,'down':[1,1,1,1],'h':['9d 7c 4d','2h 6h 6d','3h 9d1 Tc','Kd 4d1'],'m':[['S','7s 7h 7d'],['S','8h 8d 8c']],'d':'6h1'}
    a.evaluate(SET,B); a.wait_for_timeout(500); drop(39+6,'[data-r=m0]','t/r0.png'); ok('dragged onto a set',a.evaluate("__g.T.melds[0].c.length")==4)
    drop(34,'#mid [data-r=disc]','t/r1.png'); ok('dragged to the discard pile, turn over',a.evaluate("__g.T.disc.slice(-1)[0]===34&&__g.T.turn===1")); ok('no ghost',a.locator('.ghost').count()==0)
    a.evaluate(SET,dict(B,turn=1)); a.wait_for_timeout(300); drop(34,'#mid [data-r=disc]'); ok('not my turn: '+a.inner_text('#toast'),len(a.evaluate('__g.T.hands[0]'))==3)
    a.evaluate(SET,dict(B,need='draw',fresh=1)); a.wait_for_timeout(300); drop(34,'#mid [data-r=disc]'); ok('must draw first: '+a.inner_text('#toast'),a.evaluate("__g.T.need")=='draw' and len(a.evaluate('__g.T.hands[0]'))==3)
    a.evaluate(SET,dict(B,h=['7c']+B['h'][1:])); a.wait_for_timeout(300); 
    # robot
    a.evaluate("()=>{const S=__g.G.clone(__g.T),i=S.seats.findIndex(s=>s.k==='mom');S.meta.cover[i]={on:true,ts:Date.now()+1e6};S.turn=i;S.n+=3;__g.set(S)}"); a.wait_for_timeout(300); a.screenshot(path='t/r2.png'); ok('robot badge and message: '+a.inner_text('#msg'),a.locator('.so .rb').count()==1 and 'robot' in a.inner_text('#msg'))
    # going out
    a.evaluate(SET,dict(B,h=['7c 8s']+B['h'][1:])); a.wait_for_timeout(400); a.evaluate("()=>{const S=__g.G.clone(__g.T);S.log=[[0,'draw']];S.n++;__g.set(S,true)}"); drop(45,'[data-r=m0]'); drop(7,'[data-r=m1]'); a.wait_for_timeout(2500); a.screenshot(path='t/r3.png'); m.wait_for_timeout(300); m.screenshot(path='t/r4.png'); ok('no pop-up yet, winning cards lit: '+m.inner_text('#msg').replace('\n',' '),not m.is_visible('#sh-hole') and m.locator('.pc.win').count()==2)
    a.click('[data-a=scores]'); a.wait_for_timeout(200); ok('See scores opens it',a.is_visible('#sh-hole')); m.wait_for_timeout(6500); ok('opens by itself for the others',m.is_visible('#sh-hole')); print(E); b.close()
finally: br.kill()
