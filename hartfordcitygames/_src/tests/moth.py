# Moth Ahoy on two phones in a real browser: the waiting room, the rules, a lamp, the boat, and pictures of all of it in t/. Whole games and all the rules: tests/moth.test.mjs and server/moth.test.mjs, without a browser.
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
    def F(m): # right after the tap the game's page may still be on its way
        for _ in range(180):
            f=next((f for f in m.frames if '/app/party' in f.url),None)
            if f: return f
            m.wait_for_timeout(50)
        raise Exception('the game never opened')
    def until(f,s=9):
        t=time.time()
        while time.time()-t<s:
            try:
                if f(): return True
            except Exception: pass
            time.sleep(.1)
        return False
    def at(m,x,y): # a place on the pond, on this phone's screen
        q=F(m).evaluate(f"(()=>{{const a=__q.dbg().at({x},{y}),r=document.querySelector('#mth canvas').getBoundingClientRect();return [a[0]+r.left,a[1]+r.top]}})()"); o=m.locator('#tram iframe').bounding_box(); return q[0]+o['x'],q[1]+o['y']
    for lang in ('','de','es','zh','ar'):
        t=lang or 'en'; a=ph('Alex','fox',390,844,lang=lang); a.click('.tile[data-g=moth]'); until(lambda:F(a).locator('.code').count()); f=F(a); ok(t+': alone there is no start',f.locator('[data-r=start]').is_disabled()); a.screenshot(path=f't/m-{t}-lobby.png'); code=f.inner_text('.code')
        s=ph('Satia','cat',360,600,'&t='+code,lang); ok(t+': invite link opens the table',until(lambda:F(s).locator('.ppl').count())); g=F(s); until(lambda:f.locator('[data-r=start]').is_enabled()); f.click('[data-r=start]'); ok(t+': both see how to play',until(lambda:f.is_visible('.hw') and g.is_visible('.hw'))); a.wait_for_timeout(400); a.screenshot(path=f't/m-{t}-how.png'); s.screenshot(path=f't/m-{t}-how2.png')
        f.click('[data-r=ok]'); g.click('[data-r=ok]'); ok(t+': the night begins',until(lambda:f.evaluate("__q.S.D.stage")=='sail')); a.wait_for_timeout(3600); y0=f.evaluate('__q.dbg().w.y'); x=f.evaluate('__q.dbg().w.x')
        a.mouse.move(*at(a,x,300)); a.mouse.down(); a.wait_for_timeout(1500); ok(t+': no light, no ride',f.evaluate('__q.dbg().w.y')==y0); s.mouse.move(*at(s,x,y0-45)); s.mouse.down(); s.wait_for_timeout(1300); a.screenshot(path=f't/m-{t}-helm.png'); s.screenshot(path=f't/m-{t}-lamp.png'); y=f.evaluate('__q.dbg().w.y'); ok(f'{t}: the moth tows the boat to the light ({y0-y:.0f})',y0-y>15); ok(t+': the other phone sees it move',until(lambda:g.evaluate('__q.S.D.B[1]')<y0-10)); s.mouse.up(); a.mouse.up()
        for m,x1 in ((a,f),(s,g)): ok(t+': fits',x1.evaluate("document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#mth canvas').getBoundingClientRect().bottom<=innerHeight+1"))
        if lang: miss=[k for k in f.evaluate("Object.keys(I18N.miss)") if k not in ('Alex','Satia','×','z') and not re.fullmatch('[A-Z]{4}|Level [0-9]+',k)]; ok(t+' complete '+str(miss),not miss)
        a.context.close(); s.context.close()
    w=ph('Wes','moose',1280,760,mob=False); w.screenshot(path='t/m-homew.png'); w.click('.tile[data-g=moth]'); until(lambda:F(w).locator('.code').count()); w.screenshot(path='t/m-wide.png')
    print('errors',E); b.close()
print('ALL OK' if not bad and not E else 'PROBLEMS')
