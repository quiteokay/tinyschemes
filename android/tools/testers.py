#!/usr/bin/env python3
"""Sends the signed test app to the group "friends" in Firebase App Distribution: android/tools/testers.py TinySchemes.apk "What's new"
Google's own web interface (App Distribution API v1), and gcloud for signing in, which is on GitHub's machines already. Nothing of Firebase is in the app.
Needs FIREBASE_KEY (the JSON key of a service account with the role Firebase App Distribution Admin) and FIREBASE_APP (the App ID, 1:...:android:...)"""
import json, os, subprocess, sys, tempfile, time, urllib.error, urllib.request
apk, news = sys.argv[1:3]; app = os.environ['FIREBASE_APP'].strip(); project = 'projects/' + app.split(':')[1]; API = os.environ.get('API', 'https://firebaseappdistribution.googleapis.com')
def token():
    if 'API' in os.environ: return 'test'
    with tempfile.TemporaryDirectory() as t:
        f = os.path.join(t, 'key.json'); open(f, 'w').write(os.environ['FIREBASE_KEY'])
        env = {**os.environ, 'CLOUDSDK_CONFIG': os.path.join(t, 'config')}
        subprocess.run(['gcloud', 'auth', 'activate-service-account', '--key-file', f, '--quiet'], env=env, check=True, capture_output=True)
        return subprocess.run(['gcloud', 'auth', 'print-access-token'], env=env, check=True, capture_output=True, text=True).stdout.strip()
def ask(path, body=None, method=None, **head):
    data = body if isinstance(body, bytes) or body is None else json.dumps(body).encode()
    q = urllib.request.Request(API + path, data, {'Authorization': 'Bearer ' + T, 'Content-Type': 'application/json', **{k.replace('_', '-'): v for k, v in head.items()}}, method=method)
    return json.load(urllib.request.urlopen(q, timeout=300))
def stop(e): print('::error::Firebase said no: %s %s' % (e.code, e.read().decode('utf-8', 'replace')[:600].replace('%', '%25').replace('\n', ' '))); sys.exit(1)
try: T = token()
except subprocess.CalledProcessError: print('::error::FIREBASE_KEY doesn’t work. It has to be the whole JSON file'); sys.exit(1)
try:
    op = ask(f'/upload/v1/{project}/apps/{app}/releases:upload', open(apk, 'rb').read(), Content_Type='application/octet-stream', X_Goog_Upload_Protocol='raw', X_Goog_Upload_File_Name='TinySchemes.apk')
    for _ in range(60):
        if op.get('done'): break
        time.sleep(5); op = ask('/v1/' + op['name'])
    if 'response' not in op: print('::error::Firebase didn’t take the app: ' + json.dumps(op.get('error', 'no answer'))); sys.exit(1)
    r = op['response']['release']; ask(f"/v1/{r['name']}?updateMask=release_notes.text", {'name': r['name'], 'releaseNotes': {'text': news}}, 'PATCH')
    try: ask(f'/v1/{project}/groups?groupId=friends', {'displayName': 'Friends'})
    except urllib.error.HTTPError as e:
        if e.code != 409: stop(e)  # 409: it's there already
    ask(f"/v1/{r['name']}:distribute", {'groupAliases': ['friends']}); print('::notice::build %s is with the testers' % r.get('buildVersion', ''))
except urllib.error.HTTPError as e: stop(e)
