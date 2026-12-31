# The card of Nertz (360 x 360): cards fly from a stack of 13 to the piles in the middle, faster than anybody can look. The cards are the ones of draw-sol.py.
# Needs Baloo 2 installed for cairo (fontTools: woff2 to ttf in ~/.fonts). Afterwards run ants.py, it adds Tiny for the public app
import cairosvg,os
from PIL import Image
exec(open(os.path.dirname(os.path.abspath(__file__))+'/draw-sol.py',encoding='utf-8').read().split("B1,B2=")[0]) # S, INK, RED, SU, card, back
P,O='#d3275f','#1d63c4'
zoom=lambda x,y,r,l: f'<g transform="translate({x} {y}) rotate({r})" stroke="#ffe9a6" stroke-width="7" stroke-linecap="round" opacity=".9"><path d="M0 -20h{-l}M-8 0h{-l*1.3}M0 20h{-l}"/></g>'
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360"><defs><radialGradient id="g" cx=".5" cy=".4" r=".8"><stop stop-color="#e8743b"/><stop offset="1" stop-color="#a83420"/></radialGradient><clipPath id="k"><rect x="-37" y="-52" width="74" height="104" rx="9"/></clipPath></defs><rect width="360" height="360" fill="url(#g)"/>
{card(62,76,'A',1,-6,dot=O)}{card(140,70,'4',0,3,dot=P)}{card(218,72,'2',2,-3,dot=O)}{card(296,78,'7',3,6,dot=P)}
{zoom(196,196,-52,34)}{card(232,164,'3',2,24,w=80,dot=P)}
{''.join(card(262+i*3,284-i*5,'9',0,-4,w=92) for i in range(4))}{card(274,264,'Q',1,-4,w=92)}
<g transform="translate(314 212)"><circle r="33" fill="#ffc93c" stroke="#fff" stroke-width="6"/><text y="14" text-anchor="middle" font-family="Baloo 2" font-weight="800" font-size="40" fill="#3b2c00">13</text></g>
</svg>'''
cairosvg.svg2png(svg.encode(),write_to='/tmp/nertz.png',output_width=720); Image.open('/tmp/nertz.png').convert('RGB').resize((360,360),Image.LANCZOS).save(S+'party/tiles/nertz.webp',quality=90,method=6)
