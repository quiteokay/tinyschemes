# Your own ant in a real browser: the builder on small, normal and wide screens, and the ant at the tables and on the games' canvases. Pictures in t/ant-*.png. Rules, saving and languages: tests/ants.test.mjs, without a browser.
# Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
import sys; sys.path.insert(0,'tests')
from lib import *
port=serve(); U=f'http://127.0.0.1:{port}/?srv=http://127.0.0.1:8799'; bad=0
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
FITS="()=>{const r=q=>document.querySelector(q).getBoundingClientRect(),s=r('.sheet'),b=r('#sh-name [data-a=namego]'),g=r('#antg');return [document.documentElement.scrollWidth<=innerWidth,b.bottom<=Math.min(innerHeight,s.bottom)+1&&b.top>=g.bottom-1,g.height>=150,[...document.querySelectorAll('#antt button')].every(e=>e.scrollWidth<=e.clientWidth+1),[...document.querySelectorAll('#antg .pets>button')].every(e=>{const q=e.getBoundingClientRect();return Math.abs(q.width-q.height)<1.5&&q.width>50}),[...document.querySelectorAll('#sh-name img')].every(i=>i.complete&&i.naturalWidth>0)]}"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,w=390,h=844,q='',init='',mob=True):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=mob,is_mobile=mob); m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e))); m.add_init_script("localStorage.setItem('golf.srvkeep','1');"+init); m.goto(U+q); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(500); return m
    def build(m,name,a): # a = the letters of the ant
        m.is_visible('#gname') or (m.click('#home [data-a=set]'),m.click('#ov [data-a=name]'),m.wait_for_timeout(400)); m.fill('#gname',name)
        for t,l in enumerate(a,1): m.click(f'#antt [data-k="{t}"]'); m.click(f'#antg [data-k="{ord(l)-97}"]')
        m.click('[data-a=namego]'); m.wait_for_timeout(500); m.is_visible('#ov') and m.keyboard.press('Escape')
    # the builder
    for n,w,h,lang,mob in (('small',360,640,'',True),('phone',390,844,'',True),('de',360,740,'de',True),('es',390,664,'es',True),('zh',390,664,'zh',True),('ar',390,664,'ar',True),('wide',1280,800,'',False)):
        m=ph(n,w,h,init=(f"localStorage.setItem('golf.lang','\"{lang}\"');" if lang else '')+"localStorage.getItem('golf.me')||(localStorage.setItem('golf.me',JSON.stringify({k:'g-fox-abc'+(Math.random()*900+100|0),name:'Finn',a:'fox'})),localStorage.setItem('golf.picked','1'));",mob=mob); m.click('#home [data-a=set]'); m.click('#ov [data-a=name]'); m.wait_for_timeout(500)
        for t in range(6):
            m.click(f'#antt [data-k="{t}"]'); m.wait_for_timeout(350); r=m.evaluate(FITS); ok(f'{n} {w}x{h}, part {t} fits',all(r)) if all(r) else ok(f'{n} {w}x{h}, part {t} fits {r}',False); m.screenshot(path=f't/ant-{n}-{t}.png')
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
        if g in ('flap','moth','cake','splash','stack'): ok('  a finished picture for the canvas',fr(x).evaluate(f"(()=>{{const i=im('ants{A}');return i.complete&&i.naturalWidth>0&&i.src.startsWith('data:image/png')}})()"))
        shut(y); shut(x)
    x.click('#tabs [data-k=play]'); x.click('#tramt'); x.wait_for_timeout(1500); x.screenshot(path='t/ant-tram-lobby.png'); shut(x)
    # an old page asks for a file: the service worker answers with Tiny
    ok('an ant asked for as a file is Tiny',x.evaluate("navigator.serviceWorker?navigator.serviceWorker.ready.then(()=>fetch('/hartfordcitygames/img/av-antsabcde.webp?v=1')).then(r=>r.ok&&/webp/.test(r.headers.get('content-type')||'webp')):'none'") is True)
    ok('no errors',not E); print(E); b.close()
sys.exit(bad)
