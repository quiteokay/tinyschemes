# Ratings in the public app: the card on Home after a decent try, the note, the stars in Profile and the list for one account, on several screens and in every language.
# With the server: cd server; npx wrangler dev --port 8799 --var DEV:1 --var RATINGS_EMAIL:owner@example.com. Without it: FAKE=1 python3 tests/rate.py (screens only, a pretend server). CHROMIUM= another browser. Pictures: t/rate-*.png
import sys,os,json,random; sys.path.insert(0,'tests')
from lib import *
port=serve(); FAKE=os.environ.get('FAKE'); S='http://127.0.0.1:8799'; U=f'http://127.0.0.1:{port}/?srv={S}'; bad=0
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
g=lambda s,n,f,st,at,m:dict(n=n,fin=f,still=st,s=s,at=at,m=m)
ALL={'since':1798934400000,'G':{'golf':g([0,3,9],21,18,1,{'3':2},{'1':2}),'crumb':g([0,2,4],11,9,1,{'2':1},{'3':1}),'moth':g([1,2,5],14,9,0,{'2':3,'6':2},{'3':5}),'lid':g([2,2,1],13,4,2,{'1':1,'2':1,'3':4,'4':1},{'3':5,'6':2}),'hatch':g([0,0,2],6,2,2,{'3':2},{'6':2}),'spot':g([0,1,0],4,1,0,{'0':3},{'0':1,'1':2}),'doodle':g([0,0,0],3,1,1,{'1':1},{'0':1})}}
seen=[]
def fake(r):
    p=r.request.url.split('/')[-1]; b=json.loads(r.request.post_data or '{}') if r.request.method=='POST' else {}; seen.append((p,b)); h={'access-control-allow-origin':'*','access-control-allow-headers':'*'}
    if r.request.method=='OPTIONS': return r.fulfill(status=204,headers=h)
    o={'guest':{'id':'a'*16,'token':'a'*16+'.'+'b'*40},'ratings':{'mine':[{'g':'golf','s':2}],'all':ALL},'friends':{'friends':[],'book':None}}.get(p,{'ok':True,'mail':True}); r.fulfill(status=200,headers=h,content_type='application/json',body=json.dumps(o))
