import sys,time; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
QC="const c=s=>s[0]==='*'?52+(+s[1]||0):'shdc'.indexOf(s[1])*13+'A23456789TJQK'.indexOf(s[0])+(s[2]?54:0);const H=s=>s?s.split(' ').map(c):[];"
SET="(o)=>{"+QC+"let S=__g.G.clone(__g.T);S.n+=20;S.hole=o.hole||1;S.scores=S.seats.map(()=>Array(S.hole-1).fill(0));S.phase='play';S.turn=o.turn||0;S.need=o.need||'play';S.want=0;S.fresh=o.fresh===undefined?1:o.fresh;S.may={};S.tk+=1;S.from=o.from===undefined?-1:o.from;S.down=S.seats.map((_,i)=>(o.down||[])[i]||0);S.buys=S.seats.map(()=>0);S.hands=S.seats.map((_,i)=>H(o.h[i]));S.melds=(o.m||[]).map(([t,x])=>Object.assign(t==='S'?{t:'S',r:'A23456789TJQK'.indexOf(x[0]),c:H(x)}:{t:'R',lo:o.lo,s:0,c:H(x)},{o:0}));S.disc=H(o.d);const u=new Set([].concat(S.disc,...S.hands,...S.melds.map(m=>m.c)));S.deck=[...Array(108).keys()].filter(x=>!u.has(x));__g.set(S,true)}"

try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'m'); a=phone(b,E,'a'); m.goto(U('mom/')); m.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); a.goto(U('anthony/')); a.wait_for_timeout(500); a.click('.tile[data-g=shanghai]'); m.wait_for_timeout(1500); m.click('#cards [data-a=join]'); m.wait_for_timeout(2500); a.click('#go'); a.wait_for_timeout(1500)
    BASE={'turn':0,'need':'play','fresh':0,'down':[1,1,1,1],'h':['5h 2c 9d Kd','2s 6h 7d','3h 9d1 Ts','Ks 4d']}
    a.evaluate(SET,dict(BASE,m=[['S','7s 7c 7d1']],d='3c')); a.evaluate("()=>{const S=__g.G.clone(__g.T),pull=c=>{const i=S.deck.indexOf(c);if(i<0)throw c;S.deck.splice(i,1);return c};S.melds.push({t:'R',s:1,lo:4,o:1,c:[pull(16),pull(52),pull(18+54),pull(19)]},{t:'R',s:0,lo:5,o:2,c:[pull(4),pull(5),pull(6+54),pull(7)]});S.n++;__g.set(S,true)}"); a.wait_for_timeout(600)
    ok('state valid',a.evaluate("__g.G.valid(__g.T)")); a.click('[data-r=m1]'); a.wait_for_timeout(200); print('  ',a.inner_text('#toast'))
    a.click('#mine [data-c="17"]'); a.wait_for_timeout(150); ok('only the run with the joker glows',a.evaluate("[...document.querySelectorAll('.mld')].map(e=>e.classList.contains('glow')).join()")=='false,true,false'); a.click('[data-r=m1]'); a.wait_for_timeout(300); a.screenshot(path='t/j1.png'); print('  ',a.inner_text('#msg')); ok('now the other two glow',a.evaluate("[...document.querySelectorAll('.mld')].map(e=>e.classList.contains('glow')).join()")=='true,false,true')
    a.click('[data-a=jkno]'); ok('cancel keeps the card',a.evaluate("__g.T.hands[0].length")==4); a.click('[data-r=m1]') if a.locator('#mine .up').count() else None; a.wait_for_timeout(150); a.click('[data-r=m2]'); m.wait_for_timeout(700); m.screenshot(path='t/j2.png')
    ok('joker moved, everyone sees it',m.evaluate("[__g.T.melds[1].c.length,__g.T.melds[1].c.includes(17),__g.T.melds[2].c.slice(-1)[0],__g.T.hands[0].length].join()")=='4,true,52,3'); print('  mom:',m.inner_text('#toast'),'|',m.inner_text('.log'))
    # a full round of moves for the log
    a.evaluate(SET,{'hole':2,'turn':0,'need':'draw','h':['5h 2c 9d Kd','2s 6h 7d','3h 9d1 Ts','Qs 4d'],'d':'Ks'}); a.wait_for_timeout(600); m.wait_for_timeout(400); m.screenshot(path='t/j3.png'); print('  ',m.inner_text('#msg')); a.click('#mid [data-r=disc]'); a.wait_for_timeout(500); a.click('#mine [data-c="1"]') if a.locator('#mine [data-c="1"]').count() else a.locator('#mine .pc').first.click(); a.click('#mid [data-r=disc]'); m.wait_for_timeout(7000); m.screenshot(path='t/j4.png'); print('  log:',m.inner_text('.log')); m.click('.log'); m.wait_for_timeout(300); m.screenshot(path='t/j5.png'); print(m.inner_text('#sh-log')); m.click('[data-a=close]')
    m.evaluate("__g.I18N.set('de')"); m.click('.log'); m.wait_for_timeout(200); print(m.inner_text('#sh-log')); m.screenshot(path='t/j6.png')
    print(E); b.close()
finally: br.kill()
