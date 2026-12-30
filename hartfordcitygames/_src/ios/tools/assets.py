# Pictures, texts and settings of the Xcode project. Run by hand after a change: python3 ios/tools/assets.py (in _src)
import json,os,plistlib,re,glob
S=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); os.chdir(S+'/public')
exec(open('draw.py',encoding='utf-8').read().split("S='/home/claude")[0]); os.chdir(S)
O='ios/TinySchemes/Assets.xcassets/'; I={'info':{'author':'xcode','version':1}}
def w(p,o): os.makedirs(os.path.dirname(O+p),exist_ok=True); json.dump(o,open(O+p,'w'),indent=2)
w('Contents.json',I); w('AppIcon.appiconset/Contents.json',{'images':[{'filename':'icon.png','idiom':'universal','platform':'ios','size':'1024x1024'}],**I})
png(icon(.9),'/tmp/i.png',1024); Image.open('/tmp/i.png').convert('RGB').save(O+'AppIcon.appiconset/icon.png')
def art(name,s,width):
    w(name+'.imageset/Contents.json',{'images':[{'filename':f'{name.lower()}@{n}x.png','idiom':'universal','scale':f'{n}x'} for n in (1,2,3)],**I})
    for n in (1,2,3): png(s,O+f'{name}.imageset/{name.lower()}@{n}x.png',width*n)
R=lambda f:open('public/'+f,encoding='utf-8').read().replace('currentColor','#1d1d1f')
art('LaunchIcon',svg(400,440,ant()),150); art('Ant',R('ant.svg'),96); art('Logo',R('logo.svg'),250); art('Pair',R('pair.svg'),270)
col=lambda h:{'colors':[{'idiom':'universal','color':{'color-space':'srgb','components':{'red':'0x'+h[:2],'green':'0x'+h[2:4],'blue':'0x'+h[4:],'alpha':'1.000'}}}],**I}
w('LaunchBackground.colorset/Contents.json',col('FBF1DD')); w('AccentColor.colorset/Contents.json',col('D62E67'))
# texts of the app's own screens. What the games already say is taken from there, so both use the same words
L={'de':'de','es':'es','zh':'zh-Hans','ar':'ar'}; J={l:json.load(open(f'src/lang/{l}.json',encoding='utf-8')) for l in L}; P={t['new']:t for t in json.load(open('public/texts.json',encoding='utf-8'))}
OWN={
'No internet. You can still play Golf and Shanghai against the computer.':('Kein Internet. Golf und Shanghai kannst du trotzdem gegen den Computer spielen.','Sin internet. Aun así puedes jugar a Golf y Shanghai contra la computadora.','没有网络。你仍然可以和电脑玩高尔夫和上海。','ما في إنترنت. فيك تضل تلعب غولف وشنغهاي مع الكمبيوتر.'),
'Needs internet':('Braucht Internet','Necesita internet','需要网络','بدها إنترنت'),
'Put away':('Wegräumen','Quitar','收起','شيلها'),
'See all':('Alle ansehen','Ver todo','查看全部','شوف الكل'),
'Tell me when it’s my turn':('Sag mir, wenn ich dran bin','Avísame cuando sea mi turno','轮到我时通知我','خبرني لما يجي دوري'),
'Sounds':('Töne','Sonidos','声音','الأصوات'),
'Vibration':('Vibration','Vibración','振动','الاهتزاز'),
'Table, cards and language':('Tisch, Karten und Sprache','Mesa, cartas e idioma','牌桌、纸牌和语言','الطاولة والورق واللغة'),
'Help':('Hilfe','Ayuda','帮助','مساعدة'),
'Privacy: what we store':('Datenschutz: Was wir speichern','Privacidad: qué guardamos','隐私：我们保存哪些信息','الخصوصية: شو منحفظ'),
'Cancel':('Abbrechen','Cancelar','取消','إلغاء'),'OK':('OK','OK','好','تمام'),
}
used=set(); text=''.join(open(f,encoding='utf-8').read() for f in glob.glob('ios/TinySchemes/*.swift'))
for m in re.finditer(r'(?:Text|Label|Button|Toggle|row|label|navigationTitle|String\(localized:)\s*\(?\s*"((?:[^"\\]|\\.)*)"',text): used.add(m[1])
used={u for u in used if u not in ('Game Center','TinySchemes') and '\\(' not in u}; cat={}
for k in sorted(used):
    v=OWN.get(k); t={l:(v[i] if v else J[l].get(k) or (P[k].get(l) if k in P else None)) for i,l in enumerate(L)}; assert all(t.values()),('no translation',k,t)
    cat[k]={L[l]:x for l,x in t.items()}
def save(f,d): json.dump({'sourceLanguage':'en','version':'1.0','strings':{k:{'extractionState':'manual','localizations':{l:{'stringUnit':{'state':'translated','value':v}} for l,v in {'en':k,**x}.items()}} if f[0]=='L' else {'extractionState':'manual','localizations':{l:{'stringUnit':{'state':'translated','value':v}} for l,v in x.items()}} for k,x in d.items()}},open('ios/TinySchemes/'+f,'w',encoding='utf-8'),ensure_ascii=False,indent=2)
save('Localizable.xcstrings',cat); CAM=('Take a photo for the back of your cards. It stays on this device.','Mach ein Foto für die Rückseite deiner Karten. Es bleibt auf diesem Gerät.','Haz una foto para el reverso de tus cartas. Se queda en este dispositivo.','拍一张照片作为你的牌背，照片只保存在这台设备上。','صوّر صورة لظهر أوراقك. بتضل على هالجهاز.')
save('InfoPlist.xcstrings',{'CFBundleDisplayName':{l:'TinySchemes' for l in ('en','de','es','zh-Hans','ar')},'NSCameraUsageDescription':dict(zip(('en','de','es','zh-Hans','ar'),CAM))})
D=lambda f,o: plistlib.dump(o,open('ios/'+f,'wb'))
D('Info.plist',{'UIAppFonts':['Baloo.ttf','NunitoBold.ttf','NunitoExtraBold.ttf'],'ITSAppUsesNonExemptEncryption':False,'UILaunchScreen':{'UIColorName':'LaunchBackground','UIImageName':'LaunchIcon'},'NSCameraUsageDescription':CAM[0]})
D('TinySchemes.entitlements',{'aps-environment':'development','com.apple.developer.associated-domains':['applinks:tinyschemes.com'],'com.apple.developer.game-center':True})
D('TinySchemes/PrivacyInfo.xcprivacy',{'NSPrivacyTracking':False,'NSPrivacyTrackingDomains':[],'NSPrivacyAccessedAPITypes':[{'NSPrivacyAccessedAPIType':'NSPrivacyAccessedAPICategoryUserDefaults','NSPrivacyAccessedAPITypeReasons':['CA92.1']}],'NSPrivacyCollectedDataTypes':[{'NSPrivacyCollectedDataType':'NSPrivacyCollectedDataType'+t,'NSPrivacyCollectedDataTypeLinked':True,'NSPrivacyCollectedDataTypeTracking':False,'NSPrivacyCollectedDataTypePurposes':['NSPrivacyCollectedDataTypePurposeAppFunctionality']} for t in ('Name','EmailAddress','UserID','DeviceID','GameplayContent','CustomerSupport')]})
print(len(cat),'texts,',len(glob.glob(O+'**/*.png',recursive=True)),'pictures')
