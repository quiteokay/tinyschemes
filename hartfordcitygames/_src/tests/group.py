# the trial with accounts and groups, against a local server (cd server; npx wrangler dev --port 8799 --var DEV:1)
import sys,json; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); B=f'http://127.0.0.1:{port}/hartfordcitygames/'; T=B+'trial/'; bad=0
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
SH="()=>{window.__s=[];navigator.share=o=>{__s.push(o.text);return Promise.resolve()}}"
loc=lambda x:x[x.index('https://'):].split()[0].replace('https://tinyschemes.com/hartfordcitygames/',B)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,u,sa=True,ctx=None):
        if ctx: m=ctx.new_page()
        else: m=phone(b,E,n,402,752,sa=sa,ready=False); m.context.add_init_script("['','.sh'].forEach(x=>localStorage.setItem('hct.tutDone'+x,'true'))")
        m.on('dialog',lambda d:d.accept()); m.goto(u); m.wait_for_timeout(900); return m
    # Anthony, with an old win history in the family's version
    o=phone(b,E,'old',402,752); o.goto(B+'anthony/?'+RELAY); o.wait_for_timeout(1500); o.evaluate("()=>{const t=Date.now();localStorage.setItem('golf.ledger',JSON.stringify({'OLDG.1#0':{t,g:'golf',p:[['anthony','Anthony',10,0],['mom','Mom',20,0]]}}))}"); o.reload(); o.wait_for_timeout(6500)
    a=ph('anthony',T+'?as=anthony&'+RELAY); a.screenshot(path='t/gr0.png'); ok('Anthony is greeted by name',a.input_value('#gname')=='Anthony'); a.click('[data-a=gnext]'); a.screenshot(path='t/gr1.png'); ok('group name ready',a.input_value('#gn')=='Hartford City'); a.click('[data-a=gmake]'); a.wait_for_selector('#grpb:not(.hid)'); a.wait_for_timeout(700)
    ok('is Anthony in the group',a.evaluate("JSON.parse(localStorage.getItem('hct.me')).k")=='anthony'); ok('address clean',a.url==T); a.goto(T+'?'+RELAY); a.wait_for_timeout(5500); ok('old wins came along',a.evaluate("Object.keys(__g.led).join()")=='OLDG.1#0'); a.screenshot(path='t/gr2.png')
    a.evaluate(SH); a.click('#grpb'); a.wait_for_timeout(300); a.screenshot(path='t/gr3.png'); a.click('[data-a=gspot][data-k=mom]'); a.wait_for_function('__s.length==1'); L=loc(a.evaluate('__s[0]')); print(a.evaluate('__s[0]')); ok('personal link',L.endswith('&k=mom'))
    m=ph('mom',L); m.screenshot(path='t/gr4.png'); m.click('[data-a=gjoin]'); m.wait_for_selector('#grpb:not(.hid)'); m.wait_for_timeout(900); ok('Mom is Mom',m.evaluate("JSON.parse(localStorage.getItem('hct.me')).k")=='mom' and 'Mom' in m.inner_text('#hello')); ok('Anthony sees her arrive',a.locator('#sh-grp .seat .nm:has-text("Mom")').count()==1 and a.locator('[data-a=gspot][data-k=mom]').count()==0)
    ok('wins reach Mom, read from the group',m.evaluate("Object.keys(__g.led).join()")=='OLDG.1#0')
    x=ph('thief',L); x.click('[data-a=gjoin]'); x.wait_for_timeout(900); ok('used link refused: '+x.inner_text('#toast'),'any more' in x.inner_text('#toast') and x.locator('#gname').count()==0)
    a.click('#ov .dnb'); a.click('.tile[data-g=shanghai]'); a.wait_for_timeout(1200); m.wait_for_timeout(500); ok('Mom sees the table',m.locator('#cards [data-a=join]').count()==1); a.click('[data-a=invite]'); I=a.evaluate('__s.at(-1)'); print(I)
    f=ph('friend',loc(I)); f.screenshot(path='t/gr5.png'); f.fill('#gname','Betty'); f.locator('.pets [data-k=owl]').click(); f.click('[data-a=gjoin]'); f.wait_for_timeout(4000); ok('friend lands at the table, as an owl',f.is_visible('#lobby') and 'Betty' in a.inner_text('#seats') and a.locator('#seats img[src*=av-owl]').count()==1)
    m.click('#cards [data-a=join]'); m.wait_for_timeout(1800); ok('all three sit',a.evaluate("__g.T.seats.filter(s=>!s.ai).length")==3); a.click('#go'); a.wait_for_timeout(1200); H=lambda q:q.evaluate("JSON.stringify(__g.T.hands)"); ok('same cards everywhere',H(a)==H(m)==H(f))
    m.reload(); m.wait_for_timeout(1500); ok('saved game comes back',m.locator('[data-a=resume]').count()==1); m.click('[data-a=resume]'); m.wait_for_timeout(900); ok('same game',H(a)==H(m))
    # Anthony's computer
    a.evaluate("document.querySelector('[data-a=set]').click()"); a.wait_for_timeout(300); a.screenshot(path='t/gr6.png'); a.click('[data-a=gdevs]'); a.wait_for_function("/[A-Z0-9]{4} [A-Z0-9]{4}/.test(document.querySelector('#sh-devs').innerText)"); a.screenshot(path='t/gr7.png'); c=a.evaluate("/[A-Z0-9]{4} [A-Z0-9]{4}/.exec(document.querySelector('#sh-devs').innerText)[0]")
    d=ph('computer',T); d.click('[data-a=gdev]'); d.fill('#gd',c.lower()); d.screenshot(path='t/gr8.png'); d.click('[data-a=gsign]'); d.wait_for_selector('#grpb:not(.hid)'); d.wait_for_timeout(1200); ok('computer is Anthony, wins included, game offered',d.evaluate("JSON.parse(localStorage.getItem('hct.me')).k")=='anthony' and d.evaluate("Object.keys(__g.led).length")==1 and d.locator('#cards [data-a=join]').count()==1)
    # iPhone: Safari hands over to the Home Screen app
    s=ph('safari',loc(I).split('&t=')[0],sa=False); s.fill('#gname','Carl'); s.click('[data-a=gjoin]'); s.wait_for_timeout(2500); ok('install steps offered',s.is_visible('#sh-inst')); s.wait_for_function("location.search.startsWith('?d=')"); h=ph('homescreen',s.url); h.wait_for_selector('#grpb:not(.hid)'); h.wait_for_timeout(900); ok('Home Screen app knows Carl',"Carl" in h.inner_text('#hello')); h.goto(s.url); h.wait_for_timeout(900); ok('and still does on the next start','Carl' in h.inner_text('#hello')); z=ph('late',s.url); ok('used code: asks for a new one',z.is_visible('#gd'))
    # own name
    h.click('[data-a=set]'); h.click('[data-a=name]'); h.fill('#gname','Carlo'); h.locator('.pets [data-k=fox]').click(); h.click('[data-a=namego]'); h.wait_for_timeout(1500); s.reload(); s.wait_for_timeout(1500); ok('new name on the other device too','Carlo' in s.inner_text('#hello'))
    # another group, kept apart
    h.click('#grpb'); h.wait_for_timeout(300); h.click('[data-a=gadd]'); h.fill('#gn','Chess Club'); h.click('[data-a=gmake]'); h.wait_for_timeout(2200); ok('second group is empty',h.inner_text('#grpb b')=='Chess Club' and h.evaluate("Object.keys(__g.led).length")==0 and h.locator('#cards [data-a=join]').count()==0); h.click('#grpb'); h.wait_for_timeout(300); h.screenshot(path='t/gr9.png'); h.click('[data-a=gswitch]'); h.wait_for_timeout(2500); ok('and back',h.inner_text('#grpb b')=='Hartford City' and h.evaluate("Object.keys(__g.led).length")==1)
    # remove Betty in the middle of the game
    a.click('#ov .dnb'); a.evaluate("document.querySelector('#grpb').click()"); a.wait_for_timeout(300); k=a.evaluate("[...document.querySelectorAll('#sh-grp .seat')].find(e=>/Betty/.test(e.innerText)).querySelector('[data-a=gkick]').dataset.k"); a.click(f'[data-a=gkick][data-k="{k}"]'); a.wait_for_timeout(2500); ok('Betty is out',f.is_visible('#sh-gnew') and a.locator('#sh-grp .nm:has-text("Betty")').count()==0); f.screenshot(path='t/gr10.png')
    a.click('#ov .dnb'); n=a.evaluate("__g.T.n"); a.evaluate("()=>{const S=__g.G.clone(__g.T);S.n++;__g.set(S,true)}"); m.wait_for_timeout(700); ok('the game goes on without her',m.evaluate("__g.T.n")>n)
    # new invite link, leave, delete
    a.evaluate("document.querySelector('#grpb').click()"); a.click('[data-a=gfresh]'); a.wait_for_timeout(700); y=ph('late2',loc(I).split('&t=')[0]); y.click('[data-a=gjoin]'); y.wait_for_timeout(900); ok('old invite is dead','any more' in y.inner_text('#toast')); a.click('[data-a=ginv]'); N=a.evaluate('__s.at(-1)'); print(N); y.goto(B+'version.json'); y.goto(loc(N)); y.wait_for_timeout(900); y.click('[data-a=gjoin]'); y.wait_for_selector('#grpb:not(.hid)'); ok('new one works',True)
    y.wait_for_timeout(800); y.click('[data-a=set]'); y.click('[data-a=gdevs]'); y.wait_for_timeout(400); y.click('[data-a=gdel]'); y.wait_for_selector('#sh-hello'); ok('account deleted, back to the start',y.evaluate("localStorage.getItem('hct.acct')") is None)
    # server away
    q=ph('de',T); q.evaluate("localStorage.setItem('hct.lang','\"de\"')"); q.reload(); q.wait_for_timeout(600); q.screenshot(path='t/gr11.png'); q.click('[data-a=gnext]'); q.fill('#gn','Skat'); q.click('[data-a=gmake]'); q.wait_for_selector('#grpb:not(.hid)'); q.wait_for_timeout(900); q.click('#grpb'); q.wait_for_timeout(300); q.screenshot(path='t/gr12.png'); q.click('#ov .dnb'); q.click('[data-a=set]'); q.click('[data-a=gdevs]'); q.wait_for_timeout(600); q.screenshot(path='t/gr13.png'); print('untranslated:',q.evaluate("Object.keys(__g.I18N.miss)"))
    ok('family’s version untouched on the same phone',o.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('hct.')).length")==0 and 'Anthony' in o.inner_text('#hello')); print('page errors:',E); print('FAILED' if bad or E else 'ALL GOOD'); b.close()
finally: br.kill()
