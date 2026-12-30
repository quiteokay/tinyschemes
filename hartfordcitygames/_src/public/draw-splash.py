# The card of Splash Brigade (360 x 360): pipes in three colors leading the water from the hose to the pool, like in the game (party/splash.js). Afterwards run ants.py, it adds Tiny for the public app
import cairosvg,math,os
from PIL import Image
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; K='#27343b'; G='#ffc93c'; B='#2aa7e8'; Z=90
SHINE='opacity=".4" stroke-linecap="round"'
def tube(d,c,ends): # d: the way it goes, ends: (x, y, lying down?) of its two rings
    q=lambda w,col,x='':f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" {x}/>'
    r=''.join(f'<rect x="{x-(6 if l else 23)}" y="{y-(23 if l else 6)}" width="{12 if l else 46}" height="{46 if l else 12}" rx="3" fill="{G}" stroke="{K}" stroke-width="3.500"/>' for x,y,l in ends)
    return q(41,K)+q(33,c)+f'<g transform="translate(-6 -6)">{q(5,"#fff",SHINE)}</g>'+q(16,B)+r
check=''.join(f'<rect x="{x*Z}" y="{62+y*Z}" width="{Z}" height="{Z}" fill="#f6ebd0"/>' for x in range(4) for y in range(3) if (x+y)%2)
wall=''.join(f'<rect y="{y}" width="360" height="3" fill="#83c6d1"/>' for y in range(12,62,14))
drop=lambda x,y,s,c=B:f'<path transform="translate({x} {y}) scale({s})" d="M0 -11C5 -4 8 0 8 4A8 8 0 0 1 -8 4C-8 0 -5 -4 0 -11Z" fill="{c}"/>'
ring=''.join(f'<path d="M0 0L{math.cos(a)*98:.1f} {math.sin(a)*40:.1f}A98 40 0 0 1 {math.cos(a+math.pi/8)*98:.1f} {math.sin(a+math.pi/8)*40:.1f}Z" fill="{"#fff" if i%2 else ("#d62e67",G)[i//2%2]}"/>' for i,a in ((i,i*math.pi/8) for i in range(16)))
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360"><rect width="360" height="360" fill="#fffaf0"/>{check}<rect width="360" height="62" fill="#9ad7e0"/>{wall}<rect y="62" width="360" height="5" fill="{K}" opacity=".13"/>
<rect y="296" width="360" height="64" fill="#93cf83"/>
<g><rect x="296" y="6" width="46" height="46" rx="5" fill="#fff"/><path d="M302 12h15v34h-15zM321 12h15v34h-15z" fill="#d9f1f7"/><circle cx="305" cy="53" r="7" fill="#ff8fb0"/><circle cx="319" cy="54" r="7" fill="{G}"/><circle cx="333" cy="53" r="7" fill="#ff8fb0"/></g>
<g transform="translate(225 340)"><ellipse cy="9" rx="101" ry="40" fill="{K}" opacity=".2"/><ellipse rx="102" ry="44" fill="{K}"/>{ring}<ellipse cy="-2" rx="78" ry="29" fill="{K}"/><ellipse cy="-2" rx="75" ry="26" fill="{B}"/><path d="M-50 -4q10 -7 20 0t20 0M-4 10q10 -7 20 0t20 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/></g>
{tube('M225 242V300','#c3ccd1',())}{tube('M135 152V170Q135 197 162 197H198Q225 197 225 224V244','#1d63c4',((135,158,0),(225,238,0)))}{tube('M225 62V80Q225 107 198 107H162Q135 107 135 134V152','#d62e67',((225,68,0),(135,146,0)))}
<g><rect x="199" y="16" width="52" height="42" rx="11" fill="#c3ccd1" stroke="{K}" stroke-width="4.500"/><rect x="207" y="24" width="8" height="24" rx="4" fill="#fff" opacity=".6"/><rect x="194" y="46" width="62" height="14" rx="4" fill="{G}" stroke="{K}" stroke-width="4"/>
<g transform="translate(225 16) rotate(20)">{''.join(f'<ellipse transform="rotate({a})" cy="-14" rx="9" ry="12" fill="#d62e67" stroke="{K}" stroke-width="4"/>' for a in (0,90,180,270))}<circle r="8" fill="#ff7fa6" stroke="{K}" stroke-width="4"/></g></g>
<rect x="201" y="290" width="48" height="13" rx="3" fill="{G}" stroke="{K}" stroke-width="3.500"/>
{drop(196,304,1.1)}{drop(258,306,1.25)}{drop(180,284,.8,'#9adcff')}{drop(276,286,.85,'#9adcff')}
<g transform="translate(314 206)"><ellipse cy="30" rx="27" ry="7" fill="{K}" opacity=".16"/><circle r="31" fill="#fff" stroke="{K}" stroke-width="4"/>{''.join(f'<path d="M5 -8L{29*math.cos(a):.1f} {29*math.sin(a):.1f}A29 29 0 0 1 {29*math.cos(a+math.pi/3):.1f} {29*math.sin(a+math.pi/3):.1f}Z" fill="{c}"/>' for a,c in ((0,'#d62e67'),(2*math.pi/3,G),(4*math.pi/3,'#1d63c4')))}<circle cx="5" cy="-8" r="5" fill="#fff"/></g></svg>'''
if __name__=='__main__': cairosvg.svg2png(svg.encode(),write_to='/tmp/splash.png',output_width=720); Image.open('/tmp/splash.png').convert('RGB').resize((360,360),Image.LANCZOS).save(S+'party/tiles/splash.webp',quality=90,method=6)
