# Two players with the same name and picture, and names nobody should see. Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
import sys; sys.path.insert(0,'tests')
from lib import *
port=serve(); O=f'http://127.0.0.1:{port}'; Q='?srv=http://127.0.0.1:8799'; bad=0
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,path='',lang=''):
        c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent=UA,service_workers='block'); m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e))); yes(m)
        if lang: m.add_init_script(f"localStorage.setItem('golf.lang','\"{lang}\"')")
        m.goto(O+'/'+Q+path); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(500); return m
    def pick(m,name,pet='tinyroyal'):
        if not m.is_visible('#gname'): m.click('#home [data-a=set]'); m.click('#ov [data-a=name]'); m.wait_for_timeout(200)
        m.fill('#gname',name); m.click(f'.pets [data-k^=ants] >> nth={sum(map(ord,pet))%16}'); m.click('[data-a=namego]'); m.wait_for_timeout(400)
    names=lambda m:m.evaluate('__g.T.seats.map(s=>s.name)')
    a=ph('a'); W=a.evaluate('Names.words()[0][0]'); pick(a,W); ok('a rude name is refused, with a friendly message',a.is_visible('#gname') and 'Please pick another name' in a.inner_text('#toast')); a.screenshot(path='t/n-rude.png'); pick(a,'Mochi'); ok('another one is fine',a.evaluate("JSON.parse(localStorage['golf.me']).name")=='Mochi'); a.keyboard.press('Escape'); a.goto(O+'/'+Q); a.wait_for_function('__g.Srv.up()==1')
    for l,t in (('de','anderen Namen'),('es','otro nombre'),('zh','请换'),('ar','اسم تاني')):
        if l not in OTHER: continue
        x=ph(l,lang=l); pick(x,W); ok(l+': '+x.inner_text('#toast'),t in x.inner_text('#toast')); x.context.close()
    o=ph('old'); o.evaluate("w=>{const m=JSON.parse(localStorage['golf.me']);m.name=w;localStorage['golf.me']=JSON.stringify(m)}",W); o.goto(O+'/'+Q); o.wait_for_function('__g.Srv.up()==1'); n=o.evaluate("JSON.parse(localStorage['golf.me']).name"); ok('one from before gets a nice new name: '+n,n!=W and not o.evaluate('n=>Names.rude(n)',n)); o.context.close()
    for g in ('golf','shanghai'):
        a.click(f'.tile[data-g={g}]'); a.wait_for_timeout(900); code=a.inner_text('#code').strip(); c=ph('b','&t='+code); pick(c,'Mochi'); c.wait_for_timeout(1500); d=ph('c','&t='+code); pick(d,'Mochi'); d.wait_for_timeout(1500); a.wait_for_timeout(700)
        N=[x for x in names(a) if x.startswith('Mochi')]; ok(g+': three of them '+str(N),N==['Mochi','Mochi 2','Mochi 3'] and names(c)==names(a)==names(d)); c.screenshot(path=f't/n-{g}-lobby.png'); d.context.close()
        if g=='golf':
            c.click('#seats [data-a=name]') if c.locator('#seats [data-a=name]').count() else None; c.wait_for_timeout(200)
            if c.is_visible('#gname'): pick(c,'Nori'); c.wait_for_timeout(700); ok('a new name in the waiting room','Nori' in names(a) and 'Mochi 2' not in names(a)); c.click('#seats [data-a=name]'); c.wait_for_timeout(200); pick(c,'Mochi'); c.wait_for_timeout(700); ok('and back','Mochi 2' in names(a) and 'Nori' not in names(a))
        a.click('#go'); a.wait_for_timeout(1800); c.wait_for_timeout(500); ok(g+': both see it at the table','Mochi 2' in ' '.join(a.inner_text('#table').split()) and 'Mochi 2' in c.inner_text('#mine') and 'Mochi 2' not in a.inner_text('#mine')); c.screenshot(path=f't/n-{g}.png'); a.screenshot(path=f't/n-{g}-a.png')
        c.context.close(); a.goto(O+'/'+Q); a.wait_for_function('__g.Srv.up()==1'); a.wait_for_timeout(500)
    a.click('.tile[data-g=stack]'); f=a.frame_locator('#tram iframe'); f.locator('.code').wait_for(timeout=9000); code=f.locator('.code').inner_text().strip(); c=ph('d','&t='+code); pick(c,'Mochi'); c.wait_for_timeout(2500); ok('party games too','Mochi 2' in f.locator('body').inner_text() and 'Mochi 2' in c.frame_locator('#tram iframe').locator('body').inner_text()); c.screenshot(path='t/n-party.png')
    print('errors',E); b.close()
print('ALL OK' if not bad and not E else 'FAILED'); sys.exit(1 if bad or E else 0)
