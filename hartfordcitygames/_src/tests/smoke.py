import sys; sys.path.insert(0,'t')
from lib import *
port=serve(); B=f'http://127.0.0.1:{port}'
with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    for n in ('','mom/','anthony/','heidi/','satia/','ayman/','lena/'):
        m=phone(b,E,n); bad=[]; m.on('response',lambda r:bad.append(r.url) if r.status>=400 else None); m.goto(B+'/golf/'+n); m.wait_for_timeout(1000); m.is_visible('[data-a=namego]') and m.click('[data-a=namego]'); out=[m.url.split(str(port))[1],m.inner_text('#hello')]
        for g in ('golf','shanghai'):
            m.click(f'.tile[data-g={g}]'); m.click('#go'); m.wait_for_timeout(600); sh=g=='shanghai'; sh and m.click('#table [data-a=set]:visible'); out.append(m.inner_text('.now b' if sh else '#holet').split('\n')[0]); m.click('#sh-set [data-a=pause]' if sh else '#bar [data-a=pause]'); m.click('#sh-pause [data-a=home]')
        print(out,bad); m.context.close()
    print(E); b.close()
