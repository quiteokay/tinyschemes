import sys,time; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
QC="const c=s=>s[0]==='*'?52+(+s[1]||0):'shdc'.indexOf(s[1])*13+'A23456789TJQK'.indexOf(s[0])+(s[2]?54:0);const H=s=>s?s.split(' ').map(c):[];"
SET="(o)=>{"+QC+"let S=__g.G.clone(__g.T);S.n+=20;S.hole=o.hole||1;S.scores=S.seats.map(()=>Array(S.hole-1).fill(0));S.phase='play';S.turn=o.turn||0;S.need=o.need||'play';delete S.nb;delete S.q;S.want=0;S.fresh=o.fresh===undefined?1:o.fresh;S.may={};S.tk+=1;S.from=o.from===undefined?-1:o.from;S.down=S.seats.map((_,i)=>(o.down||[])[i]||0);S.buys=S.seats.map(()=>0);S.hands=S.seats.map((_,i)=>H(o.h[i]));S.melds=(o.m||[]).map(([t,x])=>Object.assign(t==='S'?{t:'S',r:'A23456789TJQK'.indexOf(x[0]),c:H(x)}:{t:'R',lo:o.lo,s:0,c:H(x)},{o:0}));S.disc=H(o.d);const u=new Set([].concat(S.disc,...S.hands,...S.melds.map(m=>m.c)));S.deck=[...Array(108).keys()].filter(x=>!u.has(x));__g.set(S,true)}"

try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'m'); m.goto(U('mom/')); m.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); m.click('.tile[data-g=shanghai]'); m.click('[data-a=solo]'); m.click('#go'); m.wait_for_timeout(900)
    cd=m.context.new_cdp_session(m); T=lambda t,x=0,y=0: cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
    IDS="[...document.querySelectorAll('#mine .pc')].map(e=>+e.dataset.c)"; ids=lambda:m.evaluate(IDS)
    def pos(c): return m.evaluate("c=>{const r=document.querySelector('#mine [data-c=\"'+c+'\"]').getBoundingClientRect();return [r.left+12,r.top+16]}",c)
    def dragto(c,to,shot=None):
        x,y=pos(c); X,Y=pos(to); T('touchStart',x,y)
        for k in range(1,13): T('touchMove',x+(X-x)*k/12,y+(Y-y)*k/12); m.wait_for_timeout(16)
        if shot: m.screenshot(path=shot)
        T('touchEnd'); m.wait_for_timeout(450)
    R2={'hole':2,'need':'play','fresh':0,'h':['3s 5h 8d Jc 2h 9c Kd 4s Ah Qd','2s 6h 7d','3h 9d Ts'],'d':'7s'}
    m.evaluate(SET,R2); m.wait_for_timeout(500); a=ids()
    dragto(a[9],a[1],'t/g1.png'); w=a[:]; w.insert(1,w.pop(9)); ok('across rows, to 2nd place',ids()==w)
    dragto(w[0],w[4]); w.insert(4,w.pop(0)); ok('along a row',ids()==w); ok('nothing picked, label '+m.inner_text('.srt'),m.locator('#mine .up').count()==0 and m.inner_text('.srt')=='My order'); ok('no ghost left',m.locator('.ghost').count()==0); m.screenshot(path='t/g2.png')
    x,y=pos(w[2]); T('touchStart',x,y); T('touchEnd'); m.wait_for_timeout(300); ok('a tap still picks',m.locator('#mine .up').count()==1); T('touchStart',x,y); T('touchEnd'); m.wait_for_timeout(200)
    # throw one away, get a new one: order stays
    x,y=pos(w[5]); T('touchStart',x,y); T('touchEnd'); m.wait_for_timeout(200); m.tap('#mid [data-r=disc]'); m.wait_for_timeout(500); t=w.pop(5); ok('order stays after discarding',ids()==w)
    m.evaluate("()=>{const S=__g.G.clone(__g.T);S.n+=5;S.turn=0;S.need='draw';S.want=0;S.fresh=1;__g.set(S,true)}"); m.wait_for_timeout(300); m.tap('#mid [data-r=disc]'); m.wait_for_timeout(600); new=ids(); ok('new card lands at the end',new[:-1]==w and len(new)==10)
    m.reload(); m.wait_for_timeout(700); m.tap('[data-a=resume]'); m.wait_for_timeout(500); ok('kept after closing the app',ids()==new)
    # a redraw in the middle of a drag
    x,y=pos(new[3]); T('touchStart',x,y); T('touchMove',x+20,y); m.evaluate("()=>{const S=__g.G.clone(__g.T);S.n+=1;S.hands[1]=S.hands[1].slice();__g.set(S,true)}"); T('touchMove',x+90,y); T('touchEnd'); m.wait_for_timeout(300); ok('drag survives an update',m.locator('.ghost').count()==0 and m.locator('#mine .dr').count()==0 and sorted(ids())==sorted(new))
    m.tap('.srt'); m.wait_for_timeout(200); ok('Sort goes back to '+m.inner_text('.srt'),ids()==m.evaluate(IDS) and m.inner_text('.srt')=='Sort: numbers')
    # new round starts sorted
    dragto(ids()[0],ids()[3]); m.evaluate(SET,dict(R2,hole=3)); m.wait_for_timeout(400); ok('new round is sorted again',m.inner_text('.srt')=='Sort: numbers')
    # messages
    A="([i,a])=>__g.set(__g.G.act(__g.T,i,a),true)"
    m.evaluate(SET,{'hole':1,'turn':1,'need':'draw','h':['3s 5h 8d','2s 6h 7d Kc Ks Kh 7c 7h','3h 9d Ts'],'d':'As'.replace('s','h')}); m.wait_for_timeout(150); m.evaluate(A,[1,{'t':'take'}]); m.wait_for_timeout(700); m.screenshot(path='t/g3.png'); print('  ',m.inner_text('#toast'))
    m.wait_for_timeout(700); print('  ',m.inner_text('#toast'))
    m.evaluate(SET,{'hole':1,'turn':0,'need':'draw','h':['3s 5h 8d','2s 6h 7d','3h 9d Ts'],'d':'*0'}); m.wait_for_timeout(100); m.evaluate("()=>{const S=__g.G.clone(__g.T);S.may={2:1};S.n++;__g.set(__g.G.act(S,0,{t:'yes',j:2}),true)}"); m.wait_for_timeout(500); print('  ',m.inner_text('#toast')); m.screenshot(path='t/g4.png')
    print(E); b.close()
finally: br.kill()
