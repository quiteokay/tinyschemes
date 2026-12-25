from playwright.sync_api import sync_playwright
import base64, glob, os, shutil, sys
f=glob.glob('fonts/x/fontsource-baloo-2*/files/baloo-2-latin-800-normal.woff2')[0]
css="@font-face{font-family:'Baloo 2';font-weight:800;src:url(data:font/woff2;base64,%s)}body{margin:0}"%base64.b64encode(open(f,'rb').read()).decode()
import cv2, numpy as np
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1300,'height':900}); pg.set_content('<style>'+css+'</style><div id=x style="font-family:Baloo 2">a</div>'); pics={os.path.basename(q)[:-5]:'data:image/webp;base64,'+base64.b64encode(open(q,'rb').read()).decode() for q in glob.glob('avatars/*.webp')}; pg.evaluate('p=>{window.PIC=p}',pics)
    for k in pics: shutil.copy(f'avatars/{k}.webp',f'img/av-{k}.webp')
    pg.add_script_tag(path='src/art.js'); pg.wait_for_timeout(200); pg.evaluate("document.fonts.load('800 20px \"Baloo 2\"')"); pg.wait_for_timeout(300)
    names=pg.evaluate("Object.keys(ART)")
    for n in names:
        w,h=pg.evaluate("n=>ART[n].slice(0,2)",n)
        outs=[(n,{'av':256,'ba':300,'og':1200,'ti':360,'jo':200}.get(n[:2],320 if n[0]=='f' else 160) if n!='icon' else 512)]
        if n=='icon': outs=[('icon-512',512),('icon-192',192),('icon-180',180)]
        for nm,W in outs:
            pg.evaluate("([n,W])=>{var a=ART[n];document.querySelector('#x').innerHTML='<svg id=s xmlns=http://www.w3.org/2000/svg width='+W+' height='+Math.round(W*a[1]/a[0])+' viewBox=\"0 0 '+a[0]+' '+a[1]+'\" style=display:block>'+a[2]+'</svg>'}",[n,W])
            pg.evaluate("()=>Promise.all([...document.querySelectorAll('#s image')].map(i=>{const m=new Image();m.src=i.getAttribute('href');return m.decode()}))")
            r=pg.locator('#s').screenshot(omit_background=True)
            im=cv2.imdecode(np.frombuffer(r,np.uint8),cv2.IMREAD_UNCHANGED)
            if nm.startswith('icon'): cv2.imwrite('img/%s.png'%nm,im[:,:,:3])
            elif nm=='og': cv2.imwrite('img/og.jpg',im[:,:,:3],[cv2.IMWRITE_JPEG_QUALITY,86])
            else: cv2.imwrite('img/%s.webp'%nm,im,[cv2.IMWRITE_WEBP_QUALITY,88])
    ic=cv2.imread('avatars/icon.png')
    for W in (512,192,180): cv2.imwrite(f'img/icon-{W}.png',cv2.resize(ic,(W,W),interpolation=cv2.INTER_AREA))
    for q in glob.glob('avatars/backs/*.webp'): shutil.copy(q,'img/back-'+os.path.basename(q)) # supplied card backs, unchanged
    for q in glob.glob('avatars/surfaces/*.webp'): shutil.copy(q,'img/surface-'+os.path.basename(q)) # supplied table surfaces
    cv2.imwrite('img/preview.jpg',cv2.resize(ic,(800,800),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,86])
    # contact sheet
    pg.evaluate("()=>{document.body.style.background='#dfe8e2';document.querySelector('#x').innerHTML=Object.keys(ART).filter(n=>n!='og').map(n=>{var a=ART[n],W=n[0]=='f'?92:n.startsWith('av')?205:n=='icon'?205:200;return '<svg width='+W+' height='+W*a[1]/a[0]+' viewBox=\"0 0 '+a[0]+' '+a[1]+'\" style=\"margin:3px\">'+a[2]+'</svg>'}).join('')}")
    pg.screenshot(path='t/sheet.png'); b.close()
