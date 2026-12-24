import sys; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w,x='':f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{x}{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
SRC="s=>[...document.querySelectorAll(s+' img.av')].map(i=>i.src.match(/av-(\\w+)/)[1]+(i.naturalWidth?'':'!')).join()"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    m=phone(b,E,'mom'); m.goto(U('mom/')); m.click('.tile[data-g=golf]'); m.wait_for_timeout(700); ok('mom not asked, seats '+m.evaluate(SRC,'#seats'),m.evaluate(SRC,'#seats')=='mom,gma'); ok('full names','Grandma Nancy' in m.inner_text('#seats'))
    g=phone(b,E,'g'); g.goto(U('')); g.wait_for_timeout(900); ok('guest asked first',g.is_visible('.pets') and g.locator('.pets button').count()==8); g.fill('#gname','Sue'); g.click('[data-k=moose]'); g.wait_for_timeout(200); g.screenshot(path='t/e1.png'); ok('typed name kept',g.input_value('#gname')=='Sue'); g.click('[data-a=namego]'); g.wait_for_timeout(300); g.screenshot(path='t/e2.png')
    g.click('[data-a=codeb]'); g.fill('#cin',m.inner_text('#code')); g.click('[data-a=cgo]'); g.wait_for_timeout(2500); ok('mom sees the moose '+m.evaluate(SRC,'#seats'),m.evaluate(SRC,'#seats').endswith('moose'))
    g.click('#lobby [data-a=set]'); g.click('[data-a=name]'); g.click('[data-k=owl]'); g.click('[data-a=namego]'); m.wait_for_timeout(1500); ok('changes to an owl for everyone',m.evaluate(SRC,'#seats').endswith('owl')); m.screenshot(path='t/e3.png')
    h=phone(b,E,'h'); h.goto(U('heidi/')); h.wait_for_timeout(1500); ok('others see it on the home screen '+h.evaluate(SRC,'#cards'),'mom' in h.evaluate(SRC,'#cards'))
    m.click('#go'); m.wait_for_timeout(1200); m.screenshot(path='t/e4.png'); ok('owl at the table',"owl" in m.evaluate(SRC,'#table')); g.reload(); g.wait_for_timeout(1200); ok('not asked again, still an owl',not g.locator('.pets').count() and 'owl' in g.evaluate(SRC,'#home'))
    # carried over to the Home Screen, and an old guest
    k=g.evaluate("JSON.parse(localStorage['golf.me']).k"); c=phone(b,E,'c',sa=True); c.goto(U('',f'p={k}.Sue&a=owl&')); c.wait_for_timeout(700); ok('Home Screen copy keeps the owl',not c.locator('.pets').count() and 'owl' in c.evaluate(SRC,'#home'))
    o=phone(b,E,'o'); o.goto(U('heidi/')); o.evaluate("localStorage.setItem('golf.me',JSON.stringify({k:'g-penguin-abc123',name:'Tater'}))"); o.goto(U('')); o.wait_for_timeout(700); ok('old penguin starts as a moose',o.locator('.pets .on[data-k=moose]').count()==1); o.click('.sheet [data-a=close]'); ok('closing is fine',o.is_visible('#home'))
    # court cards and card designs
    o.click('.hero [data-a=set]'); o.click('[data-a=backs]'); o.wait_for_timeout(500); o.screenshot(path='t/e5.png'); o.click('[data-a=close]'); o.click('.tile[data-g=shanghai]'); o.click('[data-a=solo]'); o.click('#go'); o.wait_for_timeout(1000)
    o.evaluate("()=>{const S=__g.G.clone(__g.T);S.n+=9;const all=[].concat(S.deck,S.disc,...S.hands),w=[10,23,36,49,11,24,37,50,12,25,38,51];const rest=all.filter(x=>!w.includes(x));S.disc=[rest.pop()];S.hands=[w].concat(S.hands.slice(1).map(()=>rest.splice(0,9)));S.deck=rest;S.turn=0;S.need='play';S.want=0;__g.set(S,true)}"); o.wait_for_timeout(900); o.screenshot(path='t/e6.png')
    n=phone(b,E,'n',320,568); n.goto(U('')); n.wait_for_timeout(700); n.screenshot(path='t/e7.png')
    print(E); b.close()
  
finally: br.kill()
