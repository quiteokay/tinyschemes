# Café Spies in every language, two phones and then teams: English left behind, text that doesn't fit. Needs the server, like cafe.py
from lib import *
import sys, json, re
port=serve(); OV=re.search(r'OV="""(.*?)"""',open('tests/langs.py').read(),re.S)[1]
with sync_playwright() as p:
    b=p.chromium.launch(); E=[]
    for L in sys.argv[1:] or ['de','es','zh','ar']:
        J=json.load(open(f'src/lang/{L}.json')); W='|'.join(v if isinstance(v,str) else '|'.join(v.values()) for v in J.values()); MISS=set(); OVER=set(); ph={}; k=[0]
        for n in ('anthony','mom','heidi','satia'):
            m=ph[n]=phone(b,E,n,360 if n=='mom' else 390,700 if n=='mom' else 763,sa=True); m.on('dialog',lambda d:d.accept()); m.context.add_init_script(f"localStorage.setItem('golf.lang','\"{L}\"');localStorage.setItem('golf.beta','true')"); m.goto(f'http://127.0.0.1:{port}/hartfordcitygames/{n}/?srv=http://127.0.0.1:8799')
        ph['anthony'].wait_for_timeout(2000); F=lambda n:[f for f in ph[n].frames if '/party/' in f.url][0]
        def shot(n,name):
            ph[n].wait_for_timeout(350); ph[n].screenshot(path=f't/K-{L}-{k[0]:02d}-{name}.png'); k[0]+=1; MISS.update(F(n).evaluate('Object.keys(I18N.miss)')); OVER.update(name+' '+x for x in F(n).evaluate(OV))
        def table(N):
            a=ph[N[0]]; a.click('[data-g=cafe][data-a=party]'); a.wait_for_timeout(900); c=F(N[0]).inner_text('.code'); shot(N[0],'wait')
            for n in N[1:]: ph[n].click(f'[data-a=race][data-c={c}]')
            a.wait_for_timeout(900); shot(N[0],'lobby'); F(N[0]).click('[data-r=start]'); a.wait_for_timeout(700)
        for N in (['anthony','mom'],['anthony','mom','heidi','satia']):
            table(N); shot('mom','how'); [F(n).locator('[data-r=shut]').count() and F(n).click('[data-r=shut]') for n in N]; D=F('mom').evaluate('__q.S.D'); g=D['giver'] if len(N)==2 else D['G'][D['team']]; shot(g,'turn'); shot([n for n in N if n!=g][0],'waiting'); F(g).click('[data-c=clue]'); shot(g,'clue'); F(g).fill('#cw','two words'); F(g).click('[data-r=say]'); shot(g,'refused'); F(g).fill('#cw','zigzag'); F(g).click('[data-r=say]'); ph[g].wait_for_timeout(500)
            q=[n for n in N if n!=g and F(n).evaluate('__q.dbg().mine()')][0]; K=F(g).evaluate('Object.values(__q.S.D.K)[0]'); T='c' if len(N)==2 else D['team']; shot(q,'guess'); F(q).click(f'[data-i="{K.index(T)}"]'); F(q).click('[data-c=flip]'); shot(q,'right'); shot(g,'they guess'); F(q).click('[data-c=log]'); shot(q,'log'); F(q).click('[data-r=shut]'); F(q).click('#snd'); shot(q,'set'); F(q).click('[data-r=shut]'); F(q).click(f'[data-i="{K.index("x")}"]'); F(q).click('[data-c=flip]'); shot(q,'inspector'); ph[q].wait_for_timeout(2600); shot(q,'over'); F(q).click('[data-r=look]'); shot(q,'look')
            for n in N: F(n).evaluate("document.querySelector('#x').click()")
            ph['anthony'].wait_for_timeout(900)
        print(L,k[0],'screens, English left:',sorted(x for x in MISS if x not in W and len(x)>1 and not(len(x)==4 and x.isupper())),'\n   too wide:',sorted(OVER)); [m.context.close() for m in ph.values()]
    print('page errors',E); b.close()
