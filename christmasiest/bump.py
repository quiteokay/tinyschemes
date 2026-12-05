# Bumps the version shown in the page footer. Run before each commit.
import json, datetime, zoneinfo
p='christmasiest/trip.json'; T=json.load(open(p))
n=int(round(float(T.get('version','0.00'))*100))+1
T['version']=f"{n/100:.2f}"
T['updated']=datetime.datetime.now(zoneinfo.ZoneInfo('Europe/Prague')).strftime('%b %-d, %-I:%M %p')
json.dump(T,open(p,'w'),ensure_ascii=False,indent=2); print(T['version'],T['updated'])
