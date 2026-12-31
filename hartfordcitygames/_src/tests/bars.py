import sys; sys.path.insert(0,'t')
from lib import *
import cv2,numpy as np
port=serve(); ok=lambda n,c:print('ok  ' if c else 'FAIL',n)
F="()=>[...document.querySelectorAll('body *')].filter(e=>{const g=getComputedStyle(e),r=e.getBoundingClientRect();return (g.position==='fixed'||g.position==='sticky')&&g.display!=='none'&&r.width>innerWidth*.85&&(r.top<=4||r.bottom>=innerHeight-4)}).map(e=>e.id||e.className)"
BG="getComputedStyle(document.body).backgroundColor"
with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'m',402,752,ready=False); m.goto(f'http://127.0.0.1:{port}/hartfordcitygames/mom/?relay=ws://127.0.0.1:1'); m.wait_for_timeout(400); ok(f'gift: nothing pinned at the edges {m.evaluate(F)}',m.evaluate(F)==[])
    q=m.locator('#gift').bounding_box(); ok('gift covers the screen',q['x']==0 and q['y']==0 and q['width']==402 and q['height']==752); m.click('[data-a=unwrap]'); m.wait_for_timeout(700); T=m.inner_text('#gift p >> nth=0'); ok(T,T.startswith('Play with me')); m.screenshot(path='t/b0.png'); m.click('[data-a=ungift]'); m.wait_for_timeout(400); ok(f'after the gift, with the install steps open {m.evaluate(F)} {m.evaluate("JSON.stringify([...document.querySelectorAll(\'.sheet .top,.sheet\')].map(e=>e.getBoundingClientRect().top))")}',m.evaluate(F)==[]); m.screenshot(path='t/b1.png')
    if m.locator('#ov [data-a=close]').is_visible(): m.click('#ov [data-a=close]')
    m.click('.hero [data-a=set]'); g=m.evaluate(BG); m.click('[data-a=col][data-k=red]'); m.wait_for_timeout(200); ok(f'page color follows the table color {g} > {m.evaluate(BG)}',g!=m.evaluate(BG)); ok(f'settings: {m.evaluate(F)}',m.evaluate(F)==[]); o=m.locator('#ov').bounding_box(); ok('sheet layer covers the screen',o['y']==0 and o['height']>=752); m.screenshot(path='t/b2.png'); print(E); b.close()
cv2.imwrite('t/s_b2.png',np.hstack([cv2.resize(cv2.imread(f't/b{i}.png'),(402,752),interpolation=cv2.INTER_AREA) for i in range(3)]))
