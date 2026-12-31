import sys; sys.path.insert(0,'t')
from lib import *
import cv2,numpy as np
port=serve(); ok=lambda n,c:print('ok  ' if c else 'FAIL',n)
A='Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) '
UAS={'chrome':A+'Chrome/142.0.0.0 Mobile Safari/537.36','offer':A+'Chrome/142.0.0.0 Mobile Safari/537.36','samsung':A+'SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36','inapp':'Mozilla/5.0 (Linux; Android 15; Pixel 9 Build/X; wv) AppleWebKit/537.36 Version/4.0 Chrome/142.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/500.0]'}
OFF="()=>{const e=new Event('beforeinstallprompt',{cancelable:true});window.__p=0;e.prompt=()=>{__p++};e.userChoice=new Promise(r=>window.__r=r);dispatchEvent(e);return e.defaultPrevented}"
with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    for l in ('en','de'):
        for k,u in UAS.items():
            c=b.new_context(viewport={'width':402,'height':752},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent=u); c.add_init_script(f"localStorage.setItem('golf.instSeen','1');localStorage.setItem('golf.gift','1');localStorage.setItem('golf.tutDone','true');localStorage.setItem('golf.lang',JSON.stringify('{l}'))")
            m=c.new_page(); m.on('pageerror',lambda e:E.append(str(e))); m.goto(f'http://127.0.0.1:{port}/hartfordcitygames/?relay=ws://127.0.0.1:1'); m.wait_for_timeout(500)
            if m.locator('[data-a=namego]').is_visible(): m.click('[data-a=namego]'); m.wait_for_timeout(200)
            if m.locator('#ov [data-a=close]').is_visible(): m.click('#ov [data-a=close]')
            if k=='offer': ok('offer kept',m.evaluate(OFF))
            m.wait_for_timeout(200); m.click('#instb'); m.wait_for_timeout(400); T=m.inner_text('#ov'); m.screenshot(path=f't/an_{k}_{l}.png'); print(l,k,'|',T.replace('\n',' ')[:420])
            ok('no iPhone or Safari text, manifest still there',not any(x in T for x in ('iPhone','Safari')) and m.locator('link[rel=manifest]').count()==1)
            N=[x.strip('.') for x in m.locator('#ov .step b:first-child').all_inner_texts() if x[:1].isdigit()]; ok(f'numbered {N}',N==[str(i+1) for i in range(len(N))]); ok('translated',l=='en' or not any(x in T for x in ('It gets','inside another','Install\n','Open Hartford')))
            if k=='offer':
                m.click('[data-a=instgo]'); ok('browser window opens',m.evaluate('__p')==1); m.evaluate("__r({outcome:'dismissed'})"); m.wait_for_timeout(200); ok('declined: steps instead',m.locator('#ov .step').count()>=3); m.evaluate("dispatchEvent(new Event('appinstalled'))"); m.wait_for_timeout(300); ok('done: '+m.inner_text('#toast'),not m.locator('#ov .step').first.is_visible())
            c.close()
    m=phone(b,E,'i'); m.goto(f'http://127.0.0.1:{port}/hartfordcitygames/anthony/?relay=ws://127.0.0.1:1'); m.click('#instb'); m.wait_for_timeout(300); T=m.inner_text('#ov'); ok('iPhone steps unchanged','Android' not in T and m.locator('#ov .step').count()>=4); print(E); b.close()
cv2.imwrite('t/s_an.png',np.hstack([cv2.resize(cv2.imread(f't/an_{k}.png'),(402,752),interpolation=cv2.INTER_AREA) for k in ('chrome_en','offer_en','samsung_de','inapp_de')]))
