# Puts the games into the iPhone app: python3 ios/bundle.py (in _src). Builds them and copies what the public app needs to ios/Web, plus the fonts to ios/Fonts.
# Both folders are made here and not kept in Git. Run it before opening the project in Xcode, and again for every new version of the app
import os,re,shutil,subprocess,sys,glob
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(S); W='ios/Web'; D='dist'
if '--built' not in sys.argv: subprocess.run([sys.executable,'build.py']+[a for a in sys.argv[1:] if a=='--dev'],check=True)
shutil.rmtree(W,ignore_errors=True); os.makedirs(W+'/app')
def page(p):
    s=open(D+p,encoding='utf-8').read(); assert s.count('window.TINY=1;')==1,p; s=s.replace('window.TINY=1;','window.TINY=1;window.TINYAPP=1;'); os.makedirs(os.path.dirname(W+p),exist_ok=True); open(W+p,'w',encoding='utf-8').write(s)
for p in ('/index.html','/app/party/index.html','/app/tram/index.html'): page(p)
for d in ('ants','tiles','privacy','support'): shutil.copytree(D+'/app/'+d,W+'/app/'+d)
shutil.copy('public/ant.svg',W+'/app/ant.svg')
H='/hartfordcitygames'; shutil.copytree(D+H+'/snd',W+H+'/snd'); shutil.copytree(D+H+'/fonts',W+H+'/fonts'); shutil.copytree(D+H+'/party/img',W+H+'/party/img')
# pictures: everything but the family's
FAMILY=r'(av|back)-(mom|anthony|heidi|satia|ayman|lena|kim|gma|gpa|family|guest|egypt|throwback|petra)\.|^(icon|og|preview|tile)-?'
os.makedirs(W+H+'/img'); [shutil.copy(f,W+H+'/img/') for f in glob.glob(D+H+'/img/*') if not re.search(FAMILY,os.path.basename(f))]
# every address in the pages has to be there
miss=set()
for p in glob.glob(W+'/**/*.html',recursive=True):
    s=open(p,encoding='utf-8').read()
    for u in re.findall(r'["\'(](/(?:app|hartfordcitygames)/[\w/.-]+\.(?:webp|svg|png|jpg|woff2|mp3|m4a|ogg|json))',s):
        if not os.path.exists(W+u): miss.add(u)
    for x in re.findall(r'Hartford City|HC Games|For Mom',s): miss.add(p+': '+x)
OK={'/app/version.json'}|{u for u in miss if re.search(r'/app/icon-',u)} # only for the website
if miss-OK: sys.exit('bundle.py: missing '+str(sorted(miss-OK)))
if '--web' in sys.argv: sys.exit() # enough for tests/people.py: only the pages, no fonts for Xcode
# the app's own screens use the same letters
from fontTools.ttLib import TTFont
os.makedirs('ios/Fonts',exist_ok=True)
from fontTools.varLib import instancer
def font(a,b,name=None,weight=0):
    f=TTFont(D+H+'/fonts/%s.woff2'%a); f.flavor=None
    if weight:
        f=instancer.instantiateVariableFont(f,{x.axisTag:weight if x.axisTag=='wght' else x.defaultValue for x in f['fvar'].axes}); f['OS/2'].usWeightClass=weight
        for n in f['name'].names:
            if n.nameID in (1,4,6,16,17): n.string=name if n.nameID!=6 else name.replace(' ','-')
    f.save('ios/Fonts/%s.ttf'%b)
shutil.rmtree('ios/Fonts'); os.makedirs('ios/Fonts'); font('baloo-800','Baloo'); font('nunito','NunitoBold','Nunito Bold',700); font('nunito','NunitoExtraBold','Nunito ExtraBold',800)
for f in glob.glob(D+H+'/fonts/OFL*'): shutil.copy(f,'ios/Fonts/')
n=sum(os.path.getsize(f) for f in glob.glob(W+'/**/*.*',recursive=True)); print('ios/Web: %d files, %.1f MB'%(len(glob.glob(W+'/**/*.*',recursive=True)),n/1e6))
