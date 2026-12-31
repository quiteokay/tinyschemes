# Cake Parade on two phones in a real browser: the waiting room, the rules, one walks alone, both walk, and pictures of all of it in t/. Whole games and all the rules: tests/cake.test.mjs and server/cake.test.mjs, without a browser.
# Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
import sys,re,time; sys.path.insert(0,'tests')
from lib import *
port=serve(); U=f'http://127.0.0.1:{port}/?srv=http://127.0.0.1:8799'; bad=0
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,pet,w,h,q='',lang='',mob=True):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=mob,is_mobile=mob); m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e))); yes(m)
        m.add_init_script("localStorage.setItem('golf.srvkeep','1')"+(f";localStorage.setItem('golf.lang','\"{lang}\"')" if lang else '')); m.goto(U+q); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(500); m.is_visible('#gname') or (m.click('#home [data-a=set]'),m.click('#ov [data-a=name]'),m.wait_for_timeout(300)); m.fill('#gname',n); m.click(f'.pets [data-k^=ants] >> nth={sum(map(ord,pet))%16}'); m.click('[data-a=namego]'); m.wait_for_timeout(500); return m
    def F(m): return next(f for f in m.frames if '/app/party' in f.url)
    def until(f,s=9):
        t=time.time()
        while time.time()-t<s:
            try:
                if f(): return True
            except Exception: pass
            time.sleep(.1); [m.evaluate("1") for m in b.contexts[-1].pages[:1]]
        return False
    P=lambda f:f.evaluate('__q.dbg().shown.map(p=>p.slice())'); mid=lambda m,y:m.mouse.move(m.viewport_size['width']/2,m.viewport_size['height']*y,steps=6)
    for lang in ('','de','es','zh','ar'):
        t=lang or 'en'; a=ph('Alex','fox',390,844,lang=lang); a.click('.tile[data-g=cake]'); until(lambda:F(a).locator('.code').count()); f=F(a); ok(t+': alone there is no start',f.locator('[data-r=start]').is_disabled()); a.screenshot(path=f't/c-{t}-lobby.png'); code=f.inner_text('.code')
        s=ph('Satia','cat',360,600,'&t='+code,lang); ok(t+': invite link opens the table',until(lambda:F(s).locator('.ppl').count())); g=F(s); until(lambda:f.locator('[data-r=start]').is_enabled()); f.click('[data-r=start]'); ok(t+': both see how to play',until(lambda:f.is_visible('.hw') and g.is_visible('.hw'))); a.wait_for_timeout(400); a.screenshot(path=f't/c-{t}-how.png'); s.screenshot(path=f't/c-{t}-how2.png')
        f.click('[data-r=ok]'); g.click('[data-r=ok]'); ok(t+': off they go',until(lambda:f.evaluate("__q.S.D.stage")=='walk')); a.wait_for_timeout(900); a.screenshot(path=f't/c-{t}-top.png'); a.wait_for_timeout(3100); i,j=f.evaluate('__q.dbg().mine()'),g.evaluate('__q.dbg().mine()'); q0=P(f)
        mid(a,.7); a.mouse.down(); mid(a,.5); a.wait_for_timeout(2600); q1=P(f); ok(t+f': my own ants walk ({q0[i][1]-q1[i][1]:.0f})',q0[i][1]-q1[i][1]>20); ok(t+': nobody else’s do',q1[j]==q0[j]); a.screenshot(path=f't/c-{t}-alone.png'); s.screenshot(path=f't/c-{t}-alone2.png')
        mid(s,.75); s.mouse.down(); mid(s,.45); s.wait_for_timeout(2600); q2=P(f); ok(t+f': together the cake gets on ({q1[j][1]-q2[j][1]:.0f})',q1[j][1]-q2[j][1]>40); a.mouse.up(); s.mouse.up(); a.wait_for_timeout(500); u,v=P(f),P(g); ok(t+': both phones show the same',max(abs(x-y) for c,d in zip(u,v) for x,y in zip(c,d))<1); a.screenshot(path=f't/c-{t}-walk.png'); s.screenshot(path=f't/c-{t}-walk2.png')
        if not lang: n=f.evaluate("new Promise(r=>{let n=0,t=performance.now();(function k(){n++;performance.now()-t<2000?requestAnimationFrame(k):r(n/2)})()})"); print(f'     {n:.0f} pictures a second')
        for m,x1 in ((a,f),(s,g)): ok(t+': fits',x1.evaluate("document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#cke canvas').getBoundingClientRect().bottom<=innerHeight+1"))
        if lang: miss=[k for k in f.evaluate("Object.keys(I18N.miss)") if k not in ('Alex','Satia','×') and not re.fullmatch('[A-Z]{4}|Level [0-9]+',k)]; ok(t+' complete '+str(miss),not miss)
        a.context.close(); s.context.close()
    w=ph('Wes','moose',1280,760,mob=False); w.click('.tile[data-g=cake]'); until(lambda:F(w).locator('.code').count()); w.screenshot(path='t/c-wide.png')
    print('errors',E); b.close()
print('ALL OK' if not bad and not E else 'PROBLEMS')
