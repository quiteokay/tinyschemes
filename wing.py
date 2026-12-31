# On main, before the new name: is the German Play tab already wider than the phone?
import sys; sys.path.insert(0,'tests')
from lib import *
port=serve()
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server'])
    for L in ('en','de','es','zh','ar'):
        for w in (390,430,320):
            c=b.new_context(viewport={'width':w,'height':664},has_touch=True,is_mobile=True,user_agent=UA,device_scale_factor=2); m=c.new_page()
            m.add_init_script("localStorage.setItem('golf.picked','1');localStorage.setItem('golf.srvkeep','1');localStorage.setItem('golf.instSeen','1');localStorage.setItem('golf.lang',JSON.stringify('%s'))"%L)
            m.goto(f'http://127.0.0.1:{port}/?srv=http://127.0.0.1:8799'); m.wait_for_timeout(1200); m.click('#tabs [data-k=play]'); m.wait_for_timeout(400)
            print(L,w,m.evaluate("(()=>{const W=innerWidth;return {page:document.documentElement.scrollWidth,vw:W,tiles:[...document.querySelectorAll('#betat .tile')].filter(e=>e.offsetParent&&(e.getBoundingClientRect().right>%d+1||e.getBoundingClientRect().left<-1)).map(e=>e.querySelector('b').textContent)}})()"%w)); c.close()
    b.close()
