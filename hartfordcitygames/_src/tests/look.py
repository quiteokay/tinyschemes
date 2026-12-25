import sys; sys.path.insert(0,'t')
from lib import *
port=serve(); br=broker(); R1='relay=ws://127.0.0.1:9199,ws://127.0.0.1:9102'
SIX="""(n)=>{const g=__g,G=g.G;let S=G.lobby('ZZZZ.1','mom','Mom');S.seats.push({k:'gpa',name:'Grandpa',ai:'hard'});const f=[['anthony','Anthony'],['heidi','Heidi'],['satia','Satia'],['ayman','Ayman']];for(let i=0;i<n-2;i++)S.seats.push({k:f[i][0],name:f[i][1],ai:'hard'});S=G.start(S);S.scores=S.scores.map((x,i)=>[-12,24,18,9].map(v=>v+i));S.up=S.up.map(()=>0x5d);S.phase='play';S.hole=5;S.turn=0;S.need='src';g.set(S);document.querySelector('#home').classList.add('hid');}"""
CHK="""()=>{const o=[],H=innerHeight;for(const s of ['#bar','#opps','#mid','#msg','#mine']){const r=document.querySelector(s).getBoundingClientRect();o.push([s,Math.round(r.top),Math.round(r.bottom),Math.round(r.right)])}const c=[...document.querySelectorAll('#mine .card')].pop().getBoundingClientRect();let clash=[];for(let i=1;i<o.length;i++)if(!document.body.classList.contains('wide')&&o[i][1]<o[i-1][2]-1)clash.push(o[i][0]);const m=[...document.querySelectorAll('#mid .pile')].map(e=>e.getBoundingClientRect()),mid=document.querySelector('#mid').getBoundingClientRect();return {fits:c.bottom<=H&&c.right<=innerWidth,clash,midOverflow:Math.round(Math.max(...m.map(r=>r.height))-mid.height),card:Math.round(c.width)}}"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    for nm,w,h,n,sa in (('se',375,553,4,0),('mini6',375,629,6,0),('std6',390,663,6,0),('app',393,852,3,1),('land',844,340,4,0),('desk',1280,800,4,0)):
        m=phone(b,E,nm,w,h,bool(sa)); m.goto(f'http://127.0.0.1:{port}/hartfordcitygames/mom/?{R1}'); m.wait_for_timeout(700)
        m.click('.tile[data-g=golf]'); m.wait_for_timeout(300); m.evaluate(SIX,n); m.wait_for_timeout(500); m.evaluate("window.dispatchEvent(new Event('resize'))"); m.wait_for_timeout(200)
        print(nm,m.evaluate(CHK)); m.screenshot(path=f't/k_{nm}.png'); m.context.close()
    # one relay dead
    a=phone(b,E,'a'); c=phone(b,E,'c'); a.goto(f'http://127.0.0.1:{port}/hartfordcitygames/lena/?{R1}'); c.goto(f'http://127.0.0.1:{port}/hartfordcitygames/ayman/?{R1}'); a.click('.tile[data-g=golf]'); c.wait_for_timeout(1500); print('one relay down, still sees table:',c.locator('#cards [data-a=join]').count()>=1)
    import json
    json.dump({'version':'9.99'},open('/home/claude/golf/dist/hartfordcitygames/version.json','w')); c.reload(); c.wait_for_timeout(4000); print('auto update url',c.url); c.click('.hero [data-a=set]'); c.click('#upd'); c.wait_for_timeout(300); print('manual:',c.inner_text('#upd') if c.locator('#upd').count() else c.url)
    c.wait_for_timeout(1500); json.dump({'version':'0.16'},open('/home/claude/golf/dist/hartfordcitygames/version.json','w')); c.wait_for_timeout(500); c.click('.hero [data-a=set]'); c.click('#upd'); c.wait_for_timeout(600); print('latest:',c.inner_text('#upd'))
    print(E); b.close()
finally: br.kill()
