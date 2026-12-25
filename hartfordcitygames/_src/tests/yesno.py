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
    a.click('.tile[data-g=shanghai]'); m.wait_for_timeout(1500); m.click('#cards [data-a=join]'); a.wait_for_timeout(2500); a.click('#go'); a.wait_for_timeout(1200)
    i,j,n=a.evaluate("[__g.seat(),__g.T.seats.findIndex(s=>s.k==='mom'),__g.T.seats.length]"); print('seats',n)
    def hands(bot='3h 9d Ts 4c'): h=[bot,'6s 8s Qd 2c','4h 6d Jd 9h'][:n]; h=(h+['Td 5d 2h 8c'])[:n]; h[i]='3s 5h 8d Jc'; h[j]='2s 6h 7d Kc'; return h
    st=lambda **k:(a.evaluate(SET,dict({'hole':1,'turn':i,'need':'draw','h':hands(),'d':'9s 4d Kh'},**k)),a.wait_for_timeout(700)); L=lambda x:x.evaluate("[__g.T.last.t,__g.T.need,__g.T.turn]"); T=lambda x:x.inner_text('#msg').replace('\n',' ')
    C="c=>{const q='shdc'.indexOf(c[1])*13+'A23456789TJQK'.indexOf(c[0]);return __g.T.hands.findIndex(h=>h.includes(q))}"
    st(); m.click('[data-a=mayi]'); a.wait_for_timeout(500); print('A:',T(a),'| M:',T(m)); ok('I am asked',a.locator('[data-a=yesmay]').count()==1 and a.locator('.dps.on').count()==0); a.screenshot(path='t/yn0.png'); m.screenshot(path='t/yn1.png')
    a.click('#mid [data-r=deck]'); a.wait_for_timeout(200); ok('deck: '+a.inner_text('#toast').replace('\n',' '),L(a)[1]=='draw')
    a.wait_for_timeout(6000); ok('it waits for my answer',a.locator('[data-a=yesmay]').count()==1 and L(a)[1]=='draw')
    a.click('[data-a=yesmay]'); a.wait_for_timeout(800); ok(f'yes: Mom has it, I choose: {T(a)}',a.evaluate(C,'Kh')==j and a.locator('.dps.on').count()==1 and L(a)==['may','draw',i] and m.locator('[data-a=mayi]').count()==0); a.screenshot(path='t/yn2.png')
    a.click('#mid [data-r=disc]'); a.wait_for_timeout(500); ok('I take the 4 below it',a.evaluate(C,'4d')==i and L(a)[1]=='play'); ok('same on both',a.evaluate("JSON.stringify(__g.T.hands)")==m.evaluate("JSON.stringify(__g.T.hands)"))
    st(); m.click('[data-a=mayi]'); a.wait_for_timeout(500); a.click('[data-a=nomay]'); m.wait_for_timeout(500); ok('no: '+m.inner_text('#toast').replace('\n',' '),a.evaluate(C,'Kh')==i and m.evaluate("__g.T.buys[__g.seat()]")==0)
    st(); m.click('[data-a=mayi]'); a.wait_for_timeout(400); a.click('[data-a=yesmay]'); a.wait_for_timeout(300); t=a.evaluate("()=>{const q=performance.now();document.querySelector('[data-r=deck]').click();return [__g.T.last.t,Math.round(performance.now()-q)]}"); ok(f'yes, then the deck, at once {t}',t[0]=='draw')
    st(); m.click('[data-a=mayi]'); a.wait_for_timeout(400); m.click('[data-a=unmay]'); a.wait_for_timeout(400); ok('Mom cancels: '+T(a),a.locator('[data-a=yesmay]').count()==0 and a.locator('.dps.on').count()==1)
    st(d='Kh'); m.click('[data-a=mayi]'); a.wait_for_timeout(400); a.click('[data-a=yesmay]'); a.wait_for_timeout(2600); ok('nothing below: I get a card from the deck',L(a)==['draw','play',i])
    a.evaluate("localStorage.setItem('golf.lang',JSON.stringify('de'))"); a.reload(); a.wait_for_timeout(600); a.click('[data-a=resume]'); a.wait_for_timeout(1200); st(); m.click('[data-a=mayi]'); a.wait_for_timeout(500); print(T(a)); a.screenshot(path='t/yn3.png'); m.context.close(); a.context.close()
    # a computer asks
    m=phone(b,E,'m',375,667); m.goto(U('mom/')); m.evaluate("localStorage.setItem('golf.tutDone.sh','true');localStorage.setItem('golf.size','2')"); m.reload(); m.click('.tile[data-g=shanghai]'); m.click('[data-a=solo]'); m.click('#go'); m.wait_for_timeout(600)
    m.evaluate(SET,{'hole':1,'turn':0,'need':'draw','h':['3s 5h 8d Jc','4c 5d 9c Tc','2s 6h Kc Ks'],'d':'9s 4d Kh'}); m.wait_for_timeout(500); m.click('#mid [data-r=deck]'); m.wait_for_timeout(500); print(T(m)); ok('the computer asks when I reach for the deck',m.locator('[data-a=yesmay]').count()==1); m.screenshot(path='t/yn4.png'); m.click('[data-a=yesmay]'); m.wait_for_timeout(500); ok('and I may choose again',m.locator('.dps.on').count()==1); m.click('#mid [data-r=deck]'); m.wait_for_timeout(300); ok('deck',m.evaluate("__g.T.need")=='play')
    print(E); b.close()
finally: br.kill()
import cv2,numpy as np
def g(i):
    x=cv2.imread(f't/yn{i}.png'); x=cv2.resize(x,(390,int(x.shape[0]*390/x.shape[1])),interpolation=cv2.INTER_AREA)[:730]; return cv2.copyMakeBorder(x,0,730-x.shape[0],2,2,cv2.BORDER_CONSTANT)
cv2.imwrite('t/s_y.png',np.hstack([g(i) for i in range(5)]))
