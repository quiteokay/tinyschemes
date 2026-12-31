import sys; sys.path.insert(0,'t')
from lib import *
port=serve()
def ok(n,c): print('ok  ' if c else 'FAIL',n)
with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'m',402,752); m.context.add_init_script("const C=AudioContext.prototype,g=C.createGain;window.__g0=null;C.createGain=function(){const x=g.call(this);if(!this.__m){this.__m=1;window.__g0=x}return x}")
    m.goto(f'http://127.0.0.1:{port}/hartfordcitygames/mom/?relay=ws://127.0.0.1:1'); m.click('.hero [data-a=set]'); ok('starts at medium',m.inner_text('.vols .on')=='Medium')
    for k,v in ((1,.07),(3,.55),(0,0),(2,.22)): m.click(f'[data-a=snd][data-k="{k}"]'); m.wait_for_timeout(60); ok(f'{m.inner_text(".vols .on")} = {m.evaluate("__g0.gain.value"):.2f}',abs(m.evaluate("__g0.gain.value")-v)<.01)
    m.click('[data-a=snd][data-k="1"]'); m.screenshot(path='t/vol.png'); m.reload(); m.wait_for_timeout(300); m.click('.hero [data-a=set]'); ok('remembered',m.inner_text('.vols .on')=='Low'); m.evaluate("localStorage.removeItem('golf.vol');localStorage.setItem('golf.sound','false')"); m.reload(); m.wait_for_timeout(300); m.click('.hero [data-a=set]'); ok('someone who had sound off stays off',m.inner_text('.vols .on')=='Off'); m.click('[data-k=de]'); print(m.inner_text('.vols').replace('\n',' ')); m.click('#ov [data-a=close]'); m.click('.tile[data-g=shanghai]'); print(m.inner_text('#seats').replace('\n',' '),E)
