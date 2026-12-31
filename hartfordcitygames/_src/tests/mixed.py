# a friend on the public app and the family on theirs, at one table. Needs the server, like public.py
import sys; sys.path.insert(0,'tests')
from lib import *
port=serve(); br=broker(); Q=RELAY+'&srv=http://127.0.0.1:8799'; bad=0
def ok(n,c):
    global bad; bad+=not c; print('ok  ' if c else 'FAIL',n,flush=True)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--no-proxy-server']); E=[]
    def ph(n,u): m=phone(b,E,n,390,800,sa=True); m.goto(f'http://127.0.0.1:{port}{u}?{Q}'); m.wait_for_function('__g.Srv.up()==1'); m.wait_for_timeout(600); return m
    mom=ph('mom','/hartfordcitygames/mom/'); mom.evaluate("()=>localStorage.setItem('golf.ledger',JSON.stringify({'FAMX.1#0':{t:Date.now(),g:'golf',p:[['mom','Mom',10,0],['anthony','Anthony',20,0]]}}))"); mom.reload(); mom.wait_for_function('__g.Srv.up()==1'); mom.wait_for_timeout(5500)
    an=ph('anthony','/hartfordcitygames/anthony/'); an.wait_for_timeout(1500); ok('family gets the family wins',an.evaluate("'FAMX.1#0' in __g.led"))
    f=ph('friend','/'); f.click('#home [data-a=set]'); f.click('#ov [data-a=name]'); f.fill('#gname','Finn'); f.click('.pets [data-k^=ants] >> nth=3'); f.click('[data-a=namego]'); f.wait_for_timeout(1500); ok('a friend does not',f.evaluate("!Object.keys(__g.led).length"))
    mom.click('.tile[data-g=golf]'); f.wait_for_timeout(1500); ok('strangers don’t see the family’s table',not f.inner_text('#cards').strip())
    f.fill('#hcode',mom.inner_text('#code').strip()); f.press('#hcode','Enter'); f.wait_for_timeout(2500); src=f.evaluate("[...document.querySelectorAll('#seats img')].map(i=>i.src).join()"); ok('with the code they do, with an animal, not a face','av-rabbit' in src and 'av-mom' not in src)
    ok('both seated','Finn' in mom.inner_text('#seats') and 'Mom' in f.inner_text('#seats')); mom.click('#go'); mom.wait_for_timeout(1500)
    for m in (mom,f):
        for i in (0,5): m.click(f'#mine [data-p="{i}"]'); m.wait_for_timeout(500)
    f.wait_for_timeout(5000); f.screenshot(path='t/m-f.png'); mom.screenshot(path='t/m-m.png')
    for k in range(8): # everybody draws and swaps in turn
        for m in (mom,f):
            if m.evaluate("__g.T.phase=='play'&&__g.T.turn==__g.seat()&&__g.T.need=='src'"): m.click('[data-r=deck]'); m.wait_for_timeout(700); m.click(f'#mine [data-p="{(k*2+1)%8}"]'); m.wait_for_timeout(900)
        mom.wait_for_timeout(2500)
    A,B=[m.evaluate("JSON.stringify([__g.T.n,__g.T.turn,__g.T.up,__g.T.hole])") for m in (mom,f)]; ok('both phones show the same game '+A,A==B)
    fs=f.evaluate("[...document.images].map(i=>i.src).filter(s=>/av-(mom|gma|gpa|anthony|heidi|satia)|back-(mom|family|egypt|petra|throwback)/.test(s))"); ok('no family pictures '+str(fs),not fs)
    f2=b.new_context().new_page(); r=f2.request; import json
    g=r.post('http://127.0.0.1:8799/api/guest',data=json.dumps({'k':'g-owl-zzz999'})).json(); q=r.post('http://127.0.0.1:8799/api/feedback',data=json.dumps({'app':'tiny','text':'hi','name':'Finn'}),headers={'authorization':'Bearer '+g['token']}).json(); ok('emails carry the public name '+q['sent']['subject'],'TinySchemes' in q['sent']['subject']+q['sent']['from'] and 'HC' not in q['sent']['subject'])
    print('errors',E); print('ALL OK' if not bad and not E else 'PROBLEMS')
finally: br.kill()
