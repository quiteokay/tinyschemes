import sys,time; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
QC="const c=s=>s[0]==='*'?52+(+s[1]||0):'shdc'.indexOf(s[1])*13+'A23456789TJQK'.indexOf(s[0])+(s[2]?54:0);const H=s=>s?s.split(' ').map(c):[];"
SET="(o)=>{"+QC+"let S=__g.G.clone(__g.T);S.n+=20;S.hole=o.hole||1;S.scores=S.seats.map(()=>Array(S.hole-1).fill(0));S.phase='play';S.turn=o.turn||0;S.need=o.need||'play';delete S.nb;delete S.q;S.want=0;S.fresh=o.fresh===undefined?1:o.fresh;S.may={};S.tk+=1;S.from=o.from===undefined?-1:o.from;S.down=S.seats.map((_,i)=>(o.down||[])[i]||0);S.buys=S.seats.map(()=>0);S.hands=S.seats.map((_,i)=>H(o.h[i]));S.melds=(o.m||[]).map(([t,x])=>Object.assign(t==='S'?{t:'S',r:'A23456789TJQK'.indexOf(x[0]),c:H(x)}:{t:'R',lo:o.lo,s:0,c:H(x)},{o:0}));S.disc=H(o.d);const u=new Set([].concat(S.disc,...S.hands,...S.melds.map(m=>m.c)));S.deck=[...Array(108).keys()].filter(x=>!u.has(x));__g.set(S,true)}"

SH="()=>{window.__s=[];navigator.share=o=>{__s.push(o);return Promise.resolve()}}"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'mom',402,752); m.goto(U('mom/')); m.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); m.reload(); m.click('.tile[data-g=shanghai]'); m.wait_for_timeout(1200); m.evaluate(SH); m.click('[data-a=invite]'); t=m.evaluate("__s[0].text"); print(t); code=m.inner_text('#code'); link=[w for w in t.split() if w.startswith('http')]; ok('one link with the table code',link==['https://tinyschemes.com/hartfordcitygames/?t='+code] and t.count(code)==2); ok('exact words',t=='Come play Shanghai with me! Already have HC Games on your Home Screen? Open it, tap “Join with a code” and enter '+code+'.\n\nDon’t have the web app yet? Play here:\n\nhttps://tinyschemes.com/hartfordcitygames/?t='+code); ok('one invite button',m.locator('#inv button').count()==1); m.screenshot(path='t/f0.png')
    base=U(''); L=base+('&' if '?' in base else '?')+'t='+code
    def friend(name=None,**k):
        c=b.new_context(viewport={'width':402,'height':752},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1'); f=c.new_page(); f.on('pageerror',lambda e:E.append(str(e))); f.goto(L); f.wait_for_timeout(700); return f
    f=friend(); ok('friend picks a player first',f.is_visible('#gname') and f.inner_text('[data-a=namego]')=='Join the table'); f.screenshot(path='t/f1.png'); f.fill('#gname','Betty'); f.locator('.pets [data-k=owl]').click(); f.click('[data-a=namego]'); f.wait_for_timeout(2600); ok('then sits at the table',f.is_visible('#lobby') and 'Betty' in m.inner_text('#seats')); ok('address is clean again','t=' not in f.url.split('?')[-1] or '?' not in f.url); f.screenshot(path='t/f2.png'); ok('friend can invite too',f.is_visible('[data-a=invite]'))
    g=friend(); g.click('#ov [data-a=close], #ov [data-a=close]'); g.wait_for_timeout(2600); ok('closed the name window: joins with the cute name',g.is_visible('#lobby') and m.locator('.seat').count()>=3)
    m.click('#go'); m.wait_for_timeout(1000); ok('all three play',f.evaluate("__g.T.phase")=='play' and f.evaluate("JSON.stringify(__g.T.hands)")==m.evaluate("JSON.stringify(__g.T.hands)")==g.evaluate("JSON.stringify(__g.T.hands)"))
    f.reload(); f.wait_for_timeout(700); ok('reopened: the game is saved',f.locator('[data-a=resume]').count()==1)
    h=friend(); h.click('[data-a=namego]'); h.wait_for_timeout(2500); ok('too late: '+h.inner_text('#toast'),h.is_visible('#home'))
    L=base+('&' if '?' in base else '?')+'t=QQQQ'; i=friend(); i.click('[data-a=namego]'); i.wait_for_timeout(13000); ok('table gone: '+i.inner_text('#toast'),i.is_visible('#home') and 'QQQQ' not in i.url)
    m.evaluate("localStorage.setItem('golf.lang',JSON.stringify('de'))"); m.reload(); m.wait_for_timeout(500); m.click('.tile[data-g=golf]'); m.wait_for_timeout(900); m.evaluate(SH); m.click('[data-a=invite]'); print(m.evaluate("__s[0].text")); m.screenshot(path='t/f3.png'); print(E); b.close()
finally: br.kill()
import cv2,numpy as np
cv2.imwrite('t/s_fr.png',np.hstack([cv2.resize(cv2.imread(f't/f{i}.png'),(402,752),interpolation=cv2.INTER_AREA) for i in range(4)]))
