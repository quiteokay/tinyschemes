import sys; sys.path.insert(0,'t')
from lib import *
import lib, cv2
port=serve(); B=f'http://127.0.0.1:{port}/hartfordcitygames/'
with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    base=lib.UA
    for v in ('27.0','26.1','18.5'):
        lib.UA=base.replace('Version/27.0','Version/'+v); m=phone(b,E,v); m.goto(B+'anthony/'); m.click('#instb'); m.wait_for_timeout(400); m.screenshot(path=f't/i{v[:2]}.png'); print(v,m.inner_text('.step >> nth=0').replace('\n',' '),'| steps',m.locator('.step').count()); m.context.close()
    lib.UA=base; m=phone(b,E,'m'); m.goto(B+'mom/'); m.wait_for_timeout(300); print('new player, wins panel shown:',m.is_visible('#winp'),'avatars',m.locator('#stand .av').count())
    # flashing: count sheet element rebuilds + animations while tapping
    m.click('.hero [data-a=set]'); m.wait_for_timeout(400)
    m.evaluate("()=>{window.__an=0;document.addEventListener('animationstart',e=>{if(e.animationName==='up')__an++},true);window.__s=document.querySelector('.sheet')}")
    m.click('[data-a=snd]'); m.click('[data-a=snd]'); print('toggle keeps same pop-up:',m.evaluate("__s===document.querySelector('.sheet')"))
    m.click('[data-a=backs]'); m.evaluate("()=>{window.__im=document.querySelector('.bk img')}"); m.click('[data-k=egypt]'); print('picking a design keeps pictures:',m.evaluate("__im===document.querySelector('.bk img')")); m.click('[data-k=family]'); m.wait_for_timeout(100); print('replayed animations:',m.evaluate('__an'))
    m.click('[data-a=close]'); m.click('[data-a=new]'); m.click('#go'); m.wait_for_timeout(600); m.locator('#mine .card').nth(1).click(); m.evaluate("()=>{window.__c=document.querySelector('#mine .card.up img')}"); m.locator('#mine .card').nth(6).click(); m.wait_for_timeout(500); print('cards kept while playing:',m.evaluate("__c.isConnected")); m.wait_for_timeout(300); m.screenshot(path='t/v3a.png')
    r=m.locator('#mine .card').nth(0).bounding_box(); print('card ratio',round(r['height']/r['width'],3))
    cv2.imwrite('t/v3b.png',cv2.imread('t/v3a.png')[int(r['y']*2)-10:int(r['y']*2+r['height']*2)+10,:int(r['x']*2+r['width']*2)+200])
    # ledger with satia only
    m.evaluate("()=>{localStorage.setItem('golf.ledger',JSON.stringify({'A#1':{t:1,p:[['mom','Mom',40,0],['satia','Satia',50,0]]},'B#1':{t:2,p:[['lena','Lena',40,0],['ayman','Ayman',50,0]]}}))}"); m.goto(B+'mom/'); m.wait_for_timeout(400); print('home shows:',m.inner_text('#stand').replace('\n',' ')); m.screenshot(path='t/v3c.png'); m.click('.ph [data-a=wins]'); print('totals:',m.locator('.sheet td:first-child').all_inner_texts())
    print(E); b.close()
