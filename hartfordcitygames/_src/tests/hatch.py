# Hatch Night on two phones in a real browser: the waiting room, the story, a whole scene of each chapter by real touches on what the hand shows, and pictures in t/. The rules and the whole story: server/hatch.test.mjs and tests/hatch.test.mjs, without a browser.
# Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1. LANGS=de,es plays only in those, LANGS= only in English
import os,sys,re,time; sys.path.insert(0,'tests')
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
    HINT="(()=>{const g=__q.S&&__q.S.D,d=__q.dbg();if(!g||g.stage!='play'||!d.sim)return null;const h=d.coach(),i=d.mine(),a=d.sim.A[i],r=document.querySelector('#hne canvas').getBoundingClientRect(),s=p=>[d.ox+p[0]*d.z+r.left,d.oy+p[1]*d.z+r.top];return {sc:g.sc,t:h.t,m:h.m&&h.m[0]!='hold'?[h.m[0],...h.m.slice(1).map(s)]:h.m,busy:!!(a.to||a.job||a.fly||a.pull),foot:[d.foot[0]+r.left,d.foot[1]+r.top]}})()"
    held={}
    def play(m,n): # one look at the hint, and what a person would do with it
        h=F(m).evaluate(HINT); o=m.locator('#tram iframe').bounding_box(); X=lambda q:(q[0]+o['x'],q[1]+o['y'])
        if not h: return
        give=bool(h['m']) and h['m'][0]=='hold'
        if give!=held.get(n,False):
            held[n]=give
            if give: m.mouse.move(*X(h['foot'])); m.mouse.down()
            else: m.mouse.up()
            return
        if give or not h['m'] or h['busy']: return
        if h['m'][0]=='tap': m.touchscreen.tap(*X(h['m'][1]))
        else: m.mouse.move(*X(h['m'][1])); m.mouse.down(); m.mouse.move(*[(a+b)/2 for a,b in zip(X(h['m'][1]),X(h['m'][2]))]); m.mouse.move(*X(h['m'][2]),steps=4); m.wait_for_timeout(60); m.mouse.up()
        m.wait_for_timeout(250)
    for lang in (LANGS.split(',') if (LANGS:=os.environ.get('LANGS')) is not None else ('','de','es','zh','ar')):
        t=lang or 'en'; held.clear(); a=ph('Alex','fox',390,844,lang=lang); a.click('.tile[data-g=hatch]'); until(lambda:F(a).locator('.code').count()); f=F(a); ok(t+': alone there is no start',f.locator('[data-r=start]').is_disabled()); code=f.inner_text('.code')
        s=ph('Satia','cat',360,600,'&t='+code,lang); ok(t+': invite link opens the table',until(lambda:F(s).locator('.ppl').count())); g=F(s); until(lambda:f.locator('[data-r=start]').is_enabled()); a.screenshot(path=f't/h-{t}-lobby.png'); f.click('[data-r=start]'); ok(t+': both read the story',until(lambda:f.is_visible('.hnk') and g.is_visible('.hnk'))); a.wait_for_timeout(500); a.screenshot(path=f't/h-{t}-story.png'); s.screenshot(path=f't/h-{t}-story2.png')
        n0=f.evaluate('__q.S.D.K.join()'); f.click('[data-r=swap]'); ok(t+': they can swap',until(lambda:f.evaluate('__q.S.D.K.join()')!=n0)); g.click('[data-r=ok]'); f.click('[data-r=ok]'); ok(t+': the night begins',until(lambda:f.evaluate("__q.S.D.stage")=='play')); a.wait_for_timeout(1200); a.screenshot(path=f't/h-{t}-1.png'); s.screenshot(path=f't/h-{t}-1s.png'); shot=False
        for m,x1 in ((a,f),(s,g)): ok(t+': fits',x1.evaluate("document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#hne canvas').getBoundingClientRect().bottom<=innerHeight+1"))
        T=time.time()
        while time.time()-T<90 and f.evaluate('__q.S.D.sc')==1:
            for m,n in ((a,'a'),(s,'s')): play(m,n)
            if not shot and f.evaluate("!!(__q.dbg().sim&&__q.dbg().sim.T.length)"): shot=True; a.wait_for_timeout(500); a.screenshot(path=f't/h-{t}-2.png')
            a.wait_for_timeout(120)
        ok(f'{t}: the first scene, by touch, in {time.time()-T:.0f} s',f.evaluate('__q.S.D.sc')==2); a.wait_for_timeout(1500); a.screenshot(path=f't/h-{t}-3.png'); ok(t+': the other phone goes on too',until(lambda:g.evaluate('__q.S.D.sc')==2))
        # out of the game and in again: the place is kept
        if not lang:
            s.reload(); s.wait_for_timeout(2500); ok('the other phone is gone: it waits',until(lambda:f.is_visible('[data-r=invite]'))); a.screenshot(path='t/h-wait.png'); s.goto(U+'&t='+code); ok('and back again',until(lambda:F(s).evaluate("__q.S.D.sc")==2 and not f.evaluate('__q.S.D.hold'),15)); g=F(s)
        a.reload(); s.goto('about:blank'); a.wait_for_timeout(1500); a.goto(U); a.wait_for_timeout(1500); s.context.close()
        # the kitchen, at a table of its own
        a.click('.tile[data-g=hatch]'); until(lambda:F(a).locator('.code').count()); f=F(a); code=f.inner_text('.code'); a.screenshot(path=f't/h-{t}-lobby2.png'); ok(t+': it offers to carry on',f.locator('[data-o="2"]').count()==1); f.click('[data-o="5"]'); s=ph('Satia','cat',360,600,'&t='+code,lang); until(lambda:F(s).locator('.ppl').count()); g=F(s); until(lambda:f.locator('[data-r=start]').is_enabled()); f.click('[data-r=start]'); until(lambda:f.is_visible('.hnk') and g.is_visible('.hnk')); a.wait_for_timeout(500); a.screenshot(path=f't/h-{t}-story5.png'); g.click('[data-r=ok]'); f.click('[data-r=ok]'); until(lambda:f.evaluate("__q.S.D.stage")=='play'); a.wait_for_timeout(700); held.clear(); T=time.time(); shot=0
        while time.time()-T<100 and f.evaluate('__q.S.D.sc')==5:
            for m,n in ((a,'a'),(s,'s')): play(m,n)
            if shot<2 and f.evaluate("!!(__q.dbg().sim&&Math.abs(__q.dbg().sim.z-.5)>.2)"): shot+=1; a.screenshot(path=f't/h-{t}-5{"ab"[shot-1]}.png'); s.screenshot(path=f't/h-{t}-5s{"ab"[shot-1]}.png')
            a.wait_for_timeout(120)
        ok(f'{t}: the first kitchen scene, by touch, in {time.time()-T:.0f} s',f.evaluate('__q.S.D.sc')==6)
        f.click('#snd'); a.wait_for_timeout(300); a.screenshot(path=f't/h-{t}-set.png'); f.click('[data-r=how]'); a.wait_for_timeout(300); a.screenshot(path=f't/h-{t}-how.png')
        if lang: miss=[k for x in (f,g) for k in x.evaluate("Object.keys(I18N.miss)") if k not in ('Alex','Satia','×') and not re.fullmatch('[A-Z]{4}',k)]; ok(t+' complete '+str(miss),not miss)
        a.context.close(); s.context.close()
    w=ph('Wes','moose',1280,760,mob=False); w.screenshot(path='t/h-homew.png'); w.click('.tile[data-g=hatch]'); until(lambda:F(w).locator('.code').count()); w.screenshot(path='t/h-wide.png')
    print('errors',E); b.close()
print('ALL OK' if not bad and not E else 'PROBLEMS')
