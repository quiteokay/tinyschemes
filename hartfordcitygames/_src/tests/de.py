import sys, json; sys.path.insert(0,'tests')
from lib import *
v6=open('tests/v6.py').read(); exec(v6[v6.index('QC='):v6.index('try:')])
SIZE=int(sys.argv[1]) if len(sys.argv)>1 else 0; LANG=sys.argv[2] if len(sys.argv)>2 else 'de'; W,HH=(int(sys.argv[3]),int(sys.argv[4])) if len(sys.argv)>4 else (390,760)
port=serve(); br=broker(); U=lambda w:f'http://127.0.0.1:{port}/hartfordcitygames/{w}?{RELAY}'; n=[0]; MISS=set(); OVER=[]
OV="""()=>{const o=[];document.querySelectorAll('#app .scr:not(.hid) *,#ov:not(.hid) *,#toast.on,#coach:not(.hid) *').forEach(e=>{if(e.closest('.hid')||e.closest('svg,.fan,.pc,.card'))return;const cs=getComputedStyle(e),t=[...e.childNodes].some(c=>c.nodeType===3&&c.data.trim());if(t&&(e.scrollWidth>e.clientWidth+2&&cs.display!=='inline'))o.push('wide:'+e.textContent.slice(0,40));const r=e.getBoundingClientRect();if(t&&r.width&&(r.right>innerWidth+1||r.left<-1))o.push('off:'+e.textContent.slice(0,40))});const a=document.querySelector('#table:not(.hid) #mine');if(a&&a.getBoundingClientRect().bottom>innerHeight+1)o.push('hand below screen');return o}"""
def shot(p,name):
    p.wait_for_timeout(350); p.screenshot(path=f't/{LANG}{n[0]:02d}.png'); n[0]+=1; MISS.update(p.evaluate("Object.keys(__g.I18N.miss)")); o=p.evaluate(OV); OVER.extend(f'{name}: {x}' for x in o)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    def ph(who,nm):
        q=phone(b,E,nm,W,HH); q.context.add_init_script(f"localStorage.setItem('golf.lang','\"{LANG}\"');localStorage.setItem('golf.size','{SIZE}');localStorage.removeItem('golf.tutDone')"); q.set_default_timeout(5000); q.goto(U(who)); q.wait_for_timeout(700); return q
    m=ph('mom/','m'); a=ph('anthony/','a'); shot(m,'home')
    m.click('.hero [data-a=set]'); shot(m,'settings'); [m.click(f'#sh-set [data-a=fold][data-k={k}]') for k in ('look','golf','shanghai')]; shot(m,'settings open'); m.click('[data-a=backs]'); shot(m,'backs'); m.click('[data-a=close]')
    for g in ('golf','shanghai'):
        m.click('.hero [data-a=set]'); m.click(f'[data-a=rules][data-g={g}]'); shot(m,'rules '+g); m.evaluate("document.querySelector('.sheet').scrollTop=600"); shot(m,'rules2 '+g); m.evaluate("document.querySelector('.sheet').scrollTop=9999"); shot(m,'rules3 '+g); m.click('[data-a=close]',force=True)
    m.click('.hero [data-a=set]'); m.click('#sh-set [data-a=inst]'); shot(m,'install'); m.click('#sh-inst [data-a=close]'); m.click('[data-a=codeb]'); shot(m,'code'); m.click('[data-a=close]'); m.evaluate("document.querySelector('[data-a=wins]').click()"); shot(m,'wins'); m.click('[data-a=close]')
    # golf with two people and computers
    a.click('.tile[data-g=golf]'); a.wait_for_timeout(1500); shot(m,'home with invite'); shot(a,'lobby'); a.click('#adda'); shot(a,'animals'); a.click('.pets [data-k=fox]'); m.click('#cards [data-a=join]'); m.wait_for_timeout(2500); shot(m,'lobby joined'); m.click('#go'); m.wait_for_timeout(1500); shot(m,'golf tee')
    m.evaluate("()=>{const S=__g.G.clone(__g.T);S.phase='play';S.up=S.up.map(()=>7);S.turn=S.seats.findIndex(s=>s.k==='mom');S.need='src';S.n=5;__g.set(S,true)}"); m.wait_for_timeout(400); shot(m,'golf turn'); shot(a,'golf other turn'); m.click('#mid [data-r=deck]'); m.wait_for_timeout(600); shot(m,'golf card'); m.click('#mid [data-r=disc]'); m.wait_for_timeout(500); shot(m,'golf flip')
    m.evaluate("()=>{const S=__g.G.clone(__g.T),i=S.seats.findIndex(s=>s.k==='mom');S.up=S.up.map(()=>255);S.up[i]=127;S.out=(i+1)%S.seats.length;S.turn=i;S.need='card';S.held={c:3,from:'deck'};S.n+=50;__g.set(__g.G.act(S,i,{t:'put',p:7}),true)}"); m.wait_for_timeout(2600); shot(m,'hole'); m.click('[data-a=ready]'); shot(m,'hole waiting'); m.click('#ov [data-a=card9]'); shot(m,'scorecard'); m.click('[data-a=close]'); a.wait_for_timeout(300); a.click('[data-a=ready]'); m.wait_for_timeout(1200)
    m.click('[data-a=pause]'); a.wait_for_timeout(700); shot(a,'paused'); a.click('#ov [data-a=home]'); a.wait_for_timeout(600); shot(a,'home saves'); m.click('#sh-pause [data-a=home]')
    # shanghai
    a.click('.tile[data-g=shanghai]'); a.wait_for_timeout(1500); m.wait_for_timeout(500); m.locator('#cards [data-a=join]').filter(has_text='').last.click(); m.wait_for_timeout(2600); shot(a,'sh lobby'); a.click('#go'); a.wait_for_timeout(1500)
    X=lambda o,w=a:(w.evaluate(SET,o),w.wait_for_timeout(500))
    H=['3s 5h 8d Jc 2h 9c Kd 4s Ah','2s 6h 7d Kc 3d 9d','3h 9h Ts 8c','Jd Qd 2c'] ; X({'turn':0,'need':'draw','h':H,'d':'7s'}); shot(a,'sh turn'); mm=m.evaluate("__g.T.seats.findIndex(s=>s.k==='mom')"); shot(m,'sh may I'); a.click('#mid [data-r=deck]'); a.wait_for_timeout(300); shot(a,'sh waiting'); m.click('[data-a=mayi]'); a.wait_for_timeout(5200); shot(a,'may I done')
    X({'turn':1,'need':'draw','h':H,'d':'7s'}); a.evaluate("()=>__g.set(__g.G.act(__g.T,1,{t:'take'}),true)"); shot(a,'pick up'); 
    X({'turn':0,'fresh':0,'h':['3s 3h 3d Jc Jh Js Kd 4s Ah']+H[1:],'d':'7s'}); shot(a,'can lay down'); a.click('[data-a=laydown]'); shot(a,'lay sheet'); a.click('[data-a=downok]'); a.wait_for_timeout(700); shot(a,'down')
    X({'turn':0,'fresh':0,'down':[1],'h':['7c 9s']+H[1:],'m':[['S','7s 7h 7d'],['S','Kh Ks Kd']],'d':'5d'}); a.locator('#mine .pc').first.click(position={'x':8,'y':20}); a.click('[data-r=m0]'); shot(a,'stranded'); 
    X({'turn':0,'fresh':0,'hole':4,'h':['3s 3h 3d Jc Jh Js Kd Kh Ks 5c']+['2s 2h','4h 6d','9c 9d'],'d':'7s'}); shot(a,'cannot lay yet');
    X({'turn':0,'fresh':0,'hole':6,'down':[1],'h':['7c']+H[1:],'m':[['S','7s 7h 7d'],['S','Kh Ks Kd']],'d':'5d'}); a.locator('#mine .pc').first.click(position={'x':8,'y':20}); a.click('[data-r=m0]'); a.wait_for_timeout(2600); shot(a,'went out'); a.click('[data-a=scores]'); shot(a,'round result'); a.click('#ov [data-a=card9]'); shot(a,'sh scorecard')
    a.click('[data-a=close]'); X({'turn':0,'fresh':0,'hole':7,'h':['3s 5h 8d Jc 2h 9c Kd 4s Ah 6c 7h Th']+H[1:3]+['Jd Qd 2c'],'d':'7s'}); shot(a,'round 7'); X({'turn':0,'fresh':0,'hole':7,'h':['4s 5s 6s 7s 4h 5h 6h 7h 9c Tc Jc Qc']+['2s 2h','4d 6d','9h 9d'],'d':'7d'}); a.screenshot(path=f't/{LANG}last.png'); print(a.inner_text('#msg'),a.evaluate("[__g.T.phase,__g.T.hole,__g.T.turn,__g.T.need,__g.T.hands[0].length,document.querySelector('#ov').innerText.slice(0,50)]")); a.click('[data-a=laydown]'); a.click('[data-a=downok]'); a.wait_for_timeout(2600); a.click('[data-a=scores]'); shot(a,'final'); a.click('#ov [data-a=wins]'); shot(a,'wins full')
    # tutorials
    g=ph('','g'); shot(g,'pick'); g.click('[data-a=namego]')
    for gm in ('golf','shanghai'):
        g.click(f'.tile[data-g={gm}]'); g.click('#learn [data-a=tut]'); last=''
        for k in range(120):
            g.wait_for_timeout(250); t=g.inner_text('#coach') if g.is_visible('#coach') else ''
            if not t: break
            if t!=last: last=t; shot(g,'tut '+gm)
            if g.locator('[data-a=tutnext]').count(): g.click('[data-a=tutnext]'); continue
            for sel in ("#msg .go","#mine .glow","#mid .glow",".mld.glow"):
                l=g.locator(sel)
                if l.count(): l.first.click(force=True); g.wait_for_timeout(200)
            if g.is_visible('[data-a=downok]'): shot(g,'tut down'); g.click('[data-a=downok]')
            if g.locator('#mine .pc').count() and not g.locator('#mine .glow').count() and any(x in t for x in ('irgendeine','any card','cualquier carta','任意一张牌','أي ورقة')): g.locator('#mine .pc').first.click(position={'x':8,'y':20}); g.locator('#mid [data-r=disc]').click()
        print(gm,'tutorial steps',k,'' if k<119 else 'STUCK at: '+last); g.is_visible('#lobby') and g.click('[data-a=leave]')
    g=ph('mom/','gift'); g.evaluate("localStorage.removeItem('golf.gift')"); g.context.add_init_script("localStorage.removeItem('golf.gift')"); g.reload(); g.wait_for_timeout(500); shot(g,'gift'); g.click('[data-a=unwrap]'); shot(g,'gift open')
    J=json.load(open(f'src/lang/{LANG}.json')); W='|'.join(v if isinstance(v,str) else '|'.join(v.values()) for v in J.values()); print('MISSING',sorted(x for x in MISS if x not in W and len(x)>1 and not (len(x)==4 and x.isupper()))); print('OVERFLOW',*sorted(set(OVER)),sep='\n  '); print(E,n[0]); b.close()
finally: br.kill()