CUT="""q=>{const W=innerWidth,H=innerHeight,o=[];for(const e of document.querySelectorAll(q)){if(!e.offsetParent)continue;const r=e.getBoundingClientRect();if(r.left<-1||r.right>W+1||e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline')o.push((e.className||e.tagName)+':'+(e.textContent||'').trim().slice(0,30)+' '+[r.left|0,r.right|0,e.scrollWidth,e.clientWidth])}return o}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server','--no-sandbox'],executable_path=os.environ.get('CHROMIUM') or None); E=[]
    def ph(n,rate=None,w=390,h=664,lang='en',size=0,extra=''):
        c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,user_agent=UA,device_scale_factor=2); m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e)))
        if FAKE: m.route(S+'/**',fake)
        m.add_init_script("if(!localStorage.getItem('golf.t0')){localStorage.setItem('golf.t0','1');localStorage.setItem('golf.picked','1');localStorage.setItem('golf.srvkeep','1');localStorage.setItem('golf.instSeen','1');localStorage.setItem('golf.lang',JSON.stringify('%s'));localStorage.setItem('golf.size','%d');%s%s}"%(lang,size,"localStorage.setItem('golf.rate',JSON.stringify(%s));"%rate if rate else '',extra)); m.goto(U); m.add_style_tag(content='.sheet,.scr,#ov{animation:none!important}'); m.wait_for_timeout(900)
        if not FAKE: m.wait_for_function('__g.Srv.up()==1')
        return m
    up=lambda m:m.is_visible('#ratec'); R=lambda m:m.evaluate("JSON.parse(localStorage['golf.rate']||'{}')")
    N="{moth:{m:400,at:6,f:1,t:Date.now()-1000},crumb:{m:900,at:5,f:1,t:Date.now()-5000},lid:{m:700,at:3,t:Date.now()-9000},says:{m:90,at:0,f:1,t:Date.now()-8*864e5}}"
    a=ph('new'); ok('nobody new is asked',not up(a)); a.click('#home [data-a=set]'); a.wait_for_timeout(300); ok('and has nothing in Profile yet',FAKE or not a.locator('[data-a=rates]').count())
    # what counts as a decent try
    a=ph('try'); T=lambda g,sec,f=False,at=1:a.evaluate("([g,s,f,at])=>{__g.going({g,on:true,at,f:false});__g.rt[g].m+=s;if(f)__g.going({g,on:false,at,f:true});__g.gone();document.querySelector('#tabs [data-k=play]').click();document.querySelector('#tabs [data-k=home]').click()}",[g,sec,f,at])
    T('moth',40); ok('a look at a game: not asked',not up(a)); T('stack',30,True); ok('over after half a minute: not asked',not up(a)); T('golf',2000); ok('a game that waits for days isn’t asked about before it’s over',not up(a)); T('moth',300,at=3); a.wait_for_timeout(200); ok('five minutes of a live game: asked',up(a) and 'Moth Ahoy' in a.inner_text('#ratec'))
    T('golf',10,True,9); a.wait_for_timeout(200); ok('Golf is over, but the open card stays',R(a)['golf'].get('t') and 'Moth' in a.inner_text('#ratec')); a.click('#ratec [data-a=rx]'); ok('✕ closes it, and no second one comes at once',not up(a) and R(a)['moth']['x']==1); T('stack',60,True); a.wait_for_timeout(200); ok('after the next game the newest one is asked','Sachertorte' in a.inner_text('#ratec')); a.click('#ratec [data-a=rx]')
    T('says',100,True); ok('two a day are enough',not up(a)); a.evaluate("localStorage.setItem('golf.rday',JSON.stringify({d:'yesterday',g:['moth','stack']}))"); a.reload(); a.wait_for_timeout(900); ok('tomorrow the next one','Ankeruhr' in a.inner_text('#ratec')); T('moth',900,True); ok('a closed game never asks again','Ankeruhr' in a.inner_text('#ratec'))
    # the card
    a=ph('card',N); ok('one card, the newest game','Moth Ahoy' in a.inner_text('#ratec') and a.locator('#ratec .rs').count()==1); a.wait_for_timeout(300); a.screenshot(path='t/rate-card.png'); t=a.evaluate("document.querySelector('#ratec').getBoundingClientRect().top-document.querySelector('#cards').getBoundingClientRect().bottom"); ok('below whatever is waiting for you',t>=0)
    a.tap('#ratec [data-n="2"]'); a.wait_for_timeout(300); ok('two stars, saved at once',R(a)['moth']['s']==2 and a.locator('#ratec .star.on').count()==2 and a.is_visible('#rtx')); a.fill('#rtx','Level 6 was too dark <b>'); a.tap('#ratec [data-n="3"]'); a.evaluate("document.querySelector('#tabs [data-k=play]').click();document.querySelector('#tabs [data-k=home]').click()"); a.wait_for_timeout(300); ok('three now, the note is still there',R(a)['moth']['s']==3 and a.input_value('#rtx')=='Level 6 was too dark <b>'); a.screenshot(path='t/rate-open.png')
    a.tap('[data-a=rgo]'); a.wait_for_timeout(700); ok('thank you, and Home is quiet again',not up(a) and 'Thank you' in a.inner_text('#toast'))
    if FAKE: n=[x for x in seen if x[0]=='note'][-1][1]; ok('the note went out: '+json.dumps(n),n['g']=='moth' and n['s']==3 and 'name' not in n); ok('and the stars',any(x[0]=='play' and x[1].get('s')==3 and x[1]['g']=='moth' for x in seen))
    else:
        o=a.evaluate('__g.note'); ok('the email: '+o['subject'],o['subject'].startswith('★★★ Moth Ahoy: Level 6') and o['to']==['games@tinyschemes.com'] and a.evaluate('JSON.parse(localStorage["golf.me"]).name') not in o['text'].replace('Moth','')); ok('no player in it','g-' not in o['text'])
    a.reload(); a.wait_for_timeout(900); ok('the next game waits its turn',a.is_visible('#ratec') and 'Crumb' in a.inner_text('#ratec'))
    a.click('#home [data-a=set]'); a.wait_for_timeout(500); a.click('[data-a=rates]'); a.wait_for_timeout(300); tx=a.inner_text('#sh-rates'); ok('Your ratings: rated and skipped games',all(x in tx for x in('Moth Ahoy','Crumb of Truth','Lidlocked'))); a.tap('#sh-rates [data-k=crumb][data-n="1"]'); a.wait_for_timeout(200); ok('changed here',R(a)['crumb']['s']==1 and a.locator('#sh-rates [data-k=crumb] .star.on').count()==1); a.screenshot(path='t/rate-mine.png'); a.click('#sh-rates [data-a=close]'); a.wait_for_timeout(300); ok('back is Profile',a.is_visible('#sh-set')); a.click('#sh-set [data-a=close]'); a.wait_for_timeout(200)
    # real games tell the app by themselves
    if not FAKE:
        r=ph('real'); r.click('.tile[data-g=stack]'); f=r.frame_locator('#tram iframe'); f.locator('[data-r=start]').click(timeout=15000); r.wait_for_timeout(1500); ok('a started game counts as tried','stack' in R(r)); ok('playing time runs',(r.wait_for_timeout(6000) or R(r)['stack']['m'])>=5); r.evaluate('__g.rt.stack.m=60'); f.locator('[data-r=again]').click(timeout=60000,trial=True); ok('over',R(r)['stack'].get('f')==1); f.locator('[data-r=quit]').click(); r.wait_for_timeout(700); r.evaluate("document.querySelector('#tabs [data-k=home]').click()"); r.wait_for_timeout(300); ok('and the card is on Home',up(r) and 'Sachertorte' in r.inner_text('#ratec'))
        r.click('.tile[data-g=golf]'); r.wait_for_timeout(700); r.click('#lobby [data-a=start]'); r.wait_for_timeout(1500); ok('Golf counts too',R(r).get('golf',{}).get('at')==1); r.reload(); r.wait_for_timeout(1000); r.click('#betat [data-a=tram]') if r.is_visible('#betat [data-a=tram]') else (r.evaluate("document.querySelector('#tabs [data-k=play]').click()"),r.wait_for_timeout(200),r.locator('#betat [data-a=tram]').click()); r.wait_for_timeout(2500); r.evaluate("(()=>{const d=document.querySelector('#tram iframe').contentDocument,b=[...d.querySelectorAll('button')].find(x=>/^(start|play)/i.test(x.textContent.trim())&&x.offsetParent);b&&b.click()})()"); r.wait_for_timeout(2500); ok('and Tram Dash: '+json.dumps(R(r).get('tram')),'tram' in R(r))
        x=ph('x1'); y=ph('x2'); x.click('.tile[data-g=moth]'); fx=x.frame_locator('#tram iframe'); code=fx.locator('.code').inner_text(timeout=15000); y.fill('#hcode',code); y.press('#hcode','Enter'); fy=y.frame_locator('#tram iframe'); fy.locator('.code').wait_for(timeout=15000); x.wait_for_timeout(600); fx.locator('[data-o="6"]').click() if fx.locator('[data-o="6"]').count() else None; fx.locator('[data-r=start]').click(); x.wait_for_timeout(1500); ok('a team game says its level: '+json.dumps(R(x).get('moth')),R(x)['moth']['at'] in (1,6) and R(y)['moth']['at']==R(x)['moth']['at'])
    # the list
    o=a
    if not FAKE:
        ok('nobody else has the list',not a.locator('[data-a=rall]').count()); o=ph('owner'); o.click('#home [data-a=set]'); o.wait_for_timeout(300); ok('nor a guest',not o.locator('[data-a=rall]').count()); o.click('[data-a=save]'); o.fill('#ov input[type=email]','owner@example.com'); o.click('#ov .btn'); o.wait_for_function('__g.code6',timeout=9000); c=o.evaluate('__g.code6'); o.locator('#ov input').first.fill(str(c)); o.wait_for_timeout(300)
        if o.locator('#ov [data-a=codego]').count(): o.click('#ov [data-a=codego]')
        o.wait_for_timeout(1500); o.reload(); o.wait_for_function('__g.Srv.up()==1'); o.wait_for_timeout(700); ok('logged in',o.evaluate('__g.saved')=='owner@example.com')
    o.click('#home [data-a=set]'); o.wait_for_timeout(700); ok('the row is there',o.is_visible('[data-a=rall]')); o.screenshot(path='t/rate-profile.png'); o.click('[data-a=rall]'); o.wait_for_timeout(400); x=o.inner_text('#sh-rall'); print(x.replace('\n',' | ')[:500]); ok('the list','Moth Ahoy' in x and 'tried' in x); ok('nothing cut off '+str(o.evaluate(CUT,'#sh-rall>div *:not(svg):not(path)')),not o.evaluate(CUT,'#sh-rall>div *:not(svg):not(path)')); o.screenshot(path='t/rate-list.png'); o.evaluate("document.querySelector('#sh-rall').scrollTop=9999"); o.wait_for_timeout(200); o.screenshot(path='t/rate-list2.png')
    k='lid' if FAKE else 'moth'; o.evaluate("document.querySelector('#sh-rall').scrollTop=150"); o.evaluate(f"document.querySelector('[data-a=rone][data-k={k}]').click()"); o.wait_for_timeout(400); ok('one game','tried' in o.inner_text('#sh-rone')); o.screenshot(path='t/rate-one.png'); o.click('#sh-rone [data-a=close]'); o.wait_for_timeout(400); ok('back to the list, where it was',o.is_visible('#sh-rall')); o.click('#sh-rall [data-a=close]'); o.wait_for_timeout(400); ok('and to Profile',o.is_visible('#sh-set')); 
    # every language, the smallest and the biggest
    for l in ('en','de','es','zh','ar'):
        for w,h,z in ((390,664,0),(360,540,2),(320,568,2)):
            m=ph(l,N,w,h,l,z); m.tap('#ratec [data-n="3"]'); m.wait_for_timeout(250); c=m.evaluate(CUT,'#ratec *:not(svg):not(path)'); x=m.inner_text('#ratec'); en=l!='en' and any(s in x for s in('How was','Only we','Done')); m.evaluate("document.querySelector('#ratec').scrollIntoView({block:'center'})"); m.wait_for_timeout(150)
            if (w,z) in ((390,0),(320,2)): m.screenshot(path=f't/rate-{l}-{w}.png')
            m.click('#home [data-a=set]'); m.wait_for_timeout(400); m.click('[data-a=rates]'); m.wait_for_timeout(250); c+=m.evaluate(CUT,'#sh-rates *:not(svg):not(path)'); en=en or l!='en' and 'Your ratings' in m.inner_text('#sh-rates'); 
            if w==320: m.screenshot(path=f't/rate-mine-{l}.png')
            ok(f'{l} {w}x{h} size {z}: all visible and translated {c}',not c and not en); m.context.close()
    ok('no errors',not E); print(E); b.close()
sys.exit(bad)
