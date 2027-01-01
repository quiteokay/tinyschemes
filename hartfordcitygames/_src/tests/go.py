# Go in a real browser, by touch: whole games on all three boards between two phones, coming back later, a disagreement about lost stones, giving up, all lessons, Tiny, and every size of phone. Pictures in t/.
# Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1. PART=nine, thirteen, nineteen, later, school, tiny or sizes for only that part
import os,sys,re; sys.path.insert(0,'tests')
from lib import *
port=serve(); U=f'http://127.0.0.1:{port}/?srv=http://127.0.0.1:8799'; bad=0; PART=os.environ.get('PART','')
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
SIZES={'iphone':(402,812,62,34),'max':(440,894,62,34),'se':(375,667,20,0),'safari-se':(375,547,0,0),'small':(360,540,0,0),'tiny':(320,568,0,0),'flat':(812,375,0,0),'ipad':(820,1180,24,20),'desk':(1280,800,0,0)}
# real games with a known result are in server/go.test.mjs. This one on 13 x 13 was played by two computers
REAL={m[0]:m[1] for m in re.findall(r"\['[^']*: ([^']*)', \d+, [\d.]+, '[^']*', '([a-s.]+)'\]",open('server/go.test.mjs',encoding='utf-8').read())}
G13='eghhcbifhiidighgekkkciibhckfhedkbihdghglgejdjlgielikihgkhfgggjfifghjiijjicejjcfhkdgdlffffeedeflgjekedjiefdfcgcjffjeefkeihkijgfffhlilhmgmgfhfdlimfefddhlcmhldleghfbckclkcljdchlkldekhkblbkmlkbkfaebgbiacegabdmfcddbhbjbcfhkkiddhmdfecccbglamdmbkdafmcgeaebfhamajaagkaacbcbaabahadbbcgehcadidaeadagabmcaflffemblbhaifmchcmajdmalacheambefadgga....'
mv=lambda s,n:[-1 if s[i]=='.' else (ord(s[i+1])-97)*n+ord(s[i])-97 for i in range(0,len(s),2)]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,size='iphone',q=''):
        w,h,top,bot=SIZES[size]; c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent=UA); m=c.new_page(); m.cdp=c.new_cdp_session(m); m.cdp.send('Emulation.setSafeAreaInsetsOverride',{'insets':{'top':top,'topMax':top,'bottom':bot,'bottomMax':bot}}); m.on('pageerror',lambda e:E.append(n+': '+str(e))); yes(m)
        m.add_init_script("localStorage.setItem('golf.srvkeep','1');localStorage.getItem('golf.me')||(localStorage.setItem('golf.me',JSON.stringify({k:'g-fox-'+Math.random().toString(36).slice(2,8).padEnd(6,'0'),name:'%s',a:'%s'})),localStorage.setItem('golf.picked','1'));"%(n,{'Ann':'antsbbdce','Ben':'antsecafg'}.get(n,'antsdgbha'))+("Object.defineProperty(navigator,'standalone',{get:()=>true});" if top else '')); m.goto(U+q); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(500); m.w,m.h,m.bot=w,h,bot; return m
    def F(m):
        for _ in range(180):
            f=next((f for f in m.frames if '/app/party' in f.url),None)
            if f: return f
            m.wait_for_timeout(50)
        raise Exception('the game never opened')
    OFF="(()=>{const r=window.frameElement.getBoundingClientRect();return [r.left,r.top]})()"
    def touch(m,t,*P): m.cdp.send('Input.dispatchTouchEvent',{'type':'touch'+t,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(P)]})
    def spot(f,i): return f.evaluate("i=>{const a=Games.go.dbg().at(i),o=%s;return [a[0]+o[0],a[1]+o[1]]}"%OFF,i)
    def mid(f,q): return f.evaluate("q=>{const r=document.querySelector(q).getBoundingClientRect(),o=%s;return [r.left+o[0]+r.width/2,r.top+o[1]+r.height/2]}"%OFF,q)
    def tap(m,f,q): x=mid(f,q); touch(m,'Start',x); touch(m,'End')
    def aim(m,f,i): x=spot(f,i); touch(m,'Start',x); touch(m,'End')
    def wait(f,js,a=None,t=9000): f.wait_for_function(js,arg=a,timeout=t)
    def put(m,f,i): aim(m,f,i); g=f.evaluate('Games.go.dbg().ghost'); g==i or ok(f'aimed at {i}, got {g}',False); tap(m,f,'#gft [data-h=put]')
    def passes(m,f): tap(m,f,'#gft [data-h=pass]'); f.wait_for_selector('#ask .y'); m.wait_for_timeout(300); f.click('#ask .y')
    def table(z,size1='iphone',size2='small',head=0):
        a=ph('Ann',size1); a.click('.tile[data-g=go]'); f=F(a); f.wait_for_selector('.code'); code=f.inner_text('.code'); c=ph('Ben',size2,'&t='+code); g=F(c); g.wait_for_selector('.code'); wait(f,'S.P.length==2'); tap(a,f,f'[data-r=gz][data-i="{z}"]')
        for _ in range(max(0,head-1)): tap(a,f,'.ghd [data-r=gh][data-i="1"]'); a.wait_for_timeout(60)
        a.wait_for_timeout(250); a.screenshot(path=f't/go-{z}-0room.png'); ok('the waiting room fits',f.evaluate('document.documentElement.scrollWidth<=innerWidth')); tap(a,f,'[data-r=start]'); wait(f,"st==='play'"); wait(g,"st==='play'"); return [(a,f),(c,g)]
    me="S.D.turn===ME"
    def play(T,M,pics={},each=None):
        for n,i in enumerate(M):
            for t in T: wait(t[1],'n=>S.D.M.length===n',n)
            m,f=T[0] if T[0][1].evaluate(me) else T[1]
            if each: each(n,m,f,i)
            if n in pics: aim(m,f,i); T[0][0].wait_for_timeout(150); T[0][0].screenshot(path=pics[n]); T[1][0].screenshot(path=pics[n].replace('.png','-b.png')); tap(m,f,'#gft [data-h=put]') if i>=0 else None; continue
            put(m,f,i) if i>=0 else passes(m,f)
        for t in T: wait(t[1],'n=>S.D.M.length===n',len(M))
    def same(T): return T[0][1].evaluate('S.D.B.join()')==T[1][1].evaluate('S.D.B.join()')
    def finish(T,M,pic): # both pass, both agree
        while len(M)<2 or M[-1]>=0 or M[-2]>=0: M=M+[-1]; n=len(M)-1; m,f=T[0] if T[0][1].evaluate(me) else T[1]; passes(m,f); [wait(t[1],'n=>S.D.M.length===n',n+1) for t in T]
        for t in T: wait(t[1],'!!S.D.dead',t=15000)
        T[0][0].wait_for_timeout(300); T[0][0].screenshot(path=pic+'-count.png'); T[1][0].screenshot(path=pic+'-count-b.png')
    def agree(T,pic):
        for m,f in T: tap(m,f,'#gft [data-h=ok]'); m.wait_for_timeout(350)
        for m,f in T: f.wait_for_selector('.gtb .tot')
        T[0][0].wait_for_timeout(500); T[0][0].screenshot(path=pic+'-end.png'); T[1][0].screenshot(path=pic+'-end-b.png'); return T[0][1].inner_text('#panel .card')
    # nothing hangs over the edge, and the board is as large as it can be
    FITS="""bot=>{const o=%s,H=parent.innerHeight-o[1]-bot,W=innerWidth,bad=[],B=q=>[...document.querySelectorAll(q)].filter(e=>e.offsetParent!==null||e.tagName==='svg').map(e=>[q,e.getBoundingClientRect()]);for(const [q,r] of [...B('#gsv'),...B('#gft .btn'),...B('#x'),...B('#snd'),...B('#chips .chip'),...B('#gst'),...B('#gtt'),...B('#gzm'),...B('.gsm>div'),...B('#coach'),...B('#coach button')])if(r.width&&(r.left<-.5||r.right>W+.5||r.top<-.5||r.bottom>H+.5))bad.push(q+' '+[r.left,r.top,r.right,r.bottom].map(Math.round));
      const R=q=>document.querySelector(q).getBoundingClientRect(),s=R('#gsv'),d=R('#gsd');if(s.right>d.left+1&&s.left<d.right-1&&s.bottom>d.top+1&&d.bottom>s.top+1)bad.push('board over the buttons');for(const e of document.querySelectorAll('#gft .btn,#coach .go'))if(e.scrollWidth>e.clientWidth+1)bad.push('text '+e.textContent);if(document.documentElement.scrollWidth>W)bad.push('wide');return {bad,w:Math.round(s.width),W}}"""%OFF
    def fits(m,f,n,least=0): z=f.evaluate(FITS,m.bot); ok(f'{n}: board {z["w"]} of {z["W"]} {z["bad"][:4]}',not z['bad'] and z['w']>=least)
    if PART in ('','nine'):
        T=table(9); M=mv(REAL['Yamada Wakio and Cho Chikun'],9); f=T[0][1]
        play(T,M,{6:'t/go-9-1early.png',30:'t/go-9-2middle.png'}); ok('both phones have the same board',same(T)); fits(*T[0],'9 x 9',360); fits(*T[1],'  on a small phone',240); finish(T,M,'t/go-9'); fits(*T[1],'  counting'); ok('nothing lost in this one',f.evaluate('S.D.dead.length')==0); x=agree(T,'t/go-9'); ok('a real game from 1993, with 7½ for White: '+x.replace('\n',' ')[:90],'2½' in x); ok('nobody new is stuck: play again',f.locator('[data-r=again]').count()==1)
        f.click('[data-r=look]'); T[0][0].wait_for_timeout(300); T[0][0].screenshot(path='t/go-9-look.png'); f.click('#gft [data-h=res]'); [t[0].context.close() for t in T]
        # a disagreement about lost stones
        T=table(9); n=9; W=[]; 
        for y in range(9): W+=[y*9+4,y*9+5]
        W=W+[2*9+2,2*9+1,1*9+1,8,3*9+1,8*9+7]; play(T,W); finish(T,W,'t/go-odd'); f,g=T[0][1],T[1][1]; ok('the white stone on the other side looks lost: '+str(f.evaluate('S.D.dead')),f.evaluate('S.D.dead.includes(19)')); aim(T[0][0],f,19); wait(g,'!S.D.dead.includes(19)'); T[1][0].wait_for_timeout(300); T[1][0].screenshot(path='t/go-odd-changed.png'); ok('the other one is told: '+g.inner_text('#gtt'),len(g.inner_text('#gtt'))>20); tap(*T[1],'#gft [data-h=more]'); wait(f,"S.D.stage==='play'"); T[0][0].wait_for_timeout(300); T[0][0].screenshot(path='t/go-odd-more.png')
        m,h=T[0] if f.evaluate(me) else T[1]
        if h.evaluate('S.D.b!==ME'): passes(m,h); wait(f,'S.D.M.length>%d'%(len(W)+2)); 
        m,h=T[0] if f.evaluate(me) else T[1]; put(m,h,2*9+0); wait(f,'!S.D.B[19]'); ok('taken on the board, so nothing is left to argue about',same(T)); k=f.evaluate('S.D.M.length')
        for _ in range(2): m,h=T[0] if f.evaluate(me) else T[1]; passes(m,h); k+=1; [wait(t[1],'n=>S.D.M.length===n',k) for t in T]
        for t in T: wait(t[1],'!!S.D.dead')
        ok('one pass more each, and they count again',f.evaluate('S.D.stage')=='count'); x=agree(T,'t/go-odd'); ok('  '+x.replace('\n',' ')[:80],'points' in x or 'point' in x)
        # give up
        f.click('[data-r=again]'); wait(f,"st==='lobby'"); T[0][0].wait_for_timeout(300); tap(*T[0],'[data-r=start]'); wait(g,"st==='play'"); g.click('#snd'); T[1][0].wait_for_timeout(200); T[1][0].screenshot(path='t/go-9-menu.png'); g.click('#panel [data-r=resign]'); g.wait_for_selector('#ask .y'); T[1][0].wait_for_timeout(300); g.click('#ask .y'); wait(f,"st==='done'"); T[0][0].wait_for_timeout(300); ok('giving up: '+f.inner_text('#panel p'),'gave up' in f.inner_text('#panel')); T[0][0].screenshot(path='t/go-9-gaveup.png'); [t[0].context.close() for t in T]
    if PART in ('','thirteen'):
        T=table(13,'se','iphone'); M=mv(G13,13)[:-2]; play(T,M,{40:'t/go-13-1.png',120:'t/go-13-2.png'}); ok('13 x 13: the same board',same(T)); fits(*T[0],'13 x 13'); finish(T,M,'t/go-13'); x=agree(T,'t/go-13'); ok('13 x 13, a whole game: '+x.replace('\n',' ')[:110],'48½' in x); [t[0].context.close() for t in T]
    if PART in ('','nineteen'):
        T=table(19,'iphone','se'); M=mv(REAL['An Dongxu and Ke Jie'],19)
        def each(n,m,f,i):
            if n==50: # up close: the button, a tap on the part, moving the board, and back
                tap(m,f,'#gzm'); m.wait_for_timeout(120); x=spot(f,i); touch(m,'Start',x); touch(m,'End'); m.wait_for_timeout(200); v=f.evaluate('Games.go.dbg().view'); ok('zoomed in: '+str(v),bool(v) and v['w']<100); aim(m,f,i); m.wait_for_timeout(150); m.screenshot(path='t/go-19-zoom.png'); ok('a tap aims there too',f.evaluate('Games.go.dbg().ghost')==i); x=mid(f,'#gsv'); touch(m,'Start',x); [(touch(m,'Move',[x[0]+8*k,x[1]+6*k]),m.wait_for_timeout(12)) for k in range(1,9)]; touch(m,'End'); u=f.evaluate('Games.go.dbg().view'); ok('a finger moves the board',u!=v and f.evaluate('Games.go.dbg().ghost')==i); tap(m,f,'#gzm'); m.wait_for_timeout(120); ok('and back to all of it',f.evaluate('Games.go.dbg().view')is None)
            if n==70: # two fingers
                x=mid(f,'#gsv'); touch(m,'Start',[x[0]-30,x[1]],[x[0]+30,x[1]]); [(touch(m,'Move',[x[0]-30-7*k,x[1]],[x[0]+30+7*k,x[1]]),m.wait_for_timeout(12)) for k in range(1,9)]; touch(m,'End'); m.wait_for_timeout(100); v=f.evaluate('Games.go.dbg().view'); ok('two fingers zoom: '+str(v),bool(v)); ok('  and leave no stone behind',f.evaluate('Games.go.dbg().ghost')<0); tap(m,f,'#gzm'); m.wait_for_timeout(100)
            if n==90: # aim with the lens, and let go somewhere else
                x=spot(f,i); y=[x[0]+38,x[1]+22]; touch(m,'Start',y); m.wait_for_timeout(60); ok('the lens is there',f.locator('#glp svg').count()==1); m.screenshot(path='t/go-19-lens.png'); [(touch(m,'Move',[y[0]+(x[0]-y[0])*k/6,y[1]+(x[1]-y[1])*k/6]),m.wait_for_timeout(14)) for k in range(1,7)]; touch(m,'End'); ok('dragged to the right point, nothing placed yet',f.evaluate('Games.go.dbg().ghost')==i and f.evaluate('S.D.M.length')==n and f.locator('#glp svg').count()==0)
        play(T,M,{120:'t/go-19-1.png',250:'t/go-19-2.png'},each); ok('19 x 19: 293 moves, the same board',same(T)); fits(*T[0],'19 x 19',380); finish(T,M,'t/go-19'); x=agree(T,'t/go-19'); ok('19 x 19, a real game from 2015, White by ½ on record: '+x.replace('\n',' ')[:110],'By ½ point' in x); [t[0].context.close() for t in T]
    if PART in ('','later'): # friends who are never there at the same time
        T=table(9); (a,f),(c,g)=T; k=0
        play(T,[40,20,24,56,60]); c.close(); a.wait_for_timeout(500); f.click('#x'); a.wait_for_timeout(900); t=a.inner_text('#cards'); ok('Home: '+t.replace('\n',' '),'Go' in t and 'with Ben' in t); a.screenshot(path='t/go-later-home.png')
        def page(ctx,n,size): m=ctx.new_page(); m.cdp=ctx.new_cdp_session(m); m.on('pageerror',lambda e:E.append(n+': '+str(e))); yes(m); m.w,m.h,m.bot=SIZES[size][0],SIZES[size][1],0; m.add_init_script("localStorage.setItem('golf.srvkeep','1')"); m.goto(U); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(1200); return m
        c=page(c.context,'Ben','small'); turn=lambda m:'It’s your turn' in m.inner_text('#cards'); ok('one of them has the turn, not both',turn(a)!=turn(c)); m=a if turn(a) else c; m.click('#cards .note .btn'); f=F(m); wait(f,"st==='play'"); m.wait_for_timeout(400); ok('the board is as it was',f.evaluate('S.D.M.length')==5); put(m,f,30); wait(f,'S.D.M.length===6'); f.click('#x'); m.wait_for_timeout(900); ok('now it’s the other one’s turn',turn(a)!=turn(c) and not turn(m)); o=c if m is a else a; o.wait_for_timeout(500); o.click('#cards .note .btn'); f=F(o); wait(f,"st==='play'"); o.wait_for_timeout(300); f.click('#snd'); f.click('#panel [data-r=resign]'); f.wait_for_selector('#ask .y'); o.wait_for_timeout(300); f.click('#ask .y'); wait(f,"st==='done'"); o.wait_for_timeout(400); ok('the other one isn’t there: '+f.inner_text('.gus'),f.locator('[data-r=again]').count()==0); o.screenshot(path='t/go-later-alone.png'); f.click('#panel [data-r=quit]'); o.wait_for_timeout(900); ok('gone from this Home',not o.inner_text('#cards').strip()); t=m.inner_text('#cards'); ok('on the other: '+t.replace('\n',' '),'See who won' in t); m.screenshot(path='t/go-later-over.png'); m.click('#cards .note .btn'); f=F(m); f.wait_for_selector('#panel h2'); m.wait_for_timeout(500); ok('  '+f.inner_text('#panel h2'),'You win' in f.inner_text('#panel')); m.screenshot(path='t/go-later-won.png'); f.click('#panel [data-r=quit]'); m.wait_for_timeout(1200); ok('and then it’s gone here too',not m.inner_text('#cards').strip()); a.context.close(); c.context.close()
    if PART in ('','school'):
        for size in ('iphone','safari-se'):
            a=ph('Ann',size); a.click('.tile[data-g=go]'); f=F(a); f.wait_for_selector('.lrn'); a.wait_for_timeout(300); a.screenshot(path=f't/go-room-{size}.png'); f.click('[data-r=learn]'); f.wait_for_selector('#coach'); DB='Learn.more.go.dbg()'; n=0
            for l in range(7):
                for j in range(9):
                    wait(f,f'(()=>{{const d={DB};return d.cur==={l}&&d.at==={j}&&!d.solved}})()'); a.wait_for_timeout(90); s=f.evaluate(f'(()=>{{const d={DB},s=d.L[{l}][2][{j}];return {{...s,star:S.D.star||[],z:S.D.z,len:d.L[{l}][2].length,B:S.D.B}}}})()'); n+=1; fits(a,f,f'{size}, lesson {l+1}, step {j+1}',150); a.screenshot(path=f't/go-school-{size}-{l+1}{j+1}.png') if j in (0,2) or s.get('ask') else None
                    if s.get('any'): put(a,f,0)
                    elif s.get('zone'): put(a,f,20)
                    elif s.get('deny'): d=s['deny']; d=d if isinstance(d[0],int) else d[0]; aim(a,f,d[1]*s['z']+d[0])
                    elif s['star']:
                        if s.get('back'): i=next(i for i in range(len(s['B'])-1,-1,-1) if not s['B'][i] and i not in s['star']); put(a,f,i); a.wait_for_timeout(900); ok('  a wrong one: '+f.inner_text('#coach span'),'Try again' in f.inner_text('#coach')); f.click('#coach .go'); a.wait_for_timeout(200)
                        put(a,f,s['star'][0])
                    elif s.get('pass'): tap(a,f,'#gft [data-h=pass]')
                    elif s.get('mark'): aim(a,f,s['mark'][1]*s['z']+s['mark'][0])
                    elif s.get('ask'): tap(a,f,'#gft [data-h=a%d]'%(1 if s['right']=='win' else s['right']))
                    a.wait_for_timeout(1900 if s.get('then') else 120); fits(a,f,'  done',150); ('ok' in s) and (a.screenshot(path=f't/go-school-{size}-{l+1}{j+1}ok.png') if j in (2,) else None); f.click('#coach .go')
                    if j==s['len']-1: break
            f.wait_for_selector('.gls'); a.wait_for_timeout(300); a.screenshot(path=f't/go-school-{size}-list.png'); ok(f'{size}: {n} steps, all seven ticked',f.locator('.gls .on').count()==7); f.click('[data-r=les][data-i="2"]'); a.wait_for_timeout(300); ok('any lesson again',f.evaluate(DB+'.cur')==2); f.click('#coach [data-l=list]'); f.click('[data-r=tiny]'); wait(f,"st==='play'&&!LES"); ok('straight into a game against Tiny',f.evaluate('S.P.some(p=>p.bot===1)&&S.D.z===9')); a.context.close()
    if PART in ('','tiny'):
        for lv in (0,2):
            a=ph('Ann'); a.click('.tile[data-g=go]'); f=F(a); f.wait_for_selector('.code'); tap(a,f,f'[data-r=bot][data-i="{lv}"]'); wait(f,'S.P.length==2'); tap(a,f,'[data-r=gz][data-i="19"]'); a.wait_for_timeout(200); ok('computers only on 9 x 9',f.is_disabled('[data-r=start]')); tap(a,f,'[data-r=gz][data-i="9"]'); a.wait_for_timeout(200); tap(a,f,'[data-r=start]'); wait(f,"st==='play'"); slow=0; tips=set()
            for n in range(60):
                wait(f,"S.D.stage==='count'||"+me,t=20000)
                if f.evaluate("S.D.stage==='count'"): break
                tips.add(f.inner_text('#gtt')); i=f.evaluate("""()=>{const D=S.D,c=D.b===ME?1:2,r=Go.replay(9,D.h,D.M),L=D.M.length,j=Go.think({B:D.B,n:9,c,komi:D.komi,last:L?D.M[L-1]:-1,passed:L&&D.M[L-1]===-1,seen:r.seen,lv:1,games:300,salt:L,put:Go.put,group:Go.group,area:Go.area});j.step(1e9);return j.move}"""); k=f.evaluate('S.D.M.length'); put(a,f,i) if i>=0 else passes(a,f); t=time.time(); wait(f,f'S.D.M.length>{k+1}||S.D.stage==="count"',t=20000); slow=max(slow,time.time()-t); n==8 and a.screenshot(path=f't/go-tiny-{lv}.png')
            wait(f,'!!S.D.dead',t=15000); a.wait_for_timeout(300); a.screenshot(path=f't/go-tiny-{lv}-count.png'); ok(f'level {lv+1}: {f.evaluate("S.D.M.length")} moves, at most {slow:.1f} s to think, hints {sorted(tips)[:4]}',f.evaluate("S.D.stage")=='count' and slow<9); tap(a,f,'#gft [data-h=ok]'); f.wait_for_selector('.gtb .tot'); ok('  '+f.inner_text('#panel .card').replace('\n',' ')[:70],True); a.context.close()
    if PART in ('','sizes'):
        for s in SIZES:
            for z in (9,19):
                a=ph('Ann',s); a.click('.tile[data-g=go]'); f=F(a); f.wait_for_selector('.code'); tap(a,f,'[data-r=bot][data-i="0"]'); wait(f,'S.P.length==2'); a.wait_for_timeout(200); ok(s+': the waiting room fits',f.evaluate('document.documentElement.scrollWidth<=innerWidth')); z==9 and a.screenshot(path=f't/go-{s}-room.png'); f.evaluate("send({op:'start',o:'9-0-'})"); wait(f,"st==='play'"); f.evaluate("z=>{const D=S.D;D.z=z;D.turn=ME;D.b=ME;D.w=S.P[1].k;D.M=[0,z+1];D.B=Array(z*z).fill(0);for(let y=0;y<z;y++){D.B[y*z+(z>>1)-1]=1;D.B[y*z+(z>>1)]=2}D.took[ME]=12;Games.go.resize();Games.go.draw()}",z); a.wait_for_timeout(150); aim(a,f,z*3+1); fits(a,f,f'{s}, {z} x {z}',190 if s=='flat' else 250); a.screenshot(path=f't/go-{s}-{z}.png')
                f.evaluate("()=>{S.D.stage='count';S.D.turn='';S.D.dead=[];S.D.guess=[];S.D.ok={};Games.go.draw()}"); a.wait_for_timeout(100); fits(a,f,f'{s}, {z} x {z}, counting',170 if s=='flat' else 230); z==19 and a.screenshot(path=f't/go-{s}-count.png'); a.context.close()
    ok('no errors '+str(E),not E); b.close()
sys.exit(bad)
