# The card of Double Solitaire (360 x 360): two decks, red and blue backs, racing up the same piles in the middle, like in the game (party/sol.js).
# Needs Baloo 2 installed for cairo (fontTools: woff2 to ttf in ~/.fonts). Afterwards run ants.py, it adds Tiny for the public app
import cairosvg,os
from PIL import Image
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; INK='#27343b'; RED='#d42d3c'
SU=['M12 2C9 7 3 10 3 15a4.6 4.6 0 0 0 8 3c0 2-1 3.5-2.5 4.5h7C14 21.5 13 20 13 18a4.6 4.6 0 0 0 8-3c0-5-6-8-9-13Z','M12 21.5C5 16 2 12.5 2 8.5A5.3 5.3 0 0 1 12 6a5.3 5.3 0 0 1 10 2.5c0 4-3 7.5-10 13Z','M12 1.5 20.5 12 12 22.5 3.5 12Z','M12 2a4.7 4.7 0 0 0-4.2 6.9A4.8 4.8 0 1 0 11 16.5c0 2.5-1 4.5-2.5 6h7c-1.5-1.5-2.5-3.5-2.5-6a4.8 4.8 0 1 0 3.2-7.6A4.7 4.7 0 0 0 12 2Z']
def card(x,y,r,s,rot=0,w=74,dot=None):
    c=RED if s in (1,2) else INK; h=w*1.4
    return f'''<g transform="translate({x} {y}) rotate({rot})"><rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="{w*.13}" fill="#fff" stroke="#c5cbc8" stroke-width="2"/>
<text x="{-w/2+w*.09}" y="{-h/2+w*.4}" font-family="Baloo 2" font-weight="800" font-size="{w*.38}" fill="{c}">{r}</text>
<path d="{SU[s]}" fill="{c}" transform="translate({w/2-w*.36} {-h/2+w*.08}) scale({w*.27/24})"/><path d="{SU[s]}" fill="{c}" transform="translate({w/2-w*.62} {h/2-w*.62}) scale({w*.52/24})"/>
{f'<rect x="{-w/2+w*.08}" y="{h/2-w*.17}" width="{w*.26}" height="{w*.1}" rx="{w*.05}" fill="{dot}"/>' if dot else ''}</g>'''
def back(x,y,c,rot=0,w=74):
    h=w*1.4; return f'<g transform="translate({x} {y}) rotate({rot})"><rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="{w*.13}" fill="{c}" stroke="#fff" stroke-width="5"/><g clip-path="url(#k)" opacity=".25">'+''.join(f'<path d="M{-w/2+i*9-h} {h/2}L{-w/2+i*9} {-h/2}" stroke="#fff" stroke-width="3.5"/>' for i in range(30))+'</g></g>'
B1,B2='#d3275f','#1d63c4'
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360"><defs><radialGradient id="g" cx=".5" cy=".42" r=".75"><stop stop-color="#38a874"/><stop offset="1" stop-color="#1c6b47"/></radialGradient><clipPath id="k"><rect x="-37" y="-52" width="74" height="104" rx="9"/></clipPath></defs><rect width="360" height="360" fill="url(#g)"/>
{card(70,88,'A',2,-7,dot=B2)}{card(127,82,'3',1,4,dot=B1)}{card(188,86,'2',0,-3,dot=B2)}{card(248,80,'4',3,6,dot=B1)}
{back(196,204,B2,7)}{back(206,220,B2,7)}{card(218,244,'7',1,7)}{card(224,276,'6',3,7)}
{back(98,212,B1,-6)}{card(90,236,'9',0,-6)}{card(84,266,'8',2,-6)}
<g transform="translate(160 156) rotate(-18)"><path d="M-30 0h60" stroke="#ffc93c" stroke-width="8" stroke-linecap="round"/><path d="M14 -16L32 0L14 16" fill="none" stroke="#ffc93c" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>
</svg>'''
cairosvg.svg2png(svg.encode(),write_to='/tmp/sol.png',output_width=720); Image.open('/tmp/sol.png').convert('RGB').resize((360,360),Image.LANCZOS).save(S+'party/tiles/sol.webp',quality=90,method=6)
