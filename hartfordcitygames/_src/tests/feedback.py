# Send feedback in Settings. Needs the server like account.py; it hands the finished email back instead of sending it
import sys,json,base64
from lib import *
port=serve(); br=broker(); bad=0; Q=RELAY+'&srv=http://127.0.0.1:8799'; U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{Q}'
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,u,de=False):
        m=phone(b,E,n,402,752,sa=True); m.context.add_init_script("localStorage.setItem('golf.tutDone.sh','true')"+(";localStorage.setItem('golf.lang','\"de\"')" if de else '')); m.goto(u); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(500); return m
    T=lambda m:m.inner_text('#toast'); S=lambda m:m.evaluate("[...document.querySelectorAll('[data-a=set]')].filter(e=>e.offsetParent).pop().click()")
    m=ph('mom',U('mom/')); S(m); m.click('[data-a=fb]'); m.wait_for_timeout(300); m.screenshot(path='t/fb0.png'); m.click('[data-a=fbgo]'); m.wait_for_timeout(200); ok('empty: '+T(m),'Write something' in T(m))
    m.fill('#fbt','The cards are\ntoo small <b>&</b> “ü” 🂡'); m.click('#ov .cl'); S(m); m.click('[data-a=fb]'); ok('text is kept',m.input_value('#fbt').startswith('The cards')); m.fill('#fbm','x'); m.click('[data-a=fbgo]'); m.wait_for_timeout(200); ok('bad address: '+T(m),'right' in T(m)); m.fill('#fbm',''); m.click('[data-a=fbgo]'); m.wait_for_function('__g.fb'); f=m.evaluate('__g.fb'); print(f['subject'],'|',f['text']); ok('sent from home: '+T(m),'Thank you' in T(m) and f['subject'].startswith('HC Games, Mom: The cards are too small') and 'reply_to' not in f and '<b>&</b> “ü” 🂡' in f['text'] and 'attachments' not in f)
    m.evaluate("setTimeout(()=>{throw new Error('test trouble')})"); m.wait_for_timeout(100); E.clear()
    m.click('.tile[data-g=shanghai]'); m.wait_for_timeout(500); m.click('#go'); m.wait_for_timeout(1200); S(m); m.click('[data-a=fb]'); m.fill('#fbt','At the table'); m.fill('#fbm','mom@example.com'); m.wait_for_timeout(200); m.screenshot(path='t/fb1.png'); m.click('[data-a=fbgo]'); m.wait_for_function("__g.fb.subject.includes('At the table')"); f=m.evaluate('__g.fb'); g=json.loads(base64.b64decode(f['attachments'][0]['content'])); ok('the game comes along',g['code']==m.evaluate('__g.T.code') and g['hands']==m.evaluate('__g.T.hands')); ok('answer goes to her; the error is there',f['reply_to']=='mom@example.com' and 'test trouble' in f['text'] and 'at a table: shanghai' in f['text']); print(len(json.dumps(g)),'characters of game')
    for i in range(4):
        S(m); m.click('[data-a=fb]'); m.fill('#fbt',f'again {i}'); m.click('[data-a=fbgo]'); m.wait_for_timeout(500)
    ok('the sixth is refused, text kept: '+T(m),'Too many' in T(m) and m.input_value('#fbt')=='again 3')
    n=ph('off',U('anthony/')); S(n); n.click('[data-a=fb]'); n.fill('#fbt','no net'); n.context.set_offline(True); n.click('[data-a=fbgo]'); n.wait_for_timeout(500); ok('offline: '+T(n),'connection' in T(n) and n.input_value('#fbt')=='no net')
    d=ph('de',U('lena/'),True); S(d); d.wait_for_timeout(200); d.locator('[data-a=fb]').scroll_into_view_if_needed(); d.screenshot(path='t/fb2.png'); d.click('[data-a=fb]'); d.wait_for_timeout(300); d.screenshot(path='t/fb3.png'); print('untranslated',d.evaluate('Object.keys(__g.I18N.miss)'))
    print('page errors:',[e for e in E if 'trouble' not in e and 'ERR_INTERNET' not in e]); print('FAILED' if bad else 'ALL GOOD'); b.close()
finally: br.kill()
import cv2,numpy as np
cv2.imwrite('t/s.png',np.hstack([cv2.resize(cv2.imread(f't/fb{i}.png'),(402,752),interpolation=cv2.INTER_AREA) for i in range(4)]))
