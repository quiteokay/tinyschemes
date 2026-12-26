import sys,time; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
QC="const c=s=>s[0]==='*'?52+(+s[1]||0):'shdc'.indexOf(s[1])*13+'A23456789TJQK'.indexOf(s[0])+(s[2]?54:0);const H=s=>s?s.split(' ').map(c):[];"
SET="(o)=>{"+QC+"let S=__g.G.clone(__g.T);S.n+=20;S.hole=o.hole||1;S.scores=S.seats.map(()=>Array(S.hole-1).fill(0));S.phase='play';S.turn=o.turn||0;S.need=o.need||'play';delete S.nb;delete S.q;S.want=0;S.fresh=o.fresh===undefined?1:o.fresh;S.may={};S.tk+=1;S.from=o.from===undefined?-1:o.from;S.down=S.seats.map((_,i)=>(o.down||[])[i]||0);S.buys=S.seats.map(()=>0);S.hands=S.seats.map((_,i)=>H(o.h[i]));S.melds=(o.m||[]).map(([t,x])=>Object.assign(t==='S'?{t:'S',r:'A23456789TJQK'.indexOf(x[0]),c:H(x)}:{t:'R',lo:o.lo,s:0,c:H(x)},{o:0}));S.disc=H(o.d);const u=new Set([].concat(S.disc,...S.hands,...S.melds.map(m=>m.c)));S.deck=[...Array(108).keys()].filter(x=>!u.has(x));__g.set(S,true)}"

try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'m'); m.goto(U('mom/')); m.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); m.click('.tile[data-g=shanghai]'); m.click('[data-a=solo]'); m.click('#go'); m.wait_for_timeout(900)
    R={'hole':2,'need':'play','fresh':0,'h':['7s 7h 5h 6h 9d Kc 2c 4s *0 Jd','2s 3c 8c','3h 9c Ts'],'d':'Qs'}; m.evaluate(SET,R); m.wait_for_timeout(400)
    P=lambda c:m.click(f'#mine [data-c="{c}"]',position={'x':8,'y':20}); ST=lambda:m.evaluate("[...document.querySelectorAll('.sl')].map(e=>e.className.replace('sl','').trim()+':'+e.querySelectorAll('.pc').length).join(' ')"); N=lambda:m.locator('#mine .pc').count()
    P(6);P(19);m.click('.sl >> nth=0'); m.wait_for_timeout(150); ok('two 7s parked '+ST(),ST()=='part:2 :0' and N()==8); P(17);m.click('.sl >> nth=1');ok('one run card parked',ST()=='part:2 part:1'); 
    cd=m.context.new_cdp_session(m); T=lambda t,x=0,y=0: cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
    r=m.locator('#mine [data-c="18"]').bounding_box(); q=m.locator('.sl >> nth=1').bounding_box(); x,y,X,Y=r['x']+12,r['y']+14,q['x']+q['width']/2,q['y']+q['height']/2; T('touchStart',x,y)
    for k in range(1,11): T('touchMove',x+(X-x)*k/10,y+(Y-y)*k/10); m.wait_for_timeout(16)
    T('touchEnd'); m.wait_for_timeout(500); ok('6 dragged into the box '+ST(),ST()=='part:2 part:2' and N()==6); m.screenshot(path='t/p1.png')
    P(34);m.click('.sl >> nth=0'); m.wait_for_timeout(150); ok('a card that does not belong is refused: '+m.inner_text('#toast')[:30],ST()=='part:2 part:2'); P(34)
    P(52);m.click('.sl >> nth=0'); m.wait_for_timeout(150); ok('joker finishes the set '+ST(),ST()=='ok:3 part:2'); ok('no Lay down yet',m.locator('[data-a=laydown]').count()==0)
    P(40);m.click('#mid [data-r=disc]'); m.wait_for_timeout(500); ok('parked cards stay when the turn ends '+ST(),'ok:3 part:2' in ST()); m.evaluate("()=>{const S=__g.G.clone(__g.T);S.n+=60;S.turn=0;S.need='play';S.want=0;S.fresh=0;__g.set(S,true)}"); m.wait_for_timeout(300)
    m.click('.sl >> nth=1'); m.wait_for_timeout(150); ok('tap the box to take them back '+ST(),ST()=='ok:3 :0'); print(E); b.close()
finally: br.kill()
