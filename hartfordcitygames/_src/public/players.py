# The Tinys people can be on tinyschemes.com. Run by hand after a change: cd public; python3 players.py. Makes ../../img/av-tiny*.webp. The names are TINYS in src/app.js.
# The ant and the first four outfits come from ants.py.
import cairosvg,io
from PIL import Image
src=open('ants.py',encoding='utf-8').read(); exec(src[:src.index('\nsvg=lambda')])
B={
 'tinychef':('#f7a35c',A['stack']), 'tinyroyal':('#7c5cc4',A['says']), 'tinyspy':('#e9c9a0',A['cafe']), 'tinypilot':('#f2756b',A['flap']),
 # bandana and eye patch
 'tinypirate':('#3f8fc9',ant(f'<path d="M52 150Q46 60 200 58T348 150Q200 92 52 150Z" fill="#c8102e" {W}/><g fill="#fff"><circle cx="128" cy="98" r="10"/><circle cx="200" cy="84" r="10"/><circle cx="272" cy="98" r="10"/></g><path d="M340 132L400 108L392 150ZM342 142L396 176L364 196Z" fill="#c8102e" {W}/><path d="M60 150L236 192M306 180L346 160" stroke="{K}" stroke-width="13" stroke-linecap="round"/><path d="M226 180Q272 158 318 180Q316 246 272 248Q228 246 226 180Z" fill="{K}"/>')),
 # a glass helmet
 'tinyastro':('#26325c',ant(f'<path d="M96 116Q140 82 190 80" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" opacity=".95"/><path d="M66 158Q70 142 78 134" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" opacity=".95"/><circle cx="200" cy="212" r="196" fill="none" stroke="#e8edf4" stroke-width="22"/><circle cx="200" cy="212" r="208" fill="none" stroke="{K}" stroke-width="9"/><path d="M92 372Q200 440 308 372L324 418Q200 484 76 418Z" fill="#e8edf4" {W}/><circle cx="160" cy="424" r="11" fill="#d62e67"/><circle cx="200" cy="430" r="11" fill="#ffc93c"/><circle cx="240" cy="424" r="11" fill="#2fae73"/>',
   behind='<g fill="#fff"><circle cx="-24" cy="20" r="8"/><circle cx="420" cy="40" r="10"/><circle cx="426" cy="330" r="7"/><circle cx="-20" cy="350" r="9"/><circle cx="60" cy="-26" r="6"/><circle cx="330" cy="-30" r="7"/></g><circle cx="200" cy="212" r="196" fill="#9fc6e8" opacity=".55"/>')),
 # hat and neckerchief
 'tinycowboy':('#7fc36d',ant(f'<path d="M108 100Q104 -26 152 -30Q178 -32 200 -10Q222 -32 248 -30Q296 -26 292 100Z" fill="#a9713d" {W}/><path d="M108 74Q200 44 292 74L292 102Q200 72 108 102Z" fill="#5b3a20"/><path d="M-6 74Q20 122 100 104Q200 78 300 104Q380 122 406 74Q396 158 300 144Q200 122 100 144Q4 158 -6 74Z" fill="#a9713d" {W}/><path d="M96 318Q200 372 304 318Q280 364 226 372L200 414L174 372Q120 364 96 318Z" fill="#d62e67" {W}/><circle cx="168" cy="358" r="7" fill="#fff"/><circle cx="200" cy="378" r="7" fill="#fff"/><circle cx="232" cy="358" r="7" fill="#fff"/>')),
 # a wreath of flowers
 'tinyflower':('#ffb3c7',ant('<path d="M66 128Q200 52 334 128" fill="none" stroke="#3f8f4f" stroke-width="20" stroke-linecap="round"/>'+''.join(f'<g transform="translate({x} {y}) rotate({r})"><g fill="{c}" stroke="{K}" stroke-width="9">'+''.join(f'<circle cx="0" cy="-19" r="15" transform="rotate({a})"/>' for a in range(0,360,72))+f'</g><circle r="13" fill="{m}" stroke="{K}" stroke-width="7"/></g>' for x,y,r,c,m in ((78,122,10,'#ffc93c','#fff'),(138,86,40,'#fff','#ffc93c'),(200,74,0,'#d62e67','#ffc93c'),(262,86,20,'#fff','#ffc93c'),(322,122,50,'#ffc93c','#fff'))))),
}
ims=[]
for k,(bg,b) in B.items():
    s,dy=(.62,24) if k=='tinyastro' else (.66,44) if k in ('tinychef','tinycowboy','tinyroyal','tinyspy') else (.68,30)
    x=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="{bg}"/><g transform="translate({200-200*s} {200-215*s+dy*.5+(8 if s==.66 else 0)}) scale({s})">{b}</g></svg>'
    im=Image.open(io.BytesIO(cairosvg.svg2png(x.encode(),output_width=512))).convert('RGB').resize((256,256),Image.LANCZOS); im.save(f'../../img/av-{k}.webp',quality=90,method=6); ims.append(im)
if __name__=='__main__':
    from PIL import ImageDraw
    m=Image.new('L',(256,256),0); ImageDraw.Draw(m).ellipse((0,0,255,255),fill=255); o=Image.new('RGB',(8*200,290),'#fff8e9')
    for i,im in enumerate(ims): o.paste(im.resize((190,190)),(i*200+5,5),m.resize((190,190))); o.paste(im.resize((64,64),Image.LANCZOS),(i*200+68,210),m.resize((64,64)))
    o.save('/tmp/players.png')
