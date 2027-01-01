# Tiny, dressed for every game. Run by hand after a change: cd public; python3 ants.py. Makes ants/*.svg (waiting rooms, results) and tiles/*.webp (the game cards with Tiny in them).
# The ant is Satia's drawing: only add things to it, don't redraw it.
import cairosvg,io,os
from PIL import Image
K='#1d1d1f'; W='stroke="%s" stroke-width="16" stroke-linejoin="round" stroke-linecap="round"'%K
FEEL='<path d="M14 78Q72 68 115 35L150 82M386 78Q328 68 285 35L250 82" fill="none" stroke="%s" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>'%K
LEGS='<path d="M116 342L86 375L129 405M284 342L314 375L271 405" fill="none" stroke="%s" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>'%K
HEAD='<path d="M200 92C293 92 357 106 357 190C357 288 282 362 200 362C118 362 43 288 43 190C43 106 107 92 200 92Z" fill="#fff" stroke="%s" stroke-width="28"/><ellipse cx="106" cy="252" rx="22" ry="14" fill="#ff9db5"/><ellipse cx="294" cy="252" rx="22" ry="14" fill="#ff9db5"/>'%K
EYES='<circle cx="129" cy="205" r="28" fill="%s"/><circle cx="271" cy="205" r="28" fill="%s"/>'%(K,K)
SMILE='<path d="M172 262q28 30 56 0" fill="none" stroke="%s" stroke-width="15" stroke-linecap="round"/>'%K
GRIN='<path d="M160 254q40 62 80 0z" fill="#d62e67" stroke="%s" stroke-width="13" stroke-linejoin="round"/>'%K
HAPPY='<path d="M100 212q29 -36 58 0M242 212q29 -36 58 0" fill="none" stroke="%s" stroke-width="16" stroke-linecap="round"/>'%K
def ant(over='',behind='',eyes=EYES,mouth=SMILE): return behind+FEEL+LEGS+HEAD+eyes+mouth+over
A={
 'tiny':ant(),
 # arms up
 'cheer':ant(eyes=HAPPY,mouth=GRIN,behind='<path d="M60 250L8 205L22 150M340 250L392 205L378 150" fill="none" stroke="%s" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>'%K),
 'wave':ant(behind='<path d="M340 262L398 232L388 168" fill="none" stroke="%s" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>'%K),
 # a golf cap
 'golf':ant(f'<path d="M92 112C92 34 150 14 200 14S308 34 308 112Q200 78 92 112Z" fill="#d62e67" {W}/><path d="M200 16V92" stroke="#fff" stroke-width="9" opacity=".55"/><circle cx="200" cy="12" r="13" fill="#fff" {W}/><path d="M92 112Q200 72 308 112Q372 116 394 142Q300 128 200 126T86 134Z" fill="#a3204c" {W}/>'),
 # a dealer's visor
 'shanghai':ant(f'<path d="M58 130Q200 62 342 130L336 92Q200 28 64 92Z" fill="#ffc93c" {W}/><path d="M66 128Q200 74 334 128Q318 176 200 168T66 128Z" fill="#2fae73" fill-opacity=".86" {W}/>'),
 # the conductor
 'tram':ant(f'<path d="M70 100Q48 30 120 14Q200 -8 280 14Q352 30 330 100Q200 62 70 100Z" fill="#24406f" {W}/><path d="M72 96Q200 56 328 96L324 132Q200 92 76 132Z" fill="#c8102e" {W}/><path d="M88 130Q200 96 312 130Q300 160 200 152T88 130Z" fill="{K}" {W}/><circle cx="200" cy="52" r="20" fill="#ffc93c" {W}/>'),
 # glasses and a pencil
 'xw':ant(f'<g fill="none" stroke="#1c63c7" stroke-width="15"><circle cx="129" cy="205" r="52"/><circle cx="271" cy="205" r="52"/><path d="M181 200Q200 186 219 200"/></g><g transform="rotate(24 330 90)"><path d="M308 -14h44v150l-22 36l-22 -36z" fill="#ffc93c" {W}/><path d="M308 -14h44v26h-44z" fill="#ff9db5" {W}/><path d="M318 152h24l-12 20z" fill="{K}"/></g>'),
 # the baker
 'stack':ant(f'<path d="M104 104L96 44Q40 26 66 -20Q92 -54 132 -36Q160 -78 212 -66Q262 -76 278 -36Q330 -46 342 -4Q346 36 304 46L296 104Q200 72 104 104Z" fill="#fff" {W}/><path d="M160 60L156 16M240 60L244 16" stroke="#d9ceb6" stroke-width="10" stroke-linecap="round"/><path d="M104 104Q200 70 296 104L298 76Q200 42 102 76Z" fill="#f3e7c9" {W}/>'),
 # the emperor on the clock
 'says':ant(f'<path d="M84 112L66 4L132 50L200 -22L268 50L334 4L316 112Q200 74 84 112Z" fill="#ffc93c" {W}/><circle cx="66" cy="2" r="13" fill="#d62e67" {W}/><circle cx="200" cy="-24" r="13" fill="#1c63c7" {W}/><circle cx="334" cy="2" r="13" fill="#d62e67" {W}/>'),
 # the magnifying glass, with a big eye in it
 'spot':ant(f'<path d="M322 262L384 340" stroke="{K}" stroke-width="42" stroke-linecap="round"/><path d="M326 268L382 338" stroke="#d62e67" stroke-width="20" stroke-linecap="round"/><circle cx="271" cy="205" r="76" fill="#dff1fb" stroke="{K}" stroke-width="18"/><circle cx="271" cy="205" r="46" fill="{K}"/><circle cx="255" cy="188" r="13" fill="#fff"/>'),
 # six legs, six sneakers, for Crawly Sixes
 'crawl':ant(f'<path d="M52 140Q200 88 348 140L344 106Q200 54 56 106Z" fill="#7a4bb5" {W}/>'+''.join(f'<g transform="translate({x} {y}) rotate({r}) scale({f} 1)"><path d="M-22 -20H14Q18 -4 44 0Q52 4 50 18H-24Z" fill="{c}" {W}/><path d="M-24 18H50" stroke="#fff" stroke-width="9"/><path d="M10 -6l10 -8M22 0l8 -9" stroke="#fff" stroke-width="7" stroke-linecap="round"/></g>' for x,y,r,f,c in ((128,402,0,-1,'#d62e67'),(272,402,0,1,'#d62e67'),(22,356,8,-1,'#ffc93c'),(378,356,-8,1,'#ffc93c'),(-8,262,14,-1,'#1d63c4'),(408,262,-14,1,'#1d63c4'))),
  behind=f'<path d="M76 300L30 296L26 340M324 300L370 296L374 340M50 210L2 190L-4 246M350 210L398 190L404 246" fill="none" stroke="{K}" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>',mouth=GRIN),
 # a card tucked in a headband
 'nertz':ant(f'<path d="M50 146Q200 92 350 146L345 108Q200 56 55 108Z" fill="#ffc93c" {W}/><path d="M348 122l40 -22M348 134l42 14" fill="none" stroke="#ffc93c" stroke-width="20" stroke-linecap="round"/>',
  ''.join(f'<g transform="rotate({r} 200 210)"><rect x="152" y="-72" width="96" height="136" rx="14" fill="#fff" {W}/><path d="{d}" fill="{c}" transform="translate(170 -46) scale(2.5)"/></g>' for r,c,d in ((-24,'#27343b','M12 2C9 7 3 10 3 15a4.6 4.6 0 0 0 8 3c0 2-1 3.5-2.5 4.5h7C14 21.5 13 20 13 18a4.6 4.6 0 0 0 8-3c0-5-6-8-9-13Z'),(24,'#d42d3c','M12 1.5 20.5 12 12 22.5 3.5 12Z'),(0,'#d42d3c','M12 21.5C5 16 2 12.5 2 8.5A5.3 5.3 0 0 1 12 6a5.3 5.3 0 0 1 10 2.5c0 4-3 7.5-10 13Z'))),mouth=GRIN),
 # a Go board for a hat, with two stones on it
 'go':ant(f'<g transform="rotate(-5 200 60)"><path d="M88 120Q200 84 312 120L304 62H96Z" fill="#c98b3e" {W}/><path d="M84 -18H316L384 62H16Z" fill="#efc274" {W}/><path d="M16 62H384V88H16Z" fill="#d99c48" {W}/><path d="M142 -14L112 58M200 -14V58M258 -14L288 58M66 8H334M44 34H356" stroke="#8a5f26" stroke-width="7"/><ellipse cx="132" cy="8" rx="32" ry="19" fill="#2a2e32" {W}/><ellipse cx="120" cy="1" rx="10" ry="5" fill="#7d858c"/><ellipse cx="262" cy="30" rx="34" ry="20" fill="#fff" {W}/></g>'),
 'sol':ant(f'<g transform="rotate(16 272 70)"><rect x="228" y="-34" width="88" height="124" rx="13" fill="#fff" {W}/><path d="M12 21.5C5 16 2 12.5 2 8.5A5.3 5.3 0 0 1 12 6a5.3 5.3 0 0 1 10 2.5c0 4-3 7.5-10 13Z" fill="#d42d3c" transform="translate(242 -14) scale(2.5)"/></g><path d="M52 140Q200 88 348 140L344 106Q200 54 56 106Z" fill="#1d63c4" {W}/>'),
 # the spy
 'cafe':ant(f'<path d="M112 92L124 6Q160 -22 200 0Q240 -22 276 6L288 92Z" fill="#33363c" {W}/><path d="M114 74Q200 50 286 74L290 104Q200 76 110 104Z" fill="#d62e67"/><path d="M34 122Q200 48 366 122Q300 140 200 118T34 122Z" fill="#33363c" {W}/><path d="M74 178H182Q184 236 132 238Q82 238 74 178ZM218 178H326Q318 238 268 238Q216 236 218 178Z" fill="{K}"/><path d="M180 188Q200 178 220 188" stroke="{K}" stroke-width="13" fill="none"/><path d="M94 190L122 190M238 190L266 190" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".8"/>',eyes=''),
 # a painter's beret for Doodle Post (draw-doodle.py has the same)
 'doodle':ant(f'<path d="M70 124Q64 30 196 22Q330 24 326 118Q312 96 200 90T70 124Z" fill="#d62e67" {W}/><path d="M204 24q2 -26 22 -32" fill="none" stroke="%s" stroke-width="14" stroke-linecap="round"/><path d="M112 86Q150 50 212 46" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".45"/>'%K),
 # rain hat for the harbor
 'harbor':ant(f'<path d="M96 104Q92 -8 200 -8T304 104Z" fill="#ffc93c" {W}/><path d="M200 -4V84M146 6Q128 40 130 92M254 6Q272 40 270 92" stroke="#d99a16" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M30 146Q70 84 200 84T370 146Q300 118 200 118T30 146Z" fill="#ffc93c" {W}/>'),
 # goggles and a snorkel for Splash Brigade
 'splash':ant(f'<path d="M46 196L84 200M316 200L354 196" stroke="{K}" stroke-width="40"/><path d="M46 196L84 200M316 200L354 196" stroke="#d62e67" stroke-width="18"/><g fill="#a8dcf5" fill-opacity=".5"><rect x="68" y="146" width="122" height="112" rx="50" stroke="{K}" stroke-width="34"/><rect x="210" y="146" width="122" height="112" rx="50" stroke="{K}" stroke-width="34"/></g><g fill="none" stroke="#d62e67" stroke-width="14"><rect x="68" y="146" width="122" height="112" rx="50"/><rect x="210" y="146" width="122" height="112" rx="50"/><path d="M188 196q12 -9 24 0"/></g><circle cx="131" cy="206" r="27" fill="{K}"/><circle cx="269" cy="206" r="27" fill="{K}"/><circle cx="121" cy="196" r="9" fill="#fff"/><circle cx="259" cy="196" r="9" fill="#fff"/><path d="M244 304Q420 330 420 200V-10" fill="none" stroke="{K}" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/><path d="M244 304Q420 330 420 200V-10" fill="none" stroke="#ffc93c" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/><path d="M420 40V-10" stroke="#d62e67" stroke-width="22" stroke-linecap="round"/>',mouth='<circle cx="236" cy="302" r="17" fill="%s"/>'%K),
 # a sun hat with a lemon for Lemonade Lane
 'lane':ant(f'<path d="M104 112Q100 16 200 16T296 112Z" fill="#ffe08a" {W}/><path d="M108 92Q200 70 292 92" stroke="#d62e67" stroke-width="18" fill="none"/><path d="M24 146Q60 92 200 92T376 146Q300 120 200 120T24 146Z" fill="#f2cf73" {W}/><circle cx="262" cy="58" r="30" fill="#ffe14d" {W}/><path d="M262 34V82M238 58H286M245 41L279 75M279 41L245 75" stroke="#e8b923" stroke-width="5"/>'),
 # a sailor's cap, and the moth has sat down on it
 'moth':ant(f'<path d="M92 108Q70 20 200 18T308 108Q200 74 92 108Z" fill="#fff" {W}/><path d="M80 134Q74 96 92 92Q200 52 308 92Q326 96 320 134Q200 92 80 134Z" fill="#1d63c4" {W}/><g transform="translate(282 22) rotate(24) scale(5.4)" stroke="{K}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M1 1Q13 3 11 11Q5 13 1 4ZM-1 1Q-13 3 -11 11Q-5 13 -1 4Z" fill="#ff9db5"/><path d="M1 -3Q9 -14 17 -10Q18 1 1 3ZM-1 -3Q-9 -14 -17 -10Q-18 1 -1 3Z" fill="#ffe9a0"/><g stroke="none" fill="#d62e67"><circle cx="11" cy="-6" r="2.6"/><circle cx="-11" cy="-6" r="2.6"/></g><path d="M1.500 -11Q3 -15 6.500 -15.500M-1.500 -11Q-3 -15 -6.500 -15.500" fill="none"/><ellipse rx="3.1" ry="7" fill="#8a5a33"/><circle cy="-7.500" r="3.900" fill="#8a5a33"/><g stroke="none"><circle cx="-1.600" cy="-8.300" r="1.500" fill="#fff"/><circle cx="1.600" cy="-8.300" r="1.500" fill="#fff"/></g></g>',mouth=GRIN),
 # the drum major of Cake Parade
 'heist':ant(f'<path d="M62 176Q200 132 338 176L334 250Q286 262 250 226Q200 206 150 226Q114 262 66 250Z" fill="#27343b" {W}/><ellipse cx="138" cy="210" rx="24" ry="22" fill="#fff"/><ellipse cx="262" cy="210" rx="24" ry="22" fill="#fff"/><circle cx="144" cy="212" r="13" fill="{K}"/><circle cx="268" cy="212" r="13" fill="{K}"/><path d="M84 142Q86 20 200 18T316 142Q200 100 84 142Z" fill="#d62e67" {W}/><path d="M92 104Q200 60 308 104M112 66Q200 30 288 66" stroke="#fff" stroke-width="16" fill="none"/><path d="M80 146Q200 98 320 146" stroke="#fff" stroke-width="24" fill="none" stroke-linecap="round"/>'),
 'cake':ant(f'<path d="M200 -24C150 -30 152 -76 200 -84C248 -76 250 -30 200 -24Z" fill="#fff" {W}/><path d="M200 -34V-62M182 -42Q176 -54 182 -64M218 -42Q224 -54 218 -64" stroke="#ffc93c" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M112 106L98 -4Q200 -36 302 -4L288 106Q200 74 112 106Z" fill="#d62e67" {W}/><path d="M104 30Q200 92 296 30M108 60Q200 122 292 60" stroke="#ffc93c" stroke-width="10" fill="none"/><circle cx="200" cy="28" r="22" fill="#ffc93c" {W}/><path d="M92 108Q200 66 308 108Q322 128 318 146Q200 98 82 146Q78 128 92 108Z" fill="{K}" {W}/><path d="M112 128Q200 96 288 128" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".55"/>'),
 # a nightcap and a thread around the neck, for Hatch Night
 'hatch':ant(f'<path d="M88 116Q84 10 214 6Q318 0 356 92Q370 120 356 134Q322 84 296 104L312 120Q200 78 88 116Z" fill="#5b3fa8" {W}/><path d="M150 40l7 14 15 2-11 11 3 15-14-7-14 7 3-15-11-11 15-2zM238 34l7 14 15 2-11 11 3 15-14-7-14 7 3-15-11-11 15-2z" fill="#ffc93c"/><path d="M80 142Q74 106 92 100Q200 62 308 100Q326 106 320 142Q200 100 80 142Z" fill="#fff" {W}/><circle cx="358" cy="146" r="23" fill="#fff" {W}/>'),
 # the professor of Crumb of Truth, with a biscuit
 'crumb':ant(f'<path d="M96 128L104 66Q200 28 296 66L304 128Q200 78 96 128Z" fill="#4b3a86" {W}/><path d="M200 -66L392 18L200 92L8 18Z" fill="#5f4aa8" {W}/><path d="M200 14Q300 22 336 48V112" fill="none" stroke="#ffc93c" stroke-width="12" stroke-linecap="round"/><path d="M336 104l-16 52h32z" fill="#ffc93c" {W}/><circle cx="200" cy="14" r="12" fill="#ffc93c"/><path d="M306 268a62 62 0 1 0 62 62a26 26 0 0 1 -30 -28a28 28 0 0 1 -32 -34Z" fill="#efc27c" {W}/><g fill="#5a3520"><circle cx="276" cy="318" r="9"/><circle cx="312" cy="346" r="9"/><circle cx="284" cy="358" r="7"/><circle cx="334" cy="330" r="6"/></g>'),
 # a basket lid on the head and the key to it, for Lidlocked
 'lid':ant(f'<g transform="rotate(-7 200 60)"><path d="M48 104Q200 40 352 104L340 44Q200 -22 60 44Z" fill="#e0a860" {W}/><path d="M76 78Q200 24 324 78M82 50Q200 0 318 50" fill="none" stroke="#b87a36" stroke-width="11" stroke-dasharray="30 17" stroke-linecap="round"/><path d="M168 2Q200 -44 232 2" fill="none" stroke="{K}" stroke-width="26"/><path d="M168 2Q200 -44 232 2" fill="none" stroke="#c98b4a" stroke-width="11"/></g><g transform="translate(352 206) rotate(14)"><path d="M-9 24H9V104H-9ZM9 70H30V86H9Z" fill="#ffc93c" {W}/><circle r="30" fill="#ffc93c" {W}/><circle r="9" fill="#fff" {W}/></g>'),
 # the pilot
 'flap':ant(f'<path d="M58 168Q48 66 200 62Q352 66 342 168Q300 118 200 116T58 168Z" fill="#8a5a33" {W}/><path d="M50 118Q200 70 350 118" fill="none" stroke="#5b3a20" stroke-width="22"/><circle cx="140" cy="104" r="44" fill="#a8dcf5" {W}/><circle cx="260" cy="104" r="44" fill="#a8dcf5" {W}/><path d="M118 98q8 -20 26 -20M238 98q8 -20 26 -20" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/>',
   behind=f'<path d="M66 268Q-40 196 -66 246Q-58 290 -14 292Q-6 326 46 312ZM334 268Q440 196 466 246Q458 290 414 292Q406 326 354 312Z" fill="#fff" {W}/>'),
}
svg=lambda b,box='-70 -90 540 540':f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}">{b}</svg>'
os.makedirs('ants',exist_ok=True); os.makedirs('tiles',exist_ok=True)
for k,b in A.items(): open('ants/%s.svg'%k,'w').write(svg(b))
# the sign-off on the homepage: two of them, far apart, with a heart on the line between them
w=ant(behind='<path d="M340 262L398 232L388 168" fill="none" stroke="%s" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>'%K)
open('pair.svg','w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 84"><path d="M78 40Q180 -8 282 40" fill="none" stroke="#1d1d1f" stroke-width="3.500" stroke-linecap="round" stroke-dasharray="1 10"/><path d="M180 33c-15 -9 -14 -24 -5 -24q4 0 5 5q1 -5 5 -5c9 0 10 15 -5 24z" fill="#d62e67" stroke="#fbf1dd" stroke-width="7" paint-order="stroke"/><g transform="translate(6 14) scale(.16)">'+w+'</g><g transform="translate(354 14) scale(-.16 .16)">'+w+'</g></svg>')
# where Tiny stands in each card (360 x 360): center, feet, size, tilt
P={'golf':(68,352,.27,-6),'shanghai':(104,138,.27,-7),'tram':(62,350,.25,-5),'xw':(180,213,.155,0),'stack':(64,350,.27,-6),'says':(296,352,.26,7),'spot':(294,122,.25,8),'cafe':(298,350,.27,7),'flap':(285,212,.27,-8),'harbor':(62,350,.29,-6),'splash':(64,350,.27,-6),'lane':(62,350,.29,-6),'doodle':(66,350,.27,-6),'sol':(298,352,.26,7),'nertz':(66,350,.28,-6),'crawl':(72,350,.27,-6),'go':(64,350,.27,-6),'moth':(76,302,.215,-5),'cake':(62,350,.27,-6),'heist':(62,350,.28,-6),'hatch':(66,350,.26,-6),'crumb':(62,350,.27,-6),'lid':(60,350,.28,-6)}
T={'golf':'../../img/tile-golf.webp','shanghai':'../../img/tile-shanghai.webp','tram':'../tram/tile.webp','xw':'tile-xw.webp'}
for k,(x,y,s,r) in P.items():
    im=Image.open(T.get(k,'../party/tiles/%s.webp'%k)).convert('RGB'); n=2; im=im.resize((720,720),Image.LANCZOS)
    o=cairosvg.svg2png(svg(f'<ellipse cx="{x}" cy="{y-2}" rx="{120*s}" ry="{14*s if k not in ("flap","xw") else 0}" fill="#000" opacity=".22"/><g transform="translate({x} {y}) rotate({r}) scale({s}) translate(-200 -412)">{A[k]}</g>','0 0 360 360').encode(),output_width=720)
    o=Image.open(io.BytesIO(o)).convert('RGBA'); im.paste(o,(0,0),o); im.resize((480,480),Image.LANCZOS).save('tiles/%s.webp'%k,quality=90,method=6)
