# The card of Crawly Sixes (360 x 360): a trail of cards crawls up to a wild six. The cards are the ones of draw-sol.py.
# Needs Baloo 2 installed for cairo (fontTools: woff2 to ttf in ~/.fonts). Afterwards run ants.py, it adds Tiny for the public app
import cairosvg,os
from PIL import Image
exec(open(os.path.dirname(os.path.abspath(__file__))+'/draw-sol.py',encoding='utf-8').read().split("B1,B2=")[0]) # S, INK, RED, SU, card, back
legs=lambda x,y,r,w: f'<g transform="translate({x} {y}) rotate({r})" fill="none" stroke="#241345" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">'+''.join(f'<path d="M{s*w*.45} {dy}l{s*17} {-5}l{s*6} 15"/>' for s in (-1,1) for dy in (-w*.36,0,w*.36))+'</g>'
C=((52,214,'3',3,-24,80),(112,142,'4',3,-6,80),(186,104,'4',1,12,80),(252,128,'5',1,24,80))
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360"><defs><radialGradient id="g" cx=".6" cy=".5" r=".8"><stop stop-color="#9a6bd6"/><stop offset="1" stop-color="#4b2a86"/></radialGradient></defs><rect width="360" height="360" fill="url(#g)"/>
<path d="M-10 300Q40 70 190 62T330 190" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 17"/>
{''.join(legs(x,y,r,w) for x,y,n,s,r,w in C)}{''.join(card(x,y,n,s,r,w=w) for x,y,n,s,r,w in C)}
{legs(256,256,8,124)}<g transform="translate(256 256) rotate(8)"><rect x="-71" y="-96" width="142" height="192" rx="22" fill="#ffc93c"/></g>{card(256,256,'6',1,8,w=124)}
</svg>'''
cairosvg.svg2png(svg.encode(),write_to='/tmp/crawl.png',output_width=720); Image.open('/tmp/crawl.png').convert('RGB').resize((360,360),Image.LANCZOS).save(S+'party/tiles/crawl.webp',quality=90,method=6)
