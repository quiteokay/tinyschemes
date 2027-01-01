# Crawly Sixes in a real browser: alone against computers, on two phones, somebody who leaves and comes back, and six at a table on small and big phones. Pictures in t/.
# Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1. PART=play, two or sizes for only that part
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
    # everything a thumb needs is on the screen, nothing runs into anything else, and every card of mine has room for a finger
    FITS="""bot=>{const B=q=>[...document.querySelectorAll(q)].map(e=>e.getBoundingClientRect()),o=%s,H=parent.innerHeight-o[1],W=innerWidth,bad=[];
      for(const q of ['.sxp','#sxy','#sxc','#sxl .cd','#sxh .sxo>*','#sxf button','#x'])for(const r of B(q))if(r.left<-.5||r.right>W+.5||r.top<-.5||r.bottom>H-bot+.5)bad.push('off '+q+[r.left,r.top,r.right,r.bottom].map(Math.round));
      const L=['#sxi','#sxr','#sxy','#sxm','#sxh','#sxf'].map(q=>B(q)[0]);for(let i=1;i<6;i++)if(L[i].top<L[i-1].bottom-.5)bad.push('row '+i);const h=B('#sxh')[0];for(const r of B('#sxh .sxo>*'))if(r.top<h.top-.5||r.bottom>h.bottom+.5){bad.push('hand '+Math.round(r.top-h.top)+' '+Math.round(h.bottom-r.bottom));break}
      for(const q of ['#sxy','#sxf .btn','.sxb button'])for(const e of document.querySelectorAll(q))if(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1)bad.push('text '+q);
      const c=B('#sxh .sxo>*'),s=Math.min(99,...[...document.querySelectorAll('.sxo')].flatMap(e=>{const r=[...e.children].map(q=>q.getBoundingClientRect().left);return r.slice(1).map((x,i)=>x-r[i])}));if(s<30)bad.push('narrow '+s);if(document.documentElement.scrollWidth>W)bad.push('wide');return {bad,card:Math.round(c.length?c[0].width:0),step:Math.round(s),pile:Math.round(B('#sxl .cd')[0].width)}}"""%OFF
    def fits(m,f,n): z=f.evaluate(FITS,m.bot); ok(f'{n}: my cards {z["card"]} wide, {z["step"]} to tap, the pile {z["pile"]} {z["bad"][:4]}',not z['bad'] and z['card']>=44 and z['pile']>=40)
    # what to play: the longest trail there is, [cards], or null
    BEST="""()=>{const g=Games.crawl.dbg(),R=g.rules,d=S.D;let b=[];const go=c=>{if(c.length>b.length)b=c;for(const x of d.my)if(c.indexOf(x)<0&&R.follows(c[c.length-1],x))go(c.concat(x))};for(const x of d.my)if(R.starts(d.top,d.call,x))go([x]);return b}"""
    mine=lambda f:f.evaluate("st==='play'&&Games.crawl.dbg().mine()&&Games.crawl.dbg().sent<0")
    def T(m,f,q): # a tap where nothing lies on top
        x,y=f.evaluate("q=>{const e=document.querySelector(q),r=e.getBoundingClientRect(),o=%s;return [r.left+o[0]+Math.min(14,r.width/2),r.top+o[1]+Math.min(18,r.height/2)]}"%OFF,q); touch(m,'Start',x,y); touch(m,'End'); m.wait_for_timeout(60)
    def turn(m,f,pic=''):
        if f.evaluate('S.D.give===ME'):
            T(m,f,'#sxh .cd'); pic and m.screenshot(path=pic+'give.png'); T(m,f,'#sxf [data-h=give]'); return 'give'
        b=f.evaluate(BEST)
        if not b: pic and m.screenshot(path=pic+'crumb.png'); T(m,f,'#sxc .cd'); T(m,f,'#sxf [data-h=take]'); return 'take'
        for c in b: T(m,f,f'#sxh .cd[data-c="{c}"]')
        if pic: m.wait_for_timeout(250); m.screenshot(path=pic+('six.png' if b[-1]%13==5 else 'trail.png' if len(b)>2 else 'lay.png'))
        got=f.evaluate('Games.crawl.dbg().sel'); T(m,f,'#sxf [data-h=lay]'); return 'lay' if got==b else 'WRONG '+str([b,got])
    def start(m,g='crawl'): m.click(f'.tile[data-g={g}]'); f=F(m); f.wait_for_selector('.code'); m.wait_for_timeout(400); return f
    def shut(f): f.is_visible('#panel [data-r=shut]') and f.click('#panel [data-r=shut]')
    def whole(P,name,stop=None): # until it's over; P: [(page, frame)]
        K={}; end=time.time()+200; r0=1
        while time.time()<end:
            if P[0][1].evaluate("st==='done'") and not P[0][1].evaluate("Games.crawl.later()"): return K
            for m,f in P:
                if f.evaluate("!!Games.crawl.dbg().sum"):
                    m.wait_for_timeout(1900 if 'sum' not in K else 300)
                    if 'sum' not in K and m is P[0][0]: m.screenshot(path=f't/crawl-{name}-points.png')
                    K['sum']=K.get('sum',0)+(m is P[0][0]); f.click('[data-r=cwnext]'); m.wait_for_timeout(150)
                elif mine(f):
                    w=turn(m,f,f't/crawl-{name}-' if m is P[0][0] and K.get('n',0)<40 else ''); K[w]=K.get(w,0)+1; K['n']=K.get('n',0)+1
                    if K['n']==5: m.wait_for_timeout(700); fits(m,f,name+', in the middle of it')
            if stop and stop(P,K): return K
            P[0][0].wait_for_timeout(90)
        ok(name+': it ends',False); return K
    if PART in ('','play'): # alone against three computers
        a=ph('Ann'); a.click('#tabs [data-k=play]'); a.wait_for_timeout(300); a.evaluate("document.querySelector('#betat [data-g=crawl]').scrollIntoView({block:'center'})"); a.wait_for_timeout(300); a.screenshot(path='t/crawl-0play.png'); f=start(a); ok('alone: has to wait, or takes a computer',f.is_disabled('[data-r=start]'))
        for i in (0,1,2): f.click(f'[data-i="{i}"][data-r=bot]'); a.wait_for_timeout(250)
        ok('the lesson is offered',f.is_visible('.lrn')); a.screenshot(path='t/crawl-1room.png'); ok('the waiting room fits',f.evaluate('document.documentElement.scrollWidth<=innerWidth')); f.click('[data-r=start]'); a.wait_for_timeout(700); ok('how to play, the first time',f.is_visible('#panel .hw')); a.screenshot(path='t/crawl-2how.png'); f.click('[data-r=shut]'); a.wait_for_timeout(600); fits(a,f,'4 players'); a.screenshot(path='t/crawl-3deal.png')
        # a card that doesn't fit, a trail taken back
        for _ in range(200):
            if mine(f) and not f.evaluate('S.D.give'): break
            a.wait_for_timeout(100)
        x=f.evaluate("S.D.my.find(c=>!Games.crawl.dbg().can(c))")
        if x is not None: T(a,f,f'#sxh .cd[data-c="{x}"]'); ok('a card that doesn’t fit stays, and the phone says why',f.evaluate('Games.crawl.dbg().sel.length')==0 and f.locator('#toast.on').count()==1)
        best=f.evaluate(BEST)
        if best: T(a,f,f'#sxh .cd[data-c="{best[0]}"]'); ok('a card in the trail',f.evaluate('Games.crawl.dbg().sel')==best[:1] and f.locator('#sxl .my').count()==1); a.wait_for_timeout(300); T(a,f,'#sxh .slot'); ok('and back',f.evaluate('Games.crawl.dbg().sel.length')==0)
        f.click('#snd'); ok('settings',f.is_visible('[data-r=how]')); f.click('[data-r=shut]')
        K=whole([(a,f)],'alone'); print(K); ok('three rounds, every tap did what it should',K.get('sum')==3 and not any('WRONG' in k for k in K)); a.wait_for_timeout(700); a.screenshot(path='t/crawl-9over.png'); ok('the fewest points first',f.evaluate("(()=>{const w=[...document.querySelectorAll('.rk b')].map(e=>+e.textContent);return w.length===4&&w.every((x,i)=>!i||x>=w[i-1])})()")); f.click('[data-r=again]'); a.wait_for_timeout(400); ok('play again',f.is_visible('[data-r=start]')); a.context.close()
    if PART in ('','two'): # two phones, and one leaves in the middle
        a=ph('Ann','se'); f=start(a); code=f.inner_text('.code'); c=ph('Ben','max','&t='+code); g=F(c); g.wait_for_selector('.code'); c.wait_for_timeout(500); f.click('[data-o="short"]'); f.click('[data-r=start]'); a.wait_for_timeout(600); shut(f); shut(g); a.wait_for_timeout(300); fits(a,f,'two, iPhone SE'); fits(c,g,'two, biggest iPhone'); c.screenshot(path='t/crawl-two-max.png')
        whole([(a,f),(c,g)],'two',lambda P,K:K.get('n',0)>=1 and mine(g)); a.wait_for_timeout(300)
        if f.evaluate("st==='play'") and mine(g):
            my=g.evaluate('S.D.my.slice().sort().join()'); g.click('#x'); c.wait_for_timeout(900); ok('left: Home says it’s my turn','Crawly Sixes' in c.inner_text('#cards') and 'your turn' in c.inner_text('#cards')); c.screenshot(path='t/crawl-two-home.png'); ok('the other one can go on or wait',f.is_visible('#sxf [data-h=for]')); a.screenshot(path='t/crawl-two-away.png')
            c.click('#cards .btn'); c.wait_for_timeout(600); g=F(c); g.wait_for_selector('#sx'); c.wait_for_timeout(900); shut(g); ok('back with the same cards, and it’s still my turn',g.evaluate('S.D.my.slice().sort().join()')==my and mine(g)); ok('and nobody offers to play for me any more',not f.is_visible('#sxf [data-h=for]'))
        else: ok('two: nobody got as far as leaving',False)
        K=whole([(a,f),(c,g)],'two'); print(K); a.wait_for_timeout(500); ok('over on both',f.is_visible('[data-r=again]') and g.is_visible('[data-r=again]') and not any('WRONG' in k for k in K)); a.context.close(); c.context.close()
    if PART in ('','sizes'): # six at the table on every phone, and a hand that got far too big
        for z in ('se','safari-se','small','tiny','iphone','max','ipad'):
            a=ph('Ann',z); f=start(a)
            for i in range(5): f.click(f'[data-i="{i%3}"][data-r=bot]'); a.wait_for_timeout(150)
            f.click('[data-r=start]'); a.wait_for_timeout(600); shut(f); f.evaluate('N.ws.onmessage=null'); a.wait_for_timeout(900); fits(a,f,z+', six players')
            for n in (1,12,18,24): f.evaluate("n=>{S.D.turn=ME;S.D.give='';S.D.top=16;S.D.lt=[14,15,16];S.D.call=-1;S.D.my=[16,42,43,44,57,70,4,8,9,10,11,12,13,20,21,22,23,24,25,26,27,28,29,30].slice(0,n);Games.crawl.state(S,false)}",n); a.wait_for_timeout(700); fits(a,f,f'  {n} cards'); n in (12,24) and a.screenshot(path=f't/crawl-{z}-{n}.png')
            f.evaluate("S.D.my=[42,43,44,57,5,7,8];S.D.top=16;Games.crawl.state(S,false)"); T(a,f,'#sxh [data-c="42"]'); T(a,f,'#sxh [data-c="43"]'); T(a,f,'#sxh [data-c="44"]') ; f.evaluate("S.D.n"); a.wait_for_timeout(700); fits(a,f,'  a trail'); a.screenshot(path=f't/crawl-{z}-trail.png')
            f.evaluate("S.D.give=ME;S.D.lt=[42,43,44];S.D.top=44;S.D.my=[5,7,8];Games.crawl.state(S,false)"); T(a,f,'#sxh [data-c="7"]'); a.wait_for_timeout(700); fits(a,f,'  a present'); a.screenshot(path=f't/crawl-{z}-give.png'); a.context.close()
    ok('no errors '+str(E[:3]),not E); b.close()
sys.exit(bad)
