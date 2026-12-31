# relays and our own server together. Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1. OLD = a folder with the previous published version
import sys,os,signal,json,functools,http.server,threading; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); bad=0; SRV='srv=http://127.0.0.1:8799'
s2=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=os.environ.get('OLD','/tmp/old'))); threading.Thread(target=s2.serve_forever,daemon=True).start()
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
U=lambda w,q=RELAY+'&'+SRV:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{q}'
BOT="()=>{window.__i=setInterval(()=>{const T=__g.T,i=__g.seat();if(!T||T.phase!=='play'&&T.phase!=='holeend')return;if(T.phase==='holeend'){return __g.act({t:'ready'})}if(Shanghai.canMay(T,i)&&T.may[i]===undefined)return __g.act({t:Math.random()<.1?'may':'pass',at:Date.now()});if(T.turn!==i)return;if(T.want===1&&Shanghai.waiting(T).length)return;const a=Shanghai.think(T,i);if(a)__g.act(a)},250)}"
SAVE="JSON.stringify((()=>{const k=Object.keys(localStorage).find(k=>k.startsWith('golf.g.'));const S=k&&JSON.parse(localStorage[k]).S;return S&&[S.hole,S.n,S.hands]})())"
f=lambda q:q.evaluate("JSON.stringify([__g.T.hole,__g.T.n,__g.T.hands])")
def until(fn,n=60):
    for _ in range(n*4):
        if fn(): return True
        time.sleep(.05); P[0].wait_for_timeout(200)
    return False
P=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(k,u,sa=True):
        m=phone(b,E,k,402,752,sa=sa); m.context.add_init_script("localStorage.setItem('golf.tutDone.sh','true')"); m.goto(u); P.append(m); return m
    # Mom updates: starts with what is already on her phone
    m=ph('mom',U('mom/',RELAY)); m.wait_for_timeout(800); ok('without the server everything still starts',m.evaluate('__g.Srv.up()')==0 and m.evaluate('__g.Relay.up()')==2)
    m.evaluate("()=>localStorage.setItem('golf.ledger',JSON.stringify({'MOLD.1#0':{t:Date.now(),g:'golf',p:[['mom','Mom',10,0],['anthony','Anthony',20,0]]}}))"); before=m.inner_text('#home'); m.goto(U('mom/')); ok('Mom is a guest without noticing',until(lambda:m.evaluate('__g.Srv.up()')==1) and m.evaluate("!!localStorage['golf.acct.mom']") and not m.is_visible('#ov')); ok('wins still there',m.evaluate("Object.keys(__g.led).includes('MOLD.1#0')")); tok=m.evaluate("localStorage['golf.acct.mom']"); m.reload(); until(lambda:m.evaluate('__g.Srv.up()')==1); ok('same guest next time',m.evaluate("localStorage['golf.acct.mom']")==tok); m.wait_for_timeout(5000)
    n=ph('mom2',U('mom/',SRV)); ok('her wins reach a new phone over the server alone',until(lambda:n.evaluate("Object.keys(__g.led).includes('MOLD.1#0')"),10)); n.close()
    a=ph('anthony',U('anthony/')); g=ph('guest',U('')); g.wait_for_timeout(600)
    if g.is_visible('#gname'): g.fill('#gname','Betty'); g.click('[data-a=namego]')
    o=ph('heidi, old version',f'http://127.0.0.1:{s2.server_port}/hartfordcitygames/heidi/?{RELAY}'); until(lambda:a.evaluate('__g.Net.up()')==3 and g.evaluate('__g.Net.up()')==3); ok('three ways up',a.evaluate('__g.Net.up()')==3)
    # by its code: the family sees everybody's open tables, also those that other tests left on the same local server
    a.click('.tile[data-g=shanghai]'); until(lambda:a.inner_text('#code').strip(),8); c=a.inner_text('#code').strip(); J=f'#cards [data-a=join][data-c={c}]'; ok('Mom sees the table, and Heidi on the old version too',until(lambda:m.locator(J).count()==1 and o.locator(J).count()==1,8)); m.click(J); m.wait_for_timeout(1500); o.click(J); o.wait_for_timeout(1500); g.click('[data-a=codeb]'); g.fill('#cin',c); g.click('[data-a=cgo]'); ok('all four sit',until(lambda:a.evaluate("__g.T.seats.filter(s=>!s.ai).length")==4,8)); a.click('#go'); a.wait_for_timeout(1500); ok('the old version has the same cards',o.evaluate(SAVE)==f(a)==f(m)==f(g))
    o.close() # she puts her phone away, a robot takes over when asked; here the others leave the table for a new one
    for q in (a,m,g): q.goto(U({a:'anthony/',m:'mom/',g:''}[q])); 
    until(lambda:all(q.evaluate('__g.Net.up()')==3 for q in (a,m,g)),10); a.click('.tile[data-g=shanghai]'); a.wait_for_timeout(1200); c=a.inner_text('#code')
    for q in (m,g): q.click('[data-a=codeb]'); q.fill('#cin',c); q.click('[data-a=cgo]'); q.wait_for_timeout(1800)
    a.click('#go'); a.wait_for_timeout(800); a.evaluate("()=>{window.__n=0;const s=WebSocket.prototype.send;WebSocket.prototype.send=function(d){__n++;return s.call(this,d)}}"); a.wait_for_timeout(8000); q0=a.evaluate('__n'); ok(f'a quiet table stays quiet ({q0} messages in 8 s over 3 connections)',q0<40)
    for q in (a,m,g): q.evaluate(BOT)
    N=lambda q:q.evaluate("[__g.T.hole,['play','holeend','done'].indexOf(__g.T.phase),__g.T.n]") # n starts again at 0 when a round ends
    n0=N(a); a.wait_for_timeout(9000); ok('play moves on',N(a)>n0)
    br.kill(); br.wait(); ok('relays gone: only the server left',until(lambda:a.evaluate('__g.Relay.up()')==0,8) and a.evaluate('__g.Srv.up()')==1); n0=N(m); a.wait_for_timeout(10000); n1=[N(m),N(g)]; ok(f'the game goes on over the server ({n0} to {n1})',min(n1)>n0); br=broker(); ok('relays back',until(lambda:all(q.evaluate('__g.Relay.up()')==2 for q in (a,m,g)),40))
    for q in (a,m,g): q.context.route_web_socket('**/ws',lambda w:w.close()) ; q.evaluate('__g.Srv.drop()')
    ok('server gone: only the relays left',until(lambda:all(q.evaluate('__g.Srv.up()')==0 for q in (a,m,g)),8)); n0=N(m); a.wait_for_timeout(10000); n1=[N(m),N(g)]; ok(f'the game goes on over the relays ({n0} to {n1})',min(n1)>n0)
    for q in (a,m,g): q.evaluate('clearInterval(__i)')
    a.wait_for_timeout(3000); ok('all three phones agree',f(a)==f(m)==f(g)); 
    x=ph('anthony, unknown to the server',U('anthony/',SRV)); until(lambda:x.evaluate('__g.Srv.up()')==1); x.evaluate("localStorage['golf.acct.anthony']=JSON.stringify({id:'a',token:'b'.repeat(16)+'.'+'c'.repeat(40)})"); x.reload(); ok('a lost guest is made again',until(lambda:x.evaluate('__g.Srv.up()')==1,30))
    print('page errors:',E); print('FAILED' if bad or E else 'ALL GOOD'); b.close()
finally: br.kill()
