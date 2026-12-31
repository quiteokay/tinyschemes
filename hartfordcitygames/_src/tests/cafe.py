# Café Spies between phones. Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
from lib import *
import time as TM
port=serve(); br=broker(); SRV='srv=http://127.0.0.1:8799'; U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}&{SRV}'
def ok(n,c): print('ok  ' if c else 'FAIL',n,flush=True)
fr=lambda m:[f for f in m.frames if '/party/' in f.url][0]
def until(fn,s=15):
    t=TM.time()
    while TM.time()-t<s:
        try:
            if fn(): return True
        except Exception: pass
        ph['anthony'].wait_for_timeout(80)
    return False
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]; ph={}
    for n,w,h in (('anthony',390,760),('mom',360,640),('heidi',402,800),('satia',360,640)):
        m=ph[n]=phone(b,E,n,w,h,sa=True); yes(m); m.goto(U(n+'/')); m.evaluate("localStorage.setItem('golf.beta','true');localStorage.setItem('golf.p.cafe.how','1')"); m.reload()
    ph['mom'].evaluate("localStorage.removeItem('golf.p.cafe.how')"); a,m=ph['anthony'],ph['mom']; a.wait_for_timeout(2500); a.screenshot(path='t/cf0.png',full_page=True); F=lambda n:fr(ph[n]); q=lambda n,x:F(n).evaluate(x)
    a.click('[data-g=cafe][data-a=party]'); until(lambda:F('anthony').locator('.code').count()); code=F('anthony').inner_text('.code'); ok('alone: has to wait',F('anthony').locator('[data-r=start][disabled]').inner_text()=='Waiting for one more')
    ok('Mom sees the invitation',until(lambda:m.locator(f'[data-a=race][data-c={code}]').count()==1)); m.click(f'[data-a=race][data-c={code}]'); until(lambda:q('mom','__q.S.P.length')==2 and q('anthony','__q.S.P.length')==2); a.wait_for_timeout(300); a.screenshot(path='t/cf1.png'); F('anthony').click('[data-o=easy]'); F('anthony').click('[data-r=start]'); until(lambda:q('mom','__q.S.phase')=='play'); m.wait_for_timeout(300); m.screenshot(path='t/cf2.png'); ok('first time: how to play',F('mom').locator('text=Got it').count()==1); F('mom').click('[data-r=shut]')
    N=['anthony','mom']; g=q('anthony','__q.S.D.giver'); o=[n for n in N if n!=g][0]; ok('each phone only has its own secret words',all(q(n,'Object.keys(__q.S.D.K)')==[n] for n in N)); ph[g].screenshot(path='t/cf3.png')
    # the clue: words on the table are refused, a proper one goes through
    G=F(g); G.click('[data-c=clue]'); ph[g].wait_for_timeout(200); W=q(g,'__q.S.D.W'); G.fill('#cw',W[3]); G.click('[data-r=say]'); ph[g].wait_for_timeout(300); ok('refused: '+G.inner_text('#toast'),'on the table' in G.inner_text('#toast') and G.input_value('#cw')==W[3]); G.fill('#cw','zigzag'); G.click('[data-r=num][data-i="2"]'); ph[g].screenshot(path='t/cf4.png'); G.click('[data-r=say]')
    O=F(o); ok('the clue arrives',until(lambda:'ZIGZAG' in O.inner_text('.clu'))); K=q(g,f"__q.S.D.K['{g}']"); mine=[i for i,x in enumerate(K) if x=='c']; O.click(f'[data-i="{mine[0]}"]'); ok('the other sees what is picked',until(lambda:G.locator(f'[data-i="{mine[0]}"] i img').count()==1)); ph[o].screenshot(path='t/cf5.png'); O.click('[data-c=flip]'); ok('a contact for both',until(lambda:all(F(n).locator(f'[data-i="{mine[0]}"].up.c').count()==1 for n in N))); ph[o].wait_for_timeout(500); ph[o].screenshot(path='t/cf6.png'); G.click(f'[data-i="{mine[1]}"]'); ph[g].wait_for_timeout(200); ok('the clue giver can’t tap',G.locator('.sel').count()==0)
    guest=K.index('n'); O.click(f'[data-i="{guest}"]'); O.click('[data-c=flip]'); ok('a guest ends the turn, now the other gives clues',until(lambda:q(g,'__q.S.D.giver')==o and q(o,'__q.S.D.stage')=='clue')); ok('10 clues left',q(o,'__q.S.D.left')==10); ph[o].wait_for_timeout(300); ph[o].screenshot(path='t/cf7.png')
    # every word fits, also on the smallest phone
    import re; src=open('server/src/spies.js').read(); ALL=[w for w in (re.search(r'WORDS = `([^`]*)`',src)[1]+' '+re.search(r"HOME = '([^']*)'",src)[1]).split() if len(w)<9]
    BIG=lambda n:F(n).evaluate("L=>{const s=document.querySelector('.w span'),t=s.textContent,w=s.parentNode,c=w.className,bad=[];for(const x of L){s.textContent=x;w.className='w l'+__q.dbg().sz(x);if(s.offsetWidth>w.clientWidth-3)bad.push(x)}s.textContent=t;w.className=c;return bad}",ALL)
    B=[BIG(n) for n in N]; ok(f'all {len(ALL)} words fit {B}',not any(B))
    # both put their phones away
    for n in N: F(n).evaluate("document.querySelector('#x').click()")
    ok('it waits on the home screen and says whose turn it is',until(lambda:'It’s your turn' in ph[o].inner_text('#cards') and 'The game goes on' in ph[g].inner_text('#cards')) ); ok('nobody else sees it',ph['heidi'].locator(f'[data-c={code}]').count()==0); ph[o].screenshot(path='t/cf8.png'); ph[o].reload(); ph[o].wait_for_timeout(2500)
    for n in N: ph[n].click(f'[data-c={code}][data-a=race]')
    ok('and goes on',until(lambda:all(q(n,'__q.S.D.left')==10 and q(n,'__q.S.D.log.length')==1 for n in N))); F(g).click('[data-c=log]'); ph[g].wait_for_timeout(200); ph[g].screenshot(path='t/cf9.png'); F(g).click('[data-r=shut]')
    # play it to the end, always right
    PLAY="()=>{window.__t=setInterval(()=>{const S=__q.S,D=S.D,d=__q.dbg();if(S.phase!=='play'||document.querySelector('#panel:not(.hid)'))return;if(d.turn())__q.send({op:'clue',w:'xx'+'abcdefghij'[Math.random()*10|0],c:3,n:D.n});else if(d.mine()&&window.__k){const g=d.giver(),K=window.__k[D.mode==='co'?g:'all'],w=D.mode==='co'?'c':D.team,i=K.findIndex((x,i)=>x===w&&!D.R[i]);if(i>=0)__q.send({op:'flip',i,n:D.n})}},130)}"
    KK={n:q(n,f"__q.S.D.K['{n}']") for n in N}
    for n in N: F(n).evaluate('k=>{window.__k=k}',KK); F(n).evaluate(PLAY)
    ok('won together',until(lambda:all(q(n,'__q.S.phase')=='done' for n in N),40) and q('mom','__q.S.D.res.ok')); a.wait_for_timeout(2700); a.screenshot(path='t/cf10.png'); ok('says so',F('mom').locator('text=You did it!').count()==1); lf=q('mom','__q.S.D.left')-1; ok(f'the top and the result count the same clues: {lf}',F('mom').locator('#ctp span').nth(1).inner_text().split()[0]==str(lf) and (lf<1 or f'with {lf} clue' in F('mom').inner_text('.card'))); F('anthony').click('[data-r=look]'); a.wait_for_timeout(300); a.screenshot(path='t/cf11.png'); F('anthony').click('[data-c=res]'); F('anthony').click('[data-r=again]')
    # four: teams
    for n in ('heidi','satia'): ok(f'{n} joins',until(lambda:ph[n].locator(f'[data-a=race][data-c={code}]').count()==1)); ph[n].click(f'[data-a=race][data-c={code}]')
    L=['anthony','mom','heidi','satia']; ok('teams of two',until(lambda:q('satia','__q.S.P.filter(p=>p.on).length')==4 and sorted(q('satia','__q.S.P.map(p=>p.t)'))==[0,0,1,1])); a.wait_for_timeout(300); F('satia').click('[data-r=gv]'); F('anthony').click('.tms [data-k=mom]'); ok('three against one can’t start',until(lambda:F('anthony').locator('[data-r=start][disabled]').count()==1)); ph['satia'].screenshot(path='t/cf12.png'); F('anthony').click('.tms [data-k=mom]'); until(lambda:F('anthony').locator('[data-r=start]:not([disabled])').count()==1); F('anthony').click('[data-r=start]'); until(lambda:all(q(n,'__q.S.phase')=='play' for n in L)); a.wait_for_timeout(400)
    for n in L:
        x=F(n).locator('[data-r=shut]')
        if x.count(): x.click()
    Gs=q('mom','__q.S.D.G'); ok('Satia gives the clues, as she wanted','satia' in Gs); ok('only the two clue givers know the words',all(bool(q(n,'__q.S.D.K.all'))==(n in Gs) for n in L)); ok('and nobody else has them anywhere',all('"all"' not in q(n,'JSON.stringify(__q.S)') for n in L if n not in Gs)); ph[Gs[0]].screenshot(path='t/cf13.png'); no=[n for n in L if n not in Gs][0]; ph[no].screenshot(path='t/cf14.png')
    ks={'all':q(Gs[0],'__q.S.D.K.all')}
    for n in L: F(n).evaluate('k=>{window.__k=k}',ks); F(n).evaluate(PLAY)
    until(lambda:q('mom','Object.keys(__q.S.D.R).length')>=7); F(no).evaluate('clearInterval(__t)'); ph[no].wait_for_timeout(400); ph[no].screenshot(path='t/cf15.png'); F(no).evaluate(PLAY); ok('one team wins',until(lambda:all(q(n,'__q.S.phase')=='done' for n in L),40)); a.wait_for_timeout(2700); r=q('mom','__q.S.D.res.team'); ph['satia'].screenshot(path='t/cf16.png'); ok('everybody reads the same result',len({F(n).inner_text('.card h2') for n in L})==1)
    a.wait_for_timeout(300); print('page errors',E); b.close()
finally: br.kill()
import cv2,numpy as np,glob
R=lambda i:cv2.copyMakeBorder((lambda im:cv2.resize(im,(330,int(im.shape[0]*330/im.shape[1])),interpolation=cv2.INTER_AREA)[:660])(cv2.imread(f't/cf{i}.png')),0,0,0,8,cv2.BORDER_CONSTANT)
def row(L,o): S=[R(i) for i in L]; H=max(s.shape[0] for s in S); cv2.imwrite(o,np.hstack([cv2.copyMakeBorder(s,0,H-s.shape[0],0,0,cv2.BORDER_CONSTANT) for s in S]))
row([1,2,3,4,5,6],'t/s1.png'); row([7,8,9,10,11,0],'t/s2.png'); row([12,13,14,15,16],'t/s3.png')
