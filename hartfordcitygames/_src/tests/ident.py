# One player, one owner: the Home Screen copy stays the same player, a stranger with my id becomes somebody else. And no dead end when a game can't be loaded.
# Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
import sys,re; sys.path.insert(0,'tests')
from lib import *
port=serve(); O=f'http://127.0.0.1:{port}'; bad=0
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
ME="JSON.parse(localStorage['golf.me'])"; ID="JSON.parse(localStorage['golf.acct.'+"+ME+".k]||'{}').id"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    for app,U in (('public',O+'/?srv=http://127.0.0.1:8799'),('family',O+'/hartfordcitygames/?srv=http://127.0.0.1:8799')):
        def ph(n,u,sa=False,old=''):
            c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent=UA,service_workers='block'); c.add_init_script("try{localStorage.getItem('golf.instSeen')||localStorage.setItem('golf.instSeen','1')}catch(e){}"+("Object.defineProperty(navigator,'standalone',{get:()=>true});" if sa else ''))
            m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e))); m.goto(u); old and (m.wait_for_function("k=>"+ME+".k!==k",arg=old,timeout=9000),m.wait_for_timeout(600),m.goto(U)); m.wait_for_function('__g.Srv.up()==1',timeout=15000); m.wait_for_timeout(300); return m
        a=ph('safari',U)
        if a.is_visible('#gname'): a.fill('#gname','Ada'); a.click('[data-a=namego]')
        else: a.click('#home [data-a=set]'); a.click('#ov [data-a=name]'); a.wait_for_timeout(200); a.fill('#gname','Ada'); a.click('[data-a=namego]')
        a.wait_for_timeout(300); a.keyboard.press('Escape'); a.evaluate("document.querySelector('#ov').classList.contains('hid')||document.querySelector('#ov [data-a=close]').click()"); a.click('#home [data-a=set]'); a.click('#ov [data-a=inst]'); a.wait_for_function("location.search.includes('&h=')",timeout=5000)
        u=a.evaluate('location.href')+'&srv=http://127.0.0.1:8799'; k,i=a.evaluate(ME+'.k'),a.evaluate(ID)
        h=ph('home screen',u,True); ok(app+': the Home Screen copy is the same guest',h.evaluate(ME+'.k')==k and h.evaluate(ID)==i and h.evaluate(ME+'.name')=='Ada'); h.reload(); h.wait_for_function('__g.Srv.up()==1',timeout=9000); ok(app+': also the next time',h.evaluate(ID)==i)
        a.goto(U); a.wait_for_function('__g.Srv.up()==1',timeout=9000); ok(app+': Safari too',a.evaluate(ID)==i)
        s=ph('stranger',re.sub('&h=[a-z0-9]+','',u),old=k); ok(app+': a stranger with my id is somebody else',s.evaluate(ME+'.k')!=k and s.evaluate(ME+'.name')=='Ada' and s.evaluate(ID)!=i)
        # games that can't be loaded, or take long
        if app=='family': s.goto(O+'/hartfordcitygames/anthony/?srv=http://127.0.0.1:8799'); s.wait_for_timeout(500); s.evaluate("localStorage.setItem('golf.beta','true')"); s.reload(); s.wait_for_timeout(900)
        P=re.compile('/(party|tram)/'); s.route(P,lambda r:r.abort())
        for t in ('#tramt','.tile[data-g=xw]'):
            s.locator(t).click(); s.wait_for_timeout(900); ok(app+f': no connection, back on the home page ({t})',s.is_hidden('#tram') and s.is_visible('#home') and 'No connection' in s.inner_text('#toast'))
        s.unroute(P); s.route(P,lambda r:None); s.locator('.tile[data-g=xw]').click(); s.wait_for_timeout(1300); s.screenshot(path=f't/opn-{app}.png'); ok(app+': a way back while it loads',s.is_visible('#tram [data-a=closeg]')); s.click('#tram [data-a=closeg]'); s.wait_for_timeout(200); ok(app+': back',s.is_hidden('#tram') and s.is_visible('#home')); s.unroute(P)
        s.locator('.tile[data-g=xw]').click(); s.frame_locator('#tram iframe').locator('.code').wait_for(timeout=9000); ok(app+': then it works',s.locator('.opn').count()==0)
        for q in (a,h,s): q.context.close()
    print('errors',E); b.close()
print('ALL OK' if not bad and not E else 'FAILED'); sys.exit(1 if bad or E else 0)
