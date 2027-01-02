# What Anthony sets in Teeny, as people see it in the public app: games that are off, a message on Home, "There's a new version", and that nothing breaks without an answer. Pictures in t/now-*.png
# Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1 --var RATINGS_EMAIL:owner@example.com
import sys; sys.path.insert(0,'tests')
from lib import *
import urllib.request,re
S='http://127.0.0.1:8799'; port=serve(); U=f'http://127.0.0.1:{port}/?srv={S}'; bad=0
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
def post(p,b,t=None): return json.load(urllib.request.urlopen(urllib.request.Request(S+p,json.dumps(b).encode(),{'authorization':'Bearer '+t} if t else {})))
for i in range(40):
    try: KEY=post('/teeny/open',{'email':'owner@example.com','code':post('/teeny/code',{'email':'owner@example.com'})['code']})['key']; break
    except urllib.error.HTTPError as e: assert e.code==429; time.sleep(2) # one code every 30 seconds, and another test may have asked
T=lambda p,**b:post('/teeny/'+p,b,KEY); sw=lambda g,on:T('switch',g=g,on=on)
NEW="[...document.querySelectorAll('#newr .tile')].map(e=>e.dataset.g||'tram')"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,q='',w=390,h=844,init='',c=None,up=True):
        c=c or b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent=UA); m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e))); m.add_init_script("localStorage.setItem('golf.srvkeep','1');window.SH=[];navigator.share=o=>{SH.push(o.text);return Promise.resolve()};"+init); m.goto(U+q)
        if up: m.wait_for_function('__g.Srv.up()==1')
        m.wait_for_timeout(700); return m
    fresh=lambda m:(m.evaluate('__g.NOW.at=0;__g.nowAsk()'),m.wait_for_timeout(500))
    OLD="localStorage.setItem('golf.begun','{\"says\":1}');"; PICK="localStorage.setItem('golf.me','{\"k\":\"g-cat-%s\",\"name\":\"%s\",\"a\":\"antsafgfa\"}');localStorage.setItem('golf.picked','1');"
    a=ph('a',init=OLD); ok('nothing set: nothing to see',not a.inner_text('#say') and a.locator('#betat .tile:not(.hid)').count()==22)
    ok('the server isn’t asked again and again',a.evaluate("async()=>{let n=0;const f=window.fetch;window.fetch=(...x)=>{if(String(x[0]).includes('/now'))n++;return f(...x)};__g.nowAsk();__g.nowAsk();await new Promise(r=>setTimeout(r,100));window.fetch=f;return n}")==0)
    # games that are off, with Golf among them, on a phone of somebody new
    for g in ('golf','crawl','moth','heist'): sw(g,False)
    fresh(a); n=a.evaluate(NEW); ok('gone from New to you, others move up: '+','.join(n),len(n)==6 and not set(n)&{'golf','crawl','moth','heist'}); a.click('#tabs [data-k=play]'); ok('and from Play',a.locator('#betat .tile:visible').count()==18 and not a.is_visible('#betat [data-g=moth]')); a.click('#filt [data-k="2"]'); a.click('#filt [data-k="2"]'); ok('the filter doesn’t bring them back',a.locator('#betat .tile:visible').count()==18); a.click('#tabs [data-k=home]')
    w=ph('new','',320,568); ok('somebody new: no Play Tiny without Golf, but a friend',not w.locator('.st1').count() and w.is_visible('.st2')); w.screenshot(path='t/now-new.png'); w.click('.st2'); ok('18 games for a friend',w.locator('#sh-withf .invg button').count()==18); w.context.close()
    for g in ('xw','go','shanghai','lane','crumb','doodle','cafe'): sw(g,False)
    w=ph('fewer'); w.click('.st2'); ok('no heading without games',w.locator('#sh-withf .frh').count()==1 and 'Take turns' not in w.inner_text('#sh-withf')); w.context.close()
    for g in ('golf','crawl','heist','xw','go','shanghai','lane','crumb','doodle','cafe'): sw(g,True)
    fresh(a); ok('back again, all but one',a.locator('#betat .tile:not(.hid)').count()==21)
    # offline, and after a day
    a.evaluate("localStorage.setItem('golf.now',JSON.stringify({t:Date.now()-36e5,off:['moth']}))"); DEAD="window.fetch=(f=>(u,o)=>String(u).includes('/now')?Promise.reject(new TypeError('x')):f(u,o))(window.fetch);"
    def saved(ago,off): return f"localStorage.setItem('golf.now',JSON.stringify({{t:Date.now()-({ago}),off:{json.dumps(off)}}}));"
    q=ph('tunnel',init=OLD+DEAD+saved(36e5,['moth','nonsense'])); ok('no answer: what was off an hour ago still is',q.locator('#betat .tile:not(.hid)').count()==21); q.context.close()
    q=ph('later',init=OLD+DEAD+saved(25*36e5,['moth'])); ok('but not after a day',q.locator('#betat .tile:not(.hid)').count()==22); q.context.close(); q=ph('clock',init=OLD+DEAD+saved(-9e6,['moth'])); ok('or if the clock is wrong',q.locator('#betat .tile:not(.hid)').count()==22); q.context.close()
    for n,body in (('html','<html>'),('null','null'),('a list','[]'),('odd','{"off":"moth","say":5,"update":"x"}'),('odd fields','{"off":[5,null,"__proto__","constructor"],"say":{"text":7,"left":9},"update":7,"more":{}}'),('no end','{"off":[],"say":{"id":1,"text":"x"},"update":null}')):
        q=ph(n,init=OLD+"window.fetch=(f=>(u,o)=>String(u).includes('/now')?Promise.resolve(new Response(%s)):f(u,o))(window.fetch);"%json.dumps(body)); ok('a broken answer changes nothing: '+n,q.locator('#betat .tile:not(.hid)').count()==22 and not q.inner_text('#say')); q.context.close()
    q=ph('error',init=OLD+"window.fetch=(f=>(u,o)=>String(u).includes('/now')?Promise.resolve(new Response('{\"off\":[\"golf\"]}',{status:500})):f(u,o))(window.fetch);"); ok('an error doesn’t either',q.locator('#betat .tile:not(.hid)').count()==22); q.context.close(); sw('moth',True)
    # Golf: off in the middle of a game, then Play again, an invite, and a waiting room
    FAST="()=>{clearInterval(window.__i);window.__i=setInterval(()=>{const g=__g,T=g.T,G=g.G;if(!T||T.tut)return;const s=g.seat();if(T.phase==='tee'&&G.bits(T.up[s])<2)g.act({t:'flip',p:[0,1,2,3,4,5,6,7].find(x=>!(T.up[s]>>x&1))});else if(T.phase==='play')T.turn===s?g.act(G.think(T,s)):g.set(G.act(T,T.turn,G.think(T,T.turn)))},40)}"
    m=ph('golf'); m.click('.st1'); m.wait_for_timeout(400); m.click('[data-a=tutskip]'); m.wait_for_timeout(500); sw('golf',False); fresh(m)
    for h in range(3):
        m.evaluate(FAST); m.wait_for_selector('#sh-hole',timeout=40000); m.evaluate('clearInterval(__i)')
        if h==0: m.click('[data-a=ready]'); m.wait_for_timeout(300); m.click('[data-a=pause]'); m.click('#ov [data-a=home]'); m.wait_for_timeout(400); ok('a saved game of it stays on Home','Hole 2 of 3' in m.inner_text('#cards')); m.click('[data-a=resume]'); m.wait_for_timeout(400); m.is_visible('[data-a=unpause]') and m.click('[data-a=unpause]')
        elif h==1: m.click('[data-a=ready]'); m.wait_for_timeout(400)
    m.wait_for_timeout(900); ok('played to the end',m.evaluate('__g.T.phase')=='done'); m.click('#sh-hole [data-a=again]'); m.wait_for_timeout(300); ok('no next one: '+m.inner_text('#toast'),'Golf is taking a break' in m.inner_text('#toast') and m.evaluate('__g.T.phase')=='done'); m.screenshot(path='t/now-again.png'); m.context.close()
    sw('golf',True); h=ph('host',init=OLD+PICK%('aaaa11','Ann')); h.click('.tile[data-g=golf]'); h.wait_for_timeout(1200); code=h.inner_text('#code').strip(); sw('golf',False); f=ph('friend','&t='+code,init=OLD+PICK%('bbbb11','Ben')); f.wait_for_timeout(1600); ok('an invite to it: back to Home, with a reason',f.is_visible('#home') and 'Golf is taking a break' in f.inner_text('#toast') and f.evaluate('__g.T===null')); f.context.close(); fresh(h); h.click('#go'); h.wait_for_timeout(300); ok('the waiting room doesn’t start',h.is_visible('#lobby') and 'taking a break' in h.inner_text('#toast')); h.click('#lobby [data-a=leave]'); h.wait_for_timeout(400); sw('golf',True)
    # the other games, and Tram Dash: the table itself says it
    for g,name,k in (('says','Ankeruhr Says','cccc11'),('tram','Tram Dash','dddd11')):
        sw(g,True); h.click('#tabs [data-k=friends]'); h.click('#palno .btn') if h.is_visible('#palno .btn') else None; fresh(h); h.evaluate("g=>{SH.length=0;document.querySelector('#sh-withf [data-g='+g+']').click()}",g); h.wait_for_function('SH.length',timeout=12000); code=re.search(r'\?t=([A-Z]{4})',h.evaluate('SH[0]')).group(1); fr=h.frame_locator('#tram iframe'); sw(g,False)
        f=ph('guest','&t='+code,init=OLD+PICK%(k,'Cleo')); f.wait_for_timeout(2500); t=f.frame_locator('#tram iframe').locator('#panel,#rc').first.inner_text() if f.locator('#tram iframe').count() else f.inner_text('body'); ok(f'{name}: an invite says so: '+t.replace('\n',' ')[:60],name+' is taking a break' in t); f.screenshot(path=f't/now-{g}.png'); f.context.close()
        if g=='says': fr.locator('[data-r=start]').click(); fr.locator('text=is taking a break').wait_for(timeout=6000); ok('and the waiting room closes instead of starting',True); fr.locator('.btn[data-r=quit]').click()
        else: h.evaluate("document.querySelector('#tram iframe').contentWindow.document.querySelector('#back').click()")
        h.wait_for_timeout(700); sw(g,True)
    h.context.close()
    # the message
    EV='Back in <b>10</b> minutes & "more" <img src=x onerror="window.hacked=1"> '+'W'*40; T('say',text=EV,mins=10); fresh(a); ok('the message, as plain text',a.inner_text('#saym b')==EV.strip() and not a.evaluate('window.hacked') and not a.locator('#saym b *').count()); ok('above everything else',a.evaluate("document.querySelector('#saym').getBoundingClientRect().top<document.querySelector('#joinp').getBoundingClientRect().top")); ok('nothing sticks out',a.evaluate("document.querySelector('#home .scroll').scrollWidth<=innerWidth")); a.click('#tabs [data-k=play]'); ok('only on Home',not a.is_visible('#saym')); a.click('#tabs [data-k=home]')
    a.click('[data-a=unsay]'); ok('closed',not a.locator('#saym').count()); a.reload(); a.wait_for_timeout(1500); ok('and it stays closed',not a.locator('#saym').count()); T('say',text='Golf is back. Thanks for waiting!',mins=10); fresh(a); ok('a new one shows again','Golf is back' in a.inner_text('#saym'))
    for w0,h0,sz in ((320,568,2),(390,844,0)):
        m=ph('say',w=w0,h=h0,init=OLD+f"localStorage.setItem('golf.size','{sz}');"); ok(f'fits {w0} wide, text size {sz}',m.is_visible('#saym') and m.evaluate("document.querySelector('#home .scroll').scrollWidth<=innerWidth")); m.screenshot(path=f't/now-say-{w0}.png'); m.context.close()
    a.evaluate('__g.NOW.end=Date.now()-1'); a.wait_for_timeout(16000); ok('gone when its time is over, without asking',not a.locator('#saym').count()); T('say',text='')
    # an old version. This page is the newest there is, so it must not be told; with something newer online it is
    T('version',app='web',v='99'); fresh(a); a.wait_for_timeout(400); ok('nothing newer online: nobody is asked',not a.locator('#sayu').count()); T('say',text='Back in 10 minutes',mins=10)
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent=UA); c.route('**/app/version.json*',lambda r:r.fulfill(json={'version':'98.0'})); m=ph('old',c=c,init=OLD+"localStorage.setItem('golf.tried','\"98.0\"');"); m.wait_for_timeout(600); ok('something newer: asked, and can play on',m.is_visible('#sayu') and m.is_visible('#newr')); m.screenshot(path='t/now-update.png'); m.click('[data-a=unold]'); fresh(m); ok('closed until the next start',not m.locator('#sayu').count()); m.reload(); m.wait_for_selector('#sayu'); m.click('[data-a=getnew]'); m.wait_for_url('**v=98.0**',timeout=5000); ok('Update loads the new one',True); c.close()
    # inside an app: its own name and version, and no look at version.json
    asked=[]; c=b.new_context(viewport={'width':390,'height':844},user_agent=UA); c.on('request',lambda r:'/now?' in r.url and asked.append(r.url)); T('version',app='android',v='1.1'); m=ph('app',c=c,init=OLD+"window.TOLD=0;window.IOSAPP={platform:'android',version:'1.0',tell:()=>{TOLD++},post:()=>{}};"); ok('the Android app asks for itself: '+asked[0].split('/now')[1],asked[0].endswith('/now?app=android&v=1.0') and m.evaluate('__g.NOW.up.url').startswith('https://play.google.com/') and m.evaluate('TOLD')>0); c.close()
    T('say',text=''); T('version',app='web',v=''); T('version',app='android',v=''); ok('all as before',json.load(urllib.request.urlopen(S+'/now?app=web&v=0.1'))=={'off':[],'say':None,'update':None}); ok('no errors '+str(E),not E); b.close()
sys.exit(bad)
