import sys,time; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
QC="const c=s=>s[0]==='*'?52+(+s[1]||0):'shdc'.indexOf(s[1])*13+'A23456789TJQK'.indexOf(s[0])+(s[2]?54:0);const H=s=>s?s.split(' ').map(c):[];"
SET="(o)=>{"+QC+"let S=__g.G.clone(__g.T);S.n+=20;S.hole=o.hole||1;S.scores=S.seats.map(()=>Array(S.hole-1).fill(0));S.phase='play';S.turn=o.turn||0;S.need=o.need||'play';delete S.nb;delete S.q;S.want=0;S.fresh=o.fresh===undefined?1:o.fresh;S.may={};S.tk+=1;S.from=o.from===undefined?-1:o.from;S.down=S.seats.map((_,i)=>(o.down||[])[i]||0);S.buys=S.seats.map(()=>0);S.hands=S.seats.map((_,i)=>H(o.h[i]));S.melds=(o.m||[]).map(([t,x])=>Object.assign(t==='S'?{t:'S',r:'A23456789TJQK'.indexOf(x[0]),c:H(x)}:{t:'R',lo:o.lo,s:0,c:H(x)},{o:0}));S.disc=H(o.d);const u=new Set([].concat(S.disc,...S.hands,...S.melds.map(m=>m.c)));S.deck=[...Array(108).keys()].filter(x=>!u.has(x));__g.set(S,true)}"

try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    a,m=[phone(b,E,x,402,752) for x in ('anthony','mom')]
    for x,w in ((a,'anthony/'),(m,'mom/')): x.goto(U(w)); x.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); x.reload(); x.wait_for_timeout(500)
    a.click('.tile[data-g=shanghai]'); m.wait_for_timeout(1500); m.click('#cards [data-a=join]'); a.wait_for_timeout(2500); 
    while a.locator('.seat').count()<4: a.click('#addh')
    print(a.locator('.seat').count(),'seats'); a.wait_for_timeout(600); a.click('#go'); a.wait_for_timeout(1000)
    B={'hole':1,'turn':0,'need':'draw','h':['3s 5h 8d Jc','2s 6h 7d Td 4h','3h 9d Ts 4c','6s 8s Qd 2c'],'d':'Kh'}; St=lambda x:x.evaluate("(()=>{const S=__g.T,L=S.last;return [S.turn,S.need,S.hands.map(h=>h.length).join(),S.disc.length,L.t]})()")
    a.evaluate(SET,B); a.wait_for_timeout(900); print(St(a),a.inner_text('#msg')); a.click('#mid [data-r=disc]'); a.wait_for_timeout(700); print(St(a),a.inner_text('#msg')); a.screenshot(path='t/u0.png')
    ok('button offered',a.locator('[data-a=unback]').count()==1); m.wait_for_timeout(500); print('mom log:',m.inner_text('#mid .log').replace('\n',' ')); a.click('[data-a=unback]'); a.wait_for_timeout(500); s=St(a); ok(f'put back {s}',s[:4]==[0,'draw','4,5,4,4',1]); m.wait_for_timeout(500); print('mom:',m.inner_text('#toast'),'|',m.inner_text('#msg').replace('\n',' ')); ok('mom may still ask',m.locator('[data-a=mayi]').count()==1); m.screenshot(path='t/u1.png')
    # by throwing the same card away
    a.click('#mid [data-r=disc]'); a.wait_for_timeout(500); c=a.evaluate("__g.T.last.c"); a.click(f'[data-r=h{c}]',position={'x':8,'y':20}); a.wait_for_timeout(100); a.click('#mid [data-r=disc]'); a.wait_for_timeout(500); s=St(a); ok(f'thrown back {s}',s[:4]==[0,'draw','4,5,4,4',1])
    m.click('[data-a=mayi]'); a.wait_for_timeout(500); a.click('[data-a=yesmay]'); a.wait_for_timeout(400); a.click('#mid [data-r=deck]'); a.wait_for_timeout(7000); s=St(a); ok(f'mom got it plus two, I drew one {s}',s[:2]==[0,'play'] and m.evaluate("__g.T.hands[__g.seat()].includes(%d)&&__g.T.buys[__g.seat()]===1"%c)); ok('no button after a deck card',a.locator('[data-a=unback]').count()==0); ok('same on both',a.evaluate("JSON.stringify(__g.T.hands)")==m.evaluate("JSON.stringify(__g.T.hands)")); print('log:',a.inner_text('#mid .log').replace('\n',' ')); a.screenshot(path='t/u2.png')
    # taking and throwing another card is a normal turn
    a.evaluate(SET,B); a.wait_for_timeout(500); a.click('#mid [data-r=disc]'); a.wait_for_timeout(500); a.click('#mine .pc >> nth=0',position={'x':8,'y':20}); ok('hidden once a card is picked',a.locator('[data-a=unback]').count()==0); a.click('#mid [data-r=disc]'); a.wait_for_timeout(400); ok(f'normal turn {St(a)}',St(a)[0]!=0)
    print(E); b.close()
finally: br.kill()
