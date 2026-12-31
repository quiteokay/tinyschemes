# The games as the iPhone app shows them, tried in Chromium: python3 ios/tests/web.py (needs: pip install playwright, playwright install chromium, node 22.15 or newer)
# The app itself (Swift) is tested in Xcode, see TinySchemesUITests.
import functools, http.server, json, os, re, subprocess, sys, tempfile, threading, time
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); IOS = os.path.dirname(HERE); T = tempfile.mkdtemp(); SHOTS = os.environ.get('SHOTS'); ONLY = sys.argv[1:]
subprocess.run([sys.executable, IOS + '/tools/bundle.py', '--dev', '--out', T + '/web'], check=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=T + '/web')); threading.Thread(target=s.serve_forever, daemon=True).start(); U = 'http://127.0.0.1:%d/' % s.server_port
if not ONLY or 'together' in ONLY:  # and the website, for somebody without the app
    G = os.path.dirname(IOS) + '/hartfordcitygames/_src'; subprocess.run([sys.executable, 'build.py', '--dev'], cwd=G, check=True); z = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=G + '/dist')); threading.Thread(target=z.serve_forever, daemon=True).start(); SITE = 'http://127.0.0.1:%d/' % z.server_port
PORT = 8700 + os.getpid() % 90; SRV = 'http://127.0.0.1:%d' % PORT; game = subprocess.Popen(['node', '--no-warnings', IOS + '/tools/devserver.mjs', str(PORT)], stdout=subprocess.DEVNULL); time.sleep(1.2)
BR = "window.webkit={messageHandlers:{tiny:{postMessage:function(o){(window.top.__got=window.top.__got||[]).push(JSON.parse(JSON.stringify(o)))}}}};" + open(IOS + '/tools/bridge.js', encoding='utf-8').read().replace('__SRV__', SRV).replace('__LANG__', 'en')
bad = 0; E = []
def ok(n, c, x=''):
    global bad; bad += not c; print('ok  ' if c else 'FAIL', n, '' if c else x, flush=True)
def state(m): return m.evaluate("(__got||[]).filter(o=>o.t==='state').pop()")
def got(m, t): return m.evaluate("t=>(__got||[]).filter(o=>o.t===t)", t)
def go(page, what, **o):
    r = page.evaluate("([a,o])=>IOSAPP.go(a,o)", [what, o])
    if what == 'home':  # in the middle of a game it asks first
        page.wait_for_timeout(120)
        if page.query_selector('#tram iframe') and fr(page).query_selector('#ask .y'): fr(page).click('#ask .y'); page.wait_for_timeout(120)
    return r
def till(m, js, ms=8000): m.wait_for_function(js, timeout=ms)
def shot(m, n):
    if SHOTS: m.screenshot(path=SHOTS + '/' + n + '.png')
