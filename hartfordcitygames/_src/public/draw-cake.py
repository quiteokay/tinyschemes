# The card of Cake Parade (360 x 360): ants carry one long cake across a picnic blanket, like in the game (party/cake.js). Afterwards run ants.py, it adds Tiny for the public app
import math,os
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; K='#27343b'; G='#ffc93c'; A='#1d1d1f'
def bez(t,P=((352,318),(196,330),(330,150),(118,120))): # the way the cake lies: a point and its direction
    u=1-t; f=lambda i:u**3*P[0][i]+3*u*u*t*P[1][i]+3*u*t*t*P[2][i]+t**3*P[3][i]; d=lambda i:3*u*u*(P[1][i]-P[0][i])+6*u*t*(P[2][i]-P[1][i])+3*t*t*(P[3][i]-P[2][i]); return f(0),f(1),math.degrees(math.atan2(d(1),d(0)))
pts=[bez(i/400) for i in range(401)]; L=[0]
for a,b in zip(pts,pts[1:]): L.append(L[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))
at=lambda l:pts[min(range(401),key=lambda i:abs(L[i]-l))]
way='M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y,_ in pts[::8])
def ant(x,y,t,s): # one little ant from above
    legs=''.join(f'M{i*4.5} 0L{i*8+w} {q*11}' for i,w in ((-1,-2),(0,2),(1,3)) for q in (-1,1))
    return f'<g transform="translate({x:.1f} {y:.1f}) rotate({t:.1f}) scale({s})"><path d="{legs}M12 -2L20 -6M12 2L20 6" stroke="{A}" stroke-width="2.600" stroke-linecap="round" fill="none"/><ellipse cx="-10" rx="8.500" ry="6" fill="{A}"/><circle r="4.500" fill="{A}"/><ellipse cx="9.500" rx="6" ry="5.500" fill="{A}"/><ellipse cx="-11" cy="-2" rx="3" ry="1.500" fill="#fff" opacity=".4"/></g>'
ants=''
for l in range(26,int(L[-1]),56):
    x,y,t=at(l); r=math.radians(t)
    for q in (-1,1): ants+=ant(x-math.sin(r)*q*47,y+math.cos(r)*q*47,t-q*8,1.35)
sl=''; n=11
for i in range(n):
    x,y,t=at((i+.5)*L[-1]/n)
    if i==7: sl+=f'<g transform="translate({x:.1f} {y:.1f}) rotate({t:.1f})">'+''.join(f'<circle cx="{a}" cy="{b}" r="2.400" fill="#e0b469"/>' for a,b in ((-7,-14),(4,-6),(-3,6),(8,13),(-8,18),(6,-20)))+'</g>'; continue
    top='<circle r="8" fill="#e23b4e" stroke="%s" stroke-width="2.500"/><circle cx="-2.500" cy="-2.500" r="2.200" fill="#fff" opacity=".8"/>'%K if i%2 else '<path d="M-4 -12v7M2 -3v7M-3 7v7" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M5 -13v5M-6 0v5M5 9v5" stroke="%s" stroke-width="4" stroke-linecap="round"/>'%G
    sl+=f'<g transform="translate({x:.1f} {y:.1f}) rotate({t:.1f})"><rect x="-14.500" y="-29" width="29" height="58" rx="7" fill="{K}"/><rect x="-11.500" y="-26" width="23" height="52" rx="5" fill="#ffd98f"/><rect x="-11.500" y="-20" width="23" height="40" fill="#ff8fb0"/><path d="M-11.500 -21.500h23M-11.500 21.500h23" stroke="#fff6ea" stroke-width="4"/>{top}</g>'
