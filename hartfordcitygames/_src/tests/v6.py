import sys,time; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
QC="const c=s=>s[0]==='*'?52+(+s[1]||0):'shdc'.indexOf(s[1])*13+'A23456789TJQK'.indexOf(s[0])+(s[2]?54:0);const H=s=>s?s.split(' ').map(c):[];"
SET="(o)=>{"+QC+"let S=__g.G.clone(__g.T);S.n+=20;S.hole=o.hole||1;S.scores=S.seats.map(()=>Array(S.hole-1).fill(0));S.phase='play';S.turn=o.turn||0;S.need=o.need||'play';delete S.nb;delete S.q;S.want=0;S.fresh=o.fresh===undefined?1:o.fresh;S.may={};S.tk+=1;S.from=o.from===undefined?-1:o.from;S.down=S.seats.map((_,i)=>(o.down||[])[i]||0);S.buys=S.seats.map(()=>0);S.hands=S.seats.map((_,i)=>H(o.h[i]));S.melds=(o.m||[]).map(([t,x])=>Object.assign(t==='S'?{t:'S',r:'A23456789TJQK'.indexOf(x[0]),c:H(x)}:{t:'R',lo:o.lo,s:0,c:H(x)},{o:0}));S.disc=H(o.d);const u=new Set([].concat(S.disc,...S.hands,...S.melds.map(m=>m.c)));S.deck=[...Array(108).keys()].filter(x=>!u.has(x));__g.set(S,true)}"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    m=phone(b,E,'mom'); a=phone(b,E,'ant')
    m.goto(U('mom/')); m.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); m.click('.hero [data-a=set]'); ok('default 5 on home',m.inner_text('[data-a=wait].on')=='5'); m.screenshot(path='t/d1.png'); m.click('[data-a=close]')
    m.click('.tile[data-g=shanghai]'); m.wait_for_timeout(300); ok('not in the lobby',m.locator('#lobby [data-a=wait]').count()==0); m.screenshot(path='t/d2.png')
    v=[]
    for q in ('#lobby [data-a=unseat]','#lobby [data-a=unseat]','#adde'):
        v.append(m.is_visible('#code') and m.is_visible('[data-a=invite]')); m.locator(q).first.click(); m.wait_for_timeout(150)
    ok('code and invite always visible',all(v))
    m.click('#lobby [data-a=set]'); m.click('[data-a=wait][data-s="10"]'); ok('host set 10',m.evaluate('__g.T.meta.wait.s')==10); m.click('[data-a=wait][data-s="5"]'); m.click('[data-a=close]')
    while m.locator('.seat').count()>1: m.locator('#lobby [data-a=unseat]').first.click()
    a.goto(U('anthony/')); a.wait_for_timeout(1500); a.click('#cards [data-a=join]'); a.wait_for_timeout(2500); m.click('#go'); m.wait_for_timeout(1500)
    H1='3s 5h 8d Jc 2h 9c Kd 4s Ah Qd 6c'; H2='3h 5s 8c Jd 2d 9h Ks 4c As Qh 6d'
    # mom's turn; Anthony silent: deck waits 5 s from the discard
    m.evaluate(SET,{'need':'draw','from':-1,'h':[H1,H2],'d':'7s'}); t=time.time(); m.wait_for_timeout(1500); m.screenshot(path='t/d3.png'); a.screenshot(path='t/d4.png'); m.click('#mid [data-r=deck]'); m.wait_for_timeout(700); m.screenshot(path='t/d5.png'); ok('waiting',m.evaluate('__g.T.want')==1)
    m.wait_for_function("__g.T.need==='play'",timeout=9000); dt=time.time()-t; ok(f'drawn {dt:.1f}s after the discard',4.8<dt<6.3)
    # discard can be taken at once, even while the deck is waiting
    m.evaluate(SET,{'need':'draw','h':[H1,H2],'d':'7s'}); m.wait_for_timeout(300); m.click('#mid [data-r=deck]'); m.wait_for_timeout(300); m.click('#mid [data-r=disc]'); m.wait_for_timeout(300); ok('took the discard while waiting',m.evaluate("__g.T.need==='play'&&__g.T.hands[0].includes(6)"))
    m.evaluate(SET,{'need':'draw','h':[H1,H2],'d':'7s'}); m.wait_for_timeout(300); m.click('#mid [data-r=disc]'); ok('took it at once',m.evaluate("__g.T.need==='play'"))
    # after the counter, deck is instant
    m.evaluate(SET,{'need':'draw','h':[H1,H2],'d':'7s'}); m.wait_for_timeout(5600); m.click('#mid [data-r=deck]'); m.wait_for_timeout(900); ok('counter over: draws right away',m.evaluate("__g.T.need==='play'"))
    # everyone says no: no need to wait
    m.evaluate(SET,{'need':'draw','h':[H1,H2],'d':'7s'}); a.wait_for_timeout(700); a.click('[data-a=nope]'); m.wait_for_timeout(500); m.click('#mid [data-r=deck]'); m.wait_for_timeout(900); ok('all said no: draws right away',m.evaluate("__g.T.need==='play'"))
    # May I
    m.evaluate(SET,{'need':'draw','h':[H1,H2],'d':'7s'}); a.wait_for_timeout(700); a.click('[data-a=mayi]'); m.click('[data-a=yesmay]'); m.wait_for_timeout(1200); ok('May I gives 3 cards',a.evaluate("__g.T.hands[1].length")==14)
    # last card
    m.evaluate(SET,{'down':[1,0],'h':['9s','2s 3s 4s'],'m':[['S','7s 7h 7d'],['S','Kh Ks Kd']],'d':'5d','fresh':0}); m.wait_for_timeout(500); m.screenshot(path='t/d6.png'); m.click('#mine .pc'); m.click('#mid [data-r=disc]'); m.wait_for_timeout(300); ok('last card cannot be thrown',m.evaluate("__g.T.phase==='play'&&__g.T.hands[0].length")==1); ok('toast '+m.inner_text('#toast'),True)
    m.click('[data-a=keep]'); a.wait_for_timeout(700); ok('turn passes',a.evaluate("__g.T.turn")==1)
    m.evaluate(SET,{'down':[1,0],'h':['7c','2s 3s 4s'],'m':[['S','7s 7h 7d'],['S','Kh Ks Kd']],'d':'5d','fresh':0}); m.wait_for_timeout(400); m.click('#mine .pc'); m.click('[data-r=m0]'); m.wait_for_timeout(500); ok('last card on the table ends the round',m.evaluate("__g.T.phase")=='holeend')
    # round 7
    m.evaluate(SET,{'hole':7,'h':['4s 5s 6s 7s 4h 5h 6h 7h 9c Tc Jc Qc 2d 3d 4d',H2],'d':'5d','fresh':0}); m.wait_for_timeout(500); ok('leftover cards: no Lay down',m.locator('[data-a=laydown]').count()==0); m.screenshot(path='t/d7.png')
    m.evaluate(SET,{'hole':7,'h':['4s 5s 6s 7s 8s 4h 5h 6h 7h 9c Tc Jc Qc * As1'.replace('* As1','*'),H2],'d':'5d','fresh':0}); m.wait_for_timeout(500); m.click('[data-a=laydown]'); m.wait_for_timeout(300); m.screenshot(path='t/d8.png'); m.click('[data-a=downok]'); m.wait_for_timeout(700); ok('lays everything, game over',m.evaluate("__g.T.phase==='done'&&__g.T.hands[0].length===0")); ok('other counts all 11: '+str(m.evaluate("__g.T.scores[1][6]")),m.evaluate("__g.T.scores[1][6]")==7*5+3*10+25)
    print(E); b.close()
finally: br.kill()
