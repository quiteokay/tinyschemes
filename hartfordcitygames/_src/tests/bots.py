import sys; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'m'); m.goto(U('mom/')); m.evaluate("localStorage.setItem('golf.mates','[\"gma\",\"gma\",\"gpa\"]')"); m.reload(); m.click('.tile[data-g=golf]'); m.wait_for_timeout(500)
    S=lambda:m.evaluate("__g.T.seats.map(s=>s.k+':'+s.ai).join()"); ok('old double Grandma becomes one '+S(),S()=='mom:null,gma:easy,gpa:hard'); ok('their buttons are gone',not m.is_visible('#adde') and not m.is_visible('#addh'))
    m.click('#adda'); m.click('[data-a=petlv][data-k=hard]'); m.wait_for_timeout(200); m.click('.pets [data-k=moose]'); m.wait_for_timeout(300); m.click('#adda'); m.wait_for_timeout(200); ok('moose taken',m.is_disabled('.pets [data-k=moose]')); m.click('[data-a=petlv][data-k=easy]'); m.wait_for_timeout(300); m.screenshot(path='t/f1.png'); m.click('.pets [data-k=owl]'); m.wait_for_timeout(300); ok(S(),S().endswith('moose:hard,owl:easy')); m.screenshot(path='t/f2.png')
    m.locator('#lobby [data-a=unseat]').first.click(); m.wait_for_timeout(200); ok('Grandma can come back',m.is_visible('#adde')); m.screenshot(path='t/f3.png')
    m.click('#go'); m.wait_for_timeout(500); print(m.evaluate("()=>{const g=__g;let S=g.T;for(let n=0;n<9000&&S.phase!=='done';n++){let i=S.phase==='tee'?S.up.findIndex(u=>g.G.bits(u)<2):S.turn;if(S.phase==='holeend'){S=g.G.act(S,0,{t:'ready'});continue}if(S.phase==='tee'){S=g.G.act(S,0,{t:'flip',p:0})||g.G.act(S,0,{t:'flip',p:1});continue}const c=g.G.clone(S);c.seats[0].ai='easy';S=g.G.act(S,i,g.G.think(c,i))||S}g.set(S,true);return [S.phase,S.hole,S.n,g.T.phase]}")); m.wait_for_timeout(2500); ok('full game '+m.evaluate("__g.T.phase"),m.evaluate("__g.T.phase")=='done'); m.screenshot(path='t/f4.png')
    m.reload(); m.wait_for_timeout(500); m.click('.tile[data-g=golf]'); m.wait_for_timeout(300); ok('same opponents next time '+S(),S()=='mom:null,gpa:hard,moose:hard,owl:easy'); m.click('[data-a=leave]'); m.click('.ph [data-a=wins]'); m.click('[data-a=wc]'); m.wait_for_timeout(200); ok('wins list animals','Moose' in m.inner_text('.sheet')); print(E); b.close()
finally: br.kill()