lace=''.join(f'<circle cx="{x-math.sin(math.radians(t))*q*31:.1f}" cy="{y+math.cos(math.radians(t))*q*31:.1f}" r="5.500" fill="#fff"/>' for l in range(0,int(L[-1])+1,11) for q in (-1,1) for x,y,t in (at(l),))
check=''.join(f'<rect x="{i*72+18}" width="36" height="360" fill="#e24a60" opacity=".2"/><rect y="{i*72+18}" width="360" height="36" fill="#e24a60" opacity=".2"/>' for i in range(5))
flags=''.join(f'<path d="M{x} {y}l22 {d}l-7 24z" fill="{c}" stroke="{K}" stroke-width="3" stroke-linejoin="round"/>' for x,y,d,c in ((150,16,3,'#1d63c4'),(182,20,2,G),(214,23,0,'#d62e67'),(246,23,-1,'#1c8446'),(278,21,-3,'#1d63c4'),(310,17,-4,G)))
hx,hy,_=at(L[-1]-8)
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360"><rect width="360" height="360" fill="#fffaf0"/>{check}
<path d="M0 0H360V54Q340 64 320 54T280 54T240 54T200 54T160 54T120 54T80 54T40 54T0 54Z" fill="#8fca6c"/><path d="M-10 60Q22 50 36 14Q74 -26 112 14Q126 50 158 60Q74 78 -10 60Z" fill="#c08a52" stroke="{K}" stroke-width="5" stroke-linejoin="round"/><path d="M54 66V42a20 20 0 0 1 40 0V66Z" fill="#3a2614" stroke="{K}" stroke-width="5" stroke-linejoin="round"/>
<path d="M140 12Q240 34 362 6" fill="none" stroke="{K}" stroke-width="3"/>{flags}
<g transform="translate(292 118)"><ellipse cx="4" cy="8" rx="42" ry="40" fill="{K}" opacity=".16"/><circle r="42" fill="#fff" stroke="{K}" stroke-width="5"/><circle r="34" fill="none" stroke="#3d86d0" stroke-width="4"/><path d="M14 -14L31 -31" stroke="{K}" stroke-width="16" stroke-linecap="round"/><path d="M14 -14L31 -31" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle r="26" fill="#fff" stroke="{K}" stroke-width="5"/><circle r="19" fill="#b8692e"/><ellipse cx="-6" cy="-7" rx="8" ry="4.500" fill="#fff" opacity=".5" transform="rotate(-35 -6 -7)"/></g>
<g transform="translate(58 172) scale(1.75)"><ellipse cx="2" cy="5" rx="13" ry="12" fill="{K}" opacity=".16"/><path d="M0 13C-17 3 -14 -10 0 -9C14 -10 17 3 0 13Z" fill="#e23b4e" stroke="{K}" stroke-width="2.600"/><path d="M0 -9C-9 -15 -9 -7 -7 -5C-4 -8 4 -8 7 -5C9 -7 9 -15 0 -9Z" fill="#3f9b58" stroke="{K}" stroke-width="1.800"/><g fill="#ffe27a"><circle cx="-5" cy="-1" r="1.200"/><circle cx="4" cy="-2" r="1.200"/><circle cy="4" r="1.200"/><circle cx="6" cy="3" r="1.200"/></g></g>
<path d="{way}" fill="none" stroke="{K}" stroke-width="66" stroke-linecap="round" opacity=".16" transform="translate(4 10)"/>{ants}
<path d="{way}" fill="none" stroke="{K}" stroke-width="71" stroke-linecap="round"/>{lace.replace('r="5.500" fill="#fff"',f'r="8" fill="{K}"')}{lace}<path d="{way}" fill="none" stroke="#fff" stroke-width="63" stroke-linecap="round"/>{sl}
<g transform="translate({hx:.1f} {hy:.1f})"><path d="M-14 6V-62" stroke="{K}" stroke-width="7" stroke-linecap="round"/><path d="M-12 -62Q10 -72 38 -48L-12 -30Z" fill="{G}" stroke="{K}" stroke-width="5" stroke-linejoin="round"/></g></svg>'''
if __name__=='__main__':
    import cairosvg; from PIL import Image
    cairosvg.svg2png(svg.encode(),write_to='/tmp/cake.png',output_width=720); Image.open('/tmp/cake.png').convert('RGB').resize((360,360),Image.LANCZOS).save(S+'party/tiles/cake.webp',quality=80,method=6)
