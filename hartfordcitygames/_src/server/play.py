# two phones play a real game over the server (wrangler dev on 8799, build.py --dev --server)
import sys,json,urllib.request; sys.path.insert(0,'/home/claude/golf/t')
from lib import *
S='http://127.0.0.1:8799'; port=serve(); ok=lambda n,c:print('ok  ' if c else 'FAIL',n)
op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def api(p,b={},t=''): return json.loads(op.open(urllib.request.Request(S+'/api/'+p,json.dumps(b).encode(),{'authorization':'Bearer '+t})).read())
A,M,X=[api('account',{'name':n}) for n in ('Anthony','Mom','Heidi')]; G=api('group',{'name':'Hartford City','k':'anthony'},A['token'])
for p,k in ((M,'mom'),(X,'heidi')): api('join',{'invite':api('claim',{'g':G['id'],'k':k,'name':k.title()},A['token'])['invite']},p['token'])
O=api('account',{'name':'Kim'}); OG=api('group',{'name':'Others','k':'kim'},O['token'])
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(k,acc,g):
        m=phone(b,E,k,402,752); m.goto(f'http://127.0.0.1:{port}/hartfordcitygames/{k}/'); m.evaluate("a=>{localStorage.setItem('golf.acct',JSON.stringify(a));localStorage.setItem('golf.tutDone.sh','true')}",{'url':S,'token':acc['token'],'g':g}); m.reload(); m.wait_for_timeout(900); return m
    a,m,x,o=ph('anthony',A,G['id']),ph('mom',M,G['id']),ph('heidi',X,G['id']),ph('kim',O,OG['id']); ok('all connected',all(q.evaluate('__g.Net.up()')==1 for q in (a,m,x,o)))
    a.click('.tile[data-g=shanghai]'); m.wait_for_timeout(1200); ok('Mom and Heidi see the table, the other group does not',m.locator('#cards [data-a=join]').count()==1 and x.locator('#cards [data-a=join]').count()==1 and o.locator('#cards [data-a=join]').count()==0)
    m.click('#cards [data-a=join]'); x.wait_for_timeout(1500); x.click('#cards [data-a=join]'); a.wait_for_timeout(2000); ok('three people sit',a.evaluate("__g.T.seats.filter(s=>!s.ai).length")==3); a.click('#go'); a.wait_for_timeout(800)
    BOT="()=>{window.__i=setInterval(()=>{const T=__g.T,i=__g.seat();if(!T||T.phase!=='play'&&T.phase!=='holeend')return;if(T.phase==='holeend'){return __g.act({t:'ready'})}if(Shanghai.canMay(T,i)&&T.may[i]===undefined)return __g.act({t:Math.random()<.1?'may':'pass',at:Date.now()});if(T.turn!==i)return;if(T.want===1&&Shanghai.waiting(T).length)return;const a=Shanghai.think(T,i);if(a)__g.act(a)},250)}"
    for q in (a,m,x): q.evaluate(BOT)
    H=lambda q:q.evaluate("[__g.T.hole,__g.T.g,__g.T.phase]")
    for s in range(150):
        a.wait_for_timeout(1000)
        if s==15: m.context.set_offline(True)
        if s==22: m.context.set_offline(False)
        if H(a)[0]>=2 and s>35: break
    print('after',s,'s',H(a)); 
    for q in (a,m,x): q.evaluate('clearInterval(__i)')
    a.wait_for_timeout(2500); f=lambda q:q.evaluate("JSON.stringify([__g.T.hole,__g.T.n,__g.T.hands,__g.T.disc,__g.T.scores])"); ok('round 2 reached, Mom was offline for 7 s, all three phones agree',H(a)[0]>=2 and f(a)==f(m)==f(x)); print([q.evaluate("[__g.T.hole,__g.T.n,__g.T.phase,__g.Net.up()]") for q in (a,m,x)]); print(sorted(set(E))[:5]); b.close()
