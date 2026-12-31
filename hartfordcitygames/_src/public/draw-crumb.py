# The card of Crumb of Truth (360 x 360): a big biscuit with a bite taken out, its crumbs, and the one golden crumb that is true. Afterwards run ants.py, it adds Tiny for the public app
import cairosvg,math,os
from PIL import Image
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; K='#3b2413'
def star(x,y,r,c,o=1): return f'<path transform="translate({x} {y})" d="M'+'L'.join(f'{math.sin(i*math.pi/4)*(r*.32 if i%2 else r):.1f} {-math.cos(i*math.pi/4)*(r*.32 if i%2 else r):.1f}' for i in range(8))+f'Z" fill="{c}" opacity="{o}"/>'
# the edge of the biscuit: waves all around, and as far as the bite goes where something is missing
BITE=((272,112,40),(232,88,27),(302,154,27),(296,66,62))
def bisc(f,more=0):
    Q=[]
    for i in range(720):
        a=math.radians(i/2); u,v=math.cos(a),math.sin(a); r=(122+4.5*math.cos(a*20))*f
        for x,y,c in BITE:
            dx,dy=x-188,y-196; t=dx*u+dy*v; h=(c+more)**2-(dx*dx+dy*dy-t*t)
            if h>0 and t>0: r=min(r,t-math.sqrt(h))
        Q.append(f'{188+u*r:.1f} {196+v*r:.1f}')
    return 'M'+'L'.join(Q)+'Z'
chips=''.join(f'<g transform="translate({x} {y}) rotate({r})"><ellipse rx="{w}" ry="{w*.8}" fill="#5a3520"/><ellipse cx="{-w*.3}" cy="{-w*.3}" rx="{w*.35}" ry="{w*.22}" fill="#8f6242"/></g>' for x,y,r,w in ((116,150,10,12),(176,116,-20,11),(278,206,30,11),(214,276,0,12),(120,250,-15,11),(268,246,12,9),(94,200,20,8),(168,296,8,8)))
def crumb(x,y,s,c='#e7b469',o='#9b6a30'): return f'<path transform="translate({x} {y}) scale({s})" d="M-10 -4L-3 -11L8 -8L11 3L3 10L-8 7Z" fill="{c}" stroke="{o}" stroke-width="{3/s:.1f}" stroke-linejoin="round"/>'
dots=''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" opacity=".16"/>' for x,y,r in ((36,46,10),(92,26,5),(26,140,6),(336,214,6),(334,322,9),(30,322,5),(150,40,4),(200,340,5)))
face=f'<circle cx="152" cy="196" r="11" fill="{K}"/><circle cx="216" cy="196" r="11" fill="{K}"/><circle cx="156" cy="192" r="3.500" fill="#fff"/><circle cx="220" cy="192" r="3.500" fill="#fff"/><path d="M166 219q18 20 36 0" fill="none" stroke="{K}" stroke-width="7" stroke-linecap="round"/><ellipse cx="132" cy="218" rx="13" ry="8" fill="#f08a6c" opacity=".7"/><ellipse cx="236" cy="218" rx="13" ry="8" fill="#f08a6c" opacity=".7"/>'
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360"><defs><radialGradient id="g"><stop offset="0" stop-color="#ffe89a" stop-opacity=".95"/><stop offset="1" stop-color="#ffe89a" stop-opacity="0"/></radialGradient></defs>
<rect width="360" height="360" fill="#7b57c6"/>{dots}
<path d="{bisc(1)}" fill="#000" opacity=".2" transform="translate(5 11)"/><path d="{bisc(1)}" fill="#c98f45"/><path d="{bisc(.945,8)}" fill="#efc27c"/><path d="{bisc(.8,24)}" transform="translate(-6 -7)" fill="#f7d597" opacity=".75"/>{chips}{face}
{crumb(334,168,1)}{crumb(238,40,1)}{crumb(204,56,.6)}{crumb(322,40,.6)}
<circle cx="296" cy="92" r="66" fill="url(#g)"/>{crumb(292,88,2.500,'#ffc93c','#a8720a')}<path d="M280 84l10 -10" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>{star(334,62,13,'#fff')}{star(262,68,8,'#fff')}{star(330,118,7,'#fff')}</svg>'''
if __name__=='__main__': cairosvg.svg2png(svg.encode(),write_to='/tmp/crumb.png',output_width=720); Image.open('/tmp/crumb.png').convert('RGB').resize((360,360),Image.LANCZOS).save(S+'party/tiles/crumb.webp',quality=90,method=6)
