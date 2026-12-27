# Computer players in the beta games, and the crossword's menus. Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
from lib import *
import sys, time as TM
port=serve(); U=f'http://127.0.0.1:{port}/hartfordcitygames/anthony/?srv=http://127.0.0.1:8799'; ONLY=sys.argv[1:] or ['tram','stack','says','spot','xw']
def ok(n,c): print('ok  ' if c else 'FAIL',n,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; a=phone(b,E,'anthony',390,763,sa=True); a.on('dialog',lambda d:d.accept()); a.goto(U); a.evaluate("localStorage.setItem('golf.beta','true')"); a.reload(); a.wait_for_timeout(2000)
    F=lambda:[f for f in a.frames if '/tram/' in f.url or '/party/' in f.url][0]
    def until(fn,s=30):
        t=TM.time()
        while TM.time()-t<s:
            if fn(): return True
            a.wait_for_timeout(100)
        return False
    if 'tram' in ONLY:
        a.click('#tramt'); a.wait_for_timeout(500); f=F(); f.click('#race'); a.wait_for_timeout(800); [f.click(f'[data-r=bot][data-i="{i}"]') for i in (0,2,1,0)]; a.wait_for_timeout(500); a.screenshot(path='t/c-tram0.png'); ok('four computers',f.evaluate('__r.RC.S.P.map(x=>x.name).join()')=='Anthony,Grandma,Grandpa,Fox,Bear'); f.click('[data-r=unbot][data-k=cpu4]'); a.wait_for_timeout(300); ok('one removed',f.evaluate('__r.RC.S.P.length')==4)
        f.click('[data-r=start]'); a.wait_for_timeout(9500); a.screenshot(path='t/c-tram1.png'); d=[]; t0=TM.time()
        # where a phone draws them must be where the traffic lets them be
        while f.evaluate('__r.RC.S.phase')=='run' and TM.time()-t0<70:
            x=f.evaluate("Object.entries(__r.RC.O).filter(([k,o])=>!o.dead&&k!=='anthony').map(([k,o])=>{const w=__r.where(o),l=__r.laneAt(o.r);if(w.h||!l)return null;const I=__r.items(l);return l.type==='river'?I.some(i=>w.x+.5>i.x-.12&&w.x+.5<i.x+i.len+.12):!I.some(i=>w.x+.7>i.x+.2&&w.x+.3<i.x+i.len-.2)})"); d+=[v for v in x if v is not None]; a.wait_for_timeout(60)
            if len(f.evaluate('Object.keys(__r.RC.S.sq)'))>=3: a.screenshot(path='t/c-tram2.png')
        ok(f'computers ride and dodge what the phone shows: {sum(d)} of {len(d)} looks',sum(d)>.96*len(d)); print('  ',f.evaluate('[__r.RC.S.phase,JSON.stringify(__r.RC.S.sq),JSON.stringify(__r.RC.S.res)]')); a.wait_for_timeout(300); a.screenshot(path='t/c-tram3.png'); ok('only computers left: it asks',f.evaluate('__r.RC.S.phase')=='done' or f.locator('[data-r=watch]').count()==1); f.locator('[data-r=skip]').count() and f.click('[data-r=skip]'); ok('and ends when I have seen enough',until(lambda:f.evaluate('__r.RC.S.phase')=='done',200)); a.wait_for_timeout(400); a.screenshot(path='t/c-tram4.png'); f.click('[data-r=again]'); a.wait_for_timeout(300); ok('and they stay for the next race',f.evaluate('__r.RC.S.P.length')==4); f.click('#back')
    def table(g,L):
        a.click(f'[data-g={g}][data-a=party]'); a.wait_for_timeout(900); f=F(); [f.click(f'[data-r=bot][data-i="{i}"]') for i in L]; a.wait_for_timeout(300); a.screenshot(path=f't/c-{g}0.png'); f.click('[data-r=start]'); return f
    if 'stack' in ONLY:
        f=table('stack',(0,1,2)); f.evaluate("()=>{setInterval(()=>{const S=__q.S,D=S.D;if(S.phase!=='play'||D.turn!==__q.ME||__q.clock()<D.t0+300)return;const x=__q.dbg().X(),t=D.L[D.L.length-1];if(Math.abs(x-t.x)<4)__q.dbg().tap()},8)}"); until(lambda:len(f.evaluate('__q.S.D.L'))>=9,60); a.screenshot(path='t/c-stack1.png'); ok('they stack until one wins',until(lambda:f.evaluate('__q.S.phase')=='done',400)); a.wait_for_timeout(2300); a.screenshot(path='t/c-stack2.png'); print('  ',f.evaluate("[__q.S.win,__q.S.D.L.length-1,...__q.S.P.map(p=>[p.name,p.w,p.hp].join(' '))]")); f.click('[data-r=quit]')
    if 'says' in ONLY:
        f=table('says',(0,1,2)); f.evaluate("()=>{setInterval(()=>{const q=__q.dbg().ready();if(q>=0)__q.dbg().tap(__q.S.D.seq[q])},330)}"); ok('they tap, and it shows',until(lambda:f.evaluate("__q.S.D.turn.startsWith('cpu')&&/turn/.test(document.querySelector('#who').textContent)&&document.querySelectorAll('.fig.lit').length"),40)); a.screenshot(path='t/c-says1.png'); ok('until one wins',until(lambda:f.evaluate('__q.S.phase')=='done',500)); a.wait_for_timeout(2200); a.screenshot(path='t/c-says2.png'); print('  ',f.evaluate("[__q.S.win,__q.S.D.seq.length,...__q.S.P.map(p=>[p.name,p.w,p.hp].join(' '))]")); f.click('[data-r=quit]')
    if 'spot' in ONLY:
        f=table('spot',(0,2)); T=TM.time(); L=[]; n=0
        while f.evaluate('__q.S.phase')!='done' and TM.time()-T<250:
            k=f.evaluate('Object.keys(__q.S.D.F||{}).length')
            if k!=n: n=k; L.append(round(TM.time()-T-3.5)); 
            if k==2: a.screenshot(path='t/c-spot1.png')
            a.wait_for_timeout(150)
        ok(f'they find them all, at seconds {L}',n==8 or f.evaluate('Object.keys(__q.S.D.F).length')==8); a.wait_for_timeout(3000); a.screenshot(path='t/c-spot2.png'); f.click('[data-r=quit]')
    if 'xw' in ONLY:
        a.click('[data-g=xw][data-a=party]'); a.wait_for_timeout(900); f=F(); ok('no computers in the crossword',f.locator('[data-r=bot]').count()==0); f.click('[data-o=gardenparty]'); f.click('[data-r=start]'); a.wait_for_timeout(700); a.screenshot(path='t/c-xw1.png'); D='__q.dbg()'
        f.evaluate(D+'.go(0,0)'); [f.click(f'.kb [data-l={l}]') for l in 'WAS']; f.click('#pn'); f.click('.kb [data-l=X]'); a.screenshot(path='t/c-xw2.png'); ok('pencil is on',f.evaluate(D+'.C[3][2]')==1)
        i=f.evaluate(D+".words.filter(w=>w.d===1)[25].c[0]"); f.evaluate(D+f'.go({i},1)'); f.click('#cs'); a.wait_for_timeout(300); a.screenshot(path='t/c-xw3.png'); h=f.evaluate("(()=>{const l=document.querySelector('.clist'),o=l.querySelector('.cu').getBoundingClientRect(),r=l.getBoundingClientRect();return [r.height,l.scrollHeight,o.top>=r.top&&o.bottom<=r.bottom,document.querySelectorAll('.card .cls').length]})()"); ok(f'one list, {h[0]:.0f} points high, opens at the word you are on',h[0]>300 and h[2] and not h[3])
        f.evaluate("document.querySelector('.clist').scrollTop=1e5"); a.wait_for_timeout(100); ok('and scrolls to the last down clue',f.evaluate("(()=>{const l=document.querySelector('.clist');return l.lastChild.getBoundingClientRect().bottom<=l.getBoundingClientRect().bottom+4})()")); f.click('[data-r=tab][data-i="0"]'); ok('across',f.locator('.clist button').first.inner_text().startswith('1')); f.click('[data-r=shut]')
        f.click('#mn'); a.wait_for_timeout(150); a.screenshot(path='t/c-xw4.png'); ok('help',[x.strip() for x in f.locator('.card .pick button').all_inner_texts()]==['Reveal mistakes in word','Reveal mistakes in puzzle','Show this letter']); f.click('[data-r=ck2]'); ok('mistake revealed',f.locator('.c.bad').count()==1); a.wait_for_timeout(200)
        f.click('#snd'); a.wait_for_timeout(200); f.click('[data-r=snd]'); a.wait_for_timeout(250); a.screenshot(path='t/c-xw5.png'); ok('sound off',f.get_attribute('[data-r=snd]','aria-checked')=='false'); f.click('[data-r=colm]'); ok('colors',f.locator('.sw button').count()==10); f.click('[data-r=shut]'); f.click('#x')
    print('page errors',E); b.close()
