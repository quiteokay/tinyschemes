# The card of Go (360 x 360): a corner of the board from close up, where Black has nearly caught a white stone. Run by hand: python3 draw-go.py, then ants.py, it adds Tiny.
import cairosvg,os
from PIL import Image
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; C=68; P=lambda x,y:(50+x*C,42+y*C)
line=''.join(f'M{P(0,i)[0]} {P(0,i)[1]}H400M{P(i,0)[0]} {P(i,0)[1]}V400' for i in range(6))
def st(x,y,c,r=31):
    a,b=P(x,y); return f'<ellipse cx="{a+3}" cy="{b+8}" rx="{r}" ry="{r-1}" fill="#5c3b10" opacity=".35"/><circle cx="{a}" cy="{b}" r="{r}" fill="url(#{c})" stroke="{"#0d0f10" if c=="b" else "#9a927d"}" stroke-width="2.5"/><ellipse cx="{a-10}" cy="{b-12}" rx="9" ry="6" fill="#fff" opacity="{.35 if c=="b" else .9}" transform="rotate(-35 {a-10} {b-12})"/>'
gx,gy=P(3,2)
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#f3c878"/><stop offset="1" stop-color="#d9993f"/></linearGradient><radialGradient id="b" cx=".35" cy=".3" r=".8"><stop stop-color="#6a7178"/><stop offset=".6" stop-color="#26292d"/><stop offset="1" stop-color="#111315"/></radialGradient><radialGradient id="w" cx=".35" cy=".3" r=".9"><stop stop-color="#fff"/><stop offset="1" stop-color="#ddd7c6"/></radialGradient></defs>
<rect width="360" height="360" fill="url(#g)"/><path d="M0 70Q150 40 360 84M0 190Q190 220 360 176M0 300Q160 270 360 310" stroke="#cf9340" stroke-width="16" fill="none" opacity=".4"/><path d="{line}" stroke="#6d481a" stroke-width="4.5" fill="none" stroke-linecap="round"/>
{st(2,1,'b')}{st(1,2,'b')}{st(2,3,'b')}{st(2,2,'w')}{st(3,0,'w')}{st(4,3,'w')}{st(4,1,'b')}
<circle cx="{gx}" cy="{gy}" r="29" fill="#26292d" opacity=".4"/><circle cx="{gx}" cy="{gy}" r="31" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="14 11" stroke-linecap="round"/></svg>'''
cairosvg.svg2png(svg.encode(),write_to='/tmp/go.png',output_width=720); Image.open('/tmp/go.png').convert('RGB').resize((360,360),Image.LANCZOS).save(S+'party/tiles/go.webp',quality=90,method=6)
