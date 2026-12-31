# Lidlocked in a real browser. 1: two phones escape from two rooms by real touches (LANGS= or not set). 2: every lock for teams of 2 and 8 in each language, on the height an iPhone really shows and on a small phone:
# every button in reach, nothing cut off, all texts translated; pictures in t/lid-*.png. The rules: server/lid.test.mjs, whole games: tests/lid.test.mjs, both without a browser
# Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1. LANGS=de,es looks at those languages only
import os,sys,re,time,json; sys.path.insert(0,'tests')
from lib import *
port=serve(); U=f'http://127.0.0.1:{port}/?srv=http://127.0.0.1:8799'; bad=0; LANGS=os.environ.get('LANGS') or ''
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
MK="""import { lid as G, make, tip } from './server/src/lid.js'; const out = {}; for (const n of [2, 8]) for (const kind of ['keys', 'lines', 'scale', 'photos', 'drawer', 'pack', 'lift']) { const A = 'ahaaa bbbcl fjcaa kldke ahebh cgfla afgfa jkhma'.split(' '), S = { code: 'KDFW', g: 'lid', phase: 'lobby', P: 'Alex Billie Casey Drew Emery Finn Maximiliane Harper'.split(' ').slice(0, n).map((name, i) => ({ k: 'p' + i, name, a: 'ants' + A[i], c: i, on: true, in: true, w: 0 })), D: {}, win: '' };
 G.start(S, { keys: 'basket', lines: 'basket', scale: 'basket', photos: 'case', drawer: 'case', pack: 'clock', lift: 'clock' }[kind]); for (const p of S.P) G.msg(S, p, { op: 'ok', n: S.D.n }, {}); S.D.L = make(kind, n, 2); S.D.own = S.P.map(p => p.k); if (kind === 'lift') { S.D.L.bar = 9000; S.D.L.t0 = Date.now() - 5000 * S.D.L.red[1][0]; } if (kind !== 'lift') S.D.L.tips.push(tip(S.D.L)); S.D.at = { keys: 0, lines: 1, scale: 2, photos: 0, drawer: 1, pack: 4, lift: 5 }[kind]; S.D.log = [{ k: 'p1', t: 'I have the one with the top hat', n: 1 }]; out[kind + n] = G.view(S, 'p0'); } console.log(JSON.stringify(out));"""
