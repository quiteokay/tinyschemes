# The beta games in every language: every screen, looking for English left behind and text that doesn't fit. Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1. One language: python3 tests/langs.py ar
from lib import *
import sys, json, time as TM
port=serve(); U=f'http://127.0.0.1:{port}/hartfordcitygames/anthony/?srv=http://127.0.0.1:8799'
OV="""()=>{const o=[];document.querySelectorAll('body *').forEach(e=>{if(e.closest('.hid,.hidden,svg,[translate=no]')||e.classList.contains('chip'))return;const cs=getComputedStyle(e),t=[...e.childNodes].some(c=>c.nodeType===3&&c.data.trim()),r=e.getBoundingClientRect();if(!t||!r.width||cs.opacity==='0')return;if(e.scrollWidth>e.clientWidth+2&&cs.display!=='inline')o.push('wide: '+e.textContent.slice(0,40));if(r.right>innerWidth+1||r.left<-1)o.push('off: '+e.textContent.slice(0,40))});if(document.documentElement.scrollWidth>innerWidth+1)o.push('page too wide');return o}"""
with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    for L in [x for x in sys.argv[1:] if x!='flap'] or ['de','es','zh','ar']:
        J=json.load(open(f'src/lang/{L}.json')); MISS=set(); OVER=set(); n=[0]; a=phone(b,E,L,390,763,sa=True); a.context.add_init_script(f"localStorage.setItem('golf.lang','\"{L}\"');localStorage.setItem('golf.beta','true')"); a.on('dialog',lambda d:(DL.append(d.message),d.accept())); DL=[]; a.goto(U); a.wait_for_timeout(2000)
        F=lambda:[f for f in a.frames if '/tram/' in f.url or '/party/' in f.url][0]
        def shot(name,w=250,f=None):
            a.wait_for_timeout(w); f=f or F(); a.screenshot(path=f't/L-{L}-{n[0]:02d}-{name}.png'); n[0]+=1; MISS.update(f.evaluate('Object.keys(I18N.miss)')); OVER.update(name+' '+x for x in f.evaluate(OV))
        def until(fn,s=40):
            t=TM.time()
            while TM.time()-t<s:
                if fn(): return True
                a.wait_for_timeout(100)
            print('  waited too long')
        shot('home',f=a.main_frame)
        def table(g,B=(0,1)):
            a.click(f'[data-g={g}][data-a=party]'); a.wait_for_timeout(900); f=F(); [f.click(f'[data-r=bot][data-i="{i}"]') for i in B]; shot(g); f.click('[data-r=start]'); return f
        if 'flap' not in sys.argv: # all the older games
         a.click('#tramt'); a.wait_for_timeout(700); f=F(); shot('tram'); f.click('#play'); a.wait_for_timeout(300); shot('solo'); f.click('#pause'); shot('pause'); f.click('#play'); f.evaluate("()=>{window.__d=setInterval(()=>__r.move('up'),260)}"); until(lambda:f.is_visible('#over'),60); f.evaluate('clearInterval(__d)'); shot('over'); f.click('#race'); a.wait_for_timeout(800); shot('race'); [f.click(f'[data-r=bot][data-i="{i}"]') for i in (2,2,1)]; shot('race2'); f.click('[data-r=start]'); shot('names',900); until(lambda:f.evaluate("__r.RC.S.phase")!='run',75); shot('gap')
         ok=f.locator('[data-r=watch]').count()
         if ok: f.click('[data-r=watch]'); a.wait_for_timeout(2500); shot('watching'); f.click('#skip'); a.wait_for_timeout(500); shot('done')
         elif f.evaluate('__r.RC.S.phase')!='done': print('  no question this time:',f.evaluate('JSON.stringify(__r.RC.S.res)'))
         a.evaluate("document.querySelector('#tram iframe').contentWindow.document.querySelector('#back').click()"); a.wait_for_timeout(300)
         f=table('stack'); shot('stack-play',4500); until(lambda:f.evaluate('__q.S.D.ask||__q.S.phase==="done"'),90); shot('stack-ask',2300)
         if f.locator('[data-r=watch]').count(): f.click('[data-r=watch]'); shot('stack-watch',2500); f.click('#skip')
         shot('stack-done',2300); f.click('[data-r=quit]'); a.wait_for_timeout(200)
         f=table('says'); shot('says-watch',2500); f.evaluate("()=>{setInterval(()=>{const q=__q.dbg().ready();if(q>=0)__q.dbg().tap((__q.S.D.seq[q]+1)%4)},330)}"); until(lambda:'miss' in str(f.evaluate('__q.S.D.last')),30); shot('says-miss',300); until(lambda:f.evaluate('__q.S.D.ask||__q.S.phase==="done"'),90); shot('says-ask',2000)
         if f.locator('[data-r=skip]').count(): f.click('[data-r=skip]')
         shot('says-done',2300); f.click('[data-r=quit]'); a.wait_for_timeout(200)
         f=table('spot',(2,)); shot('spot-play',4500); f.click('#hn'); shot('spot-hint'); x=f.evaluate('__q.dbg().tapAt(0)'); y=a.locator('#tram iframe').bounding_box(); f.click('#ft'); a.mouse.click(x[0]+y['x'],x[1]+y['y']); shot('spot-got'); f.evaluate("for(let i=1;i<8;i++)__q.send({op:'found',i:i})"); shot('spot-done',3600); f.click('[data-r=quit]'); a.wait_for_timeout(200)
        f=table('flap',(2,1)); shot('flap-play',4200); until(lambda:f.evaluate('__q.dbg().dead()'),15); shot('flap-crashed',500); print('   only computers fly, and it goes on:',f.is_visible('#skip') and f.evaluate('__q.S.phase')=='play'); f.click('#skip'); shot('flap-done',2600); f.click('[data-r=quit]'); a.wait_for_timeout(200)
        if 'flap' in sys.argv: a.context.close(); continue
        a.click('[data-g=xw][data-a=party]'); a.wait_for_timeout(900); f=F(); shot('xw'); f.click('[data-o=gardenparty]'); f.click('[data-r=start]'); a.wait_for_timeout(600); f.click('.kb [data-l=X]'); f.click('#pn'); shot('xw-play'); f.click('#cs'); shot('xw-clues'); f.click('[data-r=shut]'); f.click('#mn'); shot('xw-help'); f.click('[data-r=ck2]'); shot('xw-check'); f.click('#snd'); shot('xw-set'); f.click('[data-r=colm]'); shot('xw-color'); f.click('[data-r=shut]'); [(f.evaluate("n=>{const d=__q.dbg();let k=0;d.words.filter(w=>w.d===0).forEach(w=>w.c.forEach(i=>{if(d.C[i]?.[0]!==d.sol(i)&&k++<n){d.go(i,0);d.type(d.sol(i))}}))}",60),a.wait_for_timeout(10500)) for _ in range(4)]; shot('xw-won',900); f.click('[data-r=shut]'); f.click('#x'); a.wait_for_timeout(500); shot('home2',f=a.main_frame)
        W='|'.join(v if isinstance(v,str) else '|'.join(v.values()) for v in J.values()); print(L,n[0],'screens, English left:',sorted(x for x in MISS if x not in W and len(x)>1),'\n   too wide:',sorted(OVER),'\n   asked:',DL); a.context.close()
    print('page errors',E); b.close()
