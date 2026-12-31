# Lemonade Lane on two phones and with a computer, a whole short game by tapping. Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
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
    a=ph('Alex','fox',390,844); ok('it has a tile',a.locator('#betat .tile[data-g=lane]').count()==1)
    a.click('.tile[data-g=lane]'); until(lambda:F(a).locator('.code').count()); f=F(a); ok('alone: has to wait','Add a computer' in f.inner_text('[data-r=start]')); f.click('[data-o=short]'); a.screenshot(path='t/l-lobby.png'); code=f.inner_text('.code')
    s=ph('Satia','cat',375,600,'&t='+code); ok('invite link opens the table',until(lambda:F(s).locator('.ppl').count())); g=F(s)
    f.click('[data-r=bot][data-i="1"]'); ok('three at the table',until(lambda:len(f.evaluate('__q.S.P'))==3))
    f.click('[data-r=start]'); ok('both see how to play',until(lambda:f.is_visible('.hw') and g.is_visible('.hw'))); a.screenshot(path='t/l-how.png'); f.click('[data-r=shut]'); g.click('[data-r=shut]'); ok('8 rounds',f.evaluate('__q.S.D.rounds')==8)
    P=[('a',a,f),('s',s,g)]; Q=lambda x,js:x.evaluate(js); shots=set(); t0=time.time(); traded=False
    def shot(k,m):
        if k not in shots: shots.add(k); m.screenshot(path=f't/l-{k}.png')
    while time.time()-t0<300:
        if f.evaluate("__q.st")=='done': break
        for nme,m,x in P:
            if Q(x,"!!__q.S.D.offer&&__q.S.D.offer.to===__q.ME"): shot('asked',m); x.click('[data-h=yes]' if Q(x,"__q.S.D.coin[__q.ME]>=__q.S.D.offer.wc") else '[data-h=no]'); x.wait_for_timeout(200); continue
            if not Q(x,"__q.S.D.turn===__q.ME&&!__q.S.D.offer"): continue
            if Q(x,"__q.S.D.stage")=='roll': shot('roll-'+nme,m); x.click('[data-h=roll]'); x.wait_for_timeout(500); shot('rolled-'+nme,m); continue
            if not traded and Q(x,"Object.values(__q.S.D.own).includes(__q.ME)"):
                traded=True; x.click('[data-h=trade]'); x.wait_for_timeout(200); x.locator('[data-r=tgs]').first.click(); x.wait_for_timeout(100); m.screenshot(path='t/l-trade.png'); x.click('[data-r=offer]'); x.wait_for_timeout(300); ok('an offer is out',Q(x,"!!__q.S.D.offer")); until(lambda:not Q(x,"__q.S.D.offer"),95); continue
            if x.locator('[data-h=buy]:not([disabled])').count(): shot('buy-'+nme,m); x.click('[data-h=buy]'); x.wait_for_timeout(250)
            x.locator('[data-h=end]').count() and x.click('[data-h=end]'); x.wait_for_timeout(200)
        time.sleep(.1)
    ok(f'played to the end ({time.time()-t0:.0f} s)',f.evaluate("__q.st")=='done'); a.wait_for_timeout(3000); a.screenshot(path='t/l-end.png'); ok('both agree',f.evaluate('__q.S.win')==g.evaluate('__q.S.win'))
    f.click('[data-r=again]'); ok('back to the table',until(lambda:f.is_visible('.code')))
    fit=lambda x:x.evaluate("[document.documentElement.scrollWidth<=innerWidth, ...['lft','lme','lst'].map(i=>{const e=document.getElementById(i);if(!e)return true;const r=e.getBoundingClientRect();return r.bottom<=innerHeight+1&&e.scrollWidth<=e.clientWidth+1})]")
    for l in ('de','es','zh','ar'):
        m=ph('Ida','owl',360,600,lang=l); m.click('.tile[data-g=lane]'); until(lambda:F(m).locator('.code').count()); x=F(m); x.click('[data-r=bot][data-i="1"]'); x.wait_for_timeout(300); x.click('[data-r=start]'); until(lambda:x.is_visible('.hw')); m.screenshot(path=f't/l-{l}-how.png'); x.click('[data-r=shut]')
        until(lambda:x.evaluate("__q.S.D.turn===__q.ME"),15); x.click('[data-h=roll]'); x.wait_for_timeout(700); m.screenshot(path=f't/l-{l}.png'); ok(l+' fits '+str(fit(x)),all(fit(x))); x.click('[data-h=trade]'); x.wait_for_timeout(150); m.screenshot(path=f't/l-{l}-tr.png'); x.click('[data-r=shut]'); x.click('.lsp[data-i="5"] .ld',force=True); x.wait_for_timeout(150); m.screenshot(path=f't/l-{l}-info.png'); x.click('[data-r=shut]')
        miss=[k for k in x.evaluate("Object.keys(I18N.miss)") if k not in ('Ida','×') and not re.fullmatch('[A-Z]{4}',k)]; ok(l+' complete '+str(miss),not miss); m.context.close()
    w=ph('Wes','moose',1280,760,mob=False); w.click('.tile[data-g=lane]'); until(lambda:F(w).locator('.code').count()); x=F(w); x.click('[data-r=bot][data-i="2"]'); x.wait_for_timeout(300); x.click('[data-r=start]'); until(lambda:x.is_visible('.hw')); x.click('[data-r=shut]'); x.wait_for_timeout(2500); w.screenshot(path='t/l-wide.png')
    print('errors',E); b.close()
print('ALL OK' if not bad and not E else 'PROBLEMS')
