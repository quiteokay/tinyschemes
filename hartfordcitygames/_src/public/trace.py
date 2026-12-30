import potrace,numpy as np,json
from PIL import Image
R='/home/claude/tinyschemes/'
def tr(f,S=6):
    a=Image.open(R+f).convert('RGBA');bg=Image.new('RGBA',a.size,'white');bg.alpha_composite(a);m=bg.convert('L').resize((a.width*S,a.height*S),Image.LANCZOS)
    pl=potrace.Bitmap(np.array(m)>=128).trace(turdsize=30,alphamax=1.15,opttolerance=.6);d=[]
    for c in pl:
        p=lambda q:f'{q.x/S:.1f} {q.y/S:.1f}'
        s=f'M{p(c.start_point)}'
        for g in c.segments: s+=f'L{p(g.c)}L{p(g.end_point)}' if g.is_corner else f'C{p(g.c1)} {p(g.c2)} {p(g.end_point)}'
        d.append(s+'Z')
    return a.size,d
s,l=tr('tiny-schemes-logo.png');open('logo.txt','w').write(''.join(l));print(s,len(l),sum(map(len,l)))
s,a=tr('ant.png');open('ant.json','w').write(json.dumps(a));print(s,len(a),sum(map(len,a)),[x[:20] for x in a])
