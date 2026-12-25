import sys,time; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
QC="const c=s=>s[0]==='*'?52+(+s[1]||0):'shdc'.indexOf(s[1])*13+'A23456789TJQK'.indexOf(s[0])+(s[2]?54:0);const H=s=>s?s.split(' ').map(c):[];"
SET="(o)=>{"+QC+"let S=__g.G.clone(__g.T);S.n+=20;S.hole=o.hole||1;S.scores=S.seats.map(()=>Array(S.hole-1).fill(0));S.phase='play';S.turn=o.turn||0;S.need=o.need||'play';delete S.nb;delete S.q;S.want=0;S.fresh=o.fresh===undefined?1:o.fresh;S.may={};S.tk+=1;S.from=o.from===undefined?-1:o.from;S.down=S.seats.map((_,i)=>(o.down||[])[i]||0);S.buys=S.seats.map(()=>0);S.hands=S.seats.map((_,i)=>H(o.h[i]));S.melds=(o.m||[]).map(([t,x])=>Object.assign(t==='S'?{t:'S',r:'A23456789TJQK'.indexOf(x[0]),c:H(x)}:{t:'R',lo:o.lo,s:0,c:H(x)},{o:0}));S.disc=H(o.d);const u=new Set([].concat(S.disc,...S.hands,...S.melds.map(m=>m.c)));S.deck=[...Array(108).keys()].filter(x=>!u.has(x));__g.set(S,true)}"

