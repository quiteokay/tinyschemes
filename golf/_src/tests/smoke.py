import sys; sys.path.insert(0,'t')
from lib import *
port=serve()
with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    for n in ('','mom/','anthony/','heidi/','satia/','ayman/','lena/'):
        m=phone(b,E,n); bad=[]; m.on('response',lambda r:bad.append(r.url) if r.status>=400 else None); m.goto(f'http://127.0.0.1:{port}/golf/{n}'); m.wait_for_timeout(700)
        if n: m.click('[data-a=new]'); m.click('#go'); m.wait_for_timeout(500); m.locator('#mine .card').nth(0).click(); m.locator('#mine .card').nth(1).click(); m.wait_for_timeout(500)
        print(n or 'base',m.title(),'|',m.inner_text('#msg') if n else m.inner_text('.sheet h2'),bad); m.context.close()
    print(E); b.close()
