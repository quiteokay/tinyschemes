# Tram Dash races between phones. Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
from lib import *
import sys
port=serve(); br=broker(); SRV='srv=http://127.0.0.1:8799'; U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}&{SRV}'
def ok(n,c): print('ok  ' if c else 'FAIL',n,flush=True)
# plays by itself: looks a moment ahead and only hops where it is safe
BOT="""(skill)=>{const r=__r;const safe=(row,x,dt)=>{if(row===0||row===5||row===10)return true;const l=r.laneAt(row),P=l.L/l.n,m=(a,n)=>((a%n)+n)%n;for(let i=0;i<l.n;i++){const a=m(i*P+l.v*r.mul*(r.t+dt)+row*1.7,l.L)-l.len;if(l.type==='road'){if(x+.9>a&&x+.1<a+l.len)return false}else if(x+.5>a+.18&&x+.5<a+l.len-.18)return x>-.2&&x<8.2}return l.type==='road'};
const good=(row,x)=>[.12,.2,.3,.4].every(d=>{const l=r.laneAt(row);return safe(row,x+(l&&l.type==='river'?l.v*r.mul*(d-.12):0),d)});
window.__b=setInterval(()=>{if(r.state!=='play'||r.p.hop>0||Math.random()>skill)return;const p=r.p,S=r.RC.S;let T=[0,2,4,6,8].filter((c,i)=>!S.sq[i]);if(p.row===1){const c=T.find(c=>Math.abs(p.x-c)<.4);if(c!==undefined)return r.move('up');const n=T.sort((a,b)=>Math.abs(a-p.x)-Math.abs(b-p.x))[0];if(n!==undefined){const d=n>p.x?1:-1;if(Math.abs(n-p.x)>.6&&good(1,p.x+d))return r.move(d>0?'right':'left')}if(p.x<.4&&good(1,p.x+1))return r.move('right');return}
const rx=[5,10].includes(p.row-1)||r.laneAt(p.row-1)&&r.laneAt(p.row-1).type==='road'?Math.round(p.x):p.x;if(good(p.row-1,rx))return r.move('up');if(!good(p.row,p.x)||p.x<.5||p.x>7.5){for(const d of p.x<4?[1,-1]:[-1,1])if(good(p.row,p.x+d))return r.move(d>0?'right':'left')}},40)}"""
fr=lambda m:[f for f in m.frames if '/tram/' in f.url][0]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; names=['anthony','mom','heidi','satia','g']; ph={}
    for n in names:
        m=ph[n]=phone(b,E,n,390 if n!='mom' else 375,760 if n!='mom' else 667,sa=True); m.goto(U('' if n=='g' else n+'/')); m.evaluate("localStorage.setItem('golf.beta',%s)"%('"false"' if n=='g' else '"true"')); m.reload(); m.wait_for_timeout(300)
        if n=='g': m.fill('#gname','Pickle') if m.locator('#gname').count() else None; m.click('[data-a=namego]') if m.locator('[data-a=namego]').count() else None
    a=ph['anthony']; a.wait_for_timeout(2500); a.click('#tramt'); a.wait_for_timeout(700); f=fr(a); a.screenshot(path='t/ra0.png'); f.click('#race'); a.wait_for_timeout(900); code=f.inner_text('.code'); ok('race '+code+' waits for someone',f.locator('[data-r=start]').is_disabled())
    m=ph['mom']; m.wait_for_timeout(400); m.screenshot(path='t/ra1.png'); ok('Mom sees it: '+m.inner_text('#cards').replace('\n',' '),'Anthony wants to play Tram Dash!' in m.inner_text('#cards')); m.click('[data-a=race]')
    for n in ('heidi','satia'): ph[n].click('[data-a=race]')
    g=ph['g']; ok('not shown while beta games are off',g.locator('[data-a=race]').count()==0); g.click('[data-a=codeb]'); g.fill('#cin',code); g.click('[data-a=cgo]'); g.wait_for_timeout(2500); ok('but the code works',g.locator('#tram iframe').count()==1)
    a.wait_for_timeout(500); a.screenshot(path='t/ra2.png'); ok('five in the lobby',f.evaluate('__r.RC.S.P.filter(p=>p.on).length')==5)
    f.click('[data-r=start]'); a.wait_for_timeout(2300); a.screenshot(path='t/ra3.png'); a.wait_for_timeout(2300); ts=[fr(ph[n]).evaluate('[__r.t,performance.timeOrigin+performance.now()]') for n in names]; off=[x[0]-x[1]/1000 for x in ts]; ok(f'same traffic on every phone (within {1000*(max(off)-min(off)):.0f} ms)',max(off)-min(off)<.06)
    for n,s in zip(names,(.5,.35,.25,.2,.12)): fr(ph[n]).evaluate(BOT,s)
    shots=0; seen=set(); drift=[]; import time as T0; t0=T0.time()
    while T0.time()-t0<420:
        S=f.evaluate('__r.RC.S'); key=(S['phase'],S['lv'])
        if S['phase']=='run' and shots<8:
            q=f.evaluate("Object.fromEntries(Object.entries(__r.RC.O).map(([k,o])=>[k,[__r.where(o).x,o.r]]))"); me=fr(m).evaluate('[__r.p.x,__r.p.row,__r.state,__r.p.hop]')
            if me[2]=='play' and me[3]==0 and 'mom' in q and q['mom'][1]==me[1]: drift.append(abs(q['mom'][0]-me[0]))
            if len(S['sq'])>=2 and shots==0: a.screenshot(path='t/ra4.png'); shots=9
        if key not in seen:
            seen.add(key); print('  ',S['phase'],S['lv'],'squares',S['sq'],'out',(S['res'] or {}).get('out'),'tie',(S['res'] or {}).get('tie'))
            if S['phase']=='gap' and S['lv']==1: a.wait_for_timeout(300); a.screenshot(path='t/ra5.png')
            if S['phase']=='run' and S['lv']==2: a.wait_for_timeout(4500); [ph[n].screenshot(path='t/ra6.png') for n in names if not next((x for x in S['P'] if x['k']==fr(ph[n]).evaluate('__r.RC.k')),{}).get('in')][:1]
        if S['phase']=='done': break
        a.wait_for_timeout(120)
    a.wait_for_timeout(600); a.screenshot(path='t/ra7.png'); m.screenshot(path='t/ra8.png'); ok('there is a winner: '+S['win'],S['phase']=='done' and S['win'] in [x['k'] for x in S['P']]); ok('all phones agree',len({fr(ph[n]).evaluate('__r.RC.S.win') for n in names})==1)
    drift.sort(); print('   Mom as Anthony sees her: median error %.2f squares, worst %.2f, %d looks'%(drift[len(drift)//2] if drift else -1,drift[-1] if drift else -1,len(drift)))
    # again, and a phone that loses its connection in the middle
    f.click('[data-r=again]'); a.wait_for_timeout(500)
    for n in ('heidi','satia','g'): fr(ph[n]).click('[data-r=quit]')
    a.wait_for_timeout(400); f.click('[data-r=start]'); a.wait_for_timeout(5000); m.evaluate("document.querySelector('#tram iframe').contentWindow.__r.RC.ws.close()"); m.wait_for_timeout(1800); ok('a dropped phone comes back and is still in',fr(m).evaluate("__r.RC.ws&&__r.RC.S.P.find(p=>p.k==='mom').in&&__r.RC.S.P.find(p=>p.k==='mom').on"))
    m.once('dialog',lambda d:d.accept()); fr(m).click('#back'); a.wait_for_timeout(900); ok('Mom leaves, Anthony wins',f.evaluate('__r.RC.S.win')=='anthony' and m.locator('#tram iframe').count()==0)
    f.click('[data-r=quit]'); a.wait_for_timeout(300); f.evaluate('clearInterval(__b)'); f.click('#play'); a.wait_for_timeout(500); ok('solo still works',f.evaluate('__r.state')=='play'); f.click('#back'); ok('home again',a.is_visible('#home')); print('page errors',E); b.close()
finally: br.kill()