SPY="""window.__s=[];const st=AudioBufferSourceNode.prototype.start,D={0.38:'draw',0.32:'disc',0.33:'sort',0.94:'deal',0.275:'tap',0.78:'drop',1.47:'win'};AudioBufferSourceNode.prototype.start=function(...a){const d=this.buffer.duration;let b='synth',m=.021;const pk=[];for(const k in D)if(Math.abs(d-k)<m&&this.buffer.length>12000){m=Math.abs(d-k);b=D[k]}__s.push([Math.round(performance.now()),b,+d.toFixed(3)]);return st.apply(this,a)};const os=OscillatorNode.prototype.start;OscillatorNode.prototype.start=function(...a){__s.push([Math.round(performance.now()),'tone'+Math.round(this.frequency.value)]);return os.apply(this,a)}"""
END="""(h)=>{const S=__g.G.clone(__g.T),n=S.seats.length;S.phase='play';S.hole=h;S.scores=S.seats.map(()=>Array(h-1).fill(4));S.hands=S.seats.map((_,j)=>[-5,3,4,5,6,7,8,9]);S.up=S.up.map(()=>255);S.up[0]=127;S.out=1;S.turn=0;S.need='card';S.held={c:9,from:'deck'};S.n+=5;__g.set(S,true)}"""
names=lambda m,t0:[(x[0]-t0,x[1]) for x in m.evaluate("__s") if x[0]>=t0-30]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); E=[]
    def start(game,w=402,h=752,rm=None):
        m=phone(b,E,'m',w,h); m.context.add_init_script(SPY)
        if rm: m.emulate_media(reduced_motion='reduce')
        m.goto(U('anthony/')); m.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); m.reload(); m.wait_for_timeout(900); m.click(f'.tile[data-g={game}]'); m.click('[data-a=solo]'); m.evaluate("__s.length=0"); m.click('#go'); m.wait_for_timeout(900); return m
    m=start('golf'); x=[k[1] for k in names(m,0)]; ok(f'one shuffle per deal {x}',x.count('deal')==1)
    m.evaluate(END,2); m.wait_for_timeout(300); ok('gold edge on the last turn',m.locator('#msg.last').count()==1); m.evaluate("__s.length=0"); t=m.evaluate("performance.now()"); m.click('#mine .card >> nth=7')
    for k in range(9): m.wait_for_timeout(220); m.screenshot(path=f't/pu{k}.png',clip={'x':0,'y':120,'width':402,'height':330})
    m.wait_for_timeout(2300); x=names(m,t); print(x); s=[k[1] for k in x]; ok('one tap, one drop, no old end sound',s.count('tap')==1 and s.count('drop')==1 and 'tone440' not in s); T={k[1]:k[0] for k in x if k[1] in('tap','drop')}; ok(f'710 ms between tap and drop: {T["drop"]-T["tap"]}',abs(T['drop']-T['tap']-710)<60)
    ok('scores up, putt gone',m.is_visible('#sh-hole') and m.locator('.putt').count()==0 and m.locator('#mid.putting').count()==0); sc=m.evaluate("JSON.stringify(__g.T.scores)")
    m.evaluate("__s.length=0"); m.reload(); m.wait_for_timeout(700); m.click('[data-a=resume]') if m.locator('[data-a=resume]').count() else None; m.wait_for_timeout(3200); ok(f'nothing replayed after reopening {[k[1] for k in names(m,0)]}',not {'tap','drop','deal'}&set(k[1] for k in names(m,0)) and m.evaluate("JSON.stringify(__g.T.scores)")==sc); m.context.close()
    # last hole, opened early, hidden, reduced motion
    m=start('golf'); m.evaluate(END,9); m.wait_for_timeout(200); m.evaluate("__s.length=0"); m.click('#mine .card >> nth=7'); m.wait_for_timeout(5200); x=names(m,0); s=[k[1] for k in x]; w=[k[0] for k in x if k[1]=='win']; d=[k[0] for k in x if k[1]=='drop']; ok(f'last hole: putt, then {w[0]-d[0]} ms later the win sound, once',len(w)==1 and w[0]-d[0]>1000); m.context.close()
    m=start('golf'); m.evaluate(END,3); m.wait_for_timeout(200); m.evaluate("__s.length=0"); m.click('#mine .card >> nth=7'); m.wait_for_timeout(1000); m.click('#bar [data-a=card9]') ; m.wait_for_timeout(300); ok('scorecard opened early: putt ends',m.locator('.putt').count()==0 and m.is_visible('#sh-card')); m.wait_for_timeout(700); ok('and no ball in the cup','drop' not in [k[1] for k in names(m,0)]); m.context.close()
    m=start('golf'); m.evaluate(END,3); m.wait_for_timeout(200); m.click('#mine .card >> nth=7'); m.wait_for_timeout(900); m.evaluate("()=>{__s.length=0;Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))}"); m.wait_for_timeout(1200); ok('app in the background: silent',len(m.evaluate("__s"))==0 and m.locator('.putt').count()==0); m.context.close()
    m=start('golf',rm=1); m.evaluate(END,3); m.wait_for_timeout(200); m.evaluate("__s.length=0"); m.click('#mine .card >> nth=7'); m.wait_for_timeout(1000); ok('reduced motion: still picture',m.locator('.putt.calm').count()==1); m.wait_for_timeout(900); s=[k[1] for k in names(m,0)]; ok(f'one drop, no tap',s.count('drop')==1 and 'tap' not in s and m.locator('.putt').count()==0); m.context.close()
    m=start('golf',844,390); m.evaluate(END,3); m.wait_for_timeout(200); m.click('#mine .card >> nth=7'); m.wait_for_timeout(1250); m.screenshot(path='t/puw.png'); m.context.close()
    # off
    m=start('golf'); m.click('#bar [data-a=set]'); m.click('[data-a=snd][data-k="0"]'); m.click('#ov .dnb'); m.evaluate(END,3); m.evaluate("__s.length=0"); m.click('#mine .card >> nth=7'); m.wait_for_timeout(4200); ok('Off stays silent',len(m.evaluate("__s"))==0); m.context.close()
    # shanghai
    m=start('shanghai'); x=[k[1] for k in names(m,0)]; ok(f'Shanghai: one shuffle {x}',x.count('deal')==1)
    m.evaluate(SET,{'hole':1,'turn':0,'need':'draw','h':['3s 5h 8d Jc','2s 6h 7d','3h 9d Ts'],'d':'Kh'}); m.wait_for_timeout(600); m.evaluate("__s.length=0"); m.click('[data-r=deck]'); m.wait_for_timeout(700); m.click('#mine .pc >> nth=0',position={'x':8,'y':20}); m.click('#mid [data-r=disc]'); m.wait_for_timeout(600); s=[k[1] for k in names(m,0)]; ok(f'draw then discard {s}',s[:2]==['draw','disc'])
    m.evaluate(SET,{'hole':1,'turn':0,'need':'play','h':['3s 5h 8d Jc','2s 6h 7d','3h 9d Ts'],'d':'Kh'}); m.wait_for_timeout(600); m.evaluate("__s.length=0"); q=m.locator('#mine .pc >> nth=0').bounding_box(); X,Y=q['x']+15,q['y']+20
    cd=m.context.new_cdp_session(m); T=lambda t,x=0,y=0: cd.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if t=='touchEnd' else [{'x':x,'y':y}]})
    T('touchStart',X,Y); [T('touchMove',X+i*2,Y) for i in range(9)]; T('touchMove',X,Y); m.wait_for_timeout(120); T('touchEnd'); m.wait_for_timeout(300); s=[k[1] for k in names(m,0)]; ok(f'lifted and put back in place: only the lift {s}',s==['sort'])
    m.evaluate("__s.length=0"); T('touchStart',X,Y); [T('touchMove',X+i*6,Y) for i in range(20)]; m.wait_for_timeout(120); T('touchEnd'); m.wait_for_timeout(300); s=[k[1] for k in names(m,0)]; ok(f'moved: lift and drop {s}',s==['sort','sort']); m.context.close()
    # clips missing: old sounds
    c0=b.new_context; m=phone(b,E,'m',402,752); m.context.add_init_script(SPY); m.context.route('**/snd/**',lambda r:r.abort()); m.goto(U('anthony/')); m.click('.tile[data-g=golf]'); m.click('[data-a=solo]'); m.click('#go'); m.wait_for_timeout(800); s=[k[1] for k in names(m,0)]; ok(f'without the files the old sound plays {s}','synth' in s); print(E); b.close()
finally: br.kill()
import cv2,numpy as np
A=[cv2.resize(cv2.imread(f't/pu{k}.png'),(402,330)) for k in range(9)]; cv2.imwrite('t/s_p.png',np.vstack([np.hstack(A[i:i+3]) for i in (0,3,6)]))
