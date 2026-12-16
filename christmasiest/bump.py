# Bumps the version shown in the page footer. Run before each commit.
import json, datetime, zoneinfo
p='christmasiest/trip.json'; T=json.load(open(p))
n=int(round(float(T.get('version','0.00'))*100))+1
T['version']=f"{n/100:.2f}"
T['updated']=datetime.datetime.now(zoneinfo.ZoneInfo('Europe/Prague')).strftime('%b %-d, %-I:%M %p')
T['updatedAt']=datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')  # shown in each viewer's own time zone
json.dump(T,open(p,'w'),ensure_ascii=False,indent=2); print(T['version'],T['updated'])
# stamp the page too, so "Check for updates" can tell when the HTML itself is stale
import re
h='christmasiest/index.html'; s=open(h).read()
s=re.sub(r'var PAGE_VER = "[^"]*";', 'var PAGE_VER = "'+T['version']+'";', s)
open(h,'w').write(s)

# refresh the per-day WhatsApp share pages and preview images
import subprocess; subprocess.run(['python3', '-I', 'christmasiest/make_share.py'], check=False)
