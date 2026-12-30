# The card of Flappy Flock (360 x 360): birds at sunset, a gate of toy blocks, like in the game (party/flap.js). Afterwards run ants.py, it adds Tiny for the public app
import cairosvg,math,os
from PIL import Image
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; INK='#33264f'
star=' '.join(f'{math.sin(k*math.pi/5)*(5.5 if k%2 else 12):.1f},{-math.cos(k*math.pi/5)*(5.5 if k%2 else 12):.1f}' for k in range(10))
P={'face':f'<circle cx="-13" cy="-2" r="4" fill="{INK}"/><circle cx="13" cy="-2" r="4" fill="{INK}"/><path d="M-6 4q6 7 12 0" fill="none" stroke="{INK}" stroke-width="3" stroke-linecap="round"/><ellipse cx="-23" cy="6" rx="5.500" ry="3.500" fill="#ff789a" opacity=".8"/><ellipse cx="23" cy="6" rx="5.500" ry="3.500" fill="#ff789a" opacity=".8"/>','star':f'<polygon points="{star}" fill="#fff" opacity=".6"/>','dot':f'<circle r="10" fill="{INK}" opacity=".28"/>'}
def block(x,y,c,p): return f'<g transform="translate({x} {y})"><rect x="-38" y="-23" width="76" height="46" rx="9" fill="{c}" stroke="{INK}" stroke-width="4"/><rect x="-31" y="-17" width="62" height="6" rx="3" fill="#fff" opacity=".3"/>{P[p]}</g>'
def bird(x,y,s,c,w): return f'<g transform="translate({x} {y}) scale({s}) rotate(-6)"><path d="M30-7L49 1 30 9z" fill="#f08a24" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/><circle r="32" fill="{c}" stroke="{INK}" stroke-width="4.500"/><circle cx="13" cy="-8" r="10" fill="#fff"/><circle cx="16" cy="-7" r="5" fill="{INK}"/><ellipse cx="14" cy="11" rx="6" ry="4" fill="#ff789a" opacity=".7"/><path d="M-4 2C-14 26-40 24-44 6-36 8-22 4-4 2z" fill="{w}" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/></g>'
line=lambda x,y,w:f'<rect x="{x}" y="{y}" width="{w}" height="6" rx="3" fill="#fff" opacity=".75"/>'
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#5c55ab"/><stop offset=".58" stop-color="#e893a8"/><stop offset=".9" stop-color="#ffdca6"/></linearGradient></defs><rect width="360" height="360" fill="url(#g)"/>
<circle cx="176" cy="252" r="38" fill="#fff4d0" opacity=".9"/><g fill="#fff" opacity=".22"><rect x="40" y="50" width="104" height="17" rx="8"/><rect x="66" y="35" width="56" height="17" rx="8"/></g>
<path d="M0 262Q60 226 130 262T260 258T360 250V330H0z" fill="#b673a3"/><path d="M0 298Q70 266 150 296T300 290T360 292V330H0z" fill="#80539a"/>
{block(283,-2,'#4f7fe0','star')}{block(280,44,'#ffc93c','face')}{block(283,250,'#17a2a2','face')}{block(286,296,'#d62e67','star')}
{line(6,128,34)}{line(14,152,30)}{line(4,222,24)}{line(10,246,20)}{bird(104,136,1.08,'#ffc93c','#fff3dc')}{bird(156,206,.8,'#e8487f','#ffd9e4')}{bird(70,236,.74,'#4f8fe6','#dcebff')}
<rect y="318" width="360" height="42" fill="#17606d"/>{''.join(f'<path d="M{x} 324a15 15 0 0 0 30 0z" fill="{"#ffc93c" if i%2 else "#d62e67"}"/>' for i,x in enumerate(range(-6,360,30)))}<rect y="316" width="360" height="9" fill="#fff3dc"/></svg>'''
cairosvg.svg2png(svg.encode(),write_to='/tmp/flap.png',output_width=720); Image.open('/tmp/flap.png').convert('RGB').resize((360,360),Image.LANCZOS).save(S+'party/tiles/flap.webp',quality=90,method=6)
