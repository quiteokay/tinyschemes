import sys; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
B="v=>{const c=__g.T.code.split('.')[0];__g.Net.pub('live/'+c,{k:__g.T.seats[__g.seat()].k,v:v})}"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'m'); a=phone(b,E,'a'); m.goto(U('mom/')); a.goto(U('anthony/')); a.wait_for_timeout(500); a.click('.tile[data-g=shanghai]'); m.wait_for_timeout(1500); m.click('#cards [data-a=join]'); a.wait_for_timeout(2500); ok('same version: no warning','update' not in a.inner_text('#seats')+a.inner_text('#toast'))
    m.evaluate(B,None); a.wait_for_timeout(700); ok('old phone shows in the lobby','Needs an update' in a.inner_text('#seats')); ok('Anthony is told: '+a.inner_text('#toast'),a.inner_text('#toast')=='Mom’s app needs an update')
    a.evaluate(B,'0.99'); m.wait_for_timeout(700); ok('the older phone is told: '+m.inner_text('#toast'),m.inner_text('#toast').startswith('Your app needs')); a.click('#go'); a.wait_for_timeout(1200)
    a.locator('.so').first.click(); a.wait_for_timeout(200); ok('tap a player for the scorecard',a.is_visible('#sh-card')); a.click('#ov [data-a=close]'); a.click('#table [data-a=set]:visible'); ok('round in settings',a.inner_text('.now b')=='Round 1 of 7'); a.click('.now [data-a=pause]'); m.wait_for_timeout(800); ok('pause from settings',m.is_visible('#sh-pause') and a.is_visible('#sh-pause')); print(E); b.close()
finally: br.kill()
