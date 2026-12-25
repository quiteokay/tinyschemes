import sys; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'m'); m.goto(U('mom/')); m.wait_for_timeout(500); en=m.inner_text('#home')
    m.click('.hero [data-a=set]'); s1=m.inner_text('#sh-set'); m.click('[data-k=de]'); ok('settings switch at once',m.inner_text('#sh-set h2')=='Einstellungen'); m.click('[data-a=size][data-k="2"]'); m.click('[data-a=close]'); ok('home in German','Mit Code mitspielen' in m.inner_text('#home'))
    m.reload(); m.wait_for_timeout(500); ok('remembered','Hallo, Mom!' in m.inner_text('#home') and m.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--f')").strip()=='1.32')
    a=phone(b,E,'a'); a.goto(U('anthony/')); m.click('.tile[data-g=shanghai]'); a.wait_for_timeout(1500); a.click('#cards [data-a=join]'); a.wait_for_timeout(2500); ok('one table, two languages: '+a.inner_text('#go')+' / '+m.inner_text('#go'),a.inner_text('#go')=='Deal the cards' and m.inner_text('#go')=='Karten geben'); ok('names stay the same underneath',a.evaluate("__g.T.seats.map(s=>s.name).join()")==m.evaluate("__g.T.seats.map(s=>s.name).join()"))
    m.evaluate("()=>{window.__s=[];navigator.share=o=>{__s.push(o.text);return Promise.resolve()}}"); m.click('[data-a=invite]'); print('  ',m.evaluate('__s[0]'))
    m.click('#go'); m.wait_for_timeout(1200); m.click('#table [data-a=set]:visible'); m.click('[data-k=en]'); m.click('[data-a=size][data-k="0"]'); m.click('[data-a=close]'); ok('back to English in a game','Sort' in m.inner_text('#mine') and 'You need' in m.inner_text('#mid') and not any(w in m.inner_text('#table') for w in ('Ablage','Stapel','Oma','Punkte','Gesamt')))
    m.click('#table [data-a=set]:visible'); m.click('#sh-set [data-a=pause]'); m.click('#sh-pause [data-a=home]'); m.wait_for_timeout(300); t=m.inner_text('#home'); ok('home fully English again',all(l in t for l in en.split('\n'))); 
    c=b.new_context(viewport={'width':390,'height':760},locale='de-DE',user_agent=UA,is_mobile=True,has_touch=True); g=c.new_page(); g.goto(U('')); g.wait_for_timeout(600); ok('a German phone starts in German','Wähle deine Figur' in g.inner_text('#ov')); print(E); b.close()
finally: br.kill()
