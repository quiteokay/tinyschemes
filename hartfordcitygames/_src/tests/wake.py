import sys; sys.path.insert(0,'t')
from lib import *
port=serve(); ok=lambda n,c:print('ok  ' if c else 'FAIL',n)
SPY="""window.__l=[];window.__n=0;const R=window.AudioContext;window.AudioContext=class extends R{constructor(){super();__l.push(this)}get currentTime(){return this.__f!==undefined?this.__f:super.currentTime}get state(){return this.__s||super.state}};const c=R.prototype.createOscillator;R.prototype.createOscillator=function(){__n++;return c.call(this)}"""
with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'m',402,752); m.context.add_init_script(SPY); m.goto(f'http://127.0.0.1:{port}/hartfordcitygames/mom/?relay=ws://127.0.0.1:1')
    n=lambda:m.evaluate("__l.length"); live=lambda:m.evaluate("__l.filter(x=>x.state!=='closed').length"); tap=lambda:(m.mouse.click(5,300),m.wait_for_timeout(900))
    tap(); tap(); tap(); tap(); ok(f'healthy sound is kept ({n()})',n()==1)
    m.evaluate("()=>{const x=__l[__l.length-1];x.__f=x.currentTime}"); tap(); tap(); tap(); ok(f'frozen clock: replaced ({n()})',n()==2)
    m.evaluate("()=>{__l[__l.length-1].__s='interrupted'}"); tap(); tap(); tap(); ok(f'interrupted: replaced ({n()})',n()==3)
    m.evaluate("()=>{Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));delete document.visibilityState;document.dispatchEvent(new Event('visibilitychange'))}"); tap(); ok(f'back from another app: replaced ({n()})',n()==4); tap(); ok('only once',n()==4)
    m.click('.hero [data-a=set]'); k=m.evaluate("__n"); c=n(); m.click('[data-a=snd][data-k="3"]'); m.wait_for_timeout(700); ok('setting restarts sound and plays a sample',n()==c+1 and m.evaluate("__n")>k); ok(f'live ones: {m.evaluate("__l[__l.length-1].state")}',m.evaluate("__l[__l.length-1].state")=='running'); print(E); b.close()
