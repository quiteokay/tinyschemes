# saving an account by email. Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1 (it hands the code to the test instead of mailing it)
import sys,random; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); bad=0; R=str(random.randrange(10**8)); Q=RELAY+'&srv=http://127.0.0.1:8799'; U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{Q}'
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,u,de=False):
        m=phone(b,E,n,402,752,sa=True); m.on('dialog',lambda d:d.accept()); m.context.add_init_script("localStorage.setItem('golf.tutDone.sh','true')"+(";localStorage.setItem('golf.lang','\"de\"')" if de else '')); m.goto(u); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(500); return m
    T=lambda m:m.inner_text('#toast')
    def mail(m,a): m.fill('#mailin',a); m.click('[data-a=mailgo]'); m.wait_for_selector('#c6'); return m.evaluate('__g.code6')
    K=lambda m:m.evaluate("(JSON.parse(localStorage['golf.fam']||'null'))||JSON.parse(localStorage['golf.me']).k")
    # a guest saves
    g=ph('guest',U('')); ok('new player can sign in instead',g.is_visible('#ov [data-a=save]')); g.fill('#gname','Betty'); g.locator('.pets [data-k=owl]').click(); g.click('[data-a=namego]'); k=K(g)
    g.evaluate("k=>localStorage.setItem('golf.ledger',JSON.stringify({['WINS.'+k.slice(-6)+'#0']:{t:Date.now(),g:'golf',p:[[k,'Betty',5,0],['mom','Mom',9,0]]}}))",k); g.reload(); g.wait_for_function('__g.Srv.up()==1'); g.wait_for_timeout(900); g.click('[data-a=set]'); g.wait_for_timeout(300); g.locator('[data-a=save]').scroll_into_view_if_needed(); g.screenshot(path='t/ac0.png'); g.click('[data-a=save]'); g.wait_for_timeout(300); g.screenshot(path='t/ac1.png')
    g.fill('#mailin','nonsense'); g.click('[data-a=mailgo]'); g.wait_for_timeout(200); ok('bad address: '+T(g),g.is_visible('#mailin') and 'right' in T(g)); c=mail(g,f' Betty{R}@Example.com '); g.wait_for_timeout(300); g.screenshot(path='t/ac2.png')
    w='000000' if c!='000000' else '111111'; g.fill('#c6',w); g.wait_for_timeout(600); ok('wrong code: '+T(g),'isn’t right' in T(g)); g.fill('#c6',c); g.wait_for_timeout(900); ok('saved: '+T(g),'Saved' in T(g) and g.evaluate('__g.saved')==f'betty{R}@example.com'); g.wait_for_timeout(4500); g.click('[data-a=set]'); g.wait_for_timeout(200); ok('settings show the account',g.locator('[data-a=acct]').count()==1 and g.locator('[data-a=save]').count()==0); g.click('[data-a=acct]'); g.wait_for_timeout(300); g.screenshot(path='t/ac3.png'); g.click('#ov .dnb')
    # her new phone
    h=ph('new phone',U('')); h.click('#ov [data-a=save]'); h.wait_for_timeout(300); h.screenshot(path='t/ac4.png'); c=mail(h,f'betty{R}@example.com'); h.fill('#c6',c[:3]+' '+c[3:]); h.wait_for_selector('#hello:has-text("Betty")'); h.wait_for_function('__g.Srv.up()==1'); h.wait_for_timeout(1200); ok('new phone is Betty the owl, wins and all: '+T(h),K(h)==k and h.evaluate("Object.keys(__g.led).length")==1 and h.locator('#hello img[src*=av-owl]').count()==1 and 'Welcome back' in T(h)); h.screenshot(path='t/ac5.png')
    h.click('[data-a=set]'); h.click('[data-a=name]'); h.fill('#gname','Bette'); h.click('[data-a=namego]'); h.wait_for_timeout(800); g.reload(); g.wait_for_timeout(1500); ok('new name reaches the first phone','Bette' in g.inner_text('#hello'))
    x=ph('someone else',U('')); x.click('#ov [data-a=namego]'); x.wait_for_timeout(1500); ok('strangers never get her wins',x.evaluate("Object.keys(__g.led).filter(i=>i.startsWith('WINS')).length")==0)
    # family
    m=ph('mom',U('mom/')); m.click('[data-a=set]'); m.click('[data-a=save]'); c=mail(m,f'mom{R}@example.com'); m.fill('#c6',c); m.wait_for_timeout(1000); r=T(m); fresh='Saved' in r; ok('Mom saves: '+r,fresh or 'already saved' in r)
    if fresh:
        n=ph('mom, plain address',U('')); n.click('#ov [data-a=save]'); c=mail(n,f'mom{R}@example.com'); n.fill('#c6',c); n.wait_for_selector('#hello:has-text("Mom")'); n.reload(); n.wait_for_timeout(900); ok('Mom without her link is Mom, no present again','Hi, Mom' in n.inner_text('#hello') and not n.is_visible('#gift') and not n.is_visible('#ov')); n.click('[data-a=set]'); n.click('[data-a=acct]'); n.click('[data-a=signout]'); n.wait_for_selector('#gname'); ok('signed out: a new guest','fam' not in n.evaluate("Object.keys(localStorage).join()"))
        a=ph('anthony',U('anthony/')); a.click('[data-a=set]'); a.click('[data-a=save]'); c=mail(a,f'mom{R}@example.com'); a.fill('#c6',c); a.wait_for_timeout(900); ok('Mom’s email on Anthony’s link: '+T(a),'another player' in T(a) and 'Anthony' in a.inner_text('#hello'))
        m2=ph('mom2',U('mom/')); m2.click('[data-a=set]'); m2.click('[data-a=save]'); c=mail(m2,f'other{R}@example.com'); m2.fill('#c6',c); m2.wait_for_timeout(900); ok('second email for Mom: '+T(m2),'already saved' in T(m2))
        m.click('[data-a=set]'); m.click('[data-a=acct]'); m.click('[data-a=acctdel]'); m.wait_for_timeout(1500); ok('Mom deletes: still Mom, not saved','Hi, Mom' in m.inner_text('#hello') and m.evaluate('__g.saved')=='')
    # Betty deletes, the other phone falls back to guest
    h.click('[data-a=set]'); h.click('[data-a=acct]'); h.click('[data-a=acctdel]'); h.wait_for_timeout(1800); ok('deleted, plays on as a guest','Bette' in h.inner_text('#hello') and h.evaluate('__g.saved')==''); g.reload(); g.wait_for_timeout(4000); ok('other phone too',g.evaluate('__g.saved')=='' and 'Bette' in g.inner_text('#hello'))
    d=ph('de',U(''),True); d.click('#ov [data-a=save]'); d.wait_for_timeout(300); d.screenshot(path='t/ac6.png'); c=mail(d,f'de{R}@example.com'); d.wait_for_timeout(300); d.screenshot(path='t/ac7.png'); d.fill('#c6',c); d.wait_for_timeout(700); d.click('[data-a=set]'); d.click('[data-a=acct]'); d.wait_for_timeout(200); d.screenshot(path='t/ac8.png'); print('untranslated',[s for s in d.evaluate('Object.keys(__g.I18N.miss)') if len(s)>12])
    print('page errors:',E); print('FAILED' if bad or E else 'ALL GOOD'); b.close()
finally: br.kill()
import cv2,numpy as np
cv2.imwrite('t/s_ac.png',np.hstack([cv2.resize(cv2.imread(f't/ac{i}.png'),(402,752),interpolation=cv2.INTER_AREA) for i in (0,1,2,3,4,7)]))
