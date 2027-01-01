#!/usr/bin/env python3
"""The wide picture at the top of the Play Store page (1024 x 500), from the games' own pictures: python3 android/tools/store.py (needs Pillow)"""
import os
from PIL import Image, ImageDraw, ImageFont
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); p = lambda *a: os.path.join(R, *a); K = 2
im = Image.new('RGB', (1024 * K, 500 * K), '#fbf1dd'); A = p('ios/TinySchemes/Assets.xcassets')
def put(f, x, y, h):
    i = Image.open(f).convert('RGBA'); w = round(i.width * h * K / i.height); i = i.resize((w, h * K), Image.LANCZOS); im.paste(i, (x * K, y * K), i); return w / K
ant = put(A + '/Ant.imageset/Ant@3x.png', 48, 96, 128)
logo = Image.open(A + '/Logo.imageset/Logo@3x.png'); h = round(400 * logo.height / logo.width); put(A + '/Logo.imageset/Logo@3x.png', 48, 246, h)
d = ImageDraw.Draw(im); f = ImageFont.truetype(p('android/app/src/main/res/font/baloo.ttf'), 32 * K); d.text((50 * K, (246 + h + 14) * K), 'Little games to play together', '#27343b', f)
games = [['moth', 'golf', 'heist'], ['crumb', 'hatch', 'flap'], ['lane', 'doodle', 'cake']]; S = 172; x0 = 500
for c, col in enumerate(games):
    for r, g in enumerate(col):
        t = Image.open(p('ios/_web/app/tiles/%s.webp' % g)).convert('RGB').resize((S * K, S * K), Image.LANCZOS); m = Image.new('L', t.size); ImageDraw.Draw(m).rounded_rectangle((0, 0, S * K - 1, S * K - 1), 26 * K, 255); im.paste(t, ((x0 + c * (S + 14)) * K, (-22 - c % 2 * 46 + r * (S + 14)) * K), m)
im.resize((1024, 500), Image.LANCZOS).save(p('android/store/feature-graphic.png')); i = Image.open(p('app/icon-512.png')).convert('RGBA'); print(i.size); i.save(p('android/store/icon-512.png'))
