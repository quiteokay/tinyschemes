# The public app (dist/index.html, tinyschemes.com). Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
import sys,re; sys.path.insert(0,'tests')
from lib import *
port=serve(); U=f'http://127.0.0.1:{port}/?srv=http://127.0.0.1:8799'; bad=0
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]; miss=[]
    def ph(n,path='',w=390,h=844,cls=True):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent=UA); m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e))); m.on('response',lambda r:miss.append(r.url) if r.status>=400 else None); m.on('dialog',lambda d:d.accept())
        m.goto(U+path); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(700); return m
    def pick(m,name,pet): m.fill('#gname',name); m.click(f'.pets [data-k={pet}]'); m.click('[data-a=namego]'); m.wait_for_timeout(400)
    a=ph('a'); a.screenshot(path='t/p-first.png'); pick(a,'Alex','fox'); ok('no install window by itself',not a.is_visible('#ov')); a.screenshot(path='t/p-home.png'); ok('10 games',a.locator('#betat .tile:visible').count()==10)
    ok('fits the phone',a.evaluate("document.querySelector('#home .scroll').scrollWidth<=innerWidth"))
    s=ph('small','',360,640); pick(s,'Sam','owl'); s.screenshot(path='t/p-small.png'); txt=a.inner_text('body')
    a.click('.tile[data-g=golf]'); a.wait_for_timeout(700); a.screenshot(path='t/p-lobby.png'); ok('Tiny and Schemer','Tiny' in a.inner_text('#lobby') and 'Schemer' in a.inner_text('#lobby')); txt+=a.inner_text('#lobby'); code=a.inner_text('#code').strip()
    s.wait_for_timeout(1200); ok('open table on the other home page','Alex wants to play Golf' in s.inner_text('#cards')); s.screenshot(path='t/p-open.png')
    g=ph('guest','&t='+code); pick(g,'Gina','bear'); g.wait_for_timeout(1500); ok('invite link leads to the table',g.is_visible('#lobby') and 'Alex' in g.inner_text('#seats')); a.wait_for_timeout(600)
    a.click('#go'); a.wait_for_timeout(1500); g.wait_for_timeout(700); ok('both at the table',a.is_visible('#table') and g.is_visible('#table')); a.screenshot(path='t/p-golf.png')
    a.click('#bar [data-a=set]'); a.wait_for_timeout(300); a.screenshot(path='t/p-set.png'); a.click('[data-a=home]'); a.wait_for_timeout(500); ok('home again, saved game',a.is_visible('#home') and 'Continue' in a.inner_text('#cards')); a.screenshot(path='t/p-home2.png')
    s.click('.tile[data-g=shanghai]'); s.wait_for_timeout(500); s.click('[data-a=addh]') if s.is_visible('#addh') else None; s.wait_for_timeout(300); s.click('#go'); s.wait_for_timeout(2500); s.screenshot(path='t/p-sh.png'); court=s.evaluate("[...document.querySelectorAll('img.crt')].map(i=>i.src.replace(/.*av-|\\.webp.*/g,''))"); ok('no family on the cards '+str(court),not set(court)&{'mom','anthony','heidi','satia','lena','ayman','gpa','gma','kim'})
    g.click('#bar [data-a=set]'); g.wait_for_timeout(200); g.click('[data-a=home]'); g.wait_for_timeout(300); g.click('#home [data-a=set]'); g.wait_for_timeout(300); ok('no beta switch',not g.locator('#sh-set [data-a=beta]').count()); g.click('[data-k=look]'); g.click('[data-a=backs]'); g.wait_for_timeout(600); g.screenshot(path='t/p-backs.png'); txt+=g.inner_text('#ov'); g=ph('games'); pick(g,'Gus','dog')
    for t,n in (('tram','tram'),('xw','party'),('stack','party'),('says','party'),('spot','party'),('cafe','party'),('flap','party'),('harbor','party')):
        g.click('#tramt' if t=='tram' else f'.tile[data-g={t}]'); g.wait_for_timeout(1200); f=g.frame_locator('#tram iframe'); t=='tram' or f.locator('#panel .ppl').first.wait_for(timeout=9000); g.wait_for_timeout(500); src=g.get_attribute('#tram iframe','src'); ok(t+' opens from /app/',src.startswith('/app/'+n)); g.screenshot(path=f't/p-{t}.png'); txt+=f.locator('body').inner_text(); g.evaluate("postMessage('closeGame',location.origin)"); g.wait_for_timeout(400)
    # tutorial and other languages
    t=ph('tut'); pick(t,'Tom','cat'); t.click('.tile[data-g=golf]'); t.wait_for_timeout(300); t.click('[data-a=tut]'); t.wait_for_timeout(700); t.screenshot(path='t/p-tut.png'); txt+=t.inner_text('body')
    for l in ('de','es','zh','ar'):
        x=ph(l); pick(x,'Ida','cat'); x.evaluate("l=>localStorage.setItem('golf.lang',JSON.stringify(l))",l); x.reload(); x.wait_for_timeout(1200); x.click('.tile[data-g=golf]'); x.wait_for_timeout(500); m=x.evaluate('Object.keys(__g.I18N.miss)'); ok(l+' complete '+str(m),not [k for k in m if k not in ('Ida','Tiny','Schemer','Tiny Schemes') and not re.fullmatch('[A-Z]{4}',k)]); x.screenshot(path=f't/p-{l}.png'); x.context.close()
    w=ph('wide','',1280,800); pick(w,'Wes','moose'); w.screenshot(path='t/p-wide.png')
    f=re.findall(r'Hartford|HC Games|Grand|\bMom\b|Family|Heidi|Beta',txt); ok('no family words '+str(f),not f); ok('nothing missing '+str(miss),not miss); print('errors',E); b.close()
print('ALL OK' if not bad and not E else 'PROBLEMS')
