import cairosvg,math
from PIL import Image
S=__import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__)))+'/'
def coast(cx,cy,r,w=1.0): # a round-ish island
    p=[]
    for a in range(12):
        q=r*(1+.05*math.sin(w+a*2.6)+.03*math.cos(w*3+a*1.7)); p.append((cx+math.sin(a*math.pi/6)*q,cy-math.cos(a*math.pi/6)*q))
    m=lambda c,d:f'{(c[0]+d[0])/2:.1f} {(c[1]+d[1])/2:.1f}'
    return 'M'+m(p[-1],p[0])+''.join(f'Q{c[0]:.1f} {c[1]:.1f} {m(c,p[(k+1)%12])}' for k,c in enumerate(p))+'z'
face=lambda x,y,s:f'<g transform="translate({x} {y}) scale({s})"><circle cx="-22" cy="0" r="7" fill="#27343b"/><circle cx="22" cy="0" r="7" fill="#27343b"/><circle cx="-19.500" cy="-2.500" r="2.300" fill="#fff"/><circle cx="24.500" cy="-2.500" r="2.300" fill="#fff"/><ellipse cx="-37" cy="12" rx="9" ry="6" fill="#ff8fa8"/><ellipse cx="37" cy="12" rx="9" ry="6" fill="#ff8fa8"/><path d="M-10 9q10 12 20 0" fill="none" stroke="#27343b" stroke-width="5" stroke-linecap="round"/></g>'
def isle(cx,cy,r,c,e): w=cx/50; return f'<path d="{coast(cx,cy+10,r,w)}" fill="#0f4d57"/><path d="{coast(cx,cy,r,w)}" fill="#f6e3b4"/><path d="{coast(cx,cy,r-13,w)}" fill="{c}" stroke="{e}" stroke-width="5"/>'
wave=''.join(f'<path d="M-20 {y}q22-16 44 0t44 0 44 0 44 0 44 0 44 0 44 0 44 0 44 0" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="5" stroke-linecap="round"/>' for y in range(30,370,58))
tree=lambda x,y,s:f'<g transform="translate({x} {y}) scale({s})"><path d="M-4 12h8v12h-8z" fill="#7a4e2a"/><path d="M0-30L18-8H9L22 13H-22L-9-8H-18z" fill="#1f6b3a" stroke="#14502a" stroke-width="3" stroke-linejoin="round"/></g>'
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360"><rect width="360" height="360" fill="#1b7d8a"/>{wave}{isle(60,62,62,'#ecc152','#cfa233')}{isle(306,66,62,'#cf8055','#ae633b')}{isle(180,212,142,'#7fc36d','#5fa251')}
<g transform="translate(62 58) scale(1.250)"><path d="M0 22V-4" stroke="#9a6a10" stroke-width="4" stroke-linecap="round"/><g fill="#ffdf7a" stroke="#9a6a10" stroke-width="2.200"><ellipse cx="0" cy="-15" rx="5" ry="8"/><ellipse cx="-9" cy="-6" rx="5" ry="8" transform="rotate(-32 -9 -6)"/><ellipse cx="9" cy="-6" rx="5" ry="8" transform="rotate(32 9 -6)"/><ellipse cx="-9" cy="7" rx="5" ry="8" transform="rotate(-32 -9 7)"/><ellipse cx="9" cy="7" rx="5" ry="8" transform="rotate(32 9 7)"/></g></g>
<g transform="translate(306 66) scale(1.500)" stroke="#7c3f1d" stroke-width="2.200" stroke-linejoin="round"><path d="M-18 15l3-11H-3l3 11z" fill="#e58a45"/><path d="M0 15L3 4h12l3 11z" fill="#d97835"/><path d="M-9 3L-6-8H6L9 3z" fill="#f7a869"/><path d="M-5-4H4M-14 8H-5M4 8h9" stroke="#ffe0c2" stroke-linecap="round"/></g>
{tree(92,232,1.05)}{tree(272,226,.95)}
<path d="M228 118v-44h24v64z" fill="#8a4b36" stroke="#5e2f20" stroke-width="5" stroke-linejoin="round"/><circle cx="246" cy="56" r="10" fill="#fff" opacity=".85"/><circle cx="260" cy="38" r="13" fill="#fff" opacity=".7"/>
<path d="M112 172h136v104H112z" fill="#fff6e2" stroke="#8a6b43" stroke-width="6" stroke-linejoin="round"/><path d="M180 82L274 172Q276 180 266 180H94Q84 180 86 172z" fill="#d62e67" stroke="#9c1c48" stroke-width="6" stroke-linejoin="round"/>{face(180,216,1)}<path d="M163 276v-14q17-20 34 0v14z" fill="#8a4b36"/>
<g transform="translate(300 300)"><path d="M0-52L30-6H0z" fill="#fff"/><path d="M-6-44L-28-6H-6z" fill="#ffc93c"/><path d="M-3-56V4" stroke="#5e2f20" stroke-width="5"/><path d="M-38 0H40Q34 26 14 26H-14Q-34 26-38 0z" fill="#8a4b36" stroke="#5e2f20" stroke-width="4" stroke-linejoin="round"/></g></svg>'''
cairosvg.svg2png(svg.encode(),write_to='/tmp/t.png',output_width=360); Image.open('/tmp/t.png').convert('RGB').save(S+'party/tiles/harbor.webp',quality=90,method=6)
