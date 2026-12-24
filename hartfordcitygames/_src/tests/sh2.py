import sys; sys.path.insert(0,'t')
from lib import *
port=serve(); B=f'http://127.0.0.1:{port}'
ok=lambda n,c:print(('PASS ' if c else 'FAIL ')+n,flush=True)
MK="""(n)=>{const g=__g,X=Shanghai;let S=X.lobby('ZZZZ.1','mom','Mom');const f=[['gpa','Grandpa'],['anthony','Anthony'],['heidi','Heidi'],['satia','Satia'],['ayman','Ayman']];for(let i=0;i<n-1;i++)S.seats.push({k:f[i][0],name:f[i][1],ai:'hard'});S=X.start(S);S.hole=6;S.scores=S.scores.map((x,i)=>[45,120,60,85,10].map(v=>v+i*5));S.turn=0;S.need='play';S.last={};S.fresh=0;
 const take=(k)=>S.hands[k].splice(0,3);S.hands[0]=S.hands[0].concat(S.deck.splice(0,6));for(let k=1;k<n;k++){S.down[k]=1;const c=S.deck.splice(0,11);S.melds.push({t:'S',o:k,r:3,c:c.slice(0,3)},{t:'R',o:k,lo:3,s:1,c:c.slice(3,7)},{t:'R',o:k,lo:3,s:1,c:c.slice(7,11)})}g.set(S);}"""
CHK="""()=>{const H=innerHeight,W=innerWidth,r=s=>[...document.querySelectorAll(s)].map(e=>e.getBoundingClientRect());const cards=r('#mine .pc');const con=document.querySelector('.con').getBoundingClientRect(),mel=document.querySelector('.mel').getBoundingClientRect(),msg=document.querySelector('#msg').getBoundingClientRect(),mine=document.querySelector('#mine').getBoundingClientRect();return {n:cards.length,cardsFit:cards.every(c=>c.bottom<=H+1&&c.right<=W+1&&c.left>=-1),card:Math.round(cards[0].width),melds:Math.round(mel.height),order:document.body.classList.contains('wide')||(con.bottom<=mel.top+1&&mel.bottom<=msg.top+1&&msg.bottom<=mine.top+1),conRight:Math.round(W-con.right)}}"""
with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    for nm,w,h,n,sa in (('se',375,553,3,0),('six',390,663,6,0),('app',393,852,4,1),('land',844,340,3,0),('desk',1280,800,4,0)):
        m=phone(b,E,nm,w,h,bool(sa)); m.goto(B+'/hartfordcitygames/mom/'); m.wait_for_timeout(500); m.click('.tile[data-g=shanghai]'); m.wait_for_timeout(200); m.evaluate(MK,n); m.wait_for_timeout(400); m.evaluate("window.dispatchEvent(new Event('resize'))"); m.wait_for_timeout(150); print(nm,m.evaluate(CHK)); m.screenshot(path=f't/z_{nm}.png'); m.context.close()
    m=phone(b,E,'hand'); m.goto(B+'/hartfordcitygames/mom/'); m.wait_for_timeout(400); m.click('.tile[data-g=shanghai]'); m.click('#go'); m.wait_for_timeout(600)
    m.evaluate("""()=>{let S=__g.G.clone(__g.T);const all=[...Array(108).keys()];const h=[6,19,32,0,13,52,17,18,40,46,50,23];const rest=all.filter(x=>!h.includes(x));S.hands=[h,rest.splice(0,11),rest.splice(0,11)];S.disc=[rest.pop()];S.deck=rest;S.turn=0;S.need='play';S.want=0;S.fresh=0;S.n+=50;S.hole=1;S.last={};__g.set(S)}"""); m.wait_for_timeout(300)
    tap=lambda c:m.click(f'#mine [data-c="{c}"]',position={'x':8,'y':12})
    ok('hint offers laying down',m.locator('[data-a=laydown]').count()==1)
    for c in (6,19): tap(c)
    m.click('.sl >> nth=0'); ok('two cards refused: '+m.inner_text('#toast')[:40],m.locator('.sl.ok').count()==0); tap(32); m.click('.sl >> nth=0'); ok('set placed by hand',m.locator('.sl.ok').count()==1)
    for c in (0,13,52): tap(c)
    m.click('.sl >> nth=1'); ok('second set with joker placed',m.locator('.sl.ok').count()==2); m.screenshot(path='t/z_stage.png'); m.click('[data-a=laydown]'); m.wait_for_timeout(200); m.click('[data-a=downok]'); m.wait_for_timeout(500); ok('laid down, hand is 6',m.evaluate("__g.T.down[0]===1&&__g.T.hands[0].length===6&&__g.T.melds.length===2"))
    tap(17); m.click('[data-a=meld] >> nth=0'); ok('wrong card refused',m.evaluate("__g.T.hands[0].length")==6); m.click('[data-a=disc]'); m.wait_for_timeout(500); ok('discard ends turn',m.evaluate("__g.T.turn")==1); m.click('#table [data-a=set]:visible'); m.wait_for_timeout(200); m.screenshot(path='t/z_set.png'); m.click('[data-a=rules]'); m.wait_for_timeout(200); m.screenshot(path='t/z_rules.png'); m.click('[data-a=close]')
    m.click('#table [data-a=set]:visible'); m.click('#sh-set [data-a=pause]'); m.click('#sh-pause [data-a=home]'); m.click('.tile[data-g=golf]'); m.click('#go'); m.wait_for_timeout(400); m.click('[data-a=pause]'); m.click('#sh-pause [data-a=home]'); ok('both games saved: '+m.inner_text('#cards').replace('\n',' '),m.locator('[data-a=resume]').count()==2); m.screenshot(path='t/z_home.png'); m.click('.note:has-text("Shanghai") [data-a=resume]'); m.wait_for_timeout(300); ok('Shanghai resumes',m.is_visible('.sh #mine'))
    r=phone(b,E,'old'); r.goto(B+'/golf/mom/?v=0.04'); r.wait_for_timeout(900); ok('old link forwards: '+r.url,r.url.endswith('/hartfordcitygames/mom/'))
    print(E); b.close()
