# The new name Wing by Wing on every screen of the public app and the family's: game cards, waiting room, a table on Home, the result
import sys,json; sys.path.insert(0,'tests')
from lib import *
port=serve(); S='http://127.0.0.1:8799'; U=f'http://127.0.0.1:{port}'
N={'en':'Wing by Wing','de':'Flügel an Flügel','es':'Ala con ala','zh':'并肩齐飞','ar':'جناح بجناح'}; OLD=('Flock Party','Flappy Flock','Vogelparty','Fiesta en bandada','鸟群派对','حفلة العصافير')
def ok(n,c): print('ok  ' if c else 'FAIL',n,flush=True)
FIT="""q=>[...document.querySelectorAll(q)].filter(e=>e.offsetParent).map(e=>{const r=document.createRange();r.selectNodeContents(e);const t=r.getBoundingClientRect(),p=(e.closest('.tile')||e.parentElement).getBoundingClientRect();return [t.left>=p.left-1&&t.right<=p.right+1&&t.bottom<=p.bottom+1,Math.round(t.width),Math.round(p.width),r.getClientRects().length]})"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    for L,n in N.items():
        for w,h in ((390,664),(320,568)):
            c=b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True,user_agent=UA,device_scale_factor=2); m=c.new_page(); m.on('pageerror',lambda e:E.append(L+': '+str(e)))
            m.add_init_script("if(!localStorage.getItem('golf.t0')){localStorage.setItem('golf.t0','1');localStorage.setItem('golf.picked','1');localStorage.setItem('golf.srvkeep','1');localStorage.setItem('golf.instSeen','1');localStorage.setItem('golf.lang',JSON.stringify('%s'))}"%L)
            m.goto(f'{U}/?srv={S}'); m.wait_for_timeout(1500); m.click('#tabs [data-k=play]'); m.wait_for_timeout(400); t=m.locator('#betat .tile[data-g=flap]'); t.scroll_into_view_if_needed(); m.wait_for_timeout(300)
            name=t.locator('b').inner_text().strip(); ok(f'{L} {w} card: {name}',name==n); fit=m.evaluate(FIT,'#betat .tile[data-g=flap] b'); ok(f'{L} {w} fits its card {fit}',bool(fit) and all(x[0] for x in fit)); m.screenshot(path=f't/wing-{L}-{w}-card.png'); txt=m.locator('body').inner_text()
            m.click('.tile[data-g=flap]'); f=m.frame_locator('#tram iframe'); f.locator('.code').wait_for(timeout=15000); m.wait_for_timeout(500); r=f.locator('body').inner_text(); ok(f'{L} {w} waiting room',n in r); txt+=r; m.screenshot(path=f't/wing-{L}-{w}-room.png')
            fr=[x for x in m.frames if '/party/' in x.url][0]; ok(f'{L} {w} room fits',fr.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            if w==390:
                f.locator('[data-r=bot]').first.click(); m.wait_for_timeout(500); f.locator('[data-r=start]').click(); ok(f'{L} crashes and gets a result',bool(fr.wait_for_function("__q.S&&__q.S.phase==='done'",timeout=90000))) if fr.wait_for_timeout(9000) is None and (f.locator('#skip').is_visible() and f.locator('#skip').click(),1) else 0
                m.wait_for_timeout(2500); txt+=f.locator('body').inner_text(); m.screenshot(path=f't/wing-{L}-done.png'); m.evaluate("postMessage('closeGame',location.origin)"); m.wait_for_timeout(700); m.click('#tabs [data-k=home]'); m.wait_for_timeout(800); h0=m.locator('body').inner_text(); txt+=h0; ok(f'{L} named on Home',n in h0); m.screenshot(path=f't/wing-{L}-home.png')
            ok(f'{L} {w} old name nowhere',not any(o in txt for o in OLD)); c.close()
    m=phone(b,E,'family'); m.add_init_script("localStorage.setItem('golf.beta','true')"); m.goto(f'{U}/hartfordcitygames/anthony/?srv={S}'); m.wait_for_timeout(1500); x=m.locator('[data-g=flap]').first; ok('family app card',N['en'] in x.inner_text()); ok('family app: old name nowhere',not any(o in m.content().split('<script')[0] for o in OLD))
    ok('no page errors '+str(E),not E); b.close()
