# Run from this folder's parent, after `python3 build.py --dev`: python3 tests/smoke.py. Two-phone tests need `npm i aedes@0.51 ws` once, in tests/. Pictures land in t/
import http.server, threading, functools, subprocess, time, os
SRC=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(SRC); os.makedirs('t',exist_ok=True)
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
import json
# the languages the public app has besides English, see public/langs.json. While they are paused, tests of the public app look at English only. For all of them: ALL_LANGS=yes in front of the build and of the test
OTHER=['de','es','zh','ar'] if os.environ.get('ALL_LANGS') else json.load(open('public/langs.json'))
def serve():
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=SRC+'/dist')); s.handle_error=lambda *a:None; # a page that closes while a file is on its way is no error
    threading.Thread(target=s.serve_forever,daemon=True).start(); return s.server_port
def broker():
    p=subprocess.Popen(['node','broker.js'],cwd=SRC+'/tests',stdout=subprocess.DEVNULL); time.sleep(1.2); return p
UA='Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1'
RELAY='relay=ws://127.0.0.1:9101,ws://127.0.0.1:9102'
def phone(b,errs,name,w=390,h=760,sa=False,ready=True):
    c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=2,has_touch=True,is_mobile=True,user_agent=UA)
    if sa: c.add_init_script("Object.defineProperty(navigator,'standalone',{get:()=>true});")
    if ready: c.add_init_script("if(!localStorage.getItem('golf.instSeen')){localStorage.setItem('golf.instSeen','1');localStorage.setItem('golf.gift','1');localStorage.setItem('golf.tutDone','true')}")
    p=c.new_page(); p.on('pageerror',lambda e:errs.append(name+': '+str(e))); return p
def yes(m):
    """says yes to the app's own questions by itself, and to the browser's"""
    m.on('dialog',lambda d:d.accept()); m.add_init_script("new MutationObserver(()=>{const y=document.querySelector('#ask .y');y&&y.click()}).observe(document,{childList:true,subtree:true})")
# the public app keeps its games behind the tab "Play": tests that click a game go there first
from playwright.sync_api import Page as _P
_click=_P.click
def _c(m,q,**k):
    if (q.startswith('.tile[') or q=='#tramt') and m.locator('#tabs').count():
        _click(m,'#tabs [data-k=play]'); q=q.replace('.tile[','#betat .tile[',1)
    return _click(m,q,**k)
_P.click=_c
