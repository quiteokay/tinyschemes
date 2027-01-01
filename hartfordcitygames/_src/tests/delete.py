# Deleting an account on the website, without the app (app/delete/). Needs the server: cd server; npx wrangler dev --port 8799 --var DEV:1
import sys,random; sys.path.insert(0,'tests')
from lib import *
port=serve(); S='?srv=http://127.0.0.1:8799'; D=f'http://127.0.0.1:{port}/app/delete/'+S; bad=0; mail='del%d@example.com'%random.randrange(10**9)
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
API="async ([p,b,t])=>{const r=await fetch('http://127.0.0.1:8799/api/'+p,{method:'POST',headers:t?{authorization:'Bearer '+t}:{},body:JSON.stringify(Object.assign({app:'tiny'},b))});return [r.status,await r.json()]}"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(u):
        m=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,user_agent=UA,service_workers='block').new_page(); m.on('pageerror',lambda e:E.append(str(e))); m.goto(u); return m
    m=ph(D); api=lambda q,o,t='':m.evaluate(API,[q,o,t]); ok('fits the phone',m.evaluate('document.documentElement.scrollWidth<=innerWidth')); ok('names the app','TinySchemes' in m.inner_text('h1')); ok('no player in this browser',not m.is_visible('#here')); m.screenshot(path='t/de-page.png',full_page=True)
    t=api('guest',{'k':'g-owl-'+'%06d'%random.randrange(10**6)})[1]['token']; c=api('mail',{'email':mail},t)[1]['code']; ok('an account to delete',api('verify',{'email':mail,'code':c,'name':'Dora'},t)[1].get('email')==mail)
    m.fill('#mail','nope'); m.click('#send'); ok('not an email address','right' in m.inner_text('#say')); m.fill('#mail','x'+mail); m.click('#send'); m.wait_for_selector('#code',state='visible'); m.fill('#code',m.evaluate('__code')); m.click('#del'); m.wait_for_function("say.textContent.includes('no account')"); ok('unknown address: nothing happens',api('me',{},t)[0]==200 and m.is_visible('#mail'))
    m.fill('#mail',mail)
    m.wait_for_timeout(31000); m.click('#send'); m.wait_for_selector('#code',state='visible') # the same address gets a new code after 30 seconds
    m.screenshot(path='t/de-code.png'); n=m.evaluate('__code'); m.fill('#code','%06d'%((int(n)+1)%10**6)); m.click('#del'); m.wait_for_function("say.textContent.includes('isn’t right')"); ok('a wrong code deletes nothing',api('me',{},t)[0]==200)
    m.fill('#code',n); m.click('#del'); m.wait_for_function("say.textContent.includes('Done')"); ok('deleted',api('me',{},t)[0]==401); m.screenshot(path='t/de-done.png')
    # somebody who played here
    g=ph(f'http://127.0.0.1:{port}/'+S); g.wait_for_function('__g.Srv.up()==1'); g.wait_for_timeout(500); a=g.evaluate("JSON.parse(localStorage['golf.me']||'null')")
    if not a: g.click('.tile[data-g=golf]'); g.click('[data-a=namego]'); g.wait_for_timeout(700)
    k=g.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('golf.acct.'))[0]"); tok=g.evaluate("k=>JSON.parse(localStorage[k]).token",k); g.goto(D); ok('finds the player of this browser',g.is_visible('#gone')); g.click('#gone'); ok('asks first','Yes' in g.inner_text('#gone') and api('me',{},tok)[0]==200); g.click('#gone'); g.wait_for_function("say.textContent.includes('Done')"); ok('gone, here and on the server',api('me',{},tok)[0]==401 and not g.evaluate("Object.keys(localStorage).some(k=>k.startsWith('golf.'))"))
    f=ph(D); f.evaluate("localStorage['golf.fam']='\"mom\"';localStorage['golf.me']='{\"k\":\"g-owl-abcdef\"}';localStorage['golf.acct.g-owl-abcdef']='{\"token\":\"x\"}'"); f.reload(); ok('never for a family link',not f.is_visible('#here'))
    print('errors',E); b.close()
print('ALL OK' if not bad and not E else 'PROBLEMS'); sys.exit(1 if bad or E else 0)
