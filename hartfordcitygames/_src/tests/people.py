# Public app: hiding and reporting people, and the pages as the iPhone app shows them (ios/Web, made here from the build). First: python3 build.py --dev
# Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
import sys,json,functools,http.server,threading; sys.path.insert(0,'tests')
from lib import *
subprocess.run([sys.executable,'ios/bundle.py','--built','--web'],check=True)
port=serve(); O=f'http://127.0.0.1:{port}/?srv=http://127.0.0.1:8799'; bad=0
s2=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=SRC+'/ios/Web')); threading.Thread(target=s2.serve_forever,daemon=True).start(); I=f'http://127.0.0.1:{s2.server_port}/?srv=http://127.0.0.1:8799'
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
import random
Ann,Rudi,Sven=[n+''.join(random.choices('bcdfghjk',k=4)) for n in ('Ann','Rudi','Sven')]
MOCK="window.top.__m=window.top.__m||[];window.webkit={messageHandlers:{app:{postMessage:function(m){window.top.__m.push(JSON.parse(JSON.stringify(m)))}}}};Object.defineProperty(navigator,'standalone',{get:()=>true});"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,u=O,q=''):
        c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent=UA,service_workers='block'); u==I and c.add_init_script(MOCK); m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e))); yes(m); m.goto(u+q); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(500); return m
    def pick(m,name,pet):
        if not m.is_visible('#gname'): m.click('#home [data-a=set]'); m.click('#ov [data-a=name]'); m.wait_for_timeout(200)
        m.fill('#gname',name); m.click(f'.pets [data-k^=ants] >> nth={sum(map(ord,pet))%16}'); m.click('[data-a=namego]'); m.wait_for_timeout(300); m.keyboard.press('Escape')
    def until(f,s=6):
        for _ in range(int(s*10)):
            try:
                if f(): return True
            except Exception: pass
            P0.wait_for_timeout(100)
        return False
    home=lambda m,u=O:(m.goto(u),m.wait_for_function('__g.Srv.up()==1'),m.wait_for_timeout(600))
    # ---- hide somebody from the waiting room
    a=P0=ph('ann'); pick(a,Ann,'owl'); home(a); a.click('.tile[data-g=golf]'); a.wait_for_timeout(700); code=a.inner_text('#code').strip(); r=ph('rudi',O,'&t='+code); pick(r,Rudi,'fox'); until(lambda:Rudi in a.inner_text('#seats')); a.wait_for_timeout(300)
    a.click('#seats [data-a=who]'); a.wait_for_timeout(200); a.screenshot(path='t/pe-who.png'); ok('tap a player: hide or report','Hide this player' in a.inner_text('#ov') and Rudi in a.inner_text('#ov')); a.click('[data-a=hidep]'); a.wait_for_timeout(1500); ok('gone from the table, and doesn’t come back',Rudi not in a.inner_text('#seats'))
    home(r); ok('Rudi doesn’t see Ann’s table any more',Ann not in r.inner_text('#cards')); r.fill('#hcode',code); r.press('#hcode','Enter'); r.wait_for_timeout(2500); ok('and gets nowhere with the code',not r.is_visible('#lobby') or Ann not in r.inner_text('#seats'))
    home(a); home(r); r.click('.tile[data-g=stack]'); r.frame_locator('#tram iframe').locator('.code').wait_for(timeout=9000); a.wait_for_timeout(900); ok('Ann doesn’t see Rudi’s either',Rudi not in a.inner_text('#cards')); c3=ph('cat'); c3.wait_for_timeout(500); ok('nor do strangers',Rudi not in c3.inner_text('#cards'))
    a.click('#home [data-a=set]'); a.click('#ov [data-a=people]'); a.wait_for_timeout(300); a.screenshot(path='t/pe-list.png'); ok('list with the hidden ones','Show again' in a.inner_text('#ov')); a.click('[data-a=showp]'); a.wait_for_timeout(500); ok('shown again','Show again' not in a.inner_text('#ov')); home(a); ok('Rudi’s table is back',until(lambda:Rudi in a.inner_text('#cards')))
    # ---- report from the waiting room of a party game
    a.click('#cards [data-a=race]'); f=a.frame_locator('#tram iframe'); f.locator('[data-r=who]').first.wait_for(timeout=9000); f.locator('[data-r=who]').first.click(); a.wait_for_timeout(400); a.click('[data-a=rep]'); a.wait_for_timeout(200); a.screenshot(path='t/pe-rep.png'); a.click('[data-a=repgo]'); a.wait_for_timeout(700); ok('reported and hidden','Thanks' in a.inner_text('#toast') and a.evaluate("Object.values(JSON.parse(localStorage['golf.hid']))")==[Rudi]); [x.context.close() for x in (r,c3)]
    # ---- the iPhone app
    i=ph('iphone',I); M=lambda m,k:[x for x in m.evaluate('__m') if x['kind']==k]; H=M(i,'home')[-1]; json.dump(H,open('t/home.json','w'),indent=1); ok('the app gets its start screen: %d games'%len(H['tiles']),H['at'] and len(H['tiles'])>=10 and all(t['t'] and t['s'] and t['pic'] for t in H['tiles'])); ok('the page itself shows nothing',i.evaluate("getComputedStyle(document.querySelector('#home')).visibility")=='hidden')
    s=ph('stranger'); pick(s,Sven,'bear'); home(s); s.click('.tile[data-g=golf]'); i.wait_for_timeout(1500); ok('no tables of strangers',not [x for x in M(i,'home')[-1]['cards'] if Sven in x['t']]); code=s.inner_text('#code').strip()
    i.evaluate(f"TinyApp.join('{code}')"); i.wait_for_timeout(500); ok('asks who is playing',i.is_visible('#gname') and not M(i,'home')[-1]['at']); pick(i,'Ivy','cat'); ok('sits down with a code',until(lambda:'Ivy' in s.inner_text('#seats'))); i.click('#lobby [data-a=leave]'); i.wait_for_timeout(600); ok('back on the start screen',M(i,'home')[-1]['at']); ok('now they know each other: Sven’s table is there',until(lambda:[x for x in M(i,'home')[-1]['cards'] if Sven in x['t']]))
    k=[x['i'] for x in M(i,'home')[-1]['cards'] if Sven in x['t']][0]; i.evaluate(f'TinyApp.card({k})'); ok('a tap on it joins',until(lambda:'Ivy' in s.inner_text('#seats'))); s.click('#go'); s.wait_for_timeout(1200); ok('the app hears that turns begin',len(M(i,'turns'))==1); n=ph('new'); home(s)
    i.evaluate("TinyApp.device('ab'.repeat(32),'dev')"); i.wait_for_timeout(300); ok('notifications',i.evaluate("JSON.parse(localStorage['golf.ptok']).e")=='dev')
    i.evaluate("Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); ok('says goodbye when the app goes to the background',i.evaluate('__g.Srv.up()')==0); i.evaluate("Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});document.dispatchEvent(new Event('visibilitychange'))"); ok('and comes back',until(lambda:i.evaluate('__g.Srv.up()')==1))
    j=ph('iphone2',I); j.evaluate("TinyApp.open('golf')"); j.wait_for_timeout(1200); ok('tables from the app aren’t shown to strangers',until(lambda:True) and not n.evaluate("document.querySelector('#cards').innerText.includes("+json.dumps(j.evaluate('__g.me?__g.me.name:JSON.parse(localStorage["golf.me"]).name'))+")")); j.evaluate("document.querySelector('#lobby [data-a=leave]').click()"); j.wait_for_timeout(500)
    j.evaluate("TinyApp.open('flap')"); f=j.frame_locator('#tram iframe'); f.locator('.code').wait_for(timeout=9000); ok('party games open',not M(j,'home')[-1]['at']); f.locator('[data-r=start]').click(); ok('a result for Game Center',until(lambda:M(j,'result'),12)); print('   ',M(j,'result')); f.locator('[data-r=quit]').first.wait_for(timeout=9000); f.locator('[data-r=quit]').first.click(); j.wait_for_timeout(500); ok('and back',M(j,'home')[-1]['at'])
    j.evaluate('TinyApp.people()'); j.wait_for_timeout(200); ok('sheets hide the start screen',not M(j,'home')[-1]['at'] and j.is_visible('#sh-people')); j.click('#ov [data-a=close]'); j.wait_for_timeout(300); ok('and bring it back',M(j,'home')[-1]['at'])
    print('errors',E); b.close()
print('ALL OK' if not bad and not E else 'FAILED'); sys.exit(1 if bad or E else 0)
