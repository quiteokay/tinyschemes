import cairosvg,random
from PIL import Image
INK='#1d1d1f'; LOGO=open('logo.txt').read()
HEAD='M200 92C293 92 357 106 357 190C357 288 282 362 200 362C118 362 43 288 43 190C43 106 107 92 200 92Z'
def ant(smile=True,cheeks=True,extra='',face='#fff'):
    return f'''<path d="M14 78Q72 68 115 35L150 82M386 78Q328 68 285 35L250 82M116 342L86 375L129 405M284 342L314 375L271 405" fill="none" stroke="{INK}" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/><path d="{HEAD}" fill="{face}" stroke="{INK}" stroke-width="28"/>'''+('<ellipse cx="106" cy="252" rx="22" ry="14" fill="#ff9db5"/><ellipse cx="294" cy="252" rx="22" ry="14" fill="#ff9db5"/>' if cheeks else '')+f'<circle cx="129" cy="205" r="28" fill="{INK}"/><circle cx="271" cy="205" r="28" fill="{INK}"/>'+(f'<path d="M172 262q28 30 56 0" fill="none" stroke="{INK}" stroke-width="15" stroke-linecap="round"/>' if smile else '')+extra
svg=lambda w,h,b:f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{b}</svg>'
def png(s,f,w): cairosvg.svg2png(s.encode(),write_to=f,output_width=w)
def webp(s,f,w,q=90): png(s,'/tmp/x.png',w); Image.open('/tmp/x.png').save(f,'WEBP',quality=q,method=6)
def icon(k): return svg(512,512,f'<rect width="512" height="512" fill="#ffc93c"/><g transform="translate({256-200*k} {256-222*k}) scale({k})">{ant()}</g>')
S='/home/claude/tinyschemes/hartfordcitygames/_src/'
import os; os.makedirs(S+'public',exist_ok=True)
for n,k in((180,.98),(192,.98),(512,.98)): png(icon(k),S+f'public/icon-{n}.png',n); Image.open(S+f'public/icon-{n}.png').convert('RGB').save(S+f'public/icon-{n}.png',optimize=n<500)
png(icon(.8),S+'public/icon-mask.png',512)
open(S+'public/ant.svg','w').write(svg(400,424,ant())); open(S+'public/logo.svg','w').write(svg(400,124,f'<path fill="{INK}" fill-rule="evenodd" d="{LOGO}"/>'))
# computer players
hat=f'<path d="M112 100L126 -6Q200 -24 274 -6L288 100Q200 70 112 100Z" fill="#5b3a94" stroke="{INK}" stroke-width="16" stroke-linejoin="round"/><path d="M115 74Q200 44 285 74L288 100Q200 70 112 100Z" fill="#ffc93c"/><path d="M66 112Q200 52 334 112" fill="none" stroke="{INK}" stroke-width="26" stroke-linecap="round"/>'
mono=f'<circle cx="271" cy="205" r="50" fill="none" stroke="#e0a100" stroke-width="13"/><path d="M314 232Q338 290 322 334" fill="none" stroke="#e0a100" stroke-width="8" stroke-linecap="round"/><path d="M96 152L160 166" stroke="{INK}" stroke-width="15" stroke-linecap="round"/><path d="M158 268Q214 296 240 250" fill="none" stroke="{INK}" stroke-width="15" stroke-linecap="round"/>'
av=lambda bg,b,k=.92,dy=0:svg(400,400,f'<rect width="400" height="400" fill="{bg}"/><g transform="translate({200-200*k*.8} {212-215*k*.8+dy}) scale({k*.8})">{b}</g>')
webp(av('#ffc93c',ant()),S+'../img/av-tiny.webp',256); webp(av('#a8dcc0',ant(smile=False,extra=hat+mono),.9,14),S+'../img/av-schemer.webp',256)
# card back: ants in a grid
g=''.join(f'<g transform="translate({x*50+(25 if y%2 else 0)-22} {y*46-4}) scale(.095) rotate({(-14,10,0)[(x+y)%3]} 200 220)">{ant(face="#fff")}</g>' for y in range(8) for x in range(6))
webp(svg(260,364,f'<defs><clipPath id="c"><rect x="17" y="17" width="226" height="330" rx="16"/></clipPath></defs><rect width="260" height="364" rx="26" fill="#fff8e9"/><rect x="11" y="11" width="238" height="342" rx="20" fill="{INK}"/><rect x="16" y="16" width="228" height="332" rx="16" fill="#ffc93c"/><g clip-path="url(#c)">{g}</g>'),S+'../img/back-tiny.webp',520)
# crossword tile without the MOM
im=Image.open(S+'party/tiles/xw.webp').convert('RGB'); C={(0,0):('A','#d62e67'),(1,0):('N','#1c63c7'),(2,0):('T','#1c8a4c'),(0,1):('G','#c06500'),(2,1):('E','#7a3ec0'),(0,2):('O','#d62e67'),(1,2):('W','#1c63c7'),(2,2):('N','#1c8a4c')}
from fontTools.ttLib import TTFont
TTFont(S+'../fonts/baloo-800.woff2').save('/tmp/b.ttf') if not os.path.exists('/tmp/b.ttf') else 0
from PIL import ImageFont,ImageDraw
sc=4; q=im.resize((360*sc,360*sc),Image.LANCZOS); d=ImageDraw.Draw(q); f=ImageFont.truetype('/tmp/b.ttf',70*sc)
for (x,y),(c,co) in C.items():
    cx,cy=(82+98*x)*sc,(82+98*y)*sc; bg='#ffc93c' if (x,y)==(1,2) else '#fffef9'; d.rectangle([cx-33*sc,cy-33*sc,cx+33*sc,cy+33*sc],fill=bg); d.text((cx,cy+25*sc),c,fill=co,font=f,anchor='ms')
q.resize((360,360),Image.LANCZOS).save(S+'public/tile-xw.webp',quality=92,method=6)
# link preview, 1200 x 630
T=['../img/tile-golf.webp','../img/tile-shanghai.webp','tram/tile.webp','public/tile-xw.webp']+['party/tiles/%s.webp'%t for t in('stack','says','spot','cafe','flap')]
png(svg(1200,630,f'<rect width="1200" height="630" fill="#fbf1dd"/><g transform="translate(205 62) scale(.68)">{ant()}</g><g transform="translate(64 372) scale(1.38)"><path fill="{INK}" fill-rule="evenodd" d="{LOGO}"/></g>'),'/tmp/og.png',1200)
o=Image.open('/tmp/og.png').convert('RGB'); m=Image.new('L',(166*4,166*4),0); ImageDraw.Draw(m).rounded_rectangle([0,0,663,663],120,fill=255); m=m.resize((166,166),Image.LANCZOS)
for i,t in enumerate(T): o.paste(Image.open(S+t).convert('RGB').resize((166,166),Image.LANCZOS),(640+i%3*180,48+i//3*180),m)
o.save(S+'public/preview.jpg',quality=88)
# look
W=Image.new('RGB',(1500,900),'#777'); x=0
for f,w in((S+'public/icon-512.png',250),(S+'public/icon-mask.png',250),(S+'../img/av-tiny.webp',200),(S+'../img/av-schemer.webp',200),(S+'../img/back-tiny.webp',200),(S+'public/tile-xw.webp',250)):
    i=Image.open(f).convert('RGBA'); i=i.resize((w,w*i.height//i.width)); W.paste(i,(x,0),i); x+=w+20
W.paste(o.resize((1000,525)),(0,320)); W.save('look.png')
