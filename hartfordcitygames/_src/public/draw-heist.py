# The Picnic Heist card: party/tiles/heist.webp, from the game's own drawings (party/heist.js). Run by hand from this folder: python3 draw-heist.py (needs node and cairosvg). ants.py makes the public card with Tiny as the burglar.
import subprocess,io,cairosvg
from PIL import Image
js=open('../party/heist.js',encoding='utf-8').read(); js='var CUBE="";'+js[js.index("  var O = 'stroke"):js.index("  var ICON =")]
js+='''
var p=(x,y,v,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><ellipse cy="7" rx="50" ry="43" fill="#27343b" opacity=".16"/><ellipse rx="50" ry="44" fill="#fff" stroke="#c5d3dd" stroke-width="3"/><ellipse rx="38" ry="32" fill="#eef4f8"/><g transform="translate(0 -3) scale(1.12)">${food(v)}</g></g>`, line='';
[[150,338,-12],[186,330,-10],[222,322,-14],[256,309,-24]].forEach(a=>line+=`<g transform="translate(${a[0]} ${a[1]}) rotate(${a[2]})">${ant('#d62e67',1.25)}</g>`);
console.log(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360"><defs><pattern id="g" width="52" height="52" patternUnits="userSpaceOnUse"><rect width="52" height="52" fill="#f4faff"/><path d="M0 0H26V52H0ZM0 0H52V26H0Z" fill="#6aaee8" opacity=".42"/></pattern></defs><rect width="360" height="360" fill="#8ccb6e"/><path d="M-10 158H370V370H-10Z" fill="url(#g)" stroke="#fff" stroke-width="6"/><g transform="translate(-10 28) scale(1.06)">${bear(0)}</g>${p(118,226,8,.98)}${p(268,238,2,1)}${line}</svg>`)'''
s=subprocess.run(['node','-e',js],capture_output=True,text=True,check=True).stdout
Image.open(io.BytesIO(cairosvg.svg2png(s.encode(),output_width=720))).convert('RGB').resize((360,360),Image.LANCZOS).save('../party/tiles/heist.webp',quality=90,method=6)
