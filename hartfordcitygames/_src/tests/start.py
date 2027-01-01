# Somebody's first minutes in the public app: the two buttons on Home, Play Tiny (tutorial, then a game of three holes), Play with a friend up to the sent link and the friend at the table, and who doesn't see the buttons. Pictures in t/start-*.png. Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
import sys; sys.path.insert(0,'tests')
from lib import *
port=serve(); U=f'http://127.0.0.1:{port}/?srv=http://127.0.0.1:8799'; bad=0; AN='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,q='',w=390,h=844,init='',ua=UA,share=True):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent=ua); m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e))); m.add_init_script("localStorage.setItem('golf.srvkeep','1');window.SH=[];"+("navigator.share=o=>{SH.push(o.text);return Promise.resolve()};" if share else "Object.defineProperty(navigator,'share',{value:undefined});")+init); m.goto(U+q); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(600); return m
    BOX="q=>{const r=document.querySelector(q).getBoundingClientRect(),t=document.querySelector('#tabs').getBoundingClientRect();return r.width>200&&r.top>=0&&r.bottom<=t.top&&r.left>=0&&r.right<=innerWidth}"
    FAST="()=>{clearInterval(window.__i);window.__i=setInterval(()=>{const g=__g,T=g.T,G=g.G;if(!T||T.tut)return;const s=g.seat();if(T.phase==='tee'&&G.bits(T.up[s])<2)g.act({t:'flip',p:[0,1,2,3,4,5,6,7].find(x=>!(T.up[s]>>x&1))});else if(T.phase==='play')T.turn===s?g.act(G.think(T,s)):g.set(G.act(T,T.turn,G.think(T,T.turn)))},40)}"
    def hole(m): m.evaluate(FAST); m.wait_for_selector('#sh-hole',timeout=40000); m.evaluate('clearInterval(__i)'); m.wait_for_timeout(300)
    def lesson(m,name=''):
        txt=''
        for k in range(70):
            if not m.is_visible('#coach'): break
            t=m.inner_text('#coach')
            if t!=txt and name and ('3 holes' in t or 'Three holes' in t): m.screenshot(path=f't/start-{name}-{"last" if "Three" in t else "three"}.png')
            txt=t if t in txt else txt+t
            if m.locator('#coach .go').count(): m.click('#coach .go'); m.wait_for_timeout(200)
            elif m.locator('#table .glow').count(): m.locator('#table .glow').first.click(); m.wait_for_timeout(600)
            else: m.wait_for_timeout(400)
        return txt
    # what a new visitor sees first, on small and big phones
    for w,h in ((320,568),(375,667),(393,852),(440,956)):
        m=ph(f'new{w}','',w,h); ok(f'{w}x{h}: both buttons, without scrolling or questions',m.evaluate(BOX,'.st1') and m.evaluate(BOX,'.st2') and not m.is_visible('#ov')); ok('nothing sticks out',m.evaluate("document.querySelector('#home .scroll').scrollWidth<=innerWidth&&[...document.querySelectorAll('#start img')].every(i=>i.naturalWidth)")); m.screenshot(path=f't/start-home-{w}.png')
        ok('only games that work alone, none of them Golf',m.evaluate("[...document.querySelectorAll('#newr .tile')].map(e=>e.dataset.g||'tram').join()")=='lane,heist,crumb,flap,tram,xw'); m.click('.st2'); m.wait_for_timeout(300); ok('20 games for two',m.locator('#sh-withf .invg button').count()==20 and m.evaluate("document.querySelector('.sheet').scrollWidth<=document.querySelector('.sheet').clientWidth+1")); m.screenshot(path=f't/start-games-{w}.png'); m.click('#ov [data-a=close]'); ok('✕ goes back to Home',m.is_visible('.st1')); m.context.close()
    m=ph('bigtext','',320,568,"localStorage.setItem('golf.size','2')"); ok('biggest text on the smallest phone: Play Tiny fits',m.evaluate(BOX,'.st1') and m.evaluate("[...document.querySelectorAll('#start b')].every(e=>e.scrollWidth<=e.clientWidth+1)")); m.screenshot(path='t/start-home-bigtext.png'); m.context.close()
    # Play Tiny
    for w,h in ((375,667),(440,956)):
        m=ph(f'tiny{w}','',w,h); m.click('.st1'); m.wait_for_timeout(600); ok(f'{w}: the lesson opens at once',m.is_visible('#coach') and not m.is_visible('#ov')); ok('a way past it','Skip to the game' in m.inner_text('#coach')); m.screenshot(path=f't/start-lesson-{w}.png')
        t=lesson(m,str(w)); ok('the lesson speaks of three holes','has 3 holes' in t and 'Three holes' in t and '9 holes' not in t and 'Schemer' not in t); m.wait_for_timeout(500); ok('then the game, without a waiting room',m.evaluate('__g.view')=='table' and m.evaluate('__g.T.len')==3 and m.inner_text('#holet').startswith('Hole 1 of 3') and m.evaluate("__g.T.seats.map(s=>s.k+(s.ai||'')).slice(1).join()")=='tinyeasy'); m.screenshot(path=f't/start-table-{w}.png')
        hole(m); ok('hole 1, then the next','Next hole' in m.inner_text('#sh-hole')); m.click('[data-a=ready]'); m.wait_for_timeout(400)
        # stop in the middle, close the page, come back
        m.click('[data-a=pause]'); m.click('#ov [data-a=home]'); m.reload(); m.wait_for_timeout(1200); ok('saved: '+m.inner_text('#cards').replace('\n',' '),'Hole 2 of 3 with Tiny' in m.inner_text('#cards') and not m.is_visible('#start')); m.click('[data-a=resume]'); m.wait_for_timeout(400)
        if m.is_visible('[data-a=unpause]'): m.click('[data-a=unpause]')
        m.evaluate(FAST); m.wait_for_selector('#sh-hole',timeout=40000); m.evaluate('clearInterval(__i)'); ok('the last one says so','Last hole' in m.inner_text('#sh-hole')); m.click('[data-a=ready]'); m.wait_for_timeout(400); hole(m); m.wait_for_timeout(900); r=m.inner_text('#sh-hole'); ok('over after three','Final scores after 3 holes' in r and m.evaluate('__g.T.phase')=='done'); m.screenshot(path=f't/start-result-{w}.png')
        ok('not in the win totals',m.evaluate('Object.keys(__g.led).length')==0); m.click('#sh-hole [data-a=card9]'); ok('scorecard with three holes',m.locator('#sh-card tr').count()==5); m.click('#ov [data-a=close]'); m.wait_for_timeout(300); ok('back to the result',m.is_visible('#sh-hole'))
        if w==375:
            m.click('#sh-hole [data-a=again]'); m.wait_for_timeout(500); ok('next time all nine: '+m.inner_text('#holet').split('\n')[0],m.inner_text('#holet').startswith('Hole 1 of 9') and m.evaluate('__g.T.len===undefined')); m.click('[data-a=pause]'); m.click('#ov [data-a=home]'); m.wait_for_timeout(300)
        else:
            m.click('#sh-hole [data-a=withf]'); m.wait_for_timeout(200); m.click('#ov [data-a=close]'); m.wait_for_timeout(300); ok('✕: the result again',m.is_visible('#sh-hole')); m.click('#sh-hole [data-a=withf]'); m.click('#sh-withf [data-g=golf]'); m.wait_for_timeout(300); m.fill('#gname','Tess'); m.click('[data-a=namego]'); m.wait_for_function('SH.length',timeout=9000); ok('from the result to a table for a friend',m.is_visible('#lobby') and not m.is_visible('#ov') and 'Tess' in m.inner_text('#seats') and '?t='+m.inner_text('#code').strip() in m.evaluate('SH[0]')); m.click('#lobby [data-a=leave]'); m.wait_for_timeout(400)
        ok('Home as it always was',m.is_visible('#home') and not m.is_visible('#start') and m.is_visible('#newr')); m.screenshot(path=f't/start-after-{w}.png'); m.context.close()
    m=ph('skip'); m.click('.st1'); m.wait_for_timeout(400); m.click('[data-a=tutskip]'); m.wait_for_timeout(500); ok('skipped: straight to the three holes',m.evaluate('__g.T.len')==3 and not m.is_visible('#coach')); m.context.close()
    m=ph('back',ua=AN); m.click('.st1'); m.wait_for_timeout(600); m.evaluate('history.back()'); m.wait_for_timeout(600); ok('out of the lesson: the buttons are still there',m.is_visible('.st1') and m.is_visible('.st2') and not m.is_visible('#coach')); m.click('.st1'); m.wait_for_timeout(400); ok('and work again',m.is_visible('#coach')); m.context.close()
    # the usual way into Golf stays what it was
    m=ph('usual'); m.click('.tile[data-g=golf]'); m.wait_for_timeout(400); m.click('#learn [data-a=tut]'); m.wait_for_timeout(500); t=lesson(m); m.wait_for_timeout(300); ok('the lesson from the waiting room: nine holes, and back there','After 9 holes' in t and m.is_visible('#lobby') and 'Tiny' in m.inner_text('#seats')); m.context.close()
    # Play with a friend
    a=ph('ann','',375,667); a.click('.st2'); a.click('#sh-withf [data-g=golf]'); a.wait_for_timeout(300); ok('asks who I am, once',a.is_visible('#gname') and a.inner_text('#sh-name > [data-a=namego]')=='Open the table'); a.screenshot(path='t/start-name.png'); a.fill('#gname','Ann'); a.click('[data-a=namego]'); a.wait_for_function('SH.length',timeout=9000); x=a.evaluate('SH[0]'); code=a.inner_text('#code').strip(); ok('the link goes out','https://tinyschemes.com/?t='+code in x); ok('nobody else at the table yet, and it can’t start by mistake',a.locator('#seats .seat').count()==1 and a.locator('#go').is_disabled()); a.screenshot(path='t/start-lobby.png')
    f=ph('ben','&t='+code,440,956); ok('the friend is only asked who they are',f.is_visible('#gname') and f.inner_text('#sh-name > [data-a=namego]')=='Join the table'); f.screenshot(path='t/start-friend.png'); f.fill('#gname','Ben'); f.click('[data-a=namego]'); f.wait_for_selector('#lobby:not(.hid)',timeout=9000); a.wait_for_timeout(1200); ok('both at the table','Ben' in a.inner_text('#seats') and 'Ann' in f.inner_text('#seats')); a.click('#go'); a.wait_for_timeout(1500); ok('a full game, the same on both',all(z.evaluate('__g.view')=='table' and z.inner_text('#holet').startswith('Hole 1 of 9') and z.evaluate('__g.T.len===undefined') for z in (a,f)))
    for z in (a,f): z.click('[data-a=set]'); z.wait_for_timeout(200); z.click('#ov [data-a=home]'); z.wait_for_timeout(400)
    ok('no start buttons after that',not a.is_visible('#start') and not f.is_visible('#start') and 'Continue' in f.inner_text('#cards')); ok('games for two are new to you as well','hatch' in f.evaluate("[...document.querySelectorAll('#newr .tile')].map(e=>e.dataset.g).join()")); a.click('.tile[data-g=golf]'); a.wait_for_timeout(400); ok('Tiny is still at the next table','Tiny' in a.inner_text('#seats')); a.context.close(); f.context.close()
    a=ph('cara',share=False); a.click('#tabs [data-k=friends]'); a.click('#palno .btn'); a.click('#sh-withf [data-g=crumb]'); a.wait_for_timeout(200); a.click('#ov [data-a=close]'); a.wait_for_selector('#sh-send',timeout=12000); ok('no share menu: a button for it, and closing the name window goes on too',a.is_visible('[data-a=sendinv]') and a.frame_locator('#tram iframe').locator('.code').count()==1); a.click('#ov [data-a=close]'); a.frame_locator('#tram iframe').locator('[data-r=quit]').first.click(); a.wait_for_timeout(600); a.click('#tabs [data-k=home]'); ok('nobody came: both buttons are still there',a.is_visible('.st1') and a.is_visible('.st2')); a.context.close()
    f=ph('late','&t=QQQQ'); f.click('[data-a=namego]'); f.wait_for_timeout(13500); ok('a link to a closed table ends at Home with both buttons',f.is_visible('.st1') and not f.is_visible('#ov')); f.context.close()
    # people who have played before
    for n,i in (('ledger',"localStorage.setItem('golf.ledger',JSON.stringify({'ABCD.1#1':{t:1,g:'golf',p:[['g-cat-aaaa','Al',50,0],['tiny','Tiny',60,1]]}}))"),('ratings',"localStorage.setItem('golf.rate',JSON.stringify({spot:{m:70,at:1}}))"),('started a game',"localStorage.setItem('golf.begun','{\"says\":1}')"),('an account',"localStorage.setItem('golf.me','{\"k\":\"g-cat-aaaa12\",\"name\":\"Al\",\"a\":\"antsafgfa\"}');localStorage.setItem('golf.mail.g-cat-aaaa12','\"x@example.com\"')"),('the family',"localStorage.setItem('golf.fam','\"heidi\"')")):
        m=ph(n,init=i); ok('not new: '+n,not m.is_visible('#start') and m.is_visible('#hcode')); m.context.close()
    m=ph('homescreen','&p=g-cat-bbbb12.Al&a=antsafgfa&b=1'); ok('not new: from the Home Screen of a player',not m.is_visible('#start')); m.context.close(); m=ph('homescreen2','&p=g-cat-cccc12.Al&a=antsafgfa'); ok('new: put it there before playing',m.is_visible('.st1')); m.context.close()
    ok('no errors',not E); print(E); b.close()
sys.exit(bad)
