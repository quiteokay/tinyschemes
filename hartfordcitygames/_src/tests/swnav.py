import sys; sys.path.insert(0,'t')
from lib import *
import shutil,time
port=serve(); ok=lambda n,c:print('ok  ' if c else 'FAIL',n)
P='/home/claude/golf/dist/hartfordcitygames/mom/index.html'; keep=open(P).read()
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'m',402,752); L=f'http://127.0.0.1:{port}/hartfordcitygames/mom/'; m.goto(L); m.evaluate("navigator.serviceWorker.register('/hartfordcitygames/sw.js',{scope:'/hartfordcitygames/'}).then(()=>navigator.serviceWorker.ready).then(()=>1)"); m.wait_for_timeout(800); m.reload(); m.wait_for_timeout(800)
    H.delay=0; o=H.do_GET
    def slow(self):
        if self.path.split('?')[0].endswith('/mom/'): time.sleep(H.delay)
        return o(self)
    H.do_GET=slow; H.delay=3; t=time.time(); m.reload(wait_until='domcontentloaded'); d=time.time()-t; ok(f'slow network (3 s): page there after {d:.2f} s',d<1); H.delay=0; m.wait_for_timeout(3300)
    open(P,'w').write(keep.replace('<title>','<title>NEW ')); m.goto(L); ok('saved one first',not m.title().startswith('NEW')); m.wait_for_timeout(800); m.goto(L); ok('new one next time',m.title().startswith('NEW'))
    open(P,'w').write(keep.replace('<title>','<title>UPD ')); m.goto(L+'?v=9.9'); ok('an update comes from the network right away',m.title().startswith('UPD')); m.wait_for_timeout(300); ok('address cleaned: '+m.url[-20:],'v=' not in m.url)
    m.context.set_offline(True); m.goto(L); ok('offline opens',m.title().startswith('UPD')); print(E); b.close()
finally: open(P,'w').write(keep)
