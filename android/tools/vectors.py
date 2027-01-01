# Usage, from the top of the repo: python3 android/tools/vectors.py .
# Writes the app's vector drawables from the site's own ant.svg and logo.svg shapes.
import re, sys
repo = sys.argv[1]
out = repo + '/android/app/src/main/res/drawable/'
INK, WHITE, PINK = '#FF1D1D1F', '#FFFFFFFF', '#FFFF9DB5'
LEGS = 'M14,78Q72,68 115,35L150,82M386,78Q328,68 285,35L250,82M116,342L86,375L129,405M284,342L314,375L271,405'
FACE = 'M200,92C293,92 357,106 357,190C357,288 282,362 200,362C118,362 43,288 43,190C43,106 107,92 200,92Z'
def oval(cx, cy, rx, ry): return 'M%g,%g a%g,%g 0 1,0 %g,0 a%g,%g 0 1,0 %g,0' % (cx-rx, cy, rx, ry, 2*rx, rx, ry, -2*rx)
CHEEKS = oval(106,252,22,14) + ' ' + oval(294,252,22,14)
EYES = oval(129,205,28,28) + ' ' + oval(271,205,28,28)
SMILE = 'M172,262q28,30 56,0'
def ant_paths(color=True):
    p = ['<path android:pathData="%s" android:strokeColor="%s" android:strokeWidth="28" android:strokeLineCap="round" android:strokeLineJoin="round" />' % (LEGS, INK)]
    if color:
        p.append('<path android:pathData="%s" android:fillColor="%s" android:strokeColor="%s" android:strokeWidth="28" />' % (FACE, WHITE, INK))
        p.append('<path android:pathData="%s" android:fillColor="%s" />' % (CHEEKS, PINK))
    else:  # themed icon: outline only, the system colours it
        p.append('<path android:pathData="%s" android:strokeColor="%s" android:strokeWidth="28" />' % (FACE, INK))
    p.append('<path android:pathData="%s" android:fillColor="%s" />' % (EYES, INK))
    p.append('<path android:pathData="%s" android:strokeColor="%s" android:strokeWidth="15" android:strokeLineCap="round" />' % (SMILE, INK))
    return '\n        '.join(p)
HEAD = '<?xml version="1.0" encoding="utf-8"?>\n<!-- Made by a script from the site\'s ant.svg / logo.svg; same shapes. -->\n'
def vector(size_w, size_h, vw, vh, body):
    return HEAD + '<vector xmlns:android="http://schemas.android.com/apk/res/android"\n    android:width="%s" android:height="%s"\n    android:viewportWidth="%g" android:viewportHeight="%g">\n%s\n</vector>\n' % (size_w, size_h, vw, vh, body)
def group(width_units, color=True):
    # the ant (400 x 424) scaled to width_units wide, centred in a 108 x 108 icon
    s = width_units / 400.0
    tx = (108 - 400 * s) / 2; ty = (108 - 424 * s) / 2
    return '    <group android:scaleX="%.5f" android:scaleY="%.5f" android:translateX="%.3f" android:translateY="%.3f">\n        %s\n    </group>' % (s, s, tx, ty, ant_paths(color))
def write(name, text): open(out + name, 'w').write(text); print('wrote', name)
# adaptive icon layers: 108dp, ant kept well inside the 66dp safe circle
write('ic_launcher_foreground.xml', vector('108dp', '108dp', 108, 108, group(46)))
write('ic_launcher_monochrome.xml', vector('108dp', '108dp', 108, 108, group(46, False)))
# splash icon: drawn at 240dp inside the yellow circle
write('splash_icon.xml', vector('240dp', '240dp', 108, 108, group(46)))
# offline screen picture
write('ant_mark.xml', vector('96dp', '102dp', 400, 424, '    ' + ant_paths(True)))
# splash branding: the handwritten logo
logo = open(repo + '/hartfordcitygames/_src/public/logo.svg').read()
vb = [float(x) for x in re.search(r'viewBox="([^"]+)"', logo).group(1).split()]
d = ' '.join(re.findall(r' d="([^"]*)"', logo))
write('splash_logo.xml', vector('200dp', '62dp', vb[2], vb[3], '    <path android:pathData="%s" android:fillColor="%s" android:fillType="evenOdd" />' % (d, INK)))
