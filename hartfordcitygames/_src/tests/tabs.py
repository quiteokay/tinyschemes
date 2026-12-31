# The three tabs of the public app, the filter, Android's Back button, and friends after a game. Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
import sys; sys.path.insert(0,'tests')
from lib import *
port=serve(); U=f'http://127.0.0.1:{port}/?srv=http://127.0.0.1:8799'; bad=0; AN='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,q='',ua=UA):
        c=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,user_agent=ua); m=c.new_page(); m.on('pageerror',lambda e:E.append(n+': '+str(e))); m.add_init_script("localStorage.setItem('golf.srvkeep','1')"); m.goto(U+q); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(600); return m
    def pick(m,n):
        if not m.is_visible('#gname'): m.click('#home [data-a=set]'); m.click('#ov [data-a=name]'); m.wait_for_timeout(200)
        m.fill('#gname',n); m.click('[data-a=namego]'); m.wait_for_timeout(500)
    a=ph('a'); go=lambda m,k:(m.click(f'#tabs [data-k={k}]'),m.wait_for_timeout(300)); seen=lambda q:a.locator(q+':visible').count()
    ok('home: a code and new games',a.is_visible('#hcode') and a.locator('#newr .tile').count()==6 and not seen('#betat .tile')); a.click('[data-a=tab]:has-text("All games")'); a.wait_for_timeout(300); ok('all games: the tab Play',seen('#betat .tile')==16 and not a.is_visible('#hcode'))
    a.click('#filt [data-k="1"]'); one=seen('#betat .tile'); a.click('#filt [data-k="8"]'); eight=seen('#betat .tile'); ok(f'alone {one}, eight {eight}: no Golf',one==11 and eight==11 and not a.is_visible('#betat [data-g=golf]')); a.click('[data-a=slow]'); ok('eight with time: '+str(seen('#betat .tile')),seen('#betat .tile')==3 and a.locator('#betat h2:visible').count()==2); a.click('[data-a=slow]'); a.click('#filt [data-k="8"]'); ok('tap again: all of them',seen('#betat .tile')==16)
    go(a,'friends'); ok('no friends yet',a.is_visible('#palno') and not a.is_visible('#palp')); go(a,'home'); pick(a,'Ann'); ok('my picture in the corner',a.locator('#home .ic.me .av').count()==1)
    a.click('.tile[data-g=stack]'); a.frame_locator('#tram iframe').locator('.code').wait_for(); code=a.frame_locator('#tram iframe').locator('.code').inner_text(); c=ph('c'); pick(c,'Ben'); c.fill('#hcode',code); c.press('#hcode','Enter'); c.frame_locator('#tram iframe').locator('.code').wait_for(timeout=9000); ok('the code opens a stranger’s table',True); a.wait_for_timeout(500); a.frame_locator('#tram iframe').locator('[data-r=start]').click(); a.wait_for_timeout(1200)
    a.reload(); a.wait_for_function('__g.Srv.up()==1'); a.wait_for_timeout(600); go(a,'friends'); a.wait_for_timeout(900); ok('friends: '+a.inner_text('#pals').replace('\n',' '),'Ben' in a.inner_text('#pals') and '1 day together' in a.inner_text('#pals')); a.click('#pals .seat'); a.wait_for_timeout(300); ok('tap a friend','Hide this player' in a.inner_text('#ov')); a.click('[data-a=hidep]'); a.wait_for_timeout(500); ok('hidden friends leave the list',a.is_visible('#palno'))
    d=ph('d',ua=AN); go(d,'play'); d.evaluate('history.back()'); d.wait_for_timeout(500); ok('Android: Back goes to Home',d.is_visible('#hcode')); go(d,'friends'); d.click('#home [data-a=set]'); d.wait_for_timeout(200); d.evaluate('history.back()'); d.wait_for_timeout(300); ok('first the window',not d.is_visible('#ov') and d.is_visible('#palno')); d.evaluate('history.back()'); d.wait_for_timeout(500); ok('then Home',d.is_visible('#hcode')); ok('no errors',not E); print(E); b.close()
sys.exit(bad)
