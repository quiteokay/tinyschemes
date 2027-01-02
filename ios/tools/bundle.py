#!/usr/bin/env python3
"""Puts the games into the iPhone app: makes ios/_web from the same source as tinyschemes.com.

    python3 ios/tools/bundle.py            after every change to the games, then build in Xcode
    python3 ios/tools/bundle.py --check    only says whether ios/_web is up to date (exit code 1 if not)
    python3 ios/tools/bundle.py --dev --out DIR   with the test hooks, for ios/tests/web.py

It changes nothing on the website. Needs only Python 3, which every Mac with Xcode has.
"""
import hashlib, json, os, re, shutil, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); SRC = os.path.join(ROOT, 'hartfordcitygames', '_src'); OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else os.path.join(ROOT, 'ios', '_web')
# Another name for a game, inside the app only. None at the moment
NAMES = json.load(open(os.path.join(HERE, 'names.json'), encoding='utf-8'))
read = lambda *p: open(os.path.join(*p), encoding='utf-8').read()

# Not in the app: Harbor & Hearth is waiting for its makeover (the website doesn't offer it either)
WITHOUT = ('harbor',)

def server():
    """The rules from the game server as plain functions, for games played alone (see local.js). Finds the files by itself, starting from the two kinds of tables."""
    imp = re.compile(r"^import \{([^}]+)\} from '\./(\w+)\.js';.*$", re.M); mods, wanted = {}, {'race': {'Race'}, 'party': {'Party', 'GAMES'}}
    def need(n, by=()):
        assert n not in by, ('the files import each other in a circle', n, by)
        if n in mods: return
        s = 'export const %s = null;' % n if n in WITHOUT else read(SRC, 'server', 'src', n + '.js')
        for names, m in imp.findall(s): wanted.setdefault(m, set()).update(x.strip() for x in names.split(',')); need(m, by + (n,))
        mods[n] = s  # after everything it needs
    need('race'); need('party'); out = []
    for n, s in mods.items():
        s = re.sub(r"^import \{ DurableObject \} from 'cloudflare:workers';\n", '', s, flags=re.M); s = imp.sub(lambda m: 'const {%s} = M.%s;' % (m[1], m[2]), s); assert not re.search(r'^import ', s, flags=re.M), n
        out.append('  M.%s = (function () {\n%s\n  return { %s };\n  })();' % (n, re.sub(r'^export ', '', s, flags=re.M).rstrip(), ', '.join(sorted(wanted.get(n, ())))))
    return '\n'.join(out)

