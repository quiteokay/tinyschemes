import sys; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
ok=lambda n,c:print(('PASS ' if c else 'FAIL ')+n,flush=True)
FAST="()=>{window.__j=setInterval(()=>{const g=__g,T=g.T,G=g.G;if(!T||T.phase!=='play'||T.meta.pause.on)return;const s=g.seat();if(T.want===1&&T.turn!==s&&!G.isAI(T,T.turn))return;if(T.turn!==s&&G.isAI(T,T.turn)){if(T.want===1&&Shanghai.waiting(T).length)return;const S=G.act(T,T.turn,G.think(T,T.turn));if(S)g.set(S,true)}},60)}"
BOT="()=>{window.__i=setInterval(()=>{const g=__g,T=g.T,G=g.G;if(!T||T.meta.pause.on)return;const s=g.seat();if(T.phase==='holeend')return g.act({t:'ready'});if(T.phase!=='play')return;if(Shanghai.canMay(T,s)&&T.may[s]===undefined)return g.act({t:Math.random()<.1?'may':'pass'});if(T.turn===s){if(T.want===1&&Shanghai.waiting(T).length)return;g.act(G.think(T,s))}},70)}"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    m=phone(b,E,'mom'); m.goto(U('mom/')); m.wait_for_timeout(700); m.screenshot(path='t/h1.png'); m.click('.tile[data-g=shanghai]'); m.wait_for_timeout(500); 
    m.evaluate("()=>{localStorage.removeItem('golf.tutDone.sh')}"); m.click('[data-a=leave]'); m.click('.tile[data-g=shanghai]'); m.wait_for_timeout(400); m.screenshot(path='t/h2.png'); m.click('#learn [data-a=tut]'); m.wait_for_timeout(400)
    n=0; shots={'3 ':'h3','6 ':'h4','9 ':'h5','10':'h6'}
    while m.is_visible('#coach') and n<90:
        n+=1; t=m.inner_text('#coach .f span'); step=int(t.split()[0])
        if t[:2] in shots: m.screenshot(path=f't/{shots.pop(t[:2])}.png')
        if m.locator('#coach .go').count(): m.click('#coach .go'); m.wait_for_timeout(200); continue
        if step==6 and m.locator('[data-a=mayi]').count(): m.click('[data-a=mayi]')
        elif step==9 and m.locator('[data-a=laydown]').count(): m.click('[data-a=laydown]'); m.wait_for_timeout(300); m.screenshot(path='t/h7.png'); m.click('[data-a=downok]')
        elif step in(4,10,11): 
            g=m.locator('#table .glow'); 
            if g.count(): m.locator('#mine .glow').first.click(); m.wait_for_timeout(200); m.locator('#mid .glow').first.click()
        elif step==12: m.locator('#mine .pc').first.click(); m.wait_for_timeout(150); m.click('[data-a=disc]')
        elif m.locator('#table .glow').count(): m.locator('#table .glow').first.click()
        m.wait_for_timeout(500)
    ok(f'tutorial done in {n} loops, now in {m.evaluate("__g.view")} for {m.inner_text("#lname")}',n<90 and m.evaluate("__g.view")=='lobby')
    m.click('#go'); m.wait_for_timeout(800); m.screenshot(path='t/h8.png'); 
    # manual flow: pick 1 card then discard
    m.wait_for_function("__g.T.turn===0||Shanghai.canMay(__g.T,0)",timeout=20000); ok('msg: '+m.inner_text('#msg').replace('\n',' | '),True)
    m.evaluate(BOT); m.evaluate(FAST); m.wait_for_function("__g.T.phase==='holeend'",timeout=60000); m.evaluate('clearInterval(__i)'); m.wait_for_timeout(2300); m.screenshot(path='t/h9.png'); m.evaluate(BOT)
    try: m.wait_for_function("__g.T.hole>=5&&__g.T.melds.length>3",timeout=120000)
    except Exception: print("STUCK",m.evaluate("JSON.stringify([__g.T.phase,__g.T.hole,__g.T.n,__g.T.turn,__g.T.need,__g.T.want,__g.T.melds.length,__g.T.may,__g.T.meta,__g.T.ready,__g.T.buys,__g.T.hands.map(h=>h.length),__g.T.seats.map(s=>s.ai),__g.T.last,__g.T.fresh])"),m.inner_text("#msg"),'|',m.evaluate("document.querySelector('#ov').innerText"),m.evaluate("[Shanghai.waiting(__g.T),__g.seat()]")); m.screenshot(path='t/stuck.png'); raise SystemExit
    m.evaluate('clearInterval(__i);clearInterval(__j)'); m.wait_for_timeout(700); m.screenshot(path='t/h10.png'); m.evaluate(BOT); m.evaluate(FAST)
    m.wait_for_function("__g.T.phase==='done'",timeout=200000); m.wait_for_timeout(2500); m.screenshot(path='t/h11.png'); m.evaluate('clearInterval(__i);clearInterval(__j)'); m.click('#sh-hole [data-a=wins]'); m.wait_for_timeout(200); m.click('[data-a=wc]'); ok('Shanghai win recorded: '+m.inner_text('.sheet table').replace('\n',' ').replace('\t',' '),m.locator('.sheet .tabs .on').first.inner_text()=='Shanghai'); m.click('[data-a=wg]'); ok('golf totals separate','No games' in m.inner_text('.sheet')); m.context.close()
    # three phones
    an,mo,sa=[phone(b,E,x) for x in('anthony','mom','satia')]
    for pg,w in((an,'anthony/'),(mo,'mom/'),(sa,'satia/')): pg.goto(U(w)); pg.wait_for_timeout(500)
    an.click('.tile[data-g=shanghai]'); mo.wait_for_timeout(1500); ok('invite: '+mo.inner_text('#cards').replace('\n',' '),'Shanghai' in mo.inner_text('#cards')); mo.click('#cards [data-a=join]'); sa.click('#cards [data-a=join]'); an.wait_for_timeout(3500)
    an.click('#lobby [data-a=set]'); an.click('[data-a=wait][data-s="15"]'); an.wait_for_timeout(900); mo.click('#lobby [data-a=set]'); ok('only the host can change it',mo.locator('[data-a=wait]').count()==0 and '15 seconds' in mo.inner_text('#sh-set')); mo.click('[data-a=close]'); an.click('[data-a=wait][data-s="5"]'); an.click('[data-a=close]'); an.wait_for_timeout(500); ok('all seated and option shared',all(x.evaluate('__g.T.seats.length+"/"+__g.T.meta.wait.s')=='5/5' for x in(an,mo,sa))); sa.click('#go'); an.wait_for_timeout(1500); ok('dealt',all(x.evaluate("__g.T.phase")=='play' for x in(an,mo,sa)))
    for x in(an,mo,sa): x.evaluate(BOT)
    an.evaluate(FAST); mo.wait_for_timeout(6000); mo.click('#table [data-a=set]:visible'); mo.click('#sh-set [data-a=pause]'); an.wait_for_timeout(900); ok('pause',an.is_visible('#sh-pause') and sa.is_visible('#sh-pause')); an.click('[data-a=unpause]'); an.wait_for_timeout(800)
    ctx=mo.context; mo.close(); an.wait_for_timeout(1000); ok('others notice Mom left',an.wait_for_function("document.querySelector('#msg [data-a=cover]')||document.querySelector('#sh-hole [data-a=coverall]')",timeout=120000) is not None)
    an.evaluate("()=>{const b=document.querySelector('#msg [data-a=cover]')||document.querySelector('[data-a=coverall]');b.click()}"); an.wait_for_timeout(6000); mo=ctx.new_page(); mo.goto(U('mom/')); mo.wait_for_timeout(1200); mo.click('#cards [data-a=resume]'); mo.wait_for_timeout(2500); ok('Mom is back',an.evaluate("(()=>{const i=__g.T.seats.findIndex(s=>s.k==='mom');return !__g.G.isAI(__g.T,i)})()")); mo.evaluate(BOT)
    for x in(an,mo,sa): x.wait_for_function("__g.T.phase==='done'",timeout=280000)
    an.wait_for_timeout(3500); sc=[x.evaluate("JSON.stringify(__g.T.scores)") for x in(an,mo,sa)]; ok('final scores identical',sc[0]==sc[1]==sc[2]); ok('totals shared',len({x.evaluate("Object.keys(__g.led).length") for x in(an,sa)})==1); print('errors',E); b.close()
finally: br.kill()
