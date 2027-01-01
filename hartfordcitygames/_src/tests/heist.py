# Picnic Heist on two phones with a computer, a whole short game by tapping. Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
import sys; sys.path.insert(0,'tests')
from lib import *
port=serve(); U=f'http://127.0.0.1:{port}/?srv=http://127.0.0.1:8799'; bad=0
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,pet,w,h,q='',lang=''):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True); m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e)))
        m.add_init_script("localStorage.setItem('golf.srvkeep','1')"+(f";localStorage.setItem('golf.lang','\"{lang}\"')" if lang else '')); m.goto(U+q); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(500); m.is_visible('#gname') or (m.click('#home [data-a=set]'),m.click('#ov [data-a=name]'),m.wait_for_timeout(300)); m.fill('#gname',n); m.click(f'.pets [data-k^=ants] >> nth={sum(map(ord,pet))%16}'); m.click('[data-a=namego]'); m.wait_for_timeout(500); return m
    F=lambda m:next(f for f in m.frames if '/app/party' in f.url)
    a=ph('Ann','fox',390,844); a.click('.tile[data-g=heist]'); a.wait_for_timeout(1500); f=F(a); ok('alone: has to wait',f.is_disabled('[data-r=start]')); f.click('[data-o=short]'); f.click('[data-i="1"][data-r=bot]'); a.wait_for_timeout(300); code=f.inner_text('.code')
    c=ph('Ben','owl',360,640,'&t='+code,'de' if 'de' in OTHER else ''); c.wait_for_timeout(2000); g=F(c); f.click('[data-r=start]'); a.wait_for_timeout(700); ok('how to play first',f.is_visible('.hhw') and g.is_visible('.hhw')); f.click('[data-r=shut]'); g.click('[data-r=shut]'); a.wait_for_timeout(300)
    left=lambda x:x.evaluate("(S.D.rooms[ME].includes('nest')?4:3)-Games.heist.dbg().put.reduce((a,b)=>a+(b||0),0)")
    tap=lambda x,i:x.locator('.hds').nth(i).click(position={'x':45,'y':30})
    ok('nothing to send yet',f.is_disabled('[data-h=send]') and f.is_disabled('[data-h=home]')); tap(f,0); tap(f,0); tap(f,1); ok('three ants placed',left(f)==0 and f.is_enabled('[data-h=send]')); tap(f,2); ok('a fourth tap moves the last one',f.evaluate('Games.heist.dbg().put.map(x=>x||0).join()')=='2,0,1'); f.click('.hmy[data-m="0"]'); ok('and tapping my ants takes one back',left(f)==1); tap(f,1); f.click('[data-h=send]'); a.wait_for_timeout(300)
    ok('waiting for the other phone','Ben' in f.inner_text('#hsy') and g.evaluate('S.D.pick[Object.keys(S.D.pick)[0]]')==1); f.click('[data-h=undo]'); a.wait_for_timeout(300); ok('changed my mind',left(f)==0 and f.is_enabled('[data-h=send]'))
    seen=set(); n=0
    def go(m,home):
        x=F(m)
        if x.is_visible('#panel [data-r=buy]'): seen.add('shop'); x.locator('[data-r=buy]:not([disabled])').first.click(); return
        if x.evaluate("st!='play'||!Games.heist.dbg().mine||S.D.stage!='go'"): return
        if home and x.is_enabled('[data-h=home]'): seen.add('home'); x.click('[data-h=home]'); return
        for i in (0,1,2,0):
            if left(x)>0: tap(x,i)
        x.click('[data-h=send]')
    for r in range(120):
        if f.evaluate('st')=='done': break
        for m in (a,c): go(m,r%7==4)
        k=f.evaluate('Games.heist.dbg().ph'); k and seen.add(k); a.wait_for_timeout(450)
    ok('played to the end, with everything on the way',f.evaluate('st')=='done' and {1,2,3,'shop','home'}<=seen); print('    ',seen,f.evaluate('S.P.map(p=>p.w)')); a.wait_for_timeout(6500); ok('the result',f.is_visible('[data-r=again]') and g.is_visible('[data-r=again]')); ok('the other phone speaks its own language','de' not in OTHER or 'Zucker' in g.inner_text('#panel'))
    ok('fits both phones',all(F(m).evaluate('document.documentElement.scrollWidth<=innerWidth') for m in (a,c))); ok('no errors',not E); print(E); b.close()
sys.exit(bad)
