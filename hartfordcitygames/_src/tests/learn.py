# The tutorials of Picnic Heist, Lemonade Lane, Café Spies, Moth Ahoy and Crawly Sixes in a real browser: tap what glows until the end, on a big and a small phone. Pictures of every step land in t/learn-*.png
# Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1. The rules and languages are checked without a browser in tests/learn.test.mjs
import sys; sys.path.insert(0,'tests')
from lib import *
port=serve(); U=f'http://127.0.0.1:{port}/?srv=http://127.0.0.1:8799'; bad=0
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
AIM="""()=>{const d=Learn.dbg().T.D,g=Games.moth.dbg(),b=d.B,W=d.got[0]?[[118,262],[150,190],[165,120],[226,50]]:[[216,470],[218,400],[170,370],[108,325]],r=document.querySelector('#mth canvas').getBoundingClientRect();let t;
 if(d.turn===ME){const l=d.L[Object.keys(d.L).find(k=>k!==ME)];t=l?[l[0],l[1]]:[b[0],b[1]-60]}else{const h=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);window._w=window._k===d.got[0]?window._w:0;window._k=d.got[0];while(window._w<3&&h(b,W[window._w])<34)window._w++;const w=W[window._w],n=h(b,w)||1,f=Math.min(1,80/n);t=[b[0]+(w[0]-b[0])*f,b[1]+(w[1]-b[1])*f]}
 const p=g.at(...t);return[p[0]+r.left,p[1]+r.top]}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    for g in sys.argv[1:] or ('heist','lane','cafe','moth','crawl'):
        for w,h in ((390,844),(360,640)):
            c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True); m=c.new_page(); m.on('pageerror',lambda e:E.append(g+': '+str(e))); m.add_init_script("localStorage.setItem('golf.srvkeep','1')"); m.goto(U); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(500); m.is_visible('#gname') or (m.click('#home [data-a=set]'),m.click('#ov [data-a=name]'),m.wait_for_timeout(300)); m.fill('#gname','Ann'); m.click('.pets [data-k^=ants] >> nth=3'); m.click('[data-a=namego]'); m.wait_for_timeout(500)
            m.click(f'.tile[data-g={g}]'); f=m.frame_locator('#tram iframe'); f.locator('.lrn').wait_for(timeout=9000); m.screenshot(path=f't/learn-{g}-{w}-00.png'); f.locator('[data-r=learn]').click(); m.wait_for_timeout(300); x=next(q for q in m.frames if '/app/party' in q.url); step=-1; held=False; fits=True; end=time.time()+240
            while x.evaluate('!!LES') and time.time()<end:
                i=x.evaluate('LES.i')
                if i!=step: step=i; m.wait_for_timeout(700); m.screenshot(path=f't/learn-{g}-{w}-{i+1:02d}.png'); fits=fits and x.evaluate("document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#coach').getBoundingClientRect().height<innerHeight*.45"); continue
                n=x.locator('#coach .go')
                if n.count():
                    if held: m.mouse.up(); held=False
                    if not x.evaluate('LES.busy'): n.click()
                elif g=='moth' and x.evaluate("Learn.dbg().T.D.stage==='sail'"):
                    m.mouse.move(*x.evaluate(AIM)); held or m.mouse.down(); held=True
                elif x.locator('.glow').count() and not x.evaluate('LES.busy||Learn.dbg().met()'):
                    q=x.locator('.glow').first; q.fill('zoo') if q.get_attribute('id')=='cw' else q.click(timeout=4000) # a click also fails if the coach or a menu is in the way
                m.wait_for_timeout(60)
            ok(f'{g} {w}x{h}: to the end, {step+1} steps',not x.evaluate('!!LES') and f.locator('[data-r=learn]').is_visible() and not f.locator('.lrn').count()); ok('  and it fits',fits); c.close()
    ok('no errors',not E); print(E); b.close()
sys.exit(bad)
