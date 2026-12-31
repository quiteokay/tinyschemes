# The Lemonade Lane card: party/tiles/lane.webp, and a first public/tiles/lane.webp with Tiny in it. Only needs Pillow and the Noto Color Emoji font.
# Run by hand from this folder: python3 draw-lane.py. ants.py (needs cairosvg) makes the public card again with Tiny in a sun hat.
import math,os
from PIL import Image,ImageDraw,ImageFont
H=os.path.dirname(os.path.abspath(__file__)); S=os.path.dirname(H); Z=2; W=360*Z
EMO=next((f for f in ('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf','/System/Library/Fonts/Apple Color Emoji.ttc') if os.path.exists(f)),None)
def emoji(ch,size):
    f=ImageFont.truetype(EMO,109); im=Image.new('RGBA',(160,160)); ImageDraw.Draw(im).text((80,80),ch,font=f,embedded_color=True,anchor='mm'); im=im.crop(im.getbbox()); r=size/max(im.size); return im.resize((max(1,round(im.width*r)),max(1,round(im.height*r))),Image.LANCZOS)
def put(o,im,x,y): o.alpha_composite(im,(round(x-im.width/2),round(y-im.height/2)))
o=Image.new('RGBA',(W,W),'#7cc46a'); d=ImageDraw.Draw(o); s=lambda v:v*Z
# the lane: a wide cream ring, a little off the card, with dashes in the middle
c=(s(180),s(196)); R=s(150)
d.ellipse([c[0]-R-s(34),c[1]-R-s(34),c[0]+R+s(34),c[1]+R+s(34)],fill='#efe2c2'); d.ellipse([c[0]-R+s(34),c[1]-R+s(34),c[0]+R-s(34),c[1]+R-s(34)],fill='#7cc46a')
for a in range(0,360,9): t=math.radians(a); d.ellipse([c[0]+math.cos(t)*R-s(2),c[1]+math.sin(t)*R-s(2),c[0]+math.cos(t)*R+s(2),c[1]+math.sin(t)*R+s(2)],fill='#e0cfa6')
# shops on the lane, one of each color
for a,hue,ch in ((-150,'#e8538a','🧁'),(-30,'#2f86d6','🪁'),(25,'#2f9e52','💐'),(98,'#ef8420','🍞')):
    t=math.radians(a); x,y=c[0]+math.cos(t)*R,c[1]+math.sin(t)*R; d.ellipse([x-s(30),y-s(30),x+s(30),y+s(30)],fill='#fff8e9',outline=hue,width=s(8)); put(o,emoji(ch,s(30)),x,y)
# the lemonade stand, with a face
d.rounded_rectangle([s(112),s(150),s(248),s(256)],radius=s(8),fill='#fff6e2',outline='#8a6b43',width=s(6))
for i in range(6): d.polygon([(s(98+i*27.3),s(118)),(s(98+(i+1)*27.3),s(118)),(s(98+(i+1)*27.3),s(150)),(s(98+i*27.3),s(150))],fill='#d62e67' if i%2==0 else '#fff6e2')
d.rectangle([s(98),s(118),s(262),s(150)],outline='#9c1c48',width=s(6))
for i in range(6): x=s(98+i*27.3+13.6); d.pieslice([x-s(13.6),s(136),x+s(13.6),s(164)],0,180,fill='#d62e67' if i%2==0 else '#fff6e2',outline='#9c1c48',width=s(4))
d.rectangle([s(118),s(76),s(124),s(118)],fill='#8a6b43'); d.rectangle([s(236),s(76),s(242),s(118)],fill='#8a6b43'); d.rounded_rectangle([s(104),s(58),s(256),s(84)],radius=s(10),fill='#ffd75e',outline='#c9961c',width=s(5))
for x in (-22,22): d.ellipse([s(180+x-7),s(200-7),s(180+x+7),s(200+7)],fill='#27343b'); d.ellipse([s(180+x+1.5-2.3),s(197.5-2.3),s(180+x+1.5+2.3),s(197.5+2.3)],fill='#fff')
for x in (-37,37): d.ellipse([s(180+x-9),s(212-6),s(180+x+9),s(212+6)],fill='#ff8fa8')
d.arc([s(170),s(198),s(190),s(222)],20,160,fill='#27343b',width=s(5))
put(o,emoji('🍋',s(46)),s(150),s(240)); put(o,emoji('🥤',s(40)),s(212),s(238))
o=o.convert('RGB'); o.resize((360,360),Image.LANCZOS).save(S+'/party/tiles/lane.webp',quality=90,method=6)
# the public card: bigger, with Tiny in front (ants.py redraws it with the hat)
p=o.resize((720,720),Image.LANCZOS).convert('RGBA'); a=Image.open(os.path.join(S,'..','..','ant.png')).convert('RGBA'); ImageDraw.floodfill(a,(200,265),(255,255,255,255),thresh=200); n=int(400*.29*2); a=a.resize((n,n),Image.LANCZOS)
g=ImageDraw.Draw(a); k=n/400; g.ellipse([k*84,k*238,k*128,k*266],fill='#ff9db5'); g.ellipse([k*272,k*238,k*316,k*266],fill='#ff9db5'); g.arc([k*172,k*232,k*228,k*292],20,160,fill='#1d1d1f',width=max(2,round(k*15)))
sh=Image.new('RGBA',p.size); ImageDraw.Draw(sh).ellipse([124-70,696-8,124+70,696+8],fill=(0,0,0,56)); p.alpha_composite(sh); a=a.rotate(6,resample=Image.BICUBIC,expand=True); p.alpha_composite(a,(124-a.width//2,700-a.height))
p.convert('RGB').resize((480,480),Image.LANCZOS).save(H+'/tiles/lane.webp',quality=90,method=6)
