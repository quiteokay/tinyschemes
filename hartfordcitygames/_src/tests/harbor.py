# Harbor & Hearth on two phones and with a computer, a whole game by tapping. Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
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
            b.contexts[-1].pages[0].wait_for_timeout(100) # not sleep: the browser's news only arrive while Playwright is waiting
        return False
    a=ph('Alex','fox',390,844); a.screenshot(path='t/h-home.png'); ok('tile on the home page',a.is_visible('.tile[data-g=harbor]'))
    a.click('.tile[data-g=harbor]'); until(lambda:F(a).locator('.code').count()); f=F(a); ok('alone: has to wait','Add a computer' in f.inner_text('[data-r=start]')); a.screenshot(path='t/h-lobby.png'); code=f.inner_text('.code')
    s=ph('Satia','cat',375,560,'&t='+code); ok('invite link opens the table',until(lambda:F(s).locator('.ppl').count())); g=F(s)
    f.click('[data-r=bot][data-i="1"]'); f.wait_for_timeout(500); ok('three at the table',until(lambda:len(f.evaluate('__q.S.P'))==3)); f.click('[data-r=bot][data-i="0"]'); f.wait_for_timeout(400); ok('four is full',f.locator('.cpu').count()==0); f.locator('[data-r=unbot]').last.click(); f.wait_for_timeout(400)
    f.click('[data-r=start]'); ok('both see how to play',until(lambda:f.is_visible('.hw') and g.is_visible('.hw'))); a.screenshot(path='t/h-how.png'); s.screenshot(path='t/h-how2.png'); f.click('[data-r=shut]'); g.click('[data-r=shut]')
    P=[('a',a,f),('s',s,g)]; Q=lambda x,js:x.evaluate(js); shots=set(); t0=time.time(); trade=False; n=0
    def shot(k,m):
        if k not in shots: shots.add(k); m.screenshot(path=f't/h-{k}.png')
    while time.time()-t0<330:
        if f.evaluate("__q.st")=='done': break
        for nme,m,x in P:
            if not Q(x,"__q.S.D.turn===__q.ME&&!__q.S.D.offer"): continue
            stg=Q(x,"__q.S.D.stage")
            if stg=='found':
                i=Q(x,"[...document.querySelectorAll('.hx.ok')].map(e=>+e.dataset.i).sort(()=>Math.random()-.5)[0]"); shot('found',m); x.click(f'.hx[data-i="{i}"] .ld',force=True); x.wait_for_timeout(120); shot('found2',m); x.click('[data-h=found]')
            elif stg=='roll': shot('roll-'+nme,m); x.click('[data-h=roll]'); x.wait_for_timeout(450); shot('rolled-'+nme,m)
            else:
                n+=1
                if not trade and n>6 and Q(x,"__q.S.D.R[__q.ME].some(v=>v>0)"):
                    trade=True; x.click('[data-h=trade]'); x.wait_for_timeout(200); m.screenshot(path='t/h-trade.png'); x.click('[data-r=offer]'); o=P[1] if nme=='a' else P[0]; ok('the other phone is asked',until(lambda:o[2].locator('[data-h=no]').count(),5)); o[1].screenshot(path='t/h-asked.png'); m.screenshot(path='t/h-wait.png'); o[2].click('[data-h=no]'); until(lambda:not Q(x,"__q.S.D.offer"),6); continue
                i=Q(x,"(()=>{const L=[...document.querySelectorAll('.hx.ok')].map(e=>+e.dataset.i);return L.length?L.find(i=>__q.S.D.O[i])??L[0]:-1})()")
                if i>=0: x.click(f'.hx[data-i="{i}"] .ld',force=True); x.wait_for_timeout(120); shot('build-'+nme,m); x.click('[data-h=build]')
                else:
                    c=Q(x,"__q.S.D.R[__q.ME]"); mx=max(range(5),key=lambda r:c[r]); mn=min((0,1,2,3,4),key=lambda r:c[r])
                    if c[mx]>=4: x.click('[data-h=trade]'); x.wait_for_timeout(80); x.click(f'[data-r=tg][data-i="{mx}"]'); x.click(f'[data-r=tw][data-i="{mn}"]'); x.click('[data-r=market]'); x.wait_for_timeout(200); x.locator('[data-r=shut]').count() and x.click('[data-r=shut]')
                    else: x.click('[data-h=end]')
            x.wait_for_timeout(180)
        time.sleep(.1)
    ok(f'played to the end ({time.time()-t0:.0f} s)',f.evaluate("__q.st")=='done'); a.screenshot(path='t/h-end0.png'); a.wait_for_timeout(3000); a.screenshot(path='t/h-end.png'); ok('winner has 8',f.evaluate("Object.values(__q.S.D.O).filter(o=>o.k===__q.S.win).reduce((x,o)=>x+o.t,0)")>=8); ok('both agree',f.evaluate('__q.S.win')==g.evaluate('__q.S.win'))
    f.click('[data-r=again]'); ok('back to the table',until(lambda:f.is_visible('.code')))
    fit=lambda x:x.evaluate("[document.documentElement.scrollWidth<=innerWidth, ...['hft','hcg','hst'].map(i=>{const e=document.getElementById(i);if(!e)return true;const r=e.getBoundingClientRect();return r.bottom<=innerHeight+1&&e.scrollWidth<=e.clientWidth+1})]")
    # other languages, small phone, and a computer screen
    for l in ('de','es','zh','ar'):
        m=ph('Ida','owl',360,600,lang=l); m.click('.tile[data-g=harbor]'); until(lambda:F(m).locator('.code').count()); x=F(m); x.click('[data-r=bot][data-i="1"]'); x.wait_for_timeout(300); x.click('[data-r=start]'); until(lambda:x.is_visible('.hw')); x.wait_for_timeout(200); m.screenshot(path=f't/h-{l}-how.png'); x.click('[data-r=shut]'); seen=set()
        for _ in range(60):
            if len(seen)>2: break
            z=x.evaluate("__q.S.D.turn===__q.ME?__q.S.D.stage:''")
            if z=='found': i=x.evaluate("+document.querySelector('.hx.ok').dataset.i"); x.click(f'.hx[data-i="{i}"] .ld',force=True); x.wait_for_timeout(100); x.click('[data-h=found]')
            elif z=='roll': x.click('[data-h=roll]')
            elif z=='act': i=x.evaluate("+[...document.querySelectorAll('.hx')].find(e=>!__q.S.D.O[e.dataset.i]).dataset.i"); x.wait_for_timeout(250); x.click(f'.hx[data-i="{i}"] .ld',force=True); x.wait_for_timeout(150); m.screenshot(path=f't/h-{l}.png'); ok(l+' fits '+str(fit(x)),all(fit(x))); x.click('[data-h=unsel]'); x.click('[data-h=trade]'); x.wait_for_timeout(150); m.screenshot(path=f't/h-{l}-tr.png'); x.click('[data-r=shut]'); break
            if z: seen.add(z)
            x.wait_for_timeout(350)
        miss=[k for k in x.evaluate("Object.keys(I18N.miss)") if k not in ('Ida','×') and not re.fullmatch('[A-Z]{4}',k)]; ok(l+' complete '+str(miss),not miss); m.context.close()
    w=ph('Wes','moose',1280,760,mob=False); w.screenshot(path='t/h-homew.png'); w.click('.tile[data-g=harbor]'); until(lambda:F(w).locator('.code').count()); x=F(w); x.click('[data-r=bot][data-i="2"]'); x.wait_for_timeout(300); x.click('[data-r=start]'); until(lambda:x.is_visible('.hw')); x.click('[data-r=shut]'); x.wait_for_timeout(2500); w.screenshot(path='t/h-wide.png')
    print('errors',E); b.close()
print('ALL OK' if not bad and not E else 'PROBLEMS')
