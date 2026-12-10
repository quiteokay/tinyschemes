# Builds a WhatsApp-friendly share page and 1200x630 preview image for every live day.
# Run from the repo root (bump.py calls it). Output: christmasiest/d/decN/index.html + christmasiest/d/decN.jpg
import json, os, html, re
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps
R = 'christmasiest'
import sys
PREV = '--preview' in sys.argv  # staging: trip-preview.json -> d-preview/, opens preview.html
T = json.load(open(f'{R}/trip-preview.json' if PREV else f'{R}/trip.json'))
D = 'd-preview' if PREV else 'd'
PAGE = '../../preview.html' if PREV else '../../'
BASE = 'https://tinyschemes.com/christmasiest/'
SERIF = f'{R}/tools/Fraunces.ttf'
SANS_B = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
SANS_SB = '/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
places = {p['id']: p for p in T['places']}
GAME_NAMES = {'hotcoco': 'Hot Chocolate Chef'}

def serif(size):
    f = ImageFont.truetype(SERIF, size)
    try: f.set_variation_by_name('Bold')
    except Exception: pass
    return f

def cover(im, w, h):
    im = ImageOps.exif_transpose(im).convert('RGB')
    r = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))

def wrap(draw, text, font, width):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=font) <= width: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def pill(draw, xy, text, font, fill, ink, pad=(18, 9)):
    x, y = xy; w = draw.textlength(text, font=font); a, d = font.getmetrics(); h = a + d
    draw.rounded_rectangle((x, y, x + w + 2 * pad[0], y + h + 2 * pad[1]), radius=(h + 2 * pad[1]) // 2, fill=fill)
    draw.text((x + pad[0], y + pad[1]), text, font=font, fill=ink)
    return x + w + 2 * pad[0], y + h + 2 * pad[1]

def card(day, n, out):
    W, H = 1200, 630
    src = day.get('share') or next((p['src'] for p in day['photos'] if p['src'].endswith('.jpg')), None)
    im = cover(Image.open(f'{R}/{src}'), W, H) if src else Image.new('RGB', (W, H), '#1f3a2e')
    # darken toward the bottom for the text
    shade = Image.new('L', (1, H))
    for y in range(H): shade.putpixel((0, y), int(min(235, max(0, (y - H * .25) / (H * .75)) ** 1.2 * 235)))
    im = Image.composite(Image.new('RGB', (W, H), (12, 22, 16)), im, shade.resize((W, H)))
    top = Image.new('L', (1, H));
    for y in range(H): top.putpixel((0, y), int(max(0, 1 - y / 140) * 110))
    im = Image.composite(Image.new('RGB', (W, H), (12, 22, 16)), im, top.resize((W, H)))
    d = ImageDraw.Draw(im)
    small = ImageFont.truetype(SANS_B, 22)
    pill(d, (40, 34), 'THE CHRISTMASIEST TRIP', small, (255, 231, 176), (59, 42, 0))
    city = places.get(day['place'], {}).get('name', '')
    tag = f'Day {n}' + (f' · {city}' if city else '')
    tw = d.textlength(tag, font=small)
    pill(d, (W - 40 - tw - 36, 34), tag, small, (255, 255, 255, 230), (31, 58, 46))
    y_, m_, dd = day['date'].split('-')
    datef = ImageFont.truetype(SANS_B, 30)
    title = day['title']
    games = [(g['title'], g.get('photo')) for g in day.get('games', [])] + ([(GAME_NAMES[day['game']], 'photos/thumbs/2026-12-04-taiyaki-softserve.jpg')] if day.get('game') in GAME_NAMES else [])
    bottom = H - 40 - (128 if games else 0)
    for size in (64, 58, 52, 46):
        f = serif(size); lines = wrap(d, title, f, W - 80)
        if len(lines) <= 3: break
    lh = int(size * 1.12)
    ty = bottom - lh * len(lines)
    d.text((40, ty - 46), f'{MON[int(m_) - 1].upper()} {int(dd)}', font=datef, fill=(255, 217, 138))
    for i, ln in enumerate(lines): d.text((40, ty + i * lh), ln, font=f, fill='white')
    if games:
        name, gp = games[0]
        nf = ImageFont.truetype(SANS_B, 40); kf = ImageFont.truetype(SANS_B, 20)
        ph = 84; px, py = 40, H - 36 - ph - 12
        tw = max(d.textlength(name, font=nf), d.textlength("TODAY'S GAME", font=kf))
        pw = 16 + ph + 22 + tw + 64 + 26
        d.rounded_rectangle((px, py, px + pw, py + ph + 24), radius=26, fill=(255, 255, 255))
        # game photo as a round icon
        if gp and os.path.exists(f'{R}/{gp}'):
            ic = cover(Image.open(f'{R}/{gp}'), ph, ph); m = Image.new('L', (ph, ph), 0); ImageDraw.Draw(m).ellipse((0, 0, ph - 1, ph - 1), fill=255)
            im.paste(ic, (px + 12, py + 12), m)
        tx = px + 12 + ph + 22
        d.text((tx, py + 18), "TODAY'S GAME", font=kf, fill=(168, 50, 45))
        d.text((tx, py + 42), name, font=nf, fill=(31, 58, 46))
        # play button
        cx, cy, r = px + pw - 26 - 26, py + (ph + 24) // 2, 26
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(168, 50, 45))
        d.polygon([(cx - 8, cy - 13), (cx - 8, cy + 13), (cx + 14, cy)], fill=(255, 255, 255))
    im.save(out, quality=82, optimize=True, progressive=True)

def esc(s): return html.escape(s, quote=True)

def first_sentence(text, n=170):
    t = re.sub(r'\s+', ' ', text).strip()
    m = re.match(r'(.{40,%d}?[.!?])\s' % n, t + ' ')
    s = m.group(1) if m else t[:n].rsplit(' ', 1)[0] + '…'
    return s

os.makedirs(f'{R}/{D}', exist_ok=True)
v = T.get('version', '')
for n, day in enumerate(T['days'], 1):
    did = 'dec' + str(int(day['date'][8:]))
    card(day, n, f'{R}/{D}/{did}.jpg')
    y_, m_, dd = day['date'].split('-')
    t = f"{MON[int(m_) - 1]} {int(dd)} · {day['title']}"
    desc = day.get('lede') or first_sentence(day.get('text', ''))
    img = f'{BASE}{D}/{did}.jpg?v={v}'
    url = f'{BASE}{D}/{did}/'
    os.makedirs(f'{R}/{D}/{did}', exist_ok=True)
    open(f'{R}/{D}/{did}/index.html', 'w').write(f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive, noimageindex">
<title>{esc(t)} · The Christmasiest Trip</title>
<meta property="og:type" content="article">
<meta property="og:site_name" content="The Christmasiest Trip">
<meta property="og:title" content="{esc(t)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{img}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{esc(t)}">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0; url={PAGE}#{did}">
<link rel="icon" href="../../icon.svg" type="image/svg+xml">
<style>body{{margin:0;background:#1f3a2e;color:#fff;font:16px/1.4 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh}}a{{color:#ffd98a}}</style>
</head><body><p>Opening <a href="{PAGE}#{did}">{esc(t)}</a>…</p>
<script>location.replace("{PAGE}#{did}");</script>
</body></html>
''')
import shutil
if not PREV: shutil.copyfile(f"{R}/d/dec{int(T['days'][-1]['date'][8:])}.jpg", f'{R}/og.jpg')
print('share pages:', ', '.join(f'{BASE}{D}/dec{int(x["date"][8:])}/' for x in T['days'][-2:]))
