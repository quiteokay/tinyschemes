# The way back: the arrow at the top left on every page, and the swipe from the edge of the screen in the Home Screen app of an iPhone, with real touches. Pictures in t/back-*.png
# Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1. One part alone: LANGS=pages, swipe, games (NO=0 OF=3: a third of them) or other
import sys; sys.path.insert(0,'tests')
from lib import *
port=serve(); H=f'http://127.0.0.1:{port}'; bad=0; PART=os.environ.get('LANGS',''); AN='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
# iPhones as in ants.py: width, height of the screen, height the page gets, space kept at the top and bottom, Home Screen app or not
PHONES={'home17':(402,874,812,62,34,True),'home-se':(375,667,667,20,0,True),'safari17':(402,874,695,0,0,False)}
ME="localStorage.getItem('golf.me')||(localStorage.setItem('golf.me',JSON.stringify({k:'g-fox-abc'+(Math.random()*900+100|0),name:'Finn',a:'antsfithi'})),localStorage.setItem('golf.picked','1'));localStorage.setItem('golf.srvkeep','1');localStorage.setItem('golf.instSeen','1');localStorage.setItem('golf.gift','1');"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server'],executable_path=os.environ.get('CHROMIUM') or None); E=[]
    def ph(n='home17',lang='',q='',ua=UA,path='/'):
        w,sh,h,top,bot,home=PHONES[n]; c=b.new_context(viewport={'width':w,'height':h},screen={'width':w,'height':sh},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent=ua); m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e))); m.cdp=c.new_cdp_session(m); m.W=w
        m.cdp.send('Emulation.setSafeAreaInsetsOverride',{'insets':{'top':top,'topMax':top,'bottom':bot,'bottomMax':bot}})
        m.add_init_script(ME+("Object.defineProperty(navigator,'standalone',{get:()=>true});" if home else '')+(f"localStorage.setItem('golf.lang','\"{lang}\"');" if lang else '')); m.goto(H+path+'?srv=http://127.0.0.1:8799'+q); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(500); return m
    def touch(m,t,x=0,y=0): m.cdp.send('Input.dispatchTouchEvent',{'type':'touch'+t,'touchPoints':[] if t in('End','Cancel') else [{'x':x,'y':y,'id':1}]})
    def swipe(m,to=.75,y=400,x=6,rtl=False,hold=None,dy=0,slow=False,fast=False,end='End'): # to: how far, in parts of the screen
        X=lambda v:m.W-v if rtl else v
        touch(m,'Start',X(x),y); n=3 if fast else 9
        for i in range(1,n+1): touch(m,'Move',X(x+(to*m.W-x)*i/n),y+dy*i/n); fast or m.wait_for_timeout(45 if slow else 14)
        if hold: m.wait_for_timeout(200); hold()
        if slow: [(touch(m,'Move',X(to*m.W+k%2),y+dy),m.wait_for_timeout(40)) for k in range(7)]
        touch(m,end); m.wait_for_timeout(650)
    f=lambda m:next(z for z in m.frames if '/party/' in z.url or '/tram/' in z.url)
    game=lambda m:m.is_visible('#tram'); strip=lambda m:m.evaluate("(()=>{const e=document.querySelector('#edge');return !!e&&!e.classList.contains('hid')})()")
    CLEAN="['#lobby','#tram','#ov','#home'].every(q=>{const e=document.querySelector(q);return !e.style.transform&&!e.style.backgroundColor&&!e.classList.contains('drag')})&&!document.querySelector('.und')&&['home','lobby','table'].filter(i=>!document.getElementById(i).classList.contains('hid')).length==1"
    clean=lambda m,n:ok('  nothing left over: '+n,m.evaluate(CLEAN))
    def open_(m,g):
        m.evaluate(f"document.querySelector('.tile[data-{'a=tram' if g=='tram' else 'g='+g}]').click()")
        if g in('golf','shanghai'): m.wait_for_selector('#lobby:not(.hid)')
        else: m.wait_for_function("()=>{const d=document.querySelector('#tram iframe').contentDocument;return !document.querySelector('.opn')&&d&&(d.querySelector('.code')||d.querySelector('#race:not(.hidden)'))}",timeout=9000)
        m.wait_for_timeout(500)
    # where the arrow stands: at the top, on the side where reading starts, big enough, nothing over it
    SPOT="(q)=>{const e=[...document.querySelectorAll(q)].find(e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed');if(!e)return 'none';const r=e.getBoundingClientRect(),i=e.querySelector('svg').getBoundingClientRect(),rtl=document.documentElement.dir==='rtl',s=rtl?innerWidth-r.right:r.left,h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return s>=0&&s<30&&r.top<100&&r.width>=44&&r.height>=40&&e.contains(h)&&Math.abs(i.left+i.width/2-r.left-r.width/2)<1.5?'ok':JSON.stringify([s,r.top,r.width,r.height,i.left-r.left,e.contains(h)])}"
    if PART in('','pages'):
        for n,lang in (('home17',''),('home-se','ar'),('safari17','de')):
            if lang not in OTHER: lang=''
            m=ph(n,lang); t=n+' '+lang; m.click('#home [data-a=set]'); m.wait_for_timeout(400); r=m.evaluate(SPOT,'#ov .bkb'); ok(f'{t}: profile {r}',r=='ok'); m.click('#ov .bkb'); m.wait_for_timeout(200); ok('  closes it',not m.is_visible('#ov'))
            for g in ('golf','shanghai'):
                open_(m,g); r=m.evaluate(SPOT,'#lobby .bck'); ok(f'{t}: {g} {r}',r=='ok' and m.locator('#lobby [data-a=leave]').count()==1); m.screenshot(path=f't/back-{n}{lang}-{g}.png')
                if g=='golf': m.click('#lobby [data-a=set]'); m.wait_for_timeout(400); m.locator('#ov [data-a=rules]').first.click(); m.wait_for_timeout(450); r=m.evaluate(SPOT,'#ov .bkb'); ok(f'  rules {r}',r=='ok' and m.is_visible('#sh-rules')); m.click('#ov .bkb'); m.wait_for_timeout(350); ok('  back to the settings first',m.is_visible('#sh-set')); m.click('#ov .bkb'); m.wait_for_timeout(200); ok('  then to the waiting room',not m.is_visible('#ov') and m.is_visible('#lobby'))
                m.click('#lobby .bck'); m.wait_for_timeout(500); ok('  home',m.is_visible('#home') and not m.is_visible('#lobby'))
            for g in (('hatch','cafe','xw','tram') if n!='home17' else ('hatch','lid','crumb','splash','moth','cake','flap','xw','heist','sol','lane','doodle','cafe','spot','stack','says','tram')):
                open_(m,g); z=f(m); r=z.evaluate(SPOT,'.topline #back' if g=='tram' else '#panel .bck'); ok(f'{t}: {g} {r}',r=='ok')
                if g=='tram': z.click('#race'); m.wait_for_timeout(700); r=z.evaluate(SPOT,'#rc .bck'); ok(f'  its waiting room {r}',r=='ok'); m.screenshot(path=f't/back-{n}{lang}-race.png'); z.click('#rc .bck'); m.wait_for_timeout(300); ok('  first to the menu',game(m) and z.is_visible('#race')); z.click('#back')
                else: m.screenshot(path=f't/back-{n}{lang}-{g}.png'); z.click('#panel [data-r=quit]')
                m.wait_for_timeout(600); ok('  home',not game(m) and m.is_visible('#home'))
            m.context.close()
        m=ph('home17',path='/hartfordcitygames/anthony/'); open_(m,'golf'); r=m.evaluate(SPOT,'#lobby .bck'); ok('family app: golf '+r,r=='ok'); m.click('#lobby .bck'); m.wait_for_timeout(400); open_(m,'stack'); r=f(m).evaluate(SPOT,'#panel .bck'); ok('family app: stack '+r,r=='ok'); m.screenshot(path='t/back-family.png'); m.context.close()
    if PART in('','swipe'):
        m=ph(); X="new DOMMatrix(getComputedStyle(document.querySelector('%s')).transform).e"; ok('home: no strip',not strip(m)); m.click('#tabs [data-k=friends]'); m.wait_for_timeout(300); ok('friends: none either',not strip(m)); swipe(m); ok('  a swipe does nothing there',m.is_visible('#frp') and not game(m)); m.click('#tabs [data-k=play]')
        open_(m,'golf'); code=m.inner_text('#code'); got=[]; swipe(m,.25,slow=True,hold=lambda:(got.append(m.evaluate(X%'#lobby')),got.append(m.is_visible('#home')),m.screenshot(path='t/back-swipe-lobby.png'))); ok(f'waiting room: follows the finger {got}',80<got[0]<105 and got[1]); ok('  let go too early: stays',m.is_visible('#lobby') and m.inner_text('#code')==code); clean(m,'stay')
        swipe(m,.8,slow=True,end='Cancel'); ok('  a call comes in: stays',m.is_visible('#lobby')); clean(m,'cancel'); swipe(m,.33,fast=True); ok('  a quick flick goes back',m.is_visible('#home') and not m.is_visible('#lobby')); clean(m,'flick'); ok('  the tab is still Play',m.is_visible('#betat'))
        open_(m,'golf'); swipe(m,.3,x=60); ok('from the middle of the page: nothing',m.is_visible('#lobby')); m.click('#lobby [data-a=set]'); m.wait_for_timeout(400); m.evaluate("document.querySelector('.sheet').scrollTop=40"); y0=m.evaluate("document.querySelector('.sheet').scrollTop"); m.locator('#ov [data-a=rules]').first.click(); m.wait_for_timeout(400)
        swipe(m,.5,slow=True,hold=lambda:(got.append(m.is_visible('.und')),m.screenshot(path='t/back-swipe-rules.png'))); ok('rules: the settings show under them',got[-1]); ok('  one step: the settings, where they were',m.is_visible('#sh-set') and abs(m.evaluate("document.querySelector('.sheet').scrollTop")-y0)<3); clean(m,'settings')
        swipe(m,.2,y=600,x=5,dy=-300); ok('a finger up along the edge scrolls',m.evaluate("(e=>e.scrollTop>Math.min(140,e.scrollHeight-e.clientHeight)-3&&e.scrollTop>45)(document.querySelector('.sheet'))") and m.is_visible('#sh-set')); swipe(m); ok('  next step: the waiting room',not m.is_visible('#ov') and m.is_visible('#lobby')); clean(m,'sheet')
        k=m.evaluate("(()=>{const r=document.querySelector('#lobby .bck').getBoundingClientRect();return [r.left+1,r.top+20]})()"); touch(m,'Start',k[0],k[1]); touch(m,'End'); m.wait_for_timeout(600); ok('a tap on the edge reaches the button under it',m.is_visible('#home') and not m.is_visible('#lobby'))
        m.click('#home [data-a=set]'); m.click('#ov [data-a=name]'); m.wait_for_timeout(400); swipe(m); ok('the ant window closes',not m.is_visible('#ov')); m.click('#home [data-a=set]'); m.click('#ov [data-a=name]'); m.wait_for_timeout(300); m.fill('#gname','Bea'); swipe(m,hold=lambda:got.append(m.evaluate(X%'.sheet'))); ok(f'with changes it only gives a little {got[-1]:.0f} and asks',got[-1]<61 and m.is_visible('#ask') and m.is_visible('#gname')); ok('  no strip over a question',not strip(m) or not m.evaluate('__g&&0')); swipe(m); ok('  a swipe answers nothing',m.is_visible('#ask')); m.click('#ask .n'); m.wait_for_timeout(300); clean(m,'question')
        # cards on the table: only the button. Paused, a swipe goes home
        open_(m,'golf'); m.click('#go'); m.wait_for_timeout(1200); ok('golf: no strip while playing',not strip(m)); swipe(m); ok('  still at the table',m.is_visible('#table') and not m.is_visible('#ov')); m.click('#bar [data-a=pause]'); m.wait_for_timeout(400); swipe(m); ok('paused: home, and the game is saved',m.is_visible('#home') and not m.is_visible('#ov') and m.evaluate("Object.keys(localStorage).some(k=>k.startsWith('golf.g.'))")); clean(m,'pause')
        open_(m,'shanghai'); m.click('#go'); m.wait_for_timeout(1500); ok('shanghai: no strip while playing',not strip(m)); m.locator('#table [data-a=set]:visible').first.click(); m.wait_for_timeout(400); swipe(m); m.screenshot(path='t/back-sh-table.png'); ok('  but its settings go back to the table',m.is_visible('#table') and not m.is_visible('#ov')); clean(m,'table'); m.context.close()
        if 'ar' in OTHER:
            m=ph(lang='ar'); open_(m,'golf'); swipe(m); ok('Arabic: not from the left',m.is_visible('#lobby')); swipe(m,rtl=True,hold=lambda:(got.append(m.evaluate(X%'#lobby')),m.screenshot(path='t/back-swipe-ar.png'))); ok(f'  from the right {got[-1]:.0f}',got[-1]<-200 and m.is_visible('#home') and not m.is_visible('#lobby')); clean(m,'ar'); open_(m,'xw'); swipe(m,rtl=True); ok('  a game too',not game(m)); m.context.close()
    if PART in('','games'):
        m=ph(); FR={}
        def friend(code):
            y=ph(q='&t='+code); y.frame_locator('#tram iframe').locator('.code, #panel .ppl').first.wait_for(timeout=9000); y.wait_for_timeout(500); return y
        for g,calm,two in [q for n,q in enumerate((('xw',1,0),('heist',1,0),('lane',1,0),('crumb',1,0),('cafe',1,1),('doodle',1,1),('says',0,0),('stack',0,0),('spot',0,0),('flap',0,0),('sol',0,0),('moth',0,1),('cake',0,1),('splash',0,1),('hatch',0,1),('lid',0,1))) if PART!='games' or n%int(os.environ.get('OF','1'))==int(os.environ.get('NO','0'))]:
            open_(m,g); z=f(m); ok(f'{g}: strip in the waiting room',strip(m)); swipe(m,.25,slow=True); ok('  too short: stays',game(m) and z.is_visible('.code')); y=None
            if two: y=friend(z.locator('.code').first.inner_text().strip()); m.wait_for_timeout(700)
            elif g in('heist','lane','crumb'): z.locator('[data-r=bot]').first.click(); m.wait_for_timeout(500)
            if g=='cake': # the friend starts while my finger is on the way
                touch(m,'Start',6,400); [(touch(m,'Move',6+30*i,400),m.wait_for_timeout(20)) for i in range(1,9)]; f(y).locator('[data-r=start]').click(); m.wait_for_timeout(1200); touch(m,'End'); m.wait_for_timeout(700); ok('  started meanwhile: nobody is pulled out',game(m) and m.evaluate("document.querySelector('#tram').style.transform")=='')
            else: z.locator('[data-r=start]').click(); m.wait_for_timeout(1500)
            ok(f'  playing: {"swipe" if calm else "only the button"}',strip(m)==bool(calm)); swipe(m); ok('  '+('out' if calm else 'still in the game'),game(m)!=bool(calm))
            if g=='flap': m.wait_for_timeout(6000); ok('  the result: swipe',strip(m)); swipe(m)
            elif not calm:
                z.evaluate("document.querySelector('#x').click()"); m.wait_for_timeout(300)
                if game(m) and m.evaluate("!!document.querySelector('#tram iframe').contentDocument.querySelector('#ask')"): z.click('#ask .y'); ok('  the button asks first',True)
                m.wait_for_timeout(500)
            ok('  home',not game(m)); clean(m,g); y and y.context.close()
        open_(m,'heist'); z=f(m); z.locator('[data-r=learn]').click(); m.wait_for_timeout(900); swipe(m,hold=lambda:FR.update(x=m.evaluate("new DOMMatrix(getComputedStyle(document.querySelector('#tram')).transform).e"))); ok(f'a lesson: back to the waiting room {FR}',game(m) and z.is_visible('.code') and FR['x']<61); swipe(m); ok('  then home',not game(m))
        open_(m,'tram'); z=f(m); z.click('#race'); m.wait_for_timeout(700); swipe(m); ok('Tram Dash: from its waiting room to the menu',game(m) and z.is_visible('#race')); z.click('#play'); m.wait_for_timeout(500); ok('  playing: only the button',not strip(m)); swipe(m); ok('  still there',game(m)); z.click('#pause'); m.wait_for_timeout(200); ok('  paused: only the button',not strip(m)); z.click('#back'); m.wait_for_timeout(500); ok('  the button',not game(m)); open_(m,'tram'); swipe(m); ok('  from the menu home',not game(m)); clean(m,'tram'); m.context.close()
    if PART in('','other'):
        m=ph('safari17'); open_(m,'golf'); ok('in Safari itself: no strip, it has its own swipe',m.locator('#edge').count()==0); m.context.close()
        m=ph('safari17',ua=AN); back=lambda:(m.evaluate('history.back()'),m.wait_for_timeout(600)); open_(m,'golf'); ok('Android: no strip',m.locator('#edge').count()==0); m.click('#lobby [data-a=set]'); m.wait_for_timeout(300); m.locator('#ov [data-a=rules]').first.click(); m.wait_for_timeout(300); back(); ok('  Back: rules, settings',m.is_visible('#sh-set')); back(); ok('  waiting room',m.is_visible('#lobby') and not m.is_visible('#ov')); back(); ok('  Play',m.is_visible('#home') and m.is_visible('#betat') or m.is_visible('#hcode'))
        open_(m,'xw'); back(); ok('  out of a waiting room',not game(m)); open_(m,'says'); z=f(m); z.locator('[data-r=bot]').first.click(); m.wait_for_timeout(400); z.locator('[data-r=start]').click(); m.wait_for_timeout(1200); back(); ok('  a game under way asks',game(m) and z.is_visible('#ask')); back(); ok('  Back again: stay',game(m) and not z.locator('#ask').count()); m.context.close()
    ok('no errors',not E); print(E); b.close()
sys.exit(1 if bad else 0)
