import sys; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w,x='':f'http://127.0.0.1:{port}/family/{w}?{x}{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
home=lambda p:(p.click('[data-a=pause]'),p.click('#sh-pause [data-a=home]'),p.wait_for_timeout(200))
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    m=phone(b,E,'mom'); a=phone(b,E,'ant'); dl=[]; m.on('dialog',lambda d:(dl.append(d.message),d.accept()))
    # old save carried over
    m.goto(U('mom/')); m.wait_for_timeout(500); m.click('.tile[data-g=golf]'); m.click('#go'); m.wait_for_timeout(300)
    m.evaluate("()=>{let S=JSON.stringify(__g.T);for(const k of Object.keys(localStorage))if(k.startsWith('golf.g.'))localStorage.removeItem(k);__g.set(Object.assign(__g.G.clone(__g.T),{tut:1}));localStorage.setItem('golf.table',S)}"); m.reload(); m.wait_for_timeout(600)
    ok('v0.04 save carried over',m.locator('[data-a=resume]').count()==1)
    m.click('#cards [data-a=resume]'); m.wait_for_timeout(300); ok('it opens',m.is_visible('#mine')); home(m)
    a.goto(U('anthony/')); a.wait_for_timeout(600); a.click('.tile[data-g=golf]'); m.wait_for_timeout(1500); m.screenshot(path='t/a1.png')
    m.click('#cards [data-a=join]'); m.wait_for_timeout(2500); m.click('[data-a=leave]'); m.wait_for_timeout(500)
    ok('solo save survives joining',m.locator('[data-a=resume]').count()==1)
    ok('still one invitation, mom removed',a.locator('.seat').count()==2)
    a.click('[data-a=leave]'); m.wait_for_timeout(1500); ok('closed table disappears',m.locator('#cards [data-a=join]').count()==0)
    # many saves
    for _ in range(4): m.click('.tile[data-g=golf]'); m.click('#go'); m.wait_for_timeout(300); home(m)
    ok('3 shown, 2 behind a button',m.locator('[data-a=resume]').count()==3 and '2 more' in m.inner_text('#cards')); m.click('[data-a=more]'); ok('5 shown',m.locator('[data-a=resume]').count()==5)
    for _ in range(5): m.locator('#cards [data-a=drop]').first.click(); m.wait_for_timeout(80)
    ok('removed all, asked each time',m.locator('[data-a=resume]').count()==0 and len(dl)==5)
    # practice
    a.wait_for_timeout(500); m.click('.tile[data-g=shanghai]'); a.wait_for_timeout(1200); ok('family table visible',a.locator('#cards [data-a=join]').count()==1); m.screenshot(path='t/a2.png')
    m.click('[data-a=solo]'); a.wait_for_timeout(1200); ok('practice hides it',a.locator('#cards [data-a=join]').count()==0 and not m.is_visible('#code')); m.screenshot(path='t/a3.png')
    m.click('[data-a=leave]'); m.click('.tile[data-g=golf]'); a.wait_for_timeout(1500); ok('practice remembered, private',a.locator('#cards [data-a=join]').count()==0)
    m.click('[data-a=fam]'); a.wait_for_timeout(1200); ok('back to family shows it',a.locator('#cards [data-a=join]').count()==1)
    # invite
    m.evaluate("()=>{window.__s=[];navigator.share=o=>{__s.push(o);return Promise.resolve()}}"); m.click('[data-a=invite]'); t=m.evaluate('__s[0].text'); print(t); code=m.inner_text('#code')
    h=phone(b,E,'heidi'); h.goto(U('',f'join={code}&')); h.wait_for_timeout(700); h.screenshot(path='t/a4.png'); h.click('.who [data-k=heidi]'); h.wait_for_timeout(4000); ok('invite: Heidi seated '+h.url,'Heidi' in m.inner_text('#seats') and 'join=' not in h.url)
    g=phone(b,E,'guest'); g.goto(U('',f'join={code.lower()}&')); g.wait_for_timeout(700); g.click('[data-a=whog]'); g.wait_for_timeout(3000); ok('invite: guest seated',m.locator('.seat').count()==4 and g.is_visible('#lobby'))
    l=phone(b,E,'lena'); l.goto(U('lena/','join=ZZZZ&')); l.wait_for_timeout(13500); ok('bad code: back home',l.is_visible('#home'))
    # gift then join
    m2=phone(b,E,'m2'); m2.goto(U('mom/')); m2.evaluate("localStorage.removeItem('golf.gift')"); m2.goto(U('mom/',f'join={code}&')); m2.wait_for_timeout(500); ok('gift first',m2.is_visible('#gift')); m2.click('[data-a=unwrap]'); m2.click('[data-a=ungift]'); m2.wait_for_timeout(2500); ok('then the table',m2.is_visible('#lobby')); m2.context.close()
    # results screen when someone vanishes
    for x in (h,): x.click('[data-a=leave]')
    m.wait_for_timeout(800); m.click('#go'); m.wait_for_timeout(1000)
    m.evaluate("()=>{let S=__g.G.clone(__g.T);const n=S.seats.length;S.phase='play';S.up=S.up.map(()=>255);S.up[0]=127;S.out=1;S.turn=0;S.need='card';S.held={c:3,from:'deck'};S.n+=50;__g.set(S,true)}"); m.wait_for_timeout(300); m.screenshot(path='t/a5.png'); ok('throw away button','Throw it away' in m.inner_text('#msg'))
    m.click('#msg [data-a=disc]'); m.wait_for_timeout(600); m.click('#mine [data-p="7"]'); m.wait_for_timeout(3500)
    ok('results open',m.is_visible('#sh-hole')); g.context.close(); m.click('[data-a=ready]'); m.wait_for_timeout(22000); ok('can go on without them',m.locator('[data-a=coverall]').count()==1); m.screenshot(path='t/a6.png'); m.click('[data-a=coverall]'); m.wait_for_timeout(800); ok('next hole starts',m.evaluate('__g.T.hole')==2)
    # offline
    br.kill(); m.wait_for_timeout(8500); ok('table says no connection','No connection' in m.inner_text('#bar')); m.screenshot(path='t/a7.png'); home(m); m.wait_for_timeout(500); ok('home says so',m.is_visible('#net')); m.screenshot(path='t/a8.png')
    br=broker(); m.wait_for_timeout(32000); ok('notice clears',not m.is_visible('#net'))
    # tutorial
    m.evaluate("localStorage.removeItem('golf.tutDone')"); m.click('.tile[data-g=golf]'); m.click('#learn [data-a=tut]'); m.wait_for_timeout(300); m.click('[data-a=tutskip]'); m.click('.tile[data-g=golf]'); ok('skipped lesson still offered',m.locator('#learn [data-a=tut]').count()==1)
    m.evaluate("localStorage.setItem('golf.ledger',JSON.stringify({'A#1':{t:1,g:'golf',p:[['mom','Mom',10,0],['gma','Grandma',50,1],['gma','Grandma 2',60,1]]}}))"); m.reload(); m.wait_for_timeout(400); m.click('.ph [data-a=wins]'); m.click('[data-a=wc]'); r=m.inner_text('.sheet table').split('\n')[-1]; ok('two Grandmas = one game '+r.strip(),r.strip().startswith('0\t1\t50'))
    # sizes with full tables
    for w,hh,n in ((390,760,6),(390,844,5),(375,553,6),(320,480,6),(844,390,6)):
        q=phone(b,E,'q',w,hh); q.goto(U('anthony/')); q.click('.tile[data-g=golf]')
        while q.locator('.seat').count()<n: q.click('#addh')
        q.click('#go'); q.wait_for_timeout(700); q.screenshot(path=f't/b{w}x{hh}.png'); r=q.evaluate("()=>{const B=e=>document.querySelector(e).getBoundingClientRect();return {mini:B('.mc').width,card:B('#mine .card').width,bottom:B('#mine').bottom<=innerHeight+1,over:B('#mid .card').top>=B('#opps').bottom-1||document.body.classList.contains('wide')}}"); ok(f'{w}x{hh} {n} players {r}',r['bottom'] and r['over'])
    print(E); b.close()
finally: br.kill()
