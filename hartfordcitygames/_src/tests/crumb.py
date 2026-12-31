# Crumb of Truth on two phones and with a computer, in a real browser: whole games by real taps and typing, the room above an open keyboard on small phones, and pictures in t/.
# Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1. LANGS=de,ar plays only in those, LANGS= only in English
import os,sys,re,json,subprocess,time; sys.path.insert(0,'tests')
from lib import *
port=serve(); U=f'http://127.0.0.1:{port}/?srv=http://127.0.0.1:8799'; bad=0
LONG=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {FACTS,LANGS} from './server/src/crumbfacts.js';const o={};for(const l of LANGS)o[l]=Object.values(FACTS).map(f=>f[l]).sort((a,b)=>b.q.length-a.q.length).slice(0,3).map(e=>[e.q,e.a,e.more]);console.log(JSON.stringify(o))"],cwd=SRC))
TXT={'en':['My uncle Bob','a haunted toaster','fourteen angry grandmas'],'de':['mein Onkel Bob','ein Toaster, in dem es spukt','vierzehn wütende Omas'],'es':['mi tío Bob','una tostadora encantada','catorce abuelas enfadadas'],'zh':['我的叔叔','闹鬼的烤面包机','十四个生气的奶奶'],'ar':['عمي بوب','محمصة خبز مسكونة','أربعتعشر جدّة معصبة']}
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,pet,w,h,q='',lang=''):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True); m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e))); yes(m)
        m.add_init_script("localStorage.setItem('golf.srvkeep','1')"+(f";localStorage.setItem('golf.lang','\"{lang}\"')" if lang else '')); m.goto(U+q); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(500); m.is_visible('#gname') or (m.click('#home [data-a=set]'),m.click('#ov [data-a=name]'),m.wait_for_timeout(300)); m.fill('#gname',n); m.click(f'.pets [data-k^=ants] >> nth={sum(map(ord,pet))%16}'); m.click('[data-a=namego]'); m.wait_for_timeout(500); return m
    def F(m):
        for _ in range(180):
            f=next((f for f in m.frames if '/app/party' in f.url),None)
            if f: return f
            m.wait_for_timeout(50)
        raise Exception('the game never opened')
    # what stands where, seen from the whole phone screen: all of it has to be on it
    BOX="q=>{const f=window.frameElement?window.frameElement.getBoundingClientRect():{top:0,left:0};return [...document.querySelectorAll(q)].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return [r.left+f.left,r.top+f.top,r.right+f.left,r.bottom+f.top,r.height]})}"
    def fits(f,q,w,h): return (lambda B:bool(B) and all(x[0]>=-1 and x[1]>=-1 and x[2]<=w+1 and x[3]<=h+1 for x in B))(f.evaluate(BOX,q))
    def wide(f): return f.evaluate("document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('#crm *')].every(e=>e.scrollWidth<=e.clientWidth+2||e.closest('.cha,bdi')||getComputedStyle(e).display.startsWith('inline'))")
    def shut(f,m):
        if f.is_visible('#panel [data-r=shut]'): f.click('#panel [data-r=shut]'); m.wait_for_timeout(150)
    def play(la,lc,sa,sc,rounds,of):
        a=ph('Ann','fox',*sa,lang=la); pic=lambda m,n:m.screenshot(path=f't/crumb-{la or "en"}-{n}.png'); pic(a,'0home'); a.click('.tile[data-g=crumb]'); a.wait_for_timeout(1500); f=F(a); ok('alone: has to wait, or takes a computer',f.is_disabled('[data-r=start]')); f.click('[data-i="1"][data-r=bot]'); a.wait_for_timeout(300); code=f.inner_text('.code')
        c=ph('Ben','owl',*sc,q='&t='+code,lang=lc); c.wait_for_timeout(2200); g=F(c); f.click(f'[data-o^="{of}"] >> nth=0'); a.wait_for_timeout(500); pic(a,'1room'); ok('fits the waiting room',f.evaluate('document.documentElement.scrollWidth<=innerWidth')); lang=f.evaluate('S.tongue'); ok('one language for the table: '+lang,lang==(la or 'en') and ((la or 'en')==(lc or 'en') or f.locator('.cll button').count()==2)); f.click('[data-r=start]'); a.wait_for_timeout(700)
        ok('how to play first',f.is_visible('.hw') and g.is_visible('.hw')); pic(a,'2how'); shut(f,a); shut(g,c); W=TXT[lang]
        for r in range(rounds):
            f.wait_for_selector('#cin',state='visible',timeout=20000)
            if r==0:
                pic(a,'3write'); f.click('#cin'); a.wait_for_timeout(150); f.type('#cin',W[0]); pic(c,'3small'); q=f.evaluate('S.D.q.t')
                for m,x,(w,h) in ((a,f,sa),(c,g,sc)): # the longest sentences, with the keyboard open: about 336 px of a tall iPhone and 260 of a small one are keyboard and bar, and Safari's own bars take some more
                    lim=h-(336 if h>700 else 290); x.click('#cin'); m.wait_for_timeout(150); B=[]
                    for t,_,_ in LONG[lang]: x.evaluate('t=>{S.D.q.t=t;Games.crumb.state(null,true)}',t); m.wait_for_timeout(60); B.append(max(y[3] for y in x.evaluate(BOX,'#cfr input,#cfr .btn')))
                    ok(f'typing on {w}x{h}: box and Send end at {[round(y) for y in B]}, the keyboard starts at {lim}',max(B)<=lim); m.screenshot(path=f't/crumb-{lang}-kb{w}.png')
                    # phones where the page gets smaller instead
                    m.set_viewport_size({'width':w,'height':lim}); m.wait_for_timeout(200); ok('or a page that shrinks',fits(x,'#cfr input,#cfr .btn',w,lim)); m.set_viewport_size({'width':w,'height':h}); x.evaluate('t=>{S.D.q.t=t;Games.crumb.state(null,true)}',q); m.wait_for_timeout(150)
            if r==0: g.click('#cin'); g.click('[data-c=idea]'); c.wait_for_timeout(500); ok('an idea in the box',len(g.input_value('#cin'))>1)
            f.fill('#cin',W[r%3]); f.press('#cin','Enter'); a.wait_for_timeout(500); ok('sent',f.is_visible('[data-c=undo]') and not f.is_visible('#cin') and 'Ben' in f.inner_text('#cbd'))
            if r==0: pic(a,'4sent'); f.click('[data-c=undo]'); a.wait_for_timeout(400); ok('changed my mind, the text is still there',f.input_value('#cin')==W[0]); f.click('#cfr .btn')
            g.fill('#cin',W[(r+1)%3]); g.click('#cfr .btn'); f.wait_for_selector('.cop',timeout=25000); g.wait_for_selector('.cop',timeout=9000); a.wait_for_timeout(300)
            n=f.locator('.cop').count(); ok(f'{n} answers, one is mine',n==5 and f.locator('.cop.own').count()==1); own=f.inner_text('.cop.own b'); ok('capitals like all of them: '+own,own==own.upper())
            if r==0: pic(a,'5pick'); pic(c,'5small')
            for m,x,(w,h) in ((a,f,sa),(c,g,sc)):
                L=x.locator('.cop:not(.own)'); L.nth((r+1)%4).scroll_into_view_if_needed(); L.nth((r+1)%4).click(); m.wait_for_timeout(120); ok('the button to confirm is on the screen',fits(x,'[data-c=pick]',w,h) and wide(x))
                if r==0 and x is f: pic(a,'6gap')
                x.click('[data-c=pick]')
            f.wait_for_selector('.cav',timeout=40000); a.wait_for_timeout(700); r==0 and pic(a,'7laugh'); f.wait_for_selector('.cav.tru',timeout=40000); a.wait_for_timeout(700); r==0 and pic(a,'7first'); a.wait_for_timeout(2200); K=f.evaluate("[...document.querySelectorAll('.cav')].map(e=>e.classList[1]).join(' ')"); ok('first what people fell for, then the real one, then the rest: '+K,re.fullmatch('(fel )*tru( non)*',K) and K.count(' ')==4 and fits(f,'[data-c=next]',*sa)); ok('the real answer is on the screen as a whole',fits(f,'.cav.tru',*sa) and f.evaluate("(()=>{const a=document.querySelector('.cav.tru').getBoundingClientRect(),b=document.querySelector('#cbd').getBoundingClientRect();return a.top>=b.top-2&&a.bottom<=b.bottom+2})()")); ok('nothing is crossed out',f.evaluate("[...document.querySelectorAll('.cav *')].every(e=>!getComputedStyle(e).textDecorationLine.includes('line-through'))")); pic(a,f'7real{r}'); g.wait_for_selector('[data-c=next]',timeout=40000); ok('fits the small phone too',fits(g,'[data-c=next]',*sc) and wide(g)); pic(c,f'7small{r}')
            if r==0: g.evaluate("document.querySelector('.cav.tru').scrollIntoView({block:'center'})"); f.locator('.cav [data-w]').first.click(); a.wait_for_timeout(500); ok('a tap on who wrote it: report or hide',a.is_visible('#ov .whop')); pic(a,'8who'); a.evaluate("document.querySelector('#ov').click()"); a.wait_for_timeout(300); a.is_visible('#ov .whop') and a.click('#ov .x, #ov [data-a=shut], #ov [data-a=close]')
            miss=[x.evaluate('Object.keys(I18N.miss).filter(s=>!/^(Ann|Ben|HC|[A-Z]{4})/.test(s))') for x in (f,g)]; f.click('[data-c=next]'); g.click('[data-c=next]')
        if rounds==of:
            f.wait_for_selector('[data-r=again]',timeout=9000); a.wait_for_timeout(1200); pic(a,'9end'); ok('the result on both',f.is_enabled('[data-r=again]') and g.is_visible('[data-r=again]')); f.click('[data-r=all]'); a.wait_for_timeout(200); pic(a,'9facts'); ok('all the facts',f.locator('.cal>div').count()==of); f.click('[data-r=shut]'); f.click('[data-r=again]'); a.wait_for_timeout(500); ok('again',f.is_visible('[data-r=start]'))
        print('     not translated:',miss); ok('everything is translated',not any(miss)); a.context.close(); c.context.close()
    def eight(calm): # one person and seven computers on a small iPhone, once with less motion
        c=b.new_context(viewport={'width':375,'height':667},device_scale_factor=2,has_touch=True,is_mobile=True,reduced_motion='reduce' if calm else 'no-preference'); m=c.new_page(); m.on('pageerror',lambda e:E.append('eight: '+str(e))); m.add_init_script("localStorage.setItem('golf.srvkeep','1')"); m.goto(U); m.wait_for_function('__g.Srv.up()==1'); m.click('.tile[data-g=crumb]'); m.wait_for_timeout(1500); f=F(m)
        for i in range(7): f.click('[data-i="1"][data-r=bot]'); m.wait_for_timeout(150)
        f.click('[data-o^="3"] >> nth=0'); f.click('[data-r=start]'); m.wait_for_timeout(600); shut(f,m); f.fill('#cin','a very polite owl'); f.press('#cin','Enter'); f.wait_for_selector('.cop',timeout=30000); f.locator('.cop:not(.own)').first.click(); f.click('[data-c=pick]')
        if calm: f.wait_for_selector('.cav',timeout=30000); ok('less motion: all of it at once, nothing moves',f.is_visible('[data-c=next]') and f.evaluate("document.getAnimations().filter(a=>a.playState=='running'&&a.effect.target.closest('.cav')).length")==0)
        else:
            f.wait_for_selector('.cav.now',timeout=30000); m.wait_for_timeout(800); m.screenshot(path='t/crumb-en-e1.png'); f.wait_for_selector('.cav.tru',timeout=40000); m.wait_for_timeout(900); m.screenshot(path='t/crumb-en-e2.png'); m.wait_for_timeout(1500)
            f.evaluate("document.querySelector('#cbd').scrollTop=0"); m.wait_for_timeout(200); m.screenshot(path='t/crumb-en-e3.png'); n=f.evaluate("[...document.querySelectorAll('.cav')].reduce((s,e)=>s+(e.querySelectorAll('.cln:last-of-type .cby i').length&&!e.classList.contains('non')?[...e.querySelectorAll('.cln')].pop().querySelectorAll('.cby i').length:0),0)"); ok(f'eight guesses are shown: {n}',n==8)
        ok('fits with eight',wide(f) and fits(f,'[data-c=next]',375,667)); c.close()
    LS=os.environ.get('LANGS'); LS=[''] if LS=='' else (LS or 'en,de,es,zh,ar').split(',')
    SIZE={'':((390,844),(360,640)),'en':((390,844),(360,640)),'de':((390,664),(375,553)),'es':((393,852),(375,667)),'zh':((375,667),(320,568)),'ar':((390,844),(375,667))}
    for l in LS: print('---',l or 'en',flush=True); play('' if l=='en' else l,'' if l in ('','en') else 'en' if l=='es' else l,*SIZE[l],3 if l in ('','en') else 1,3)
    if 'en' in LS or '' in LS: eight(False); eight(True)
    ok('no errors',not E); print(E); b.close()
sys.exit(bad)
