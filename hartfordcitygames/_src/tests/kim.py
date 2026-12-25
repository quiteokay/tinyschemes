import sys,time; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
QC="const c=s=>s[0]==='*'?52+(+s[1]||0):'shdc'.indexOf(s[1])*13+'A23456789TJQK'.indexOf(s[0])+(s[2]?54:0);const H=s=>s?s.split(' ').map(c):[];"
SET="(o)=>{"+QC+"let S=__g.G.clone(__g.T);S.n+=20;S.hole=o.hole||1;S.scores=S.seats.map(()=>Array(S.hole-1).fill(0));S.phase='play';S.turn=o.turn||0;S.need=o.need||'play';delete S.nb;delete S.q;S.want=0;S.fresh=o.fresh===undefined?1:o.fresh;S.may={};S.tk+=1;S.from=o.from===undefined?-1:o.from;S.down=S.seats.map((_,i)=>(o.down||[])[i]||0);S.buys=S.seats.map(()=>0);S.hands=S.seats.map((_,i)=>H(o.h[i]));S.melds=(o.m||[]).map(([t,x])=>Object.assign(t==='S'?{t:'S',r:'A23456789TJQK'.indexOf(x[0]),c:H(x)}:{t:'R',lo:o.lo,s:0,c:H(x)},{o:0}));S.disc=H(o.d);const u=new Set([].concat(S.disc,...S.hands,...S.melds.map(m=>m.c)));S.deck=[...Array(108).keys()].filter(x=>!u.has(x));__g.set(S,true)}"

try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m,k=[phone(b,E,x,402,752) for x in ('mom','kim')]
    for x,w in ((m,'mom/'),(k,'kim/')): x.goto(U(w)); x.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); x.reload(); x.wait_for_timeout(600)
    ok('greets Kim: '+k.inner_text('#hello'),'Hi, Kim!' in k.inner_text('#hello')); ok('own app icon link',k.evaluate("document.querySelector('link[rel=manifest]').getAttribute('href')").endswith('/kim/app.webmanifest')); k.screenshot(path='t/k0.png')
    m.click('.tile[data-g=shanghai]'); k.wait_for_timeout(1500); k.click('#cards [data-a=join]'); m.wait_for_timeout(2500); m.click('#go'); m.wait_for_timeout(1200); ok('both at the table',k.evaluate("__g.T.seats.map(s=>s.k).join()")==m.evaluate("__g.T.seats.map(s=>s.k).join()") and 'kim' in m.evaluate("__g.T.seats.map(s=>s.k).join()")); ok('pictures load',m.evaluate("[...document.images].every(i=>i.naturalWidth>0)")); m.screenshot(path='t/k1.png'); print(E); b.close()
finally: br.kill()
import cv2,numpy as np
cv2.imwrite('t/s_k.png',np.hstack([cv2.resize(cv2.imread(f't/k{i}.png'),(402,752),interpolation=cv2.INTER_AREA) for i in (0,1)]))
