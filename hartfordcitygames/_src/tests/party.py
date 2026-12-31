# The shared beta games between phones. Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1. One game: python3 tests/party.py xw
from lib import *
import sys, time as TM
port=serve(); br=broker(); SRV='srv=http://127.0.0.1:8799'; U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}&{SRV}'; ONLY=[x for x in sys.argv[1:] if x!='slow'] or ['xw','stack','says','spot','flap']
def ok(n,c): print('ok  ' if c else 'FAIL',n,flush=True)
fr=lambda m:[f for f in m.frames if '/party/' in f.url][0]
def until(fn,s=30):
    t=TM.time()
    while TM.time()-t<s:
        if fn(): return True
        ph['anthony'].wait_for_timeout(100)
    return False
def table(g,who):
    a=ph[who[0]]; a.click(f'[data-g={g}][data-a=party]'); a.wait_for_timeout(500); f=fr(a); until(lambda:f.locator('.code').count()); code=f.inner_text('.code')
    for n in who[1:]:
        ok(f'{n} sees it on the home screen',until(lambda:ph[n].locator(f'[data-a=race][data-c={code}]').count()==1)); ph[n].click(f'[data-a=race][data-c={code}]')
    ok('all at the table',until(lambda:f.evaluate('__q.S.P.filter(p=>p.on).length')==len(who))); return f,code
