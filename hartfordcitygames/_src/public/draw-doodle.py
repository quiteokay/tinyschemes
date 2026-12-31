# The card of Doodle Post (360 x 360): a pencil doodling a heart on a postcard, and Tiny in a painter's beret for the public app.
# Makes party/tiles/doodle.webp, public/ants/doodle.svg and public/tiles/doodle.webp. ants.py makes the same ant and tile when cairosvg is around;
# this one only needs ImageMagick (its own drawing language, MVG, takes SVG paths) and Pillow. Run: cd public; python3 draw-doodle.py
import os,re,subprocess,io
from PIL import Image
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'; INK='#2a3a40'
# ---- the card
DOTS=''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" opacity=".22"/>' for x,y,r in ((30,40,9),(88,22,5),(322,30,7),(340,96,4),(24,300,6),(60,342,4),(330,330,8),(300,250,4),(150,30,4)))
LINES=''.join(f'<path d="M22 {y}H104" stroke="#d6c9a8" stroke-width="5" stroke-linecap="round"/>' for y in (-6,22,50))
CARD=f'''<g transform="translate(168 212) rotate(-8)"><rect x="-134" y="-96" width="268" height="186" rx="14" fill="#000" opacity=".16" transform="translate(5 8)"/>
<rect x="-134" y="-96" width="268" height="186" rx="14" fill="#fff8e9" stroke="{INK}" stroke-width="5"/><path d="M8 -70V64" stroke="#d6c9a8" stroke-width="4" stroke-linecap="round"/>{LINES}
<rect x="66" y="-80" width="50" height="58" rx="5" fill="#d62e67" stroke="{INK}" stroke-width="4"/><rect x="74" y="-72" width="34" height="42" rx="3" fill="#ffc93c"/><path d="M91 -60c-6 -6 -14 -2 -11 5l11 11 11 -11c3 -7 -5 -11 -11 -5z" fill="#d62e67"/>
<path d="M-62 46C-98 16 -112 -14 -98 -38C-86 -58 -64 -52 -60 -34C-54 -54 -30 -60 -20 -42C-6 -16 -30 16 -62 46" fill="none" stroke="#d62e67" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M-112 64q14 -12 28 0t28 0t28 0" fill="none" stroke="#1d63c4" stroke-width="6" stroke-linecap="round"/></g>'''
PENCIL=f'''<g transform="translate(188 139) rotate(32) scale(.75)"><rect x="-27" y="-128" width="54" height="176" rx="6" fill="#ffc93c" stroke="{INK}" stroke-width="5"/><rect x="-9" y="-124" width="18" height="168" fill="#ffe08a"/>
<rect x="-29" y="-150" width="58" height="26" rx="4" fill="#b8c2c8" stroke="{INK}" stroke-width="5"/><rect x="-27" y="-184" width="54" height="38" rx="13" fill="#f49bb4" stroke="{INK}" stroke-width="5"/>
<polygon points="-27,48 27,48 0,104" fill="#f3d9b1" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/><polygon points="-9,85 9,85 0,104" fill="{INK}"/>
<circle cx="-11" cy="-38" r="6" fill="{INK}"/><circle cx="11" cy="-38" r="6" fill="{INK}"/><path d="M-8 -24q8 9 16 0" fill="none" stroke="{INK}" stroke-width="4" stroke-linecap="round"/><ellipse cx="-19" cy="-26" rx="6" ry="4" fill="#ff789a" opacity=".85"/><ellipse cx="19" cy="-26" rx="6" ry="4" fill="#ff789a" opacity=".85"/></g>'''
TILE=f'<rect width="360" height="360" fill="#8fd0dc"/>{DOTS}{CARD}{PENCIL}'
# ---- Tiny in a beret (the same ant as ants.py: only add things to it)
K='#1d1d1f'; W=f'stroke="{K}" stroke-width="16" stroke-linejoin="round" stroke-linecap="round"'
FEEL=f'<path d="M14 78Q72 68 115 35L150 82M386 78Q328 68 285 35L250 82" fill="none" stroke="{K}" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>'
LEGS=f'<path d="M116 342L86 375L129 405M284 342L314 375L271 405" fill="none" stroke="{K}" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>'
HEAD=f'<path d="M200 92C293 92 357 106 357 190C357 288 282 362 200 362C118 362 43 288 43 190C43 106 107 92 200 92Z" fill="#fff" stroke="{K}" stroke-width="28"/><ellipse cx="106" cy="252" rx="22" ry="14" fill="#ff9db5"/><ellipse cx="294" cy="252" rx="22" ry="14" fill="#ff9db5"/>'
EYES=f'<circle cx="129" cy="205" r="28" fill="{K}"/><circle cx="271" cy="205" r="28" fill="{K}"/>'
SMILE=f'<path d="M172 262q28 30 56 0" fill="none" stroke="{K}" stroke-width="15" stroke-linecap="round"/>'
BERET=f'<path d="M70 124Q64 30 196 22Q330 24 326 118Q312 96 200 90T70 124Z" fill="#d62e67" {W}/><path d="M204 24q2 -26 22 -32" fill="none" stroke="{K}" stroke-width="14" stroke-linecap="round"/><path d="M112 86Q150 50 212 46" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".45"/>'
ANT=FEEL+LEGS+HEAD+EYES+SMILE+BERET
# ---- SVG to MVG, for the few shapes used here
def mvg(svg):
    out=['fill black','stroke none']
    for m in re.finditer(r'<(/?)(g|path|circle|ellipse|rect|polygon)\b([^>]*?)(/?)>',svg):
        close,tag,at,_=m.groups(); A=dict(re.findall(r'([\w-]+)="([^"]*)"',at))
        if close: out.append('pop graphic-context'); continue
        out.append('push graphic-context')
        for t,v in re.findall(r'(translate|rotate|scale)\(([^)]*)\)',A.get('transform','')):
            n=[float(q) for q in re.split(r'[ ,]+',v.strip())]
            out.append(f'translate {n[0]},{n[1] if len(n)>1 else 0}' if t=='translate' else f'rotate {n[0]}' if t=='rotate' else f'scale {n[0]},{n[1] if len(n)>1 else n[0]}')
        for k,v in A.items():
            if k=='fill': out.append(f"fill '{v}'" if v!='none' else 'fill none')
            elif k=='stroke': out.append(f"stroke '{v}'" if v!='none' else 'stroke none')
            elif k in ('stroke-width','stroke-linecap','stroke-linejoin','fill-opacity','stroke-opacity'): out.append(f'{k} {v}')
            elif k=='opacity': out.append(f'fill-opacity {v}'); out.append(f'stroke-opacity {v}')
        if tag=='path': out.append(f"path '{A['d']}'")
        elif tag=='circle': cx,cy,r=float(A['cx']),float(A['cy']),float(A['r']); out.append(f'circle {cx},{cy} {cx+r},{cy}')
        elif tag=='ellipse': out.append(f"ellipse {A['cx']},{A['cy']} {A['rx']},{A['ry']} 0,360")
        elif tag=='rect': x,y,w,h=(float(A.get(k,0)) for k in ('x','y','width','height')); r=float(A.get('rx',0)); out.append(f'roundrectangle {x},{y} {x+w},{y+h} {r},{r}' if r else f'rectangle {x},{y} {x+w},{y+h}')
        elif tag=='polygon': out.append('polygon '+' '.join(A['points'].split()))
        if tag!='g': out.append('pop graphic-context')
    return '\n'.join(out)