def build(web):
    with tempfile.TemporaryDirectory() as t:  # a copy, so building never touches what others are working on
        src = os.path.join(t, 'hartfordcitygames', '_src'); shutil.copytree(SRC, src, ignore=shutil.ignore_patterns('dist', 't', 'node_modules', '__pycache__', 'tests', '.wrangler'))
        for d in ('img', 'fonts'): shutil.copytree(os.path.join(ROOT, 'hartfordcitygames', d), os.path.join(t, 'hartfordcitygames', d))
        for g in WITHOUT: open(os.path.join(src, 'party', g + '.js'), 'w').close()
        r = subprocess.run([sys.executable, 'build.py'] + (['--dev'] if '--dev' in sys.argv else []), cwd=src, capture_output=True, text=True)
        if r.returncode: sys.exit('The games could not be built:\n' + r.stdout + r.stderr)
        dist = os.path.join(src, 'dist'); shutil.rmtree(web, ignore_errors=True); os.makedirs(web)
        for f in ('app/ants', 'app/tiles', 'app/party', 'app/tram', 'app/privacy', 'app/terms', 'hartfordcitygames/fonts', 'hartfordcitygames/snd', 'hartfordcitygames/party/img'): shutil.copytree(os.path.join(dist, f), os.path.join(web, f))
        for f in ('index.html', 'app/ant.svg', 'app/version.json', 'app/icon-180.png', 'app/icon-192.png'): shutil.copy(os.path.join(dist, f), os.path.join(web, f))
        for g in WITHOUT:
            for f in ('ants/%s.svg', 'tiles/%s.webp'): os.remove(os.path.join(web, 'app', f % g))
        css = read(HERE, 'app.css'); pages = {}
        for f in ('index.html', 'app/party/index.html', 'app/tram/index.html', 'app/privacy/index.html', 'app/terms/index.html'): pages[f] = read(web, f)
        text = ''.join(pages.values())
        # pictures: only those the public app uses, never the family's
        img = os.path.join(dist, 'hartfordcitygames', 'img'); os.makedirs(os.path.join(web, 'hartfordcitygames', 'img')); fam = re.compile(r'^(av-(anthony|ayman|heidi|kim|lena|mom|satia|gma|gpa|guest)|back-(egypt|family|mom|petra|throwback)|icon-|og|preview|tile-)')
        for f in sorted(os.listdir(img)):
            if not fam.match(f): shutil.copy(os.path.join(img, f), os.path.join(web, 'hartfordcitygames', 'img', f))
        assert not re.search(r'lang="(de|es|zh|ar)|Deutsch', pages['app/privacy/index.html']), 'the app is in English only for now, and its privacy policy has other languages'
        # nor the family's names: the maps lose them, and the picture cards of the family's pack become cats (the public one has its own)
        MEN = 'mom|anthony|heidi|satia|ayman|lena|kim'
        for f in ('index.html', 'app/party/index.html', 'app/tram/index.html'):
            s = re.sub(r'FAM = \{ mom: [^}]*\}', 'FAM = {}', pages[f]); s = re.sub(r'''\{ (?:(?:%s): (['"])\w+\1, )+''' % MEN, '{ ', s)
            if 'party' in f: s = re.sub("'(?:%s)'" % MEN, "'cat'", s)
            pages[f] = s; bad = re.findall(r'(?i).{30}\b(?:heidi|satia|ayman|lena)\b', s); assert not bad, (f, bad[:3])
        pages['app/terms/index.html'] = pages['app/terms/index.html'].replace('href="/app/delete/"', 'href="https://tinyschemes.com/app/delete/"')
        for f, s in pages.items():
            for a, b in NAMES.items():
                s = s.replace(a, b['en'])
                for l in ('de', 'es', 'zh', 'ar'): s = s.replace('"%s":"%s"' % (b['en'], b['was'][l]), '"%s":"%s"' % (b['en'], b[l]))
            if f not in ('app/privacy/index.html', 'app/terms/index.html'): assert s.count('</style>') >= 1; i = s.rindex('</head>'); s = s[:i] + '<style>' + css + '</style>\n' + s[i:]
            if f == 'index.html':
                s = re.sub(r'<link rel="(manifest|apple-touch-icon)"[^>]*>|<meta (property="og:|name="twitter:|name="apple-mobile|name="mobile-web)[^>]*>', '', s)
                local = read(HERE, 'local.js').replace('/*SERVER*/', server())
                for a, b in NAMES.items(): local = local.replace(a, b['en'])
                open(os.path.join(web, 'app', 'local.js'), 'w', encoding='utf-8').write(local); shutil.copy(os.path.join(HERE, 'bridge.js'), os.path.join(web, 'app', 'bridge.js')); a = '<script>window.TINY=1;'; assert s.count(a) == 1; s = s.replace(a, '<script src="/app/local.js"></script>\n' + a)
            open(os.path.join(web, f), 'w', encoding='utf-8').write(s)
        # nothing may be loaded from anywhere else: that is the whole point
        for f in ('index.html', 'app/party/index.html', 'app/tram/index.html', 'app/local.js'):
            s = read(web, f); bad = [u for u in re.findall(r'''(?:src=|href=|url\(|fetch\(|import\()["']?(https?:[^"')\s]+)''', s)]; assert not bad, (f, bad[:3])
            bad = re.findall(r'Hartford City|HC Games|av-mom|back-family|For Mom|Merry Christmas, Mom', s); assert f == 'app/local.js' or not bad, (f, set(bad))
            for u in set(re.findall(r'["\'(](/(?:app|hartfordcitygames)/[\w./-]+\.(?:webp|png|svg|woff2|mp3|js))\b', s)): assert os.path.exists(os.path.join(web, u[1:])) or re.search(r'icon-|sw\.js|preview|tile-', u), (f, u)

def digest(d):
    h = hashlib.sha256()
    for p, _, fs in sorted(os.walk(d)):
        for f in sorted(fs):
            if f != '.DS_Store': h.update(os.path.relpath(os.path.join(p, f), d).encode() + b'\0' + open(os.path.join(p, f), 'rb').read())
    return h.hexdigest()

if '--check' in sys.argv:
    with tempfile.TemporaryDirectory() as t:
        build(os.path.join(t, 'w')); same = os.path.isdir(OUT) and digest(os.path.join(t, 'w')) == digest(OUT)
    print('ios/_web is up to date' if same else 'ios/_web is out of date: run python3 ios/tools/bundle.py'); sys.exit(0 if same else 1)
build(OUT); size = sum(os.path.getsize(os.path.join(p, f)) for p, _, fs in os.walk(OUT) for f in fs); print('ios/_web: version %s, %.1f MB' % (json.load(open(os.path.join(OUT, 'app', 'version.json')))['version'], size / 1e6))
