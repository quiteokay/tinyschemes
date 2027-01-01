# Your own ant in a real browser: the builder on small, normal and wide screens, and the ant at the tables and on the games' canvases. Pictures in t/ant-*.png. Rules, saving and languages: tests/ants.test.mjs, without a browser.
# Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
import re,sys; sys.path.insert(0,'tests')
from lib import *
port=serve(); U=f'http://127.0.0.1:{port}/?srv=http://127.0.0.1:8799'; bad=0
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
FITS="()=>{const r=q=>document.querySelector(q).getBoundingClientRect(),s=r('.sheet'),B=document.querySelector('#sh-name [data-a=namego]'),b=B.getBoundingClientRect(),g=r('#antg'),x=r('#sh-name .cl'),h=r('#sh-name .top h2'),H=Math.min(innerHeight,s.bottom)+1,cs=getComputedStyle(document.querySelector('#ov')),hit=document.elementFromPoint(b.left+b.width/2,b.bottom-4);return {page:document.documentElement.scrollWidth<=innerWidth,save:b.top>=s.top&&b.bottom<=H&&B.contains(hit),place:B.closest('.top')?x.left-b.right>=6||b.left-x.right>=6:b.top>=g.bottom-1,title:h.height<46&&[...document.querySelectorAll('#sh-name .top>*')].every(e=>e.scrollWidth<=e.clientWidth+1),list:g.height>=150&&g.bottom<=H,sheet:s.bottom<=innerHeight-parseFloat(cs.paddingBottom)+1&&s.top>=parseFloat(cs.paddingTop)-1,still:document.querySelector('.sheet').scrollHeight<=document.querySelector('.sheet').clientHeight+1,tabs:[...document.querySelectorAll('#antt button')].every(e=>e.scrollWidth<=e.clientWidth+1),round:[...document.querySelectorAll('#antg .pets>button')].every(e=>{const q=e.getBoundingClientRect();return Math.abs(q.width-q.height)<1.5&&q.width>50}),pics:[...document.querySelectorAll('#sh-name img')].every(i=>i.complete&&i.naturalWidth>0)}}"
# iPhones: width, height of the screen, height the page gets, and what the phone keeps at the top and bottom. As a Home Screen app the page is 62 shorter than the screen, a strip at the bottom that no page can draw in (iOS 26 and later)
PHONES={'home17':(402,874,812,62,34,True),'home-max':(440,956,894,62,34,True),'home-se':(375,667,667,20,0,True),'safari17':(402,874,695,0,0,False),'safari-se':(375,667,547,0,0,False)}
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,w=390,h=844,q='',init='',mob=True):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=mob,is_mobile=mob); m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e))); m.add_init_script("localStorage.setItem('golf.srvkeep','1');"+init); m.goto(U+q); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(500); return m
    def build(m,name,a): # a = the letters of the ant
        m.is_visible('#gname') or (m.click('#home [data-a=set]'),m.click('#ov [data-a=name]'),m.wait_for_timeout(400)); m.fill('#gname',name)
        for t,l in enumerate(a,1): m.click(f'#antt [data-k="{t}"]'); m.click(f'#antg [data-k="{ord(l)-97}"]')
        m.click('[data-a=namego]'); m.wait_for_timeout(500); m.is_visible('#ov') and m.keyboard.press('Escape')
    def fits(n,m): q=[k for k,v in m.evaluate(FITS).items() if not v]; ok(n+(' '+str(q) if q else ''),not q)
    ME="localStorage.getItem('golf.me')||(localStorage.setItem('golf.me',JSON.stringify({k:'g-fox-'+Math.random().toString(36).slice(2,8).padEnd(6,'0'),name:'Finn',a:'fox'})),localStorage.setItem('golf.picked','1'));"
    def iphone(n,first=False,lang='',q=''):
        w,sh,h,top,bot,home=PHONES[n]; c=b.new_context(viewport={'width':w,'height':h},screen={'width':w,'height':sh},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent=UA); m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e)))
        c.new_cdp_session(m).send('Emulation.setSafeAreaInsetsOverride',{'insets':{'top':top,'topMax':top,'bottom':bot,'bottomMax':bot}})
        m.add_init_script("localStorage.setItem('golf.srvkeep','1');"+("Object.defineProperty(navigator,'standalone',{get:()=>true});" if home else '')+(f"localStorage.setItem('golf.lang','\"{lang}\"');" if lang else '')+('' if first else ME)); m.goto(U+q); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(500); return m
    # the builder on iPhones, with what the phone keeps for itself
    SEEN="()=>{const s=document.querySelector('.sheet'),r=s.getBoundingClientRect(),o=getComputedStyle(document.querySelector('#ov')),B=[...s.querySelectorAll('.btn:not(.pl):not(.sec),.dnb')].filter(e=>e.offsetParent),cut=[];for(const e of B){const q=e.getBoundingClientRect();if(q.bottom>r.bottom+1||q.bottom>innerHeight)cut.push(e.textContent)}s.scrollTop=1e6;const l=[...s.querySelectorAll('button')].filter(e=>e.offsetParent).pop(),z=l.getBoundingClientRect();const end=z.bottom<=r.bottom+1&&r.bottom<=innerHeight-parseFloat(o.paddingBottom)+1;s.scrollTop=0;return {id:s.id,cut,end}}"
    for n in PHONES:
        top=PHONES[n][3]; m=iphone(n); m.click('#home [data-a=set]'); m.wait_for_timeout(400); z=m.evaluate(SEEN); ok(f'{n}: {z}',z['end'] and not z['cut']); ok('  under the clock',m.evaluate("parseFloat(getComputedStyle(document.querySelector('#ov')).paddingTop)")>=top)
        m.click('#ov [data-a=name]'); m.wait_for_timeout(400); fits(f'{n}: ants fit',m); m.screenshot(path=f't/ant-{n}-0.png'); m.click('#antt [data-k="4"]'); m.wait_for_timeout(300); fits(f'{n}: faces fit',m); m.click('#antg [data-k="9"]'); m.wait_for_timeout(300); m.screenshot(path=f't/ant-{n}-4.png')
        m.click('#sh-name .cl'); m.wait_for_timeout(300); ok('  asks before it is lost',m.is_visible('#ask .y')); m.screenshot(path=f't/ant-{n}-ask.png'); m.click('#ask .y'); m.wait_for_timeout(400); ok('  saved',m.evaluate("JSON.parse(localStorage['golf.me']).a").startswith('ants'))
        for a in ('fb','save'):
            m.is_visible('#ov') or m.click('#home [data-a=set]'); m.wait_for_timeout(300); e=m.locator(f'#ov [data-a={a}]')
            if e.count(): e.first.click(); m.wait_for_timeout(400); z=m.evaluate(SEEN); ok(f'{n}, {a}: {z}',z['end'] and not z['cut']); m.locator('#ov [data-a=close]').first.click(); m.wait_for_timeout(300)
        m.is_visible('#ov') and m.locator('#ov [data-a=close]').first.click(); m.click('.tile[data-g=golf]'); m.wait_for_timeout(1200); gc=m.inner_text('#code').strip(); m.click('#adda'); m.wait_for_timeout(300); z=m.evaluate(SEEN); ok(f'{n}, animals: {z}',z['end'] and not z['cut'])
        f=iphone(n,True,q='&t='+gc); fits(f'{n}: joining fits',f); f.screenshot(path=f't/ant-{n}-join.png'); f.context.close()
        m.evaluate("(()=>{const d=document.createElement('div');d.innerHTML='<div class=\"sheet\" id=\"sh-group\"><div class=\"pickp\">'+'<button class=\"seat\"><span class=\"nm\">Pal</span></button>'.repeat(20)+'</div><button class=\"btn\" data-a=\"gsave\">Save</button></div>';document.querySelector('#ov').replaceChildren(d.firstChild)})()"); z=m.evaluate(SEEN); ok(f'{n}, a group of many: {z}',z['end'] and not z['cut']); m.context.close()
    # the check itself: the fixed height that cut Save off on a real iPhone (v0.59) has to be noticed
    m=iphone('home17',True); m.evaluate('localStorage.removeItem("golf.picked")'); m.fill('#hcode','QQQQ'); m.click('#joinp .btn'); m.wait_for_timeout(500); fits('home17: a code fits',m); m.evaluate("document.head.appendChild(document.createElement('style')).textContent='#sh-name #antg{flex:none;height:344px}'"); ok('  and the old height would not',not all(m.evaluate(FITS).values())); m.context.close()
    for lang in OTHER:
        m=iphone('safari-se',lang=lang); m.click('#home [data-a=set]'); m.click('#ov [data-a=name]'); m.wait_for_timeout(500); fits(f'safari-se {lang}',m); m.screenshot(path=f't/ant-se-{lang}.png'); m.context.close()
    # other sizes
    for n,w,h,lang,mob in (('small',360,640,'',True),('phone',390,844,'',True),('de',360,740,'de',True),('es',390,664,'es',True),('zh',390,664,'zh',True),('ar',390,664,'ar',True),('wide',1280,800,'',False)):
        if lang and lang not in OTHER: continue
        m=ph(n,w,h,init=(f"localStorage.setItem('golf.lang','\"{lang}\"');" if lang else '')+"localStorage.getItem('golf.me')||(localStorage.setItem('golf.me',JSON.stringify({k:'g-fox-'+Math.random().toString(36).slice(2,8).padEnd(6,'0'),name:'Finn',a:'fox'})),localStorage.setItem('golf.picked','1'));",mob=mob); m.click('#home [data-a=set]'); m.click('#ov [data-a=name]'); m.wait_for_timeout(500)
        for t in range(6):
            m.click(f'#antt [data-k="{t}"]'); m.wait_for_timeout(350); fits(f'{n} {w}x{h}, part {t} fits',m); m.screenshot(path=f't/ant-{n}-{t}.png')
        m.click('[data-a=antrnd]'); m.wait_for_timeout(400); m.screenshot(path=f't/ant-{n}-dice.png'); ok('  the dice',m.get_attribute('#antp','src').startswith('data:')); m.context.close()
    # two people at the tables
    A,B='fithi','cgfla'; x=ph('x'); build(x,'Wilma',A); x.wait_for_timeout(300); x.screenshot(path='t/ant-home.png'); x.click('.tile[data-g=golf]'); x.wait_for_timeout(1200); code=x.inner_text('#code').strip()
    y=ph('y',360,640,'&t='+code); ok('the friend is asked first',y.is_visible('#gname')); y.screenshot(path='t/ant-join.png'); build(y,'Pete',B); y.wait_for_timeout(2000); src="[...document.querySelectorAll('#seats img')].map(i=>i.naturalWidth?i.src:'broken').join('|')"; ok('both see both ants',x.evaluate(src)==y.evaluate(src) and x.evaluate(src).count('data:image/svg')==2); y.screenshot(path='t/ant-golf-lobby.png'); y.click('#lobby [data-a=leave]'); x.click('#lobby [data-a=leave]'); x.wait_for_timeout(500); y.wait_for_timeout(500)
    fr=lambda m:next(f for f in m.frames if '/app/party' in f.url or '/app/tram' in f.url)
    def shut(m): m.evaluate("postMessage('closeGame',location.origin)"); m.wait_for_timeout(700)
    for g in ('flap','moth','cake','splash','stack','heist','lane'):
        x.click('#tabs [data-k=home]'); y.click('#tabs [data-k=home]'); x.wait_for_timeout(300); x.click('#tabs [data-k=play]'); x.wait_for_timeout(300); x.click(f'.tile[data-g={g}]'); x.frame_locator('#tram iframe').locator('.code').wait_for(timeout=9000); cd=x.frame_locator('#tram iframe').locator('.code').inner_text().strip()
        y.fill('#hcode',cd); y.click('#joinp .btn'); y.frame_locator('#tram iframe').locator('.code, #panel .ppl').first.wait_for(timeout=9000); x.wait_for_timeout(1500); k=fr(x).evaluate("S.P.map(p=>p.a).sort().join()"); ok(g+': the table knows both',k==','.join(sorted(('ants'+A,'ants'+B)))); ok('  drawn in the waiting room',fr(x).evaluate("[...document.querySelectorAll('#panel img')].filter(i=>i.src.startsWith('data:image/svg')&&i.naturalWidth).length")>=2); y.screenshot(path=f't/ant-{g}-lobby.png')
        s=fr(x).locator('[data-r=start]').first; s.click(); x.wait_for_timeout(1800)
        for m in (x,y): # the rules or a "ready" in some games
            q=fr(m).locator('[data-r=ok],[data-r=ready]'); q.count() and q.first.is_visible() and q.first.click()
        x.wait_for_timeout(2500); x.screenshot(path=f't/ant-{g}-x.png'); y.screenshot(path=f't/ant-{g}-y.png')
        if g in ('flap','moth','cake','splash','stack'): ok('  a finished picture for the canvas',fr(x).evaluate(f"(()=>{{const i=im('ants{B if g=="splash" else A}');return i.complete&&i.naturalWidth>0&&i.src.startsWith('data:image/png')}})()"))
        shut(y); shut(x)
    x.click('#tabs [data-k=play]'); x.click('#tramt'); x.wait_for_timeout(1500); x.screenshot(path='t/ant-tram-lobby.png'); shut(x)
    # computer players are ants too, also beside somebody who is still the fox
    z=ph('z',init=ME); z.click('.tile[data-g=golf]'); z.wait_for_timeout(700); z.screenshot(path='t/bot-golf-0.png'); z.click('#adda'); z.wait_for_timeout(500); z.screenshot(path='t/bot-pick.png'); ok('8 ants to add, no animals',z.locator('.pets [data-a=addp]').count()==8 and not z.locator('.pets img[src*="av-"]').count()); z.click('.pets [data-k=fox]'); z.wait_for_timeout(300)
    for k in ('owl','moose','cat'):
        if z.is_enabled('#adda'): z.click('#adda'); z.wait_for_timeout(300); z.click(f'.pets [data-k={k}]'); z.wait_for_timeout(300)
    z.screenshot(path='t/bot-golf-1.png'); ANI="()=>[...document.querySelectorAll('%s img')].map(i=>(i.src.match(/av-[a-z]+/)||['ant'])[0]+(i.naturalWidth?'':' broken'))"; q=z.evaluate(ANI%'#seats'); ok('one fox at the table, the person '+str(q),[i for i in q if i not in ('ant','av-tiny','av-schemer')]==['av-fox']); z.click('#go'); z.wait_for_timeout(2500); z.screenshot(path='t/bot-golf-2.png'); ok('Rusty plays',"Rusty" in z.inner_text('#table')); z.click('#bar [data-a=set]'); z.wait_for_timeout(300); z.click('[data-a=home]'); z.wait_for_timeout(500)
    for g in ('tram','flap','heist','sol','nertz','crawl','go','lane','spot','stack','says','crumb'):
        z.click('#tabs [data-k=play]'); z.wait_for_timeout(300); z.click('#tramt' if g=='tram' else f'.tile[data-g={g}]'); z.wait_for_timeout(1500); f=fr(z); g=='tram' and (f.click('#race'),z.wait_for_timeout(900)); f.locator('[data-r=bot]').first.wait_for(timeout=9000)
        for i in range(6):
            q=f.locator('[data-r=bot]'); q.count() and q.nth(1).click(); z.wait_for_timeout(350)
        z.screenshot(path=f't/bot-{g}-1.png'); q=f.evaluate(ANI%('body' if g=='tram' else '#panel')); t=f.inner_text('body'); ok(g+': computers are ants '+str(q),q.count('ant')>=2 and not [i for i in q if i not in ('ant','av-fox','av-tiny','av-schemer')] and 'Grumps' in t and not re.search(r'\b(Fox|Bear|Owl|Penguin|Moose|Panda|Raccoon|Koala|Frog|Cat)\b',t))
        s=f.locator('[data-r=start]').first; s.click(); z.wait_for_timeout(1800); q=f.locator('[data-r=ok],[data-r=ready]'); q.count() and q.first.is_visible() and q.first.click(); z.wait_for_timeout(3500); z.screenshot(path=f't/bot-{g}-2.png'); shut(z)
    ok('no errors',not E); print(E); b.close()
sys.exit(bad)