VIEWS=json.loads(subprocess.check_output(['node','--input-type=module','-e',MK]))
# what a thumb can reach: scrolled into view, every button is on top at its middle and big enough, and the buttons at the bottom are there without scrolling
REACH="""(()=>{const bad=[],b=document.querySelector('#qbo'),vis=e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height,r.bottom]},top=e=>{const [x,y]=vis(e),t=document.elementFromPoint(x,y);return t&&(e===t||e.contains(t))};
for(const e of document.querySelectorAll('#qft button')){const v=vis(e);if(!top(e)||v[4]>innerHeight+.5)bad.push('bottom: '+e.textContent);if(e.scrollWidth>e.clientWidth+1)bad.push('cut: '+e.textContent)}
for(const e of b.querySelectorAll('button')){e.scrollIntoView({block:'nearest'});const v=vis(e);if(!top(e))bad.push('hidden: '+(e.getAttribute('aria-label')||e.textContent));if(v[2]<33||v[3]<37)bad.push('small '+Math.round(v[2])+'x'+Math.round(v[3])+': '+(e.getAttribute('aria-label')||e.textContent));if(e.scrollWidth>e.clientWidth+2&&!e.closest('.qrw,.qpd4'))bad.push('cut: '+e.textContent)}
if(b.scrollWidth>b.clientWidth+1)bad.push('wider than the phone');b.scrollTop=0;const u=b.querySelector('.qps');if(u&&innerHeight>500&&(u.getBoundingClientRect().bottom>b.getBoundingClientRect().bottom+.5))bad.push('push is below the fold');return bad})()"""
PANEL="(()=>{const b=[],p=document.querySelector('#panel');for(const e of p.querySelectorAll('button')){e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!t||!(e===t||e.contains(t)))b.push(e.textContent);if(e.matches('.btn,[data-o]')&&e.scrollWidth>e.clientWidth+1)b.push('cut '+e.textContent)}p.scrollTop=0;return b})()"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,i,w,h,q='',lang=''):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True); m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e))); yes(m)
        m.add_init_script("localStorage.setItem('golf.srvkeep','1')"+(f";localStorage.setItem('golf.lang','\"{lang}\"')" if lang else '')); m.goto(U+q); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(500); m.is_visible('#gname') or (m.click('#home [data-a=set]'),m.click('#ov [data-a=name]'),m.wait_for_timeout(300)); m.fill('#gname',n); m.click(f'.pets [data-k^=ants] >> nth={i}'); m.click('[data-a=namego]'); m.wait_for_timeout(500); return m
    def F(m):
        for _ in range(180):
            f=next((f for f in m.frames if '/app/party' in f.url),None)
            if f: return f
            m.wait_for_timeout(50)
        raise Exception('the game never opened')
    def until(f,s=9):
        t=time.time()
        while time.time()-t<s:
            try:
                if f(): return True
            except Exception: pass
            time.sleep(.08)
        return False
    if not LANGS:
        a=ph('Alex',4,390,664); a.click('.tile[data-g=lid]'); until(lambda:F(a).locator('.code').count()); f=F(a); ok('alone there is no start',f.locator('[data-r=start]').is_disabled()); code=f.inner_text('.code'); s=ph('Satia',8,360,560,'&t='+code); until(lambda:F(s).locator('.ppl').count()); g=F(s); until(lambda:f.locator('[data-r=start]').is_enabled()); a.screenshot(path='t/lid-0-lobby.png')
        both=[(a,f),(s,g)]; mine=lambda x:x.evaluate("__q.S.D.L?__q.S.D.L.mine:[]"); st=lambda:f.evaluate("({p:__q.S.phase,s:__q.S.D.stage,n:__q.S.D.n,L:__q.S.D.L})")
        def lock(): # what two people would work out by telling each other, then real touches
            L=st()['L']; k=L['kind']; H=sorted([dict(h,x=x) for m,x in both for h in mine(x)],key=lambda h:h['i']); do=lambda x,q:(x.evaluate("q=>document.querySelector(q).scrollIntoView({block:'nearest'})",q),x.locator(q).first.tap())
            if k=='keys': c=(set(H[0]['K'])&set(H[1]['K'])).pop(); [do(h['x'],f'[data-c=key][data-v="{c}"]') for h in H]
            elif k in('lines','photos'):
                DG=['012345','12','01346','01236','1256','02356','023456','012','0123456','012356']; P={q[0]:q[1] for h in H for q in h.get('P',[])}; M={q[0]:q[1] for h in H for q in h.get('M',[])}; sol=[DG.index(''.join(sorted(''.join(h['G'][i] for h in H)))) for i in range(len(L['dial']))] if k=='lines' else [M[P[i]] for i in range(4)]
                for i,v in enumerate(sol):
                    v=(v-f.evaluate('__q.S.D.L.dial')[i])%10
                    for _ in range(min(v,10-v)): do(both[i%2][1],f'[data-c=dial][data-i="{i}"][data-d="{1 if v<=5 else 9}"]'); time.sleep(.04)
                until(lambda:f.evaluate('__q.S.D.L.dial')==sol); do(g,'[data-c=try]')
            elif k=='scale': u=[(i,j) for i,x in enumerate(H[0]['W']) for j,y in enumerate(H[1]['W']) if x+y==L['goal']]; assert len(u)==1; [do(H[z]['x'],f'[data-c=put][data-v="{u[0][z]}"]') for z in (0,1)]; until(lambda:f.locator('[data-c=try]').is_enabled()); do(f,'[data-c=try]')
            elif k=='pack':
                from itertools import permutations
                m=len(L['row']); C=[c for h in H for c in h['C']]
                def fits(r,c): x=r.index(c[1]); y=r.index(c[2]) if len(c)>2 else 0; return {'L':x<y,'N':abs(x-y)==1,'X':abs(x-y)>1,'E':x in(0,m-1),'I':x not in(0,m-1)}[c[0]]
                R=[r for r in permutations(range(m)) if all(fits(r,c) for c in C)]; assert len(R)==1
                for h in H:
                    for o in h['O']: do(h['x'],f'[data-c=take][data-v="{o}"]'); do(h['x'],f'[data-c=slot][data-i="{R[0].index(o)}"]'); time.sleep(.1)
                until(lambda:f.locator('[data-c=try]').is_enabled()); do(f,'[data-c=try]')
            elif k=='drawer':
                W={w for h in H for w in h['W']}; w=L['w']; D=[(-1,0),(1,0),(0,-1),(0,1)]; fr={L['at']:None}; Q=[L['at']]
                for c in Q:
                    for d,(dx,dy) in enumerate(D):
                        x,y=c%w+dx,c//w+dy; e=y*w+x; wl=[(c-1)*2,c*2,(c-w)*2+1,c*2+1][d]
                        if 0<=x<w and 0<=y<L['h'] and e not in fr and wl not in W: fr[e]=(c,d); Q.append(e)
                way=[]; c=L['goal']
                while fr[c]: way.insert(0,fr[c]); c=fr[c][0]
                for c,d in way: until(lambda:all(x.evaluate('__q.S.D.L&&__q.S.D.L.at')==c for _,x in both)); x=next(h['x'] for h in H if d+(4 if c%w*2>=w else 0) in h['B']); do(x,f'[data-c=go][data-d="{d}"]')
            elif k=='lift':
                o=[m.locator('#tram iframe').bounding_box() for m,_ in both]; bt=[x.locator('[data-p]').bounding_box() for _,x in both]; down=[False,False]; T=time.time(); shot=False
                for (m,x),q in zip(both,bt): ok('the push button is in reach without scrolling',q['y']+q['height']<=m.viewport_size['height'])
                while time.time()-T<75 and st()['s']=='lock':
                    slip=[x.locator('.qsl.slip').count()>0 if x.locator('.qsl').count() else False for _,x in both] # each sees the other's corner
                    for i,(m,x) in enumerate(both):
                        want=not slip[1-i]
                        if want!=down[i]:
                            down[i]=want; q=bt[i]; m.mouse.move(q['x']+q['width']/2,q['y']+q['height']/2); m.mouse.down() if want else m.mouse.up()
                    if any(slip) and not shot: shot=True; a.screenshot(path='t/lid-play-lift.png'); s.screenshot(path='t/lid-play-lift2.png')
                    time.sleep(.1)
                for m,_ in both: m.mouse.up()
        f.click('[data-o=clock]'); f.click('[data-r=start]')
        for room in ('clock','basket'):
            until(lambda:g.is_visible('[data-r=ok]')); a.wait_for_timeout(400); s.screenshot(path=f't/lid-0-{room}.png'); ok(room+': the story fits',not g.evaluate(PANEL) and not f.evaluate(PANEL)); g.click('[data-r=ok]'); f.click('[data-r=ok]')
            while until(lambda:st()['s']=='lock',12):
                until(lambda:g.evaluate('__q.S.D.n')==st()['n']); k=st()['L']['kind']; n=st()['n']; a.wait_for_timeout(700); a.screenshot(path=f't/lid-play-{k}.png') if k!='lift' else 0; T=time.time(); lock(); ok(f'{room}: {k} opens by touch in {time.time()-T:.0f} s',until(lambda:st()['p']=='done' or st()['n']!=n))
                if st()['s']=='open': a.wait_for_timeout(900); a.screenshot(path='t/lid-play-open.png')
                if st()['p']=='done' or bad>3: break
            ok(room+': out',until(lambda:f.is_visible('.qst') and g.is_visible('.qst'))); a.wait_for_timeout(700); a.screenshot(path=f't/lid-9-{room}.png'); ok(room+': no mistakes',f.evaluate('__q.S.D.res.wrong')==0); ok(room+': the end fits',not g.evaluate(PANEL)); f.click('[data-r=more]') if room=='clock' else 0
        # a note, and the keyboard's field
        g.click('[data-r=more]'); until(lambda:g.is_visible('[data-r=ok]')); g.click('[data-r=ok]'); f.click('[data-r=ok]'); until(lambda:st()['s']=='lock'); f.click('[data-c=say]'); f.fill('#qsi','two teeth, heart on top'); a.screenshot(path='t/lid-9-write.png'); f.press('#qsi','Enter'); ok('a note reaches the other phone',until(lambda:'heart on top' in g.inner_text('.qnt'))); s.context.close(); ok('alone: it waits',until(lambda:f.is_visible('[data-r=invite]'))); a.context.close()
    for lang in LANGS.split(',') if LANGS else ['']:
        t=lang or 'en'; m=ph('Alex',4,390,664,lang=lang); m.click('.tile[data-g=lid]'); until(lambda:F(m).locator('.code').count()); x=F(m); m.wait_for_timeout(1200); r=x.evaluate(PANEL); ok(t+': the waiting room fits '+str(r),not r); m.screenshot(path=f't/lid-{t}-lobby.png')
        for w,h in ((390,664),(360,540),(844,390)):
            m.set_viewport_size({'width':w,'height':h}); m.wait_for_timeout(200)
            for k,v in VIEWS.items():
                x.evaluate("v=>{N.ws&&(N.ws.onmessage=N.ws.onclose=null);v.P[0].k=ME;v.D.own[0]=ME;S=v;G=Games.lid;st='play';N.down=false;v.D.run=clock()-83000;if(v.D.L.t0)v.D.L.t0=clock()-5000*v.D.L.mine[0].red[0]-900;G.begin();if(v.D.L.kind==='lift')G.msg({op:'bar',v:9000,g:1});panel()}",v); m.wait_for_timeout(120); r=x.evaluate(REACH); ok(f'{t} {w}x{h} {k}: everything in reach '+str(r[:4]),not r); w<800 and m.screenshot(path=f't/lid-{t}-{w}-{k}.png')
            for q,what in (("S.D.L=null;S.D.stage='intro';S.D.ok={};panel()",'the story'),("S.D.stage='lock';S.D.hold=true;panel()",'waiting'),("S.D.hold=false;S.D.room='case';S.D.res={won:true,ms:754000,stars:2,tips:2,wrong:3,open:5};S.phase=st='done';N.showAt=0;panel()",'the end')):
                x.evaluate(q); m.wait_for_timeout(80); r=x.evaluate(PANEL); ok(f'{t} {w}x{h} {what} '+str(r),not r); w==360 and m.screenshot(path=f't/lid-{t}-{what.split()[-1]}.png')
        if lang: miss=[k for k in x.evaluate("Object.keys(I18N.miss)") if not re.fullmatch('[A-Z]{4}|×|Alex|Billie|Casey|Drew|Emery|Finn|Maximiliane|Harper',k)]; ok(t+' complete '+str(miss),not miss)
        m.context.close()
    print('errors',E); b.close()
print('ALL OK' if not bad and not E else 'PROBLEMS')