def render(svg,box,w): # -> RGBA image w pixels wide
    x0,y0,bw,bh=box; k=w/bw; h=round(bh*k); d=f'scale {k},{k}\ntranslate {-x0},{-y0}\n'+mvg(svg)
    png=subprocess.run(['convert','-size',f'{w}x{h}','xc:none','-draw',d,'png:-'],capture_output=True,check=True).stdout; return Image.open(io.BytesIO(png)).convert('RGBA')
if __name__=='__main__':
    os.makedirs(S+'party/tiles',exist_ok=True); t=render(TILE,(0,0,360,360),720).convert('RGB'); t.resize((360,360),Image.LANCZOS).save(S+'party/tiles/doodle.webp',quality=90,method=6)
    open(S+'public/ants/doodle.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-70 -90 540 540">{ANT}</svg>')
    x,y,s,r=(66,350,.27,-6) # where Tiny stands, as in ants.py
    o=render(f'<ellipse cx="{x}" cy="{y-2}" rx="{120*s}" ry="{14*s}" fill="#000" opacity=".22"/><g transform="translate({x} {y}) rotate({r}) scale({s}) translate(-200 -412)">{ANT}</g>',(0,0,360,360),720)
    t.paste(o,(0,0),o); t.resize((480,480),Image.LANCZOS).save(S+'public/tiles/doodle.webp',quality=90,method=6); print('ok')
