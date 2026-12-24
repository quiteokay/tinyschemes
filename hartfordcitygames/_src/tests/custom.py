import sys; sys.path.insert(0,'t')
from lib import *
port=serve(); B=f'http://127.0.0.1:{port}/hartfordcitygames/'
with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; names=set()
    for k in range(6):
        g=phone(b,E,'g',ready=k>0); g.goto(B); g.wait_for_timeout(500); g.click('[data-a=namego]'); g.wait_for_timeout(300); names.add((g.inner_text('#hello'),g.get_attribute('#hello img','src').split('av-')[1]))
        if k==0:
            print('install sheet url:',g.url,'manifest links',g.locator('link[rel=manifest]').count()); h=phone(b,E,'h',sa=True); h.goto(g.url); h.wait_for_timeout(400); print('same person in the app:',h.inner_text('#hello')==g.inner_text('#hello')); h.context.close(); g.click('[data-a=close]'); print('after closing:',g.url)
        if k<5: g.context.close()
    print(names)
    g.click('.hero [data-a=set]'); g.screenshot(path='t/c1.png'); g.click('[data-a=name]'); g.screenshot(path='t/c2.png'); g.fill('#gname','Bobby'); g.click('[data-a=namego]'); print(g.inner_text('#hello')); g.click('.hero [data-a=set]'); g.click('[data-a=name]'); g.fill('#gname','  '); g.click('[data-a=namego]'); print('blank gives:',g.inner_text('#hello'))
    g.click('.hero [data-a=set]'); g.click('[data-a=backs]'); g.wait_for_timeout(300); g.screenshot(path='t/c3.png')
    with g.expect_file_chooser() as fc: g.click('[data-a=pick]')
    fc.value.set_files('t/ph.jpg'); g.wait_for_selector('#cropc'); g.wait_for_timeout(300); x0=g.evaluate("document.querySelector('#cropc').toDataURL().length")
    r=g.locator('#cropc').bounding_box(); g.mouse.move(r['x']+180,r['y']+150); g.mouse.down(); g.mouse.move(r['x']+40,r['y']+150,steps=6); g.mouse.up(); g.evaluate("()=>{const z=document.querySelector('#cropz');z.value=1.4;z.oninput()}"); g.wait_for_timeout(100); g.screenshot(path='t/c4.png')
    g.click('[data-a=cropok]'); g.wait_for_timeout(400); g.screenshot(path='t/c5.png'); print('bytes',g.evaluate("localStorage['golf.photo'].length")); g.click('[data-a=close]'); g.reload(); g.wait_for_timeout(500); g.click('[data-a=new]'); g.click('#go'); g.wait_for_timeout(900); g.screenshot(path='t/c6.png')
    g.click('#bar [data-a=set]'); g.click('[data-a=backs]'); g.click('[data-a=unphoto]'); g.wait_for_timeout(200); print('after remove:',g.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--back')"))
    m=phone(b,E,'m'); m.goto(B+'mom/'); m.click('.hero [data-a=set]'); print('mom has name row:',m.locator('[data-a=name]').count()); print(E); b.close()