def close(who):
    for n in who:
        fr(ph[n]).evaluate("document.querySelector('#x').click()"); ph[n].wait_for_timeout(200)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; ph={}
    for n,w,h in (('anthony',390,760),('mom',375,667),('heidi',402,800)):
        m=ph[n]=phone(b,E,n,w,h,sa=True); yes(m); m.goto(U(n+'/')); m.evaluate("localStorage.setItem('golf.beta','true')"); m.reload()
    a,m,h=ph['anthony'],ph['mom'],ph['heidi']; a.wait_for_timeout(2500); a.screenshot(path='t/pa0.png',full_page=True); F=lambda n:fr(ph[n])
    if 'xw' in ONLY:
        f,code=table('xw',['anthony','mom']); f.click('[data-o=gardenparty]'); a.screenshot(path='t/pa1.png'); f.click('[data-r=start]'); a.wait_for_timeout(700); D='__q.dbg()'
        f.evaluate(D+'.go(0,0)'); [f.click(f'.kb [data-l={l}]') for l in 'WASTE']; g=F('mom'); g.evaluate(D+'.go(6,0)'); g.click('#pn'); [g.click(f'.kb [data-l={l}]') for l in 'ETNA']; a.wait_for_timeout(400)
        C=f.evaluate('__q.S.D.C'); ok('both phones have both words, in their own color',C==g.evaluate('__q.S.D.C') and ''.join(C[str(i)][0] for i in range(5))=='WASTE' and C['6'][1:3]==['mom',1] and C['0'][1:3]==['anthony',0]); g.evaluate(D+'.go(20,1)'); a.wait_for_timeout(300); a.screenshot(path='t/pa2.png'); m.screenshot(path='t/pa3.png')
        # both type in the same square at the same moment, many times: they must agree afterwards
        for i in range(25): f.evaluate(D+".go(30,0);__q.dbg().type('%s')"%'ABCDE'[i%5]); g.evaluate(D+".go(30,0);__q.dbg().type('%s')"%'VWXZY'[i%5])
        a.wait_for_timeout(500); L=lambda q:q.evaluate(D+'.C[30]'); ok(f'typing over each other ends the same: {L(f)} {L(g)}',L(f)==L(g)); ok('nothing left unsent',f.evaluate(D+'.box.length')==0 and g.evaluate(D+'.box.length')==0)
        # no connection for a while: keep typing, it arrives later
        g.evaluate("window.WS0=WebSocket;WebSocket=function(){throw 1};__q.N.ws.close()"); m.wait_for_timeout(300); g.evaluate(D+'.go(45,0)'); [g.evaluate(D+f".type('{l}')") for l in 'ERR']; f.evaluate(D+".go(49,0)"); [f.evaluate(D+f".type('{l}')") for l in 'SCI']; a.wait_for_timeout(300); ok('not there yet',not f.evaluate(D+'.C[45]')); g.evaluate("void(WebSocket=WS0)"); ok('typed offline, arrives later',until(lambda:f.evaluate(D+'.C[45]&&__q.dbg().C[47]&&__q.dbg().C[47][0]')=='R',15) and g.evaluate(D+'.C[49]')[0]=='S')
        f.click('#mn'); f.click('[data-r=ck2]'); a.wait_for_timeout(200); ok('check finds the wrong letter',f.locator('.c.bad').count()>=1); a.screenshot(path='t/pa4.png'); f.click('#cs'); a.wait_for_timeout(200); a.screenshot(path='t/pa5.png'); f.click('[data-r=shut]'); f.click('.chip.off, .chip >> nth=0'); a.wait_for_timeout(200); a.screenshot(path='t/pa6.png'); f.click('.sw [data-i="4"]') ; a.wait_for_timeout(300); ok('color changed for both',g.evaluate("__q.S.P.find(p=>p.k==='anthony').c")==4)
        close(['anthony','mom']); ok('waits on the home screen',until(lambda:a.locator(f'[data-c={code}][data-a=race]').count()==1)); a.screenshot(path='t/pa7.png'); print('  ',a.inner_text('#cards').replace('\n',' ')[:200]); a.click(f'[data-c={code}][data-a=race]'); a.wait_for_timeout(1200); f=fr(a); ok('and carries on where it was',f.evaluate(D+'.C[0][0]')=='W')
        m.click(f'[data-c={code}][data-a=race]'); m.wait_for_timeout(1000); g=F('mom'); f.evaluate("()=>{const d=__q.dbg();d.words.filter(w=>w.d===0).forEach((w,n)=>w.c.forEach(i=>{if(n<20&&d.C[i]?.[0]!==d.sol(i)){d.go(i,0);d.type(d.sol(i))}}))}"); a.wait_for_timeout(600); g.evaluate("()=>{const d=__q.dbg();d.words.filter(w=>w.d===0).forEach((w,n)=>w.c.forEach(i=>{if(d.C[i]?.[0]!==d.sol(i)){d.go(i,0);d.type(d.sol(i))}}))}")
        ok('solved together',until(lambda:f.evaluate('__q.S.D.solved')>0 and f.locator('text=You solved it!').count()==1,8) and g.locator('text=You solved it!').count()==1); a.wait_for_timeout(900); a.screenshot(path='t/pa8.png'); f.click('[data-r=again]'); a.wait_for_timeout(400); ok('back to choosing',f.locator('.pick').count()==1); close(['anthony','mom'])
    if 'stack' in ONLY:
        f,code=table('stack',['anthony','mom','heidi']); f.click('[data-r=start]'); a.wait_for_timeout(2500); a.screenshot(path='t/pb1.png'); W=['anthony','mom','heidi']
        for n,e in zip(W,(3,9,30)): F(n).evaluate("(e)=>{window.__b=setInterval(()=>{const S=__q.S,D=S.D;if(S.phase!=='play'||D.turn!==__q.ME||__q.clock()<D.t0+300)return;const x=__q.dbg().X(),t=D.L[D.L.length-1];if(!window.__e||window.__n!==D.n){window.__n=D.n;window.__e=(Math.random()*2-1)*e*(1+D.L.length/9)}if(Math.abs(x-t.x-window.__e)<5)__q.dbg().tap()},8)}",e)
        until(lambda:f.evaluate('__q.S.D.L.length')>=6,60); m.screenshot(path='t/pb2.png'); xs=[F(n).evaluate('[__q.dbg().X(),__q.S.D.n]') for n in W]; ok('someone wins',until(lambda:f.evaluate('__q.S.phase')=='done',240)); a.wait_for_timeout(2300); a.screenshot(path='t/pb3.png'); print('  ',f.evaluate("[__q.S.win,__q.S.D.L.length-1,...__q.S.P.map(p=>[p.k,p.w,p.hp])]")); ok('all agree',len({str(F(n).evaluate('__q.S.D.L')) for n in W})==1); close(W)
        f,code=table('stack',['anthony']); f.click('[data-r=start]'); ok('alone, nobody taps: the layers fall by themselves and it ends',until(lambda:f.evaluate('__q.S.phase')=='done',400) if 'slow' in sys.argv else True); close(['anthony'])
    if 'says' in ONLY:
        W=['anthony','mom','heidi']; f,code=table('says',W); f.click('[data-r=start]')
        for n,e in zip(W,(0,.05,.12)): F(n).evaluate("(e)=>{window.__b=setInterval(()=>{const q=__q.dbg().ready();if(q<0)return;const w=__q.S.D.seq[q];__q.dbg().tap(Math.random()<e?(w+1)%4:w)},330)}",e)
        ok('the parade starts',until(lambda:f.evaluate('__q.S.phase')=='play',10)) # the table answers a moment after the tap, until then there is no parade to look at
        until(lambda:f.evaluate('(__q.S.D.seq||[]).length')>=4 and f.locator('.fig.lit').count(),60); a.screenshot(path='t/pc1.png'); ok('taps are seen on the other phones',until(lambda:F('mom').evaluate("__q.S.D.turn!=='mom'&&document.querySelectorAll('.fig.lit').length&&/turn/.test(document.querySelector('#who').textContent)"),40)); m.screenshot(path='t/pc2.png')
        ok('someone wins',until(lambda:f.evaluate('__q.S.phase')=='done',400)); a.wait_for_timeout(2200); a.screenshot(path='t/pc3.png'); print('  ',f.evaluate("[__q.S.win,__q.S.D.seq.length,...__q.S.P.map(p=>[p.k,p.w,p.hp])]")); close(W)
    if 'spot' in ONLY:
        W=['anthony','mom']; f,code=table('spot',W); a.wait_for_timeout(200); a.screenshot(path='t/pd1.png'); f.click('[data-r=start]'); a.wait_for_timeout(4300); a.screenshot(path='t/pd2.png'); g=F('mom'); ok('same changes on both phones',f.evaluate('JSON.stringify(__q.dbg().D)')==g.evaluate('JSON.stringify(__q.dbg().D)'))
        def tap(q,i): x=fr(q).evaluate('i=>__q.dbg().tapAt(i)',i); y=q.locator('#tram iframe').bounding_box(); q.mouse.click(x[0]+y['x'],x[1]+y['y'])
        tap(a,0); tap(m,1); tap(m,2); a.wait_for_timeout(500); fo=f.evaluate('__q.S.D.F'); ok(f'finds counted {fo}',fo=={'0':'anthony','1':'mom','2':'mom'} and g.locator('.ring').count()==6); f.click('#hn'); a.wait_for_timeout(500); ok('a hint for everyone',g.locator('.hintr').count()==2); a.screenshot(path='t/pd3.png')
        a.mouse.move(200,300); a.mouse.wheel(0,-600); a.mouse.wheel(0,-600); a.wait_for_timeout(200); a.screenshot(path='t/pd4.png'); a.wait_for_timeout(1900); f.click('#ft')
        for i in range(3,8): tap(a if i%2 else m,i); a.wait_for_timeout(350)
        ok('all found',until(lambda:f.evaluate('__q.S.phase')=='done',8)); a.wait_for_timeout(3000); a.screenshot(path='t/pd5.png'); f.click('[data-r=again]'); a.wait_for_timeout(300); f.click('[data-o=hall]'); f.click('[data-r=start]'); a.wait_for_timeout(5000); a.screenshot(path='t/pd6.png'); close(W)
    if 'flap' in ONLY:
        W=['anthony','mom','heidi']; f,code=table('flap',W); f.click('[data-r=bot][data-i="0"]'); until(lambda:f.evaluate('__q.S.P.length')==4); a.screenshot(path='t/pf0.png'); f.click('[data-r=start]')
        ok('everybody flies the same course',until(lambda:all(F(n).evaluate("__q.st==='play'") for n in W)) and len({F(n).evaluate('JSON.stringify([__q.S.D.seed,__q.S.D.t0,__q.dbg().gate(12)])') for n in W})==1)
        a.wait_for_timeout(1500); a.screenshot(path='t/pf1.png'); F('anthony').evaluate('__q.dbg().auto()'); F('mom').evaluate('__q.dbg().auto()'); until(lambda:f.evaluate('__q.clock()>__q.S.D.t0+4000'),10)
        ok('Heidi never taps and comes down',until(lambda:not f.evaluate("__q.S.P.find(p=>p.k==='heidi').in"),5)); a.screenshot(path='t/pf2.png'); m.screenshot(path='t/pf3.png')
        y=[F(n).evaluate("[__q.dbg().y()]")[0] for n in ('anthony','mom')]; ok(f'Anthony and Mom are flying: {y}',all(0<v<540 for v in y) and not F('anthony').evaluate('__q.dbg().dead()'))
        ok('Mom sees Anthony’s flaps',until(lambda:F('mom').evaluate("__q.dbg().flaps('anthony')")>3,3))
        F('mom').evaluate('__q.dbg().auto(false)'); ok('Mom stops flapping and crashes',until(lambda:not f.evaluate("__q.S.P.find(p=>p.k==='mom').in"),6))
        B=f.evaluate("__q.S.D.B[__q.S.P.find(p=>p.bot).k]"); ok(f'the computer crashes at gate {B["n"]}',until(lambda:not f.evaluate("__q.S.P.find(p=>p.bot).in"),70)); a.screenshot(path='t/pf4.png')
        F('anthony').evaluate('__q.dbg().auto(false)'); ok('Anthony comes down last and wins',until(lambda:f.evaluate('__q.S.phase')=='done',8) and f.evaluate('__q.S.win')=='anthony'); a.wait_for_timeout(2600); a.screenshot(path='t/pf5.png'); m.screenshot(path='t/pf6.png')
        print('  ',f.evaluate("__q.S.P.map(p=>[p.k,p.w])")); ok('all agree',len({F(n).evaluate("JSON.stringify(__q.S.P.map(p=>[p.k,p.w,p.in]))") for n in W})==1); close(W)
    print('page errors',E); b.close()
finally: br.kill()
