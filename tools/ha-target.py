#!/usr/bin/env python3
"""Change only the shared Samsung App ID after the new app has been tested."""
import argparse
import datetime
import json
import os
from pathlib import Path
import shutil
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

ids = dict(original='AmbFrame01.Ambiente', music='AmbMusic01.DeAmbientMusic')
parser = argparse.ArgumentParser()
parser.add_argument('target', choices=ids)
parser.add_argument('--check', action='store_true')
args = parser.parse_args()
path = Path.home()/'homeassistant/config/medien/skripte/samsung_app_request.py'
old = path.read_text()
target = ids[args.target]
matches = [x for x in ids.values() if f"DEAMBIENT_ID = '{x}'" in old]
if len(matches) != 1:
    raise SystemExit('Unerwartete HA-Konfiguration. Keine Änderung.')
print('HA',matches[0], '→',target)
if args.check or matches[0] == target:
    raise SystemExit(0)
if args.target == 'music':
    with urlopen('http://192.168.1.141:8001/api/v2/applications/'+target, timeout=4) as r:
        app = json.load(r)
    if app.get('id') != target or not app.get('visible') or not app.get('running'):
        raise SystemExit('DeAmbient Music muss am TV sichtbar sein.')
new = old.replace(f"DEAMBIENT_ID = '{matches[0]}'",f"DEAMBIENT_ID = '{target}'",1)
compile(new, str(path), 'exec')
folder = Path.home()/'.local/share/deambient/ha-backups'
folder.mkdir(exist_ok=True, mode=0o700)
shutil.copy2(path,folder/(datetime.datetime.now().strftime('%Y%m%d-%H%M%S-')+path.name))
with NamedTemporaryFile(dir=path.parent,mode='w',delete=False) as tmp:
    tmp.write(new)
shutil.copymode(path,tmp.name)
if old != path.read_text():
    Path(tmp.name).unlink()
    raise SystemExit('HA-Datei wurde parallel geändert.')
os.replace(tmp.name,path)
