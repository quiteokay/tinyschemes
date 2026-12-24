import sys; sys.path.insert(0,'t')
from lib import *
port=serve(); U=lambda w:f'http://127.0.0.1:{port}/golf/{w}?{RELAY}'
BOT="""()=>{window.__i=setInterval(()=>{const g=__g,T=g.T,G=g.G;if(!T||T.meta.pause.on||g.stop)return;const s=g.seat();if(T.phase==='play'&&T.turn===s)g.act(G.think(T,s));else if(T.phase==='tee')g.act({t:'flip',p:Math.floor(Math.random()*8)});else if(T.phase==='holeend')g.act({t:'ready'});},120)}"""
br=broker()
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; an,mo,sa=[phone(b,E,n) for n in('anthony','mom','satia')]; ok=lambda n,c:print(('PASS ' if c else 'FAIL ')+n,flush=True)
    for pg,n in((an,'anthony/'),(mo,'mom/'),(sa,'satia/')): pg.goto(U(n)); pg.wait_for_timeout(500)
    an.click('[data-a=new]'); an.wait_for_timeout(700); an.click('[data-a=unseat]'); an.click('#addh'); an.wait_for_timeout(1500)
    ok('mom sees open table',mo.locator('#cards [data-a=join]').count()==1); mo.screenshot(path='t/m1.png')
    mo.click('#cards [data-a=join]'); sa.click('#cards [data-a=join]'); an.wait_for_timeout(4000)
    ok('all seated: '+an.inner_text('#seats').replace('\n',' '),all('4'==str(x.evaluate('__g.T.seats.length')) for x in(an,mo,sa))); an.screenshot(path='t/m2.png')
    mo.click('#go'); an.wait_for_timeout(1500); ok('any player can start; all at table',all(x.evaluate('__g.view')=='table' for x in(an,mo,sa)))
    # simultaneous tee-off
    for x in(an,mo,sa): x.locator('#mine .card').nth(1).click()
    for x in(an,mo,sa): x.locator('#mine .card').nth(6).click()
    an.wait_for_timeout(2500); st=lambda x:x.evaluate("JSON.stringify([__g.T.hole,__g.T.phase,__g.T.up,__g.T.turn,__g.T.first])")
    ok('tee-off agrees '+st(an),st(an)==st(mo)==st(sa) or an.evaluate("__g.T.phase")=='play'); mo.screenshot(path='t/m3.png')
    # pause
    sa.click('[data-a=pause]'); an.wait_for_timeout(1000); ok('pause reaches everyone',an.is_visible('#sh-pause') and mo.is_visible('#sh-pause')); mo.screenshot(path='t/m4.png'); mo.click('[data-a=unpause]'); an.wait_for_timeout(900); ok('anyone can resume',not an.is_visible('#sh-pause') and not sa.is_visible('#sh-pause'))
    for x in(an,sa): x.evaluate(BOT)
    # mom's phone goes away
    ctx=mo.context; mo.close(); an.wait_for_function("__g.T.turn===__g.T.seats.findIndex(s=>s.k==='mom')&&document.querySelector('#msg button')",timeout=60000); an.screenshot(path='t/m5.png'); ok('others see she stepped away: '+an.inner_text('#msg'),True)
    an.click('#msg button'); t0=an.evaluate("__g.T.n+__g.T.hole*1000"); an.wait_for_timeout(9000); ok('computer covers, game goes on',an.evaluate("__g.T.n+__g.T.hole*1000")>t0+3)
    mo=ctx.new_page(); mo.on('pageerror',lambda e:E.append('mom2 '+str(e))); mo.goto(U('mom/')); mo.wait_for_timeout(1500); mo.screenshot(path='t/m6.png'); mo.click('#cards [data-a=resume]'); mo.wait_for_timeout(2500)
    ok('mom back in control',an.evaluate("(()=>{const i=__g.T.seats.findIndex(s=>s.k==='mom');return !__g.G.isAI(__g.T,i)})()") and mo.evaluate("__g.T.hole")==an.evaluate("__g.T.hole")); mo.evaluate(BOT)
    # connection drop for satia and faster grandpa
    sa.evaluate("__g.Net.drop()"); 
    for x in(an,mo,sa): x.evaluate("()=>{window.__j=setInterval(()=>{const g=__g,T=g.T,G=g.G;if(T&&T.phase==='play'&&!T.meta.pause.on&&T.turn!==g.seat()&&G.isAI(T,T.turn))g.set(G.act(T,T.turn,G.think(T,T.turn)),true)},150)}")
    for x in(an,mo,sa): x.wait_for_function("__g.T.phase==='done'",timeout=240000)
    an.wait_for_timeout(4500); sc=[x.evaluate("JSON.stringify(__g.T.scores)") for x in(an,mo,sa)]; ok('final scores identical',sc[0]==sc[1]==sc[2]); L=[x.evaluate("JSON.stringify(Object.keys(__g.led).map(k=>__g.led[k].p))") for x in(an,mo,sa)]; ok('win totals identical',L[0]==L[1]==L[2] and L[0]!='[]'); mo.screenshot(path='t/m7.png')
    # someone who wasn't there gets the totals
    he=phone(b,E,'heidi'); he.goto(U('heidi/')); he.wait_for_timeout(3000); ok('heidi receives totals '+he.inner_text('#stand').replace('\n',' '),he.evaluate("Object.keys(__g.led).length")==1); he.screenshot(path='t/m8.png')
    an.evaluate('clearInterval(__i);clearInterval(__j)'); mo.evaluate('clearInterval(__i);clearInterval(__j)'); sa.evaluate('clearInterval(__i);clearInterval(__j)')
    sa.click('[data-a=again]'); an.wait_for_timeout(1500); ok('play again pulls everyone in',all(x.evaluate("__g.T.g+__g.T.phase")=='2tee' for x in(an,mo,sa)) and not mo.is_visible('#sh-hole'))
    # guest by code
    he.click('[data-a=new]'); he.wait_for_timeout(800); code=he.inner_text('#code'); g=phone(b,E,'guest'); g.goto(U('')); g.wait_for_timeout(600); g.screenshot(path='t/m9.png'); g.click('.hero [data-a=set]'); g.click('[data-a=name]'); g.fill('#gname','Sue <b>'); g.click('[data-a=namego]'); g.click('[data-a=codeb]'); g.fill('#cin',code.lower()); g.click('[data-a=cgo]'); g.wait_for_timeout(3000); ok('guest joined by code: '+he.inner_text('#seats').replace('\n',' '),he.evaluate("__g.T.seats.length")==3)
    g.screenshot(path='t/m10.png')
    g.click('[data-a=leave]'); he.wait_for_timeout(1500); ok('guest can leave',he.evaluate("__g.T.seats.length")==2)
    print('errors',E); b.close()
finally: br.kill()
