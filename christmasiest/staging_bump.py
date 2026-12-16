# Stamp the staging (preview) page with its own version: <live version>.<staging build>, e.g. 0.71.03
import json, datetime, zoneinfo, re
live = json.load(open('christmasiest/trip.json'))['version']
P = json.load(open('christmasiest/trip-preview.json'))
base, _, n = P.get('version', '').rpartition('.') if P.get('version', '').count('.') == 2 else ('', '', '0')
n = int(n) + 1 if base == live else 1
P['version'] = f"{live}.{n:02d}"
P['updated'] = datetime.datetime.now(zoneinfo.ZoneInfo('Europe/Prague')).strftime('%b %-d, %-I:%M %p')
P['updatedAt'] = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')  # shown in each viewer's own time zone
json.dump(P, open('christmasiest/trip-preview.json', 'w'), ensure_ascii=False, indent=2)
h = 'christmasiest/preview.html'; s = open(h).read()
s = re.sub(r'var PAGE_VER = "[^"]*";', 'var PAGE_VER = "' + P['version'] + '";', s)
open(h, 'w').write(s)
print('staging', P['version'], P['updated'])

import subprocess as _sp
_sp.run(["python3", "christmasiest/make_share.py", "--preview"], check=False)
