# Settings groups, the optional boxes, card order at the end of a round, and the beta switch
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n,flush=True)
Q="const c=s=>s[0]==='*'?52+(+s[1]||0):'shdc'.indexOf(s[1])*13+'A23456789TJQK'.indexOf(s[0])+(s[2]?54:0);const H=s=>s?s.split(' ').map(c):[];"
# puts given hands on the table and keeps every card in the deck exactly once
PUT="(o)=>{"+Q+"const S=__g.G.clone(__g.T);S.hole=o.hole;S.phase=o.phase||'play';S.turn=0;S.need='play';S.want=0;S.may={};S.hands=o.h.map(H);S.melds=[];S.down=S.hands.map(()=>0);const u=new Set([].concat(...S.hands)),a=[];for(let i=0;i<108;i++)if(!u.has(i))a.push(i);S.disc=[a.pop()];S.deck=a;S.scores=S.seats.map((_,j)=>Array(o.phase?o.hole:o.hole-1).fill(20+j*30));if(o.phase)S.out=o.out;S.n+=60;__g.set(S,true)}"
HAD="[...document.querySelectorAll('.shr')].map(e=>[e.querySelector('.nm').firstChild.data,[...e.querySelectorAll('.had .pc')].map(c=>c.querySelector('b').innerText+(['♠','♥','♦','♣'][(c.className.match(/ s(\\d)/)||[])[1]]||'')).join(' ')])"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'m',402,752,sa=True); m.goto(U('anthony/')); m.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); m.reload(); m.wait_for_timeout(600)
    ok('beta game hidden at first',not m.is_visible('#tramt')); m.click('.hero [data-a=set]'); m.wait_for_timeout(300); m.screenshot(path='t/r1.png')
    ok('groups folded',m.locator('.fld').count()==0); m.click('[data-a=fold][data-k=shanghai]'); ok('Shanghai unfolds',m.is_visible('[data-a=boxes]') and m.is_visible('[data-a=wait]')); m.click('[data-a=fold][data-k=look]'); m.click('[data-a=beta]'); m.wait_for_timeout(200); m.screenshot(path='t/r2.png',full_page=True); m.click('[data-a=close]'); ok('beta game shows',m.is_visible('#tramt')); m.screenshot(path='t/r3.png')
    # two phones, one table
    a=phone(b,E,'a',375,667,sa=True); a.goto(U('mom/')); a.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); a.reload(); a.wait_for_timeout(600)
    m.click('.tile[data-g=shanghai]'); m.wait_for_timeout(400); ok('no Together or Practice','Practice' not in m.inner_text('#lobby')); m.screenshot(path='t/r4.png'); a.wait_for_timeout(1500); a.click('#cards [data-a=join]'); a.wait_for_timeout(1500); m.click('#go'); m.wait_for_timeout(2500)
    n=m.evaluate('__g.T.seats.map(s=>s.k)'); print('  ',n); P=lambda h:h+['2c 3c 5c']*(len(n)-len(h))
    hands=['7s 7h 7d Ks Kd Kc 2c 9h 4s','As 9d 3h 3s Qc 5d Jh 8c *','5s 5h Th 9s 2h 6d 6h','4d 4c 8h 8s Jc Ts 6c'][:len(n)]
    if n[1]!='mom': i=n.index('mom'); hands[1],hands[i]=hands[i],hands[1]
    m.evaluate(PUT,{'hole':1,'h':hands}); m.wait_for_timeout(700); m.screenshot(path='t/r5.png'); q=m.evaluate("[document.querySelector('.dps').getBoundingClientRect().bottom,document.querySelector('.ptb').getBoundingClientRect().bottom]"); ok('piles at the bottom of the table',0<=q[1]-q[0]<20)
    # hints off, boxes off: still possible to lay down, with one card picked too
    m.click('#table [data-a=set]:visible'); ok('only this game, open',m.is_visible('[data-a=boxes]') and m.locator('[data-k^=golf]').count()==0); m.click('[data-a=hints]'); m.click('[data-a=boxes]'); m.wait_for_timeout(200); m.screenshot(path='t/r6.png'); m.click('[data-a=close]'); m.wait_for_timeout(500); m.screenshot(path='t/r7.png')
    ok('one line instead of boxes: '+m.inner_text('.goal').replace('\n',' '),m.locator('.sl').count()==0); ok('Lay down offered without hints',m.is_visible('[data-a=laydown]')); m.click('[data-a=laydown]'); m.click('[data-a=choose]'); m.wait_for_timeout(300); ok('Select other cards brings the boxes back',m.locator('.sl').count()==2); m.screenshot(path='t/r8.png')
    # mom moves a card, then the round ends
    box=lambda r:a.locator(r).bounding_box(); f=a.locator('#mine .pc').first.bounding_box(); l=a.locator('#mine .pc').last.bounding_box(); a.mouse.move(f['x']+8,f['y']+40); a.mouse.down(); a.mouse.move(f['x']+60,f['y']+42,steps=4); a.mouse.move(l['x']+l['width']-4,l['y']+44,steps=12); a.mouse.up(); a.wait_for_timeout(500)
    momo=a.evaluate("[...document.querySelectorAll('#mine .pc')].map(e=>+e.dataset.c)"); full=a.evaluate("__g.T.hands[__g.seat()].length"); ok('all her cards on screen',len(momo)==full); print('   mom’s order',momo)
    m.evaluate("()=>{const S=__g.G.clone(__g.T);S.phase='holeend';S.out=0;S.disc=S.disc.concat(S.hands[0]);S.hands[0]=[];S.scores.forEach((x,j)=>x.push(j*30));S.n=0;__g.set(S,true)}"); m.wait_for_timeout(2500)
    for x in (m,a):
        if not x.locator('#sh-hole').count() and x.locator('[data-a=scores]').count(): x.click('[data-a=scores]')
    m.wait_for_timeout(3500); m.screenshot(path='t/r9.png'); a.screenshot(path='t/r10.png'); k=m.evaluate("__g.T.seats.findIndex(s=>s.k==='mom')"); ok('mom’s own order reached the other phone',m.evaluate("k=>__g.T.meta.cover[100+k].l",k)==momo); r=m.evaluate(HAD); print('  ',r); ok('same on both phones',r==a.evaluate(HAD)); ok('no guesses','missing' not in m.inner_text('#sh-hole'))
    pubs=m.evaluate("()=>new Promise(r=>{let n=0;const f=__g.Net.pub;__g.Net.pub=function(t){if(t[0]==='t')n++;return f.apply(this,arguments)};setTimeout(()=>r(n),4000)})"); ok(f'phones agree and go quiet ({pubs} table messages in 4 s)',pubs<=3)
    m.click('[data-a=ready]'); a.click('[data-a=ready]'); m.wait_for_timeout(2500); ok('next round',m.evaluate('__g.T.hole')==2 and m.evaluate('__g.T.phase')=='play')
    # computers: numbers for mostly sets, suits otherwise
    s=phone(b,E,'s',375,667); s.goto(U('heidi/')); s.evaluate("localStorage.setItem('golf.tutDone.sh','true')"); s.reload(); s.click('.tile[data-g=shanghai]'); s.wait_for_timeout(300); s.click('#go'); s.wait_for_timeout(800); W={1:'4♠ 4♣ 7♥ 9♠ A♦ ★',2:'4♠ 9♠ 7♥ A♦ 4♣ ★'}
    for h,w in ((1,1),(2,2),(3,2),(4,1),(5,1),(6,2),(7,2)):
        s.evaluate(PUT,{'hole':h,'h':['','9s 4c Ad * 7h 4s','2s 2h 2d 3s 3h 3d 5s 5h 5d 6s 6h 6d 8s 8h 8d Ts Th Td'],'phase':'done' if h==7 else 'holeend','out':0}); s.wait_for_timeout(300)
        if not s.locator('#sh-hole').count() and s.locator('[data-a=scores]').count(): s.click('[data-a=scores]')
        s.wait_for_timeout(2600); r=dict(s.evaluate(HAD)); ok(f"round {h}: {r['Grandma']}",r['Grandma']==W[w])
    ok('18 cards fit',s.evaluate("[...document.querySelectorAll('.had .pc')].every(e=>e.getBoundingClientRect().right<=innerWidth-14)")); s.screenshot(path='t/r11.png')
    # Tram Dash
    m.click('#table [data-a=set]:visible'); m.click('[data-a=home]') ; m.wait_for_timeout(400); m.click('#tramt'); m.wait_for_timeout(1500); f=m.frames[-1]; f.click('#play'); m.wait_for_timeout(600); f.click('.hint'); m.wait_for_timeout(500); m.screenshot(path='t/r12.png'); ok('board fits',f.evaluate("document.documentElement.scrollHeight<=innerHeight+1")); f.click('#back'); m.wait_for_timeout(300); ok('Close comes back',m.locator('#tram iframe').count()==0 and m.is_visible('#home'))
    print('page errors',E); b.close()
finally: br.kill()