# link preview, 1200 x 630
from PIL import ImageDraw,ImageFont; from fontTools.ttLib import TTFont
F=TTFont('../../fonts/baloo-800.woff2'); F.flavor=None; F.save('/tmp/baloo.ttf'); png=lambda x,w:Image.open(io.BytesIO(cairosvg.svg2png(x.encode(),output_width=w))).convert('RGBA')
o=Image.new('RGB',(1200,630),'#fbf1dd'); a=png(open('ant.svg').read(),230); o.paste(a,(205,52),a); l=png(open('logo.svg').read().replace('currentColor','#1d1d1f'),500); o.paste(l,(70,312),l)
d=ImageDraw.Draw(o); f=ImageFont.truetype('/tmp/baloo.ttf',38)
for i,x in enumerate(('Making giant distances','a little tinier.')): d.text((320,500+i*44),x,font=f,fill='#27343b',anchor='mm')
m=Image.new('L',(664,664),0); ImageDraw.Draw(m).rounded_rectangle([0,0,663,663],120,fill=255); m=m.resize((178,178),Image.LANCZOS)
for i,t in enumerate(('golf','shanghai','tram','xw','stack','says','spot','cafe','flap')): o.paste(Image.open('tiles/%s.webp'%t).resize((178,178),Image.LANCZOS),(612+i%3*192,34+i//3*192),m)
o.save('preview.jpg',quality=88)
