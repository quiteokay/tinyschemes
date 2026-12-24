import sys; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); B=f'http://127.0.0.1:{port}'
def ok(n,c): print('ok  ' if c else 'FAIL',n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]; m=phone(b,E,'m'); bad=[]; m.on('response',lambda r:bad.append(r.url) if r.status>=400 else None)
    # someone who used the old address: same saves at the new one
    m.goto(B+'/hartfordcitygames/mom/?'+RELAY); m.click('.tile[data-g=golf]'); m.click('#go'); m.wait_for_timeout(400)
    for o in ('/family/mom/','/golf/mom/','/family/','/family/mom'):
        m.goto(B+o+'?'+RELAY+'&v=0.08'); m.wait_for_url('**/hartfordcitygames/**'); m.wait_for_timeout(500); ok(o+' -> '+m.url.split(str(port))[1],'v=' not in m.url and 'relay' in m.url and m.is_visible('#home'))
        if 'mom' in o: ok('  save still there',m.locator('[data-a=resume]').count()==1)
    ok('manifest '+str(m.evaluate("fetch('/hartfordcitygames/mom/app.webmanifest').then(r=>r.json()).then(j=>j.start_url+' '+j.scope)")),True)
    print('missing files:',bad,E); b.close()
finally: br.kill()
