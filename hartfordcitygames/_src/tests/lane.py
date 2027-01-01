# Lemonade Lane on two phones and with a computer, a whole short game by tapping, then small phones in every language. Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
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
            a.wait_for_timeout(100)
        return False
    # nothing wider than the phone, every row and button on the screen, and no text cut off in a button
    FIT="""()=>{const H=innerHeight,W=innerWidth,L=[];if(document.documentElement.scrollWidth>W)L.push('wide');for(const e of document.querySelectorAll('#lsk>*,.lrw,#lft button,#lft>div')){const r=e.getBoundingClientRect();if(r.bottom>H+1||r.right>W+1||r.left<-1)L.push(e.className+' '+Math.round(r.bottom)+'/'+H)}for(const e of document.querySelectorAll('#lft .btn,.lhp button,.lwx,.lrs'))if(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+3)L.push('cut '+e.textContent);const R=document.querySelectorAll('.lrw'),b=document.getElementById('lbd').getBoundingClientRect();if(R[R.length-1].getBoundingClientRect().bottom>b.bottom+1.5)L.push('last row cut');return L}"""
    a=ph('Alex','fox',390,844); ok('it has a tile',a.locator('#betat .tile[data-g=lane]').count()==1)
    a.click('.tile[data-g=lane]'); until(lambda:F(a).locator('.code').count()); f=F(a); ok('alone: has to wait','Add a computer' in f.inner_text('[data-r=start]')); f.click('[data-o=short]'); a.screenshot(path='t/l-lobby.png'); code=f.inner_text('.code')
    s=ph('Satia','cat',375,600,'&t='+code); ok('invite link opens the table',until(lambda:F(s).locator('.ppl').count())); g=F(s)
    f.click('[data-r=bot][data-i="1"]'); ok('three at the table',until(lambda:len(f.evaluate('__q.S.P'))==3))
    f.click('[data-r=start]'); ok('both see how to play',until(lambda:f.is_visible('.hw') and g.is_visible('.hw'))); a.screenshot(path='t/l-how.png'); f.click('[data-r=shut]'); g.click('[data-r=shut]'); ok('5 days',f.evaluate('__q.S.D.days')==5)
    a.wait_for_timeout(2200); ok('nothing to open before a spot is picked',f.is_disabled('[data-h=open]')); ok('fits '+str(f.evaluate(FIT)+g.evaluate(FIT)),not f.evaluate(FIT)+g.evaluate(FIT))
    f.click('#lbd [data-i="0"]'); f.click('[data-h=p][data-i="5"]'); f.click('[data-h=x][data-i=sign]'); a.wait_for_timeout(200); a.screenshot(path='t/l-pick.png'); f.click('[data-h=open]'); ok('the other one sees only that I chose',until(lambda:g.evaluate('__q.S.D.pick[__q.S.P[0].k]')==1)); a.screenshot(path='t/l-wait.png')
    f.click('[data-h=undo]'); ok('changed my mind',until(lambda:f.is_visible('[data-h=open]')) and f.evaluate('Games.lane.dbg().spot')==0); f.click('[data-h=open]'); f.wait_for_selector('[data-h=undo]'); g.click('#lbd [data-i="1"]') if g.locator('#lbd [data-i="1"]').count() else g.click('#lbd [data-i="2"]'); g.click('[data-h=open]')
    ok('the stands open on both phones',until(lambda:f.evaluate('Games.lane.dbg().ph')>0 and g.evaluate('Games.lane.dbg().ph')>0)); a.wait_for_timeout(500); a.screenshot(path='t/l-open.png'); until(lambda:f.evaluate('Games.lane.dbg().ph')==2); a.wait_for_timeout(1500); a.screenshot(path='t/l-ants.png'); s.screenshot(path='t/l-ants-small.png')
    ok('and then what everybody got',until(lambda:f.is_visible('[data-h=next]') and g.is_visible('[data-h=next]'))); a.wait_for_timeout(600); a.screenshot(path='t/l-got.png'); ok('counted right on the way',f.evaluate("[...document.querySelectorAll('#lbd [data-c]')].every(e=>+e.textContent===__q.S.D.ev.sold[e.dataset.c])")); ok('fits '+str(g.evaluate(FIT)),not g.evaluate(FIT))
    # she closes the app now, and sees the next day when she comes back
    f.click('[data-h=next]'); ok('the next morning',until(lambda:f.is_visible('[data-h=open]')) and f.is_disabled('[data-h=x][data-i=sign]')); f.click('.chip >> nth=1'); ok('what somebody did so far',until(lambda:f.locator('.llg>div').count()==1)); a.screenshot(path='t/l-who.png'); f.click('[data-r=shut]')
    g.click('[data-h=next]'); g.click('#lbd [data-i] >> nth=2'); g.click('[data-h=open]'); g.wait_for_selector('[data-h=undo]'); s.click('#tram [data-a=closeg]') if s.locator('#tram [data-a=closeg]').count() else g.click('#x'); s.wait_for_timeout(700)
    f.click('#lbd [data-i] >> nth=0'); f.click('[data-h=open]'); f.wait_for_selector('[data-h=next]',timeout=15000); f.click('[data-h=next]')
    s.goto(U+'&t='+code); until(lambda:F(s).locator('#lan').count()); g=F(s); ok('back again: first the day she missed',until(lambda:g.evaluate('Games.lane.dbg().ph')>0,5)); g.wait_for_selector('[data-h=next]',timeout=15000); g.click('[data-h=next]')
    t0=time.time()
    while time.time()-t0<200 and not (f.evaluate("__q.st")=='done' and not f.evaluate('Games.lane.dbg().ph') and not g.evaluate('Games.lane.dbg().ph')):
        for m,x in ((a,f),(s,g)):
            if x.locator('[data-h=next]').count(): x.evaluate("__q.S.D.ev.x3")==3 and m.screenshot(path='t/l-last.png'); x.click('[data-h=next]')
            elif x.evaluate("Games.lane.dbg().mine"): x.click('#lbd [data-i] >> nth=1'); x.locator('[data-h=open]:not([disabled])').count() and x.click('[data-h=open]')
        a.wait_for_timeout(150)
    ok(f'played to the end ({time.time()-t0:.0f} s)',f.evaluate("__q.st")=='done'); a.wait_for_timeout(900); a.screenshot(path='t/l-end.png'); ok('both agree',f.evaluate('__q.S.win')==g.evaluate('__q.S.win')); ok('the result is on both screens',f.is_visible('.rk') and g.is_visible('.rk'))
    f.click('[data-r=again]'); ok('back to the table',until(lambda:f.is_visible('.code')))
    for l,w,h,n in (('',360,600,6),('de',360,600,3),('es',375,600,6),('zh',390,664,4),('ar',360,640,5),('de',320,568,6)):
        if l and l not in OTHER: l=''
        m=ph('Ida','owl',w,h,lang=l); m.click('.tile[data-g=lane]'); until(lambda:F(m).locator('.code').count()); x=F(m); l=l or 'en'; k=f'{l}-{w}-{n}'
        for i in range(n-1): x.click(f'[data-r=bot][data-i="{i%3}"]'); m.wait_for_timeout(150)
        x.click('[data-o=mid]'); x.click('[data-r=start]'); until(lambda:x.is_visible('.hw')); m.screenshot(path=f't/l-{k}-how.png'); x.click('[data-r=shut]'); m.wait_for_timeout(300); L=x.evaluate(FIT); x.click('#lbd [data-i] >> nth=1'); x.click('[data-h=x] >> nth=1'); m.wait_for_timeout(200); L+=x.evaluate(FIT); m.screenshot(path=f't/l-{k}.png')
        x.click('[data-h=open]'); until(lambda:x.evaluate('Games.lane.dbg().ph')==2); m.wait_for_timeout(1400); m.screenshot(path=f't/l-{k}-ants.png'); x.click('[data-h=skip]') if x.locator('[data-h=skip]').count() else None; x.wait_for_selector('[data-h=next]'); m.wait_for_timeout(500); L+=x.evaluate(FIT); m.screenshot(path=f't/l-{k}-got.png'); ok(k+' fits '+str(L),not L); x.click('.chip >> nth=1'); m.wait_for_timeout(200); x.click('[data-r=shut]')
        x.click('[data-h=next]'); m.wait_for_timeout(300); miss=[q for q in x.evaluate("Object.keys(I18N.miss)") if q not in ('Ida','×','Tiny','Schemer') and not re.fullmatch('[A-Z]{4}',q)]; ok(k+' complete '+str(miss),not miss); m.context.close()
    w=ph('Wes','moose',1280,760,mob=False); w.click('.tile[data-g=lane]'); until(lambda:F(w).locator('.code').count()); x=F(w); x.click('[data-r=bot][data-i="2"]'); x.wait_for_timeout(300); x.click('[data-r=start]'); until(lambda:x.is_visible('.hw')); x.click('[data-r=shut]'); x.click('#lbd [data-i="0"]'); w.wait_for_timeout(300); w.screenshot(path='t/l-wide.png')
    ok('no errors '+str(E),not E); b.close()
print('ALL OK' if not bad and not E else 'PROBLEMS')
