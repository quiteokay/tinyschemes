import sys; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker()
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    m=phone(b,E,'mom',ready=False); m.goto(f'http://127.0.0.1:{port}/hartfordcitygames/mom/?{RELAY}'); m.wait_for_timeout(900); S=lambda n:m.screenshot(path=f't/s{n}.png')
    S(1); m.click('[data-a=unwrap]'); m.wait_for_timeout(900); S(2); m.click('[data-a=ungift]'); m.wait_for_timeout(500); S(3); m.click('[data-a=close]'); m.wait_for_timeout(400); S(4)
    # tutorial
    m.click('#cards [data-a=tut]'); m.wait_for_timeout(500); S(5); k=0
    while m.is_visible('#coach') and k<60:
        k+=1; t=m.inner_text('#coach .f span'); 
        if m.locator('#coach .go').count(): 
            if t.startswith('14'): S(8)
            m.click('#coach .go'); m.wait_for_timeout(250); continue
        g=m.locator('#table .glow')
        if g.count():
            if t.startswith('4 ') : S(6)
            if t.startswith('11'): S(7)
            g.first.click(); m.wait_for_timeout(700)
        else: m.wait_for_timeout(500)
    print('tutorial iterations',k,'view',m.evaluate('__g.view')); m.wait_for_timeout(500); S(9)
    m.click('#go'); m.wait_for_timeout(600); 
    m.evaluate("()=>{const g=__g;const f=[0,1];}"); m.locator('#mine .card').nth(0).click(); m.wait_for_timeout(300); m.locator('#mine .card').nth(5).click(); m.wait_for_timeout(700); S(10)
    # play a whole game quickly using the AI for mom
    m.evaluate("""()=>{window.__i=setInterval(()=>{const g=__g,T=g.T,G=g.G;if(!T)return;if(T.phase==='play'&&T.turn===g.seat())g.act(G.think(T,T.turn));else if(T.phase==='tee')g.act({t:'flip',p:Math.floor(Math.random()*8)});else if(T.phase==='holeend'&&T.hole>1)g.act({t:'ready'});},60)}""")
    m.wait_for_function("__g.T.phase==='holeend'",timeout=120000); m.wait_for_timeout(2600); S(11); m.click('[data-a=ready]')
    # speed: let the computer move instantly
    m.evaluate("""()=>{window.__j=setInterval(()=>{const g=__g,T=g.T,G=g.G;if(T&&T.phase==='play'&&G.isAI(T,T.turn))g.set(G.act(T,T.turn,G.think(T,T.turn)))},50)}""")
    m.wait_for_function("__g.T.phase==='done'",timeout=200000); m.wait_for_timeout(2700); S(12); m.evaluate('clearInterval(__i);clearInterval(__j)')
    m.click('[data-a=home]'); m.wait_for_timeout(300); S(13); m.click('.ph [data-a=wins]'); m.click('[data-a=wc]'); m.wait_for_timeout(300); S(14); m.click('[data-a=close]')
    m.click('.hero [data-a=set]'); m.wait_for_timeout(300); S(15); m.click('[data-a=backs]'); m.wait_for_timeout(400); S(16); m.click('[data-a=close]'); m.click('.hero [data-a=set]'); m.click('[data-a=rules]'); m.wait_for_timeout(300); S(17); m.evaluate("document.querySelector('.sheet').scrollTop=9999"); S(18)
    print('errors',E); b.close()
finally: br.kill()