def fr(m): return m.query_selector('#tram iframe').content_frame()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None, args=['--no-proxy-server', '--no-sandbox'])
        def phone(n, app=True, w=390, h=720, offline=False):
            c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True, user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'); m = c.new_page(); m.set_default_timeout(15000); m.on('pageerror', lambda e: E.append(n + ': ' + str(e) + ' ' + str(getattr(e, 'stack', ''))[:500])); m.on('dialog', lambda d: d.accept())
            m.web = []; m.on('request', lambda r: m.web.append(r.url) if not r.url.startswith((U, 'data:', 'blob:')) else None); m.on('websocket', lambda r: m.web.append(r.url))
            if app: c.add_init_script(BR if not offline else BR.replace(SRV, 'http://127.0.0.1:1'))
            m.goto(U if app else SITE + '?srv=' + SRV); m.wait_for_timeout(500); return m
        want = lambda n: not ONLY or n in ONLY

        if want('alone'):  # no internet at all: everything you can play alone
            m = phone('alone', offline=True); st = state(m); ok('starts on the app’s own home screen', st['at'] == 'home' and st['game'] is None and st['cards'] == []); ok('no web home underneath', not m.is_visible('#home .tile'))
            for g in ('golf', 'shanghai'):
                go(m, 'new', g=g, alone=True); m.wait_for_timeout(250); ok(g + ': no code or invite when alone', m.is_visible('#go') and not m.is_visible('#inv')); m.click('#go'); m.wait_for_timeout(600); shot(m, 'app-' + g); st = state(m); ok(g + ': cards are out', st['at'] == 'game' and st['game']['g'] == g and st['game']['people'] == [] and st['bg'] == '#17707a', st); go(m, 'home'); m.wait_for_timeout(200); st = state(m); ok(g + ': saved for later', st['at'] == 'home' and g in [x['g'] for x in st['cards']], st)
            for g in ('stack', 'says', 'spot', 'flap', 'heist', 'lane', 'sol', 'crumb', 'xw', 'tram'):
                go(m, 'new', g=g, alone=True); m.wait_for_selector('#tram iframe'); f = fr(m)
                if g == 'tram': f.wait_for_selector('#race'); shot(m, 'app-tram-door'); f.click('#race'); f.wait_for_selector('#rc [data-r=bot]'); f.click('#rc [data-r=bot] >> nth=0'); f.wait_for_selector('#rc [data-r=start]:not([disabled])'); f.click('#rc [data-r=start]'); f.wait_for_function("__r.RC.S.phase==='run'"); m.wait_for_timeout(200); ok('tram: a race against the computer', state(m)['game']['play']); shot(m, 'app-tram'); go(m, 'home'); m.wait_for_timeout(300); ok('tram: back home', state(m)['at'] == 'home'); continue
                f.wait_for_selector('[data-r=start]'); shot(m, 'app-' + g + '-room'); ok(g + ': waiting room without a code', not f.query_selector('[data-r=invite]') and not f.query_selector('#panel .code'))
                if g != 'xw': f.click('[data-r=bot] >> nth=0'); f.wait_for_timeout(150)
                if g == 'xw' and f.query_selector('.pick [data-o]'): f.click('.pick [data-o] >> nth=0')
                f.click('[data-r=start]'); f.wait_for_function("__q.st==='play'"); f.wait_for_timeout(700)
                if f.query_selector('[data-r=shut]'): f.click('[data-r=shut]')
                shot(m, 'app-' + g); st = state(m); ok(g + ': plays without internet', st['game']['play'] and st['game']['g'] == g, st)
                if g in ('heist', 'lane'): f.wait_for_function("__q.S.P.filter(p=>p.bot).length===1"); f.wait_for_timeout(1500); shot(m, 'app-' + g + '2')
                if g == 'xw': f.evaluate("(()=>{var i=0;__q.send({op:'c',v:[[i,'A',0,0]],pct:1})})()"); f.wait_for_timeout(150)
                go(m, 'home'); m.wait_for_timeout(300); ok(g + ': back home', state(m)['at'] == 'home')
            ok('nobody from the family in the app', not re.search('Grand|gma|gpa', json.dumps(state(m)))); c = [x['g'] for x in state(m)['cards']]; ok('games that wait are on the home screen', set(c) == {'golf', 'shanghai', 'heist', 'lane', 'crumb', 'xw'}, c); ok('nothing asked from the internet but our server', all('127.0.0.1:1/' in u for u in m.web), m.web[:4])
            m.reload(); m.wait_for_timeout(700); c = {x['g']: x for x in state(m)['cards']}; ok('still there after a restart', set(c) == {'golf', 'shanghai', 'heist', 'lane', 'crumb', 'xw'}, list(c)); x = c['lane']; go(m, 'card', **{k: x[k] for k in ('id', 'g', 'room')}); m.wait_for_selector('#tram iframe'); f = fr(m); f.wait_for_function("__q.st==='play'"); ok('and goes on where it was', f.evaluate("__q.S.g+__q.S.P.length") == 'lane2'); go(m, 'home'); m.wait_for_timeout(200); go(m, 'drop', id=x['id'], g='lane', room=x['room']); m.wait_for_timeout(200); ok('removed', 'lane' not in [y['g'] for y in state(m)['cards']])
            ok('rude names are refused', go(m, 'me', name=__import__('base64').b64decode('c2hpdA==').decode(), a='fox') == 'rude'); ok('a new name and picture', go(m, 'me', name='Mira', a='antsbfgsi') == 'ok'); m.wait_for_timeout(150); st = state(m); ok('...arrive', st['me']['name'] == 'Mira' and st['me']['a'] == 'antsbfgsi', st['me']); m.wait_for_timeout(400); ok('...with a picture for the app', 'antsbfgsi' in [x['a'] for x in got(m, 'ant')] and all(x['a'] in [y['a'] for y in got(m, 'ant')] for x in [{'a': r} for r in st['ready']]) and len(st['ready']) == 16); go(m, 'player'); m.wait_for_selector('#antp'); shot(m, 'app-ant'); go(m, 'home'); ok('a copy of what is saved', any(o['k'] == 'golf.me' and 'Mira' in o.get('v', '') for o in got(m, 'keep')))
        if want('learn'):  # the tutorials, from the app's own button: they begin at once and end on the start screen
            m = phone('learn', offline=True)
            for g in ('golf', 'shanghai', 'heist', 'lane', 'cafe', 'moth'):
                go(m, 'learn', g=g)
                if g in ('golf', 'shanghai'): m.wait_for_selector('#coach:not(.hid)'); m.wait_for_timeout(500); shot(m, 'learn-' + g); st = state(m); ok(g + ': the tutorial', st['game']['people'] == [] and st['game']['code'] == '', st['game']); m.click('#coach [data-a=tutskip]'); m.wait_for_timeout(300)
                else: m.wait_for_selector('#tram iframe'); f = fr(m); f.wait_for_selector('#coach'); f.wait_for_timeout(700); shot(m, 'learn-' + g); st = state(m); ok(g + ': the tutorial', st['game']['people'] == [] and st['game']['play'], st['game']); f.click('#coach [data-l=skip]'); m.wait_for_timeout(500)
                ok(g + ': and home again', state(m)['at'] == 'home' and state(m)['cards'] == [], state(m)['cards'])
            go(m, 'learn', g='moth'); m.wait_for_selector('#tram iframe'); f = fr(m); f.wait_for_selector('#coach'); go(m, 'home'); m.wait_for_timeout(300); ok('Home closes a tutorial', state(m)['at'] == 'home')
        if want('results'):  # a whole game of each, for Game Center
            m = phone('results', offline=True); go(m, 'new', g='golf', alone=True); m.wait_for_timeout(200); m.click('#go')
            m.evaluate("(()=>{var S=__g.G.clone(__g.T);S.hole=9;S.phase='play';S.scores=[[1,1,1,1,1,1,1,1],[9,9,9,9,9,9,9,9]];S.hands=[[0,0,1,1,0,0,1,1],[9,8,7,6,5,4,3,2]];S.up=[255,255];S.out=1;S.turn=0;S.need='card';S.held={c:1,from:'deck'};S.n=99;__g.set(S,false);__g.act({t:'put',p:0})})()"); m.wait_for_timeout(300); r = got(m, 'result'); ok('golf: the result, once', len(r) == 1 and r[0]['won'] and r[0]['alone'] and r[0]['g'] == 'golf', r); go(m, 'home')
            go(m, 'new', g='flap', alone=True); m.wait_for_selector('#tram iframe'); f = fr(m); f.wait_for_selector('[data-r=start]'); f.click('[data-r=start]'); f.wait_for_function("__q.st==='play'"); f.wait_for_function("__q.st==='done'", timeout=15000); m.wait_for_timeout(200); r = [x for x in got(m, 'result') if x['g'] == 'flap']; ok('birds: the result', len(r) == 1 and r[0]['alone'] and r[0]['score'] >= 0, r); go(m, 'home'); ok('and a buzz at the crash', len(got(m, 'buzz')) >= 1)
            # the stars: asked after a decent try, given on the app's own Home
            ok('no stars after a short try', state(m)['rate'] is None, state(m)['rate']); m.evaluate("(()=>{var t=Date.now();__g.rt.flap.m=400;__g.rt.flap.t=t;localStorage.setItem('golf.rate',JSON.stringify(__g.rt))})()"); go(m, 'set'); go(m, 'home'); go(m, 'new', g='golf', alone=True); go(m, 'home'); m.wait_for_timeout(300); st = state(m); ok('after a decent try the app hears the question', st['rate'] == {'g': 'flap', 'n': 0}, st['rate'])
            go(m, 'rate', n=2); m.wait_for_timeout(150); st = state(m); ok('two stars', st['rate'] == {'g': 'flap', 'n': 2} and st['rated'], st['rate']); go(m, 'rated', text=''); m.wait_for_timeout(150); ok('and it is gone', state(m)['rate'] is None); go(m, 'rates'); m.wait_for_selector('#sh-rates .rrow'); shot(m, 'app-rates'); ok('no second way back under the app’s bar', not m.is_visible('#ov .bkb')); go(m, 'home')
            # a swipe from the edge goes back
            def swipe(x0, x1): c = m.context.new_cdp_session(m); T = lambda t, x: c.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [] if x is None else [{'x': x, 'y': 400}]}); T('touchStart', x0); [(T('touchMove', x0 + (x1 - x0) * i / 8), m.wait_for_timeout(16)) for i in range(1, 9)]; T('touchEnd', None); m.wait_for_timeout(900)
            go(m, 'set'); m.wait_for_selector('#sh-set'); m.click('#sh-set [data-a=fold][data-k=look]'); m.wait_for_timeout(200); m.evaluate("document.querySelector('#sh-set [data-a=backs]').click()"); m.wait_for_selector('#sh-backs'); ok('a page behind a page has its own arrow', m.is_visible('#ov .bkb')); swipe(5, 300); ok('the swipe goes back one page', m.is_visible('#sh-set')); swipe(5, 300); ok('and then home', state(m)['at'] == 'home')
            go(m, 'new', g='stack', alone=True); m.wait_for_selector('#tram iframe'); fr(m).wait_for_selector('[data-r=start]'); m.wait_for_timeout(500); shot(m, 'app-stack-lobby'); swipe(5, 300); ok('out of a waiting room, too', state(m)['at'] == 'home'); go(m, 'new', g='flap', alone=True); m.wait_for_selector('#tram iframe'); f = fr(m); f.wait_for_selector('[data-r=start]'); f.click('[data-r=start]'); f.wait_for_function("__q.st==='play'"); m.wait_for_timeout(300); swipe(5, 300); ok('but never out of a running game', state(m)['at'] == 'game'); go(m, 'home')
        if want('together'):
            a, c, w = phone('ann'), phone('ben'), phone('web', app=False); [go(x, 'me', name=n, a=q) for x, n, q in ((a, 'Ann', 'fox'), (c, 'Ben', 'owl'))]; [x.wait_for_function('__g.Srv.up()==1') for x in (a, c, w)]
            go(a, 'new', g='golf'); a.wait_for_timeout(700); code = state(a)['game']['code']; ok('a table with a code', re.match(r'^[A-Z]{4}$', code)); shot(a, 'app-golf-lobby'); w.wait_for_timeout(300); ok('strangers on the website don’t see it', not w.is_visible('#cards .note'))
            w.click('#tabs [data-k=play]'); w.click('#betat .tile[data-g=stack]'); w.wait_for_timeout(900); st = state(c); ok('strangers’ tables don’t show in the app', st['cards'] == [] and st['at'] == 'home')
            go(c, 'join', code=code.lower()); c.wait_for_function("__g.view==='lobby'", timeout=6000); c.wait_for_timeout(500); ok('in with the code', [x['name'] for x in state(a)['game']['people']] == ['Ben'], state(a)['game']); a.click('#seats [data-a=unseat] >> nth=0'); a.wait_for_timeout(400); a.click('#go'); c.wait_for_function("__g.view==='table'"); a.wait_for_timeout(500); shot(a, 'app-golf-two')
            for x in (a, c): x.evaluate("(()=>{var i=__g.seat();[0,1].forEach(p=>__g.act({t:'flip',p:p}))})()"); x.wait_for_timeout(500)
            go(a, 'home'); go(c, 'home'); a.wait_for_timeout(500); ta, tc = state(a)['cards'][0], state(c)['cards'][0]; ok('the home screens know whose turn it is', ta['turn'] != tc['turn'] and ta['with'][-1]['name'] in ('Ben', 'Tiny'), (ta, tc))
            a.evaluate("void IOSAPP.go('friends')"); a.wait_for_function("(__got||[]).filter(o=>o.t==='state').pop().pals.length===1", timeout=8000); z1 = state(a)['pals'][0]; ok('a friend after the first game', z1['name'] == 'Ben' and z1['days'] == 1, z1)
            go(a, 'fav', k=z1['k']); go(a, 'group', n='Game night', m=[z1['k']]); a.wait_for_timeout(300); st = state(a); ok('favorites and groups', st['pals'][0]['fav'] == 1 and st['groups'] == [{'i': 0, 'n': 'Game night', 'm': [z1['k']]}], st['groups']); go(a, 'group', i=0, m=[]); a.wait_for_timeout(200); ok('...and gone', state(a)['groups'] == [])
            for g in ('lid', 'hatch', 'splash', 'moth', 'cake', 'crumb', 'doodle', 'sol'):
                n = len(got(a, 'share')); go(a, 'invite', g=g); a.wait_for_function("n=>(__got||[]).filter(o=>o.t==='share').length>n", arg=n, timeout=12000); code = state(a)['game']['code']; ok(g + ': the invite has the code', code in got(a, 'share')[-1]['text'] and 't=' + code in got(a, 'share')[-1]['text'], got(a, 'share')[-1]); f = fr(a); f.wait_for_selector('#panel .ppl'); shot(a, 'app-' + g + '-room')
                c.wait_for_function("(__got||[]).filter(o=>o.t==='state').pop().open.length===1", timeout=8000); o = state(c)['open'][0]; ok(g + ': a friend sees the open table', o['g'] == g and o['code'] == code and o['with'][0]['name'] == 'Ann', o); ok(g + ': strangers don’t', w.evaluate("!document.querySelector('#cards .note') || !document.querySelector('#cards').textContent.includes('Ann')"))
                go(c, 'join', code=code); c.wait_for_selector('#tram iframe', timeout=8000); h = fr(c); f.wait_for_function("__q.S.P.filter(p=>p.on).length===2"); f.click('[data-r=start]'); f.wait_for_function("__q.st==='play'"); h.wait_for_function("__q.st==='play'"); a.wait_for_timeout(1200); g != 'hatch' or [x.click('[data-r=ok]') for x in (f, h)] and f.wait_for_function("__q.S.D.stage==='play'"); [x.click('[data-r=shut]') for x in (f, h) if x.query_selector('[data-r=shut]')]; a.wait_for_timeout(400); shot(a, 'app-' + g); shot(c, 'app-' + g + '-b')
                if g == 'doodle': f.evaluate("__q.send({op:'pick',i:0})"); f.wait_for_timeout(200); f.evaluate("__q.send({op:'ink',s:'11AAAAAQAQ'})"); f.evaluate("__q.send({op:'post'})"); h.wait_for_function("Object.values(__q.S.D.A).some(x=>x.done)"); k = f.evaluate('__q.ME'); h.evaluate("([k,w])=>__q.send({op:'guess',k:k,w:w})", [k, __import__('base64').b64decode('c2hpdA==').decode()]); h.wait_for_timeout(500); ok('doodle: a rude guess doesn’t get through', f.evaluate("k=>JSON.stringify(__q.S.D.A[k].G)", k) == '{}'); shot(c, 'app-doodle-guess'); ok('doodle: whoever draws can be reported', [x['name'] for x in state(c)['game']['people']] == ['Ann'])
                for x in (a, c): go(x, 'home'); x.wait_for_timeout(300); ok(g + ': home', state(x)['at'] == 'home')
            go(a, 'new', g='cafe'); a.wait_for_selector('#tram iframe'); f = fr(a); f.wait_for_selector('#panel .code'); code = state(a)['game']['code']; shot(a, 'app-cafe-room'); go(c, 'join', code=code); c.wait_for_selector('#tram iframe', timeout=6000); h = fr(c); h.wait_for_selector('.ppl'); a.wait_for_timeout(400); q = state(a)['game']['people']; ok('the other games join by code too', len(q) == 1 and q[0]['name'] == 'Ben', q)
            f.click('[data-r=start]'); f.wait_for_function("__q.st==='play'"); [x.click('[data-r=shut]') for x in (f, h) if x.query_selector('[data-r=shut]')]; a.wait_for_timeout(300); shot(a, 'app-cafe')
            g, me = (f, a) if f.evaluate("__q.S.D.giver===__q.ME") else (h, c); g.evaluate("w=>__q.send({op:'clue',w:w,c:1,n:__q.S.D.n})", __import__('base64').b64decode('c2hpdA==').decode()); g.wait_for_function("document.querySelector('#toast').textContent.includes('another word')"); ok('a rude clue doesn’t get through', g.evaluate("__q.S.D.stage") == 'clue')
            go(a, 'sleep'); a.wait_for_timeout(300); ok('in the background the line is closed', h.evaluate("__q.S.P.filter(p=>p.name==='Ann')[0].on") is False and a.evaluate('__g.Srv.up()') == 0); go(a, 'wake'); f.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); a.wait_for_function('__g.Srv.up()==1'); h.wait_for_function("__q.S.P.filter(p=>p.name==='Ann')[0].on"); ok('and opens again', True)
            ok('report', go(a, 'report', k=q[0]['k'], name='Ben', why='Rude words', text='test', code=code, g='cafe') == 'ok'); ok('hide', go(a, 'hide', k=q[0]['k']) == 'ok'); go(a, 'home'); go(c, 'home'); a.wait_for_timeout(300); go(a, 'new', g='golf'); a.wait_for_timeout(600); code = state(a)['game']['code']; go(c, 'join', code=code); c.wait_for_timeout(1500); ok('hidden players stay out', c.evaluate('__g.view') == 'home' and state(a)['game']['people'] == []); ok('and are told only that there is nothing', any('Finding' in x['m'] for x in got(c, 'toast')))
            st = state(a); ok('the app knows who is hidden', [x['name'] for x in st['hid']] == ['Ben'] and st['met'] == [], (st['hid'], st['met'])); ok('and shows them again', go(a, 'hide', k=q[0]['k'], on=False) == 'ok' and (a.wait_for_timeout(150) or [x['name'] for x in state(a)['met']]) == ['Ben'])
            c.evaluate("void IOSAPP.go('erase')"); c.wait_for_timeout(1500); ok('erase everything: a new player', state(c)['me']['name'] != 'Ben' and len(got(c, 'boot')) == 1 and got(c, 'boot')[0]['empty'], state(c)['me'])
        if want('small'):  # the smallest iPhone, under the app's own bar
            m = phone('small', w=375, h=603, offline=True)
            go(m, 'player'); m.wait_for_selector('#antt'); shot(m, 'small-player'); m.click('#antt [data-k="3"]'); m.wait_for_timeout(200); m.click('#antg button >> nth=3'); m.wait_for_timeout(200); ok('the player window stays open', m.is_visible('#antg')); shot(m, 'small-hat'); was = state(m)['me']['a']; m.click('[data-a=namego]'); m.wait_for_timeout(400); st = state(m); ok('a new hat, saved, and home again', st['me']['a'] != was and st['at'] == 'home', st['me'])
            for g in ('golf', 'shanghai'): go(m, 'new', g=g, alone=True); m.wait_for_timeout(200); m.click('#go'); m.wait_for_timeout(700); shot(m, 'small-' + g); ok(g + ' fits a small iPhone', m.evaluate("(()=>{var r=document.querySelector('#mine').getBoundingClientRect();return r.bottom<=innerHeight+1&&r.top>0})()")); go(m, 'home')
        ok('no errors', not E, E); b.close()
finally: game.kill()
print('ALL OK' if not bad else str(bad) + ' FAILED'); sys.exit(1 if bad else 0)
