# Nertz on two phones and with computers, in a real browser: whole rounds by real taps and drags, the table on small and big phones, and pictures in t/.
# Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1. PART=play, sizes or langs for only that part
import os,sys,re; sys.path.insert(0,'tests')
from lib import *
port=serve(); U=f'http://127.0.0.1:{port}/?srv=http://127.0.0.1:8799'; bad=0; PART=os.environ.get('PART','')
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
# width, height of the page, and what the phone keeps for itself at the top and bottom
SIZES={'iphone':(402,812,62,34),'max':(440,894,62,34),'se':(375,667,20,0),'safari-se':(375,547,0,0),'small':(360,540,0,0),'tiny':(320,568,0,0),'flat':(812,375,0,0),'ipad':(820,1180,24,20)}
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,size='iphone',q='',lang=''):
        w,h,top,bot=SIZES[size]; c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent=UA); m=c.new_page(); m.cdp=c.new_cdp_session(m); m.cdp.send('Emulation.setSafeAreaInsetsOverride',{'insets':{'top':top,'topMax':top,'bottom':bot,'bottomMax':bot}}); m.on('pageerror',lambda e:E.append(n+': '+str(e))); yes(m)
        m.add_init_script("localStorage.setItem('golf.srvkeep','1');localStorage.getItem('golf.me')||(localStorage.setItem('golf.me',JSON.stringify({k:'g-fox-'+Math.random().toString(36).slice(2,8).padEnd(6,'0'),name:'%s',a:'%s'})),localStorage.setItem('golf.picked','1'));"%(n,{'Ann':'antsbbdce','Ben':'antsecafg'}.get(n,'antsdgbha'))+("Object.defineProperty(navigator,'standalone',{get:()=>true});" if top else '')+(f"localStorage.setItem('golf.lang','\"{lang}\"');" if lang else '')); m.goto(U+q); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(500); m.w,m.h,m.bot=w,h,bot; return m
    def F(m):
        for _ in range(180):
            f=next((f for f in m.frames if '/app/party' in f.url),None)
            if f: return f
            m.wait_for_timeout(50)
        raise Exception('the game never opened')
    OFF="(()=>{const r=window.frameElement.getBoundingClientRect();return [r.left,r.top]})()"
    def at(f,q): return f.evaluate("q=>{const e=typeof q==='string'?document.querySelector(q):q,r=e.getBoundingClientRect(),o=%s;return [r.left+o[0]+r.width/2,r.top+o[1]+Math.min(r.height/2,16)]}"%OFF,q)
    def touch(m,t,x=0,y=0): m.cdp.send('Input.dispatchTouchEvent',{'type':'touch'+t,'touchPoints':[] if t=='End' else [{'x':x,'y':y}]})
    def tap(m,f,q): x,y=at(f,q); touch(m,'Start',x,y); touch(m,'End')
    def drag(m,a,z,pic=''):
        touch(m,'Start',*a)
        for i in range(1,9): touch(m,'Move',a[0]+(z[0]-a[0])*i/8,a[1]+(z[1]-a[1])*i/8); m.wait_for_timeout(16)
        pic and m.screenshot(path=pic); touch(m,'End')
    # one good tap for this player: [selector, what for]
    NEXT="""()=>{const g=Games.nertz.dbg(),C=[...document.querySelectorAll('#nt>.col')];if(document.querySelector('#ncl').className==='go')return '#ncl';
      const L=[...document.querySelectorAll('#nn .cd[data-c],#nt .col .cd[data-c],#nw>div:last-child .cd[data-c]')].filter(e=>{const d=g.dest(+e.dataset.c);return d&&(d[0]==='f'||!e.closest('.col')||C[d[1]].querySelector('.cd')&&!e.previousElementSibling.dataset.c)});
      const e=L.find(q=>q.closest('#nn'))||L.find(q=>g.dest(+q.dataset.c)[0]==='f')||L[0];return e?'#nz .cd[data-c="'+e.dataset.c+'"]':document.querySelector('#nst').disabled?'':'#nst'}"""
    def step(m,f):
        try:
            q=f.evaluate(NEXT)
            if q: tap(m,f,q)
            return q
        except Exception as e:
            if 'null' in str(e) or 'getBounding' in str(e): return ''
            raise
    # everything a thumb needs is on the screen and free, and no pile runs into the stock
    FITS="""bot=>{const B=q=>[...document.querySelectorAll(q)].map(e=>e.getBoundingClientRect()),o=%s,H=parent.innerHeight-o[1],W=innerWidth,nb=B('#nb')[0],nf=B('#nf')[0],nt=B('#nt')[0],bad=[],cards=B('#nt .cd'),flat=document.querySelector('#nz').classList.contains('flat');
      for(const r of [...B('#nst'),...B('#ncl'),...B('#nw .cd'),...cards,...B('#nf .slot'),...B('#x'),...B('#chips .chip')])if(r.left<-.5||r.right>W+.5||r.top<-.5||r.bottom>H-bot+.5)bad.push('off '+[r.left,r.top,r.right,r.bottom].map(Math.round));
      if(cards.some(r=>r.bottom>nb.top+1))bad.push('pile over the stock '+Math.round(Math.max(...cards.map(r=>r.bottom)))+' '+Math.round(nb.top));if(flat?nf.right>nt.left+1:nf.bottom>nt.top+1)bad.push('middle over piles');if(document.documentElement.scrollWidth>W)bad.push('wide');
      const s=document.querySelector('#nm');if(s.scrollHeight>s.clientHeight+1||s.scrollWidth>s.clientWidth+1)bad.push('text');const c=document.querySelector('#ncl');if(c.scrollWidth>c.clientWidth+1)bad.push('button');return {bad,card:Math.round(B('#nst')[0].width),mid:Math.round(B('#nf .slot')[0].width)}}"""%OFF
    def fits(m,f,n): z=f.evaluate(FITS,m.bot); ok(f'{n}: my cards {z["card"]} wide, the middle {z["mid"]} {z["bad"][:4]}',not z['bad'] and z['card']>=(38 if m.h<400 else 42) and z['mid']>=30)
    def miss(f): return f.evaluate('Object.keys(I18N.miss).filter(s=>!/^(Ann|Ben|Cleo|Tiny|Schemer|HC|[A-Z]{4}$)/.test(s))')
    if PART in ('','play'):
        a=ph('Ann'); a.screenshot(path='t/nertz-0home.png'); a.click('.tile[data-g=nertz]'); f=F(a); f.wait_for_selector('.code'); a.wait_for_timeout(500); ok('alone: has to wait, or takes a computer',f.is_disabled('[data-r=start]')); f.click('[data-i="1"][data-r=bot]'); a.wait_for_timeout(400); code=f.inner_text('.code'); c=ph('Ben','small','&t='+code); g=F(c); g.wait_for_selector('.code'); c.wait_for_timeout(700)
        f.click('[data-o="50"]'); a.wait_for_timeout(200); a.screenshot(path='t/nertz-1room.png'); ok('the waiting room fits',f.evaluate('document.documentElement.scrollWidth<=innerWidth')); f.click('[data-r=start]'); a.wait_for_timeout(1500); a.screenshot(path='t/nertz-2ready.png'); fits(a,f,'3 players'); fits(c,g,'on a small phone'); ok('12 piles in the middle',f.locator('#nf .slot').count()==12); a.wait_for_timeout(2600)
        # the stock turns three, at once
        n=f.evaluate('S.D.my.K'); tap(a,f,'#nst'); a.wait_for_timeout(400); ok('three at a time',f.evaluate('[S.D.my.K,S.D.my.W.length]')==[n-3,3] and f.locator('#nw .cd[data-c]').count()==3)
        # drag: something that doesn't fit goes back, something that fits stays
        for _ in range(60):
            q=f.evaluate("""()=>{const g=Games.nertz.dbg(),m=S.D.my;for(const c of [m.N,m.W[m.W.length-1]])for(let i=0;i<4;i++)if(g.ok(c,'t',i))return [c,i];return null}""")
            if q: break
            tap(a,f,'#nst'); a.wait_for_timeout(130)
        N=at(f,f'#nz .cd[data-c="{q[0]}"]')
        COL=lambda i:(lambda z:[z[0],z[1]+30])(at(f,f'#nt>:nth-child({i+2})'))
        drag(a,N,COL(q[1]),'t/nertz-3drag.png'); a.wait_for_timeout(500); ok('dragged onto a pile',f.evaluate("([c,i])=>S.D.my.T[i].indexOf(c)>=0",q)); ok('  nothing is left hanging',f.locator('#sgh').count()==0 and f.locator('.cd.lift').count()==0)
        k=f.evaluate('S.D.my.T.findIndex(P=>P.length>0)'); s0=f.evaluate('JSON.stringify(S.D.my.T)'); y=f.evaluate("([k])=>{const P=S.D.my.T[k];return P[P.length-1]}",[k]); z=at(f,f'#nz .cd[data-c="{y}"]'); drag(a,z,[z[0]+4,z[1]+90]); a.wait_for_timeout(400); ok('let go where nothing fits: back it goes',f.evaluate('JSON.stringify(S.D.my.T)')==s0)
        # whole rounds, both at once
        shot=0; heard=0; rounds=0; taps=0
        for i in range(3500):
            if f.evaluate("st!=='play'") or rounds==2: break
            if f.evaluate('!!S.D.hold'):
                if not heard: a.wait_for_timeout(350); a.screenshot(path='t/nertz-5call.png'); heard=1
                f.wait_for_selector('[data-r=nznext]',timeout=6000); g.wait_for_selector('[data-r=nznext]',timeout=6000); a.wait_for_timeout(250); rounds+=1
                if rounds==1: a.screenshot(path='t/nertz-6points.png'); c.screenshot(path='t/nertz-6small.png'); T=f.evaluate("S.D.rs.map(r=>[r.up-2*r.left,r.pts])"); ok('points: one for each card up, two off for each left '+str(T),all(u==v for u,v in T)); ok('Next round fits the small phone',c.evaluate("(()=>{const e=document.querySelector('#tram iframe'),r=e.contentDocument.querySelector('[data-r=nznext]').getBoundingClientRect(),o=e.getBoundingClientRect();return r.bottom+o.top<=innerHeight})()"))
                f.click('[data-r=nznext]'); a.wait_for_timeout(150); g.click('[data-r=nznext]'); a.wait_for_timeout(4200); continue
            step(a,f); step(c,g); taps+=2; a.wait_for_timeout(55)
            if taps==60: a.wait_for_timeout(300); a.screenshot(path='t/nertz-4play.png'); c.screenshot(path='t/nertz-4small.png'); fits(a,f,'in the middle of it'); fits(c,g,'  on the small phone')
            if taps%300==0: a.wait_for_timeout(600); f.evaluate('!S.D.hold') and ok('both see the same middle',f.evaluate('JSON.stringify(S.D.F)')==g.evaluate('JSON.stringify(S.D.F)') and f.evaluate('Games.nertz.dbg().Q.length')==0)
        ok(f'{rounds} rounds, {taps} taps',rounds>0); ok('everything is said in the lists',not miss(f) and not miss(g)); a.context.close(); c.context.close()
        # one round alone against a computer, to the end
        a=ph('Ann'); a.click('.tile[data-g=nertz]'); f=F(a); f.wait_for_selector('.code'); f.click('[data-i="2"][data-r=bot]'); a.wait_for_timeout(400); f.click('[data-o="1"]'); f.click('[data-r=start]'); a.wait_for_timeout(4300)
        for i in range(3500):
            if f.evaluate("st!=='play'"): break
            step(a,f); a.wait_for_timeout(55)
        f.wait_for_selector('[data-r=again]',timeout=9000); a.wait_for_timeout(700); a.screenshot(path='t/nertz-7end.png'); ok('over after one round: '+f.inner_text('#panel h2'),f.evaluate('S.D.round')==1); f.click('[data-r=again]'); a.wait_for_timeout(500); ok('again',f.is_visible('[data-r=start]')); a.context.close()
    # the hardest cases, set up by hand on the phone: six players, and a pile from King to Ace
    LONG="n=>{const D=S.D,K=[12,24,10,22,8,20,6,18,4,16,2,14,0];D.order=S.P.map(p=>p.k).concat(Array(9).fill(ME)).slice(0,n);D.F=Array.from({length:4*n},(_,i)=>i%5?i*13%52+i%9:-1);D.my.T=[K,K.slice(0,7).map(c=>c+26>51?c-26:c+26),[],[51]];D.my.W=[3,9,48];D.my.n=13;Games.nertz.resize();return D.my.T[0].length}"
    if PART in ('','sizes'):
        for s in SIZES:
            m=ph('Ann',s); m.click('.tile[data-g=nertz]'); f=F(m); f.wait_for_selector('.code'); [(f.click('[data-i="0"][data-r=bot]'),f.wait_for_function('S.P.length==%d'%n)) for n in range(2,7)]; m.wait_for_timeout(700); ok('6 at most: '+str(f.evaluate('S.P.length')),f.locator('[data-r=bot]').count()==0); f.click('[data-r=start]'); m.wait_for_timeout(1200); fits(m,f,s+', 6 players'); m.screenshot(path=f't/nertz-{s}-6.png')
            for n in (2,4,6): f.evaluate(LONG,n); m.wait_for_timeout(120); fits(m,f,f'{s}, {n} players, long piles')
            m.screenshot(path=f't/nertz-{s}-long.png'); m.context.close()
    if PART in ('','langs'):
        for l in ('de','es','zh','ar'):
            m=ph('Ann','se',lang=l); m.click('.tile[data-g=nertz]'); f=F(m); f.wait_for_selector('.code'); f.click('[data-i="2"][data-r=bot]'); m.wait_for_timeout(500); m.screenshot(path=f't/nertz-{l}-1.png'); ok(l+': the waiting room fits',f.evaluate('document.documentElement.scrollWidth<=innerWidth')); f.click('[data-r=start]'); m.wait_for_timeout(4200); [(step(m,f),m.wait_for_timeout(200)) for _ in range(12)]; m.screenshot(path=f't/nertz-{l}-2.png')
            for x in ("S.D.my.n=0","S.D.my.n=5;S.D.sh={at:0}"): f.evaluate(x); m.wait_for_timeout(60); ok(l+': '+f.inner_text('#nm'),f.evaluate("(()=>{const s=document.querySelector('#nm');return s.scrollHeight<=s.clientHeight+1})()"))
            ok(l+': everything is translated '+str(miss(f)),not miss(f)); m.context.close()
    ok('no errors '+str(E),not E); b.close()
sys.exit(bad)
