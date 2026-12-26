#!/usr/bin/env python3
"""Change only the shared Samsung App ID after the new app has been tested."""
import argparse
import datetime
import json
import fcntl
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
    env = Path(__file__).resolve().parents[1]/'bridge/.env'
    tv = os.environ.get('TV')
    if not tv and env.is_file():
        tv = next((line[3:].strip() for line in env.read_text().splitlines() if line.startswith('TV=')), None)
    if not tv:
        raise SystemExit('Set TV in the environment or bridge/.env')
    with urlopen(f'http://{tv}:8001/api/v2/applications/'+target, timeout=4) as r:
        app = json.load(r)
    if app.get('id') != target or not app.get('visible') or not app.get('running'):
        raise SystemExit('DeAmbient Music muss am TV sichtbar sein.')
new = old.replace(f"DEAMBIENT_ID = '{matches[0]}'",f"DEAMBIENT_ID = '{target}'",1)
compile(new, str(path), 'exec')
folder = Path.home()/'.local/share/deambient/ha-backups'
folder.mkdir(parents=True, exist_ok=True, mode=0o700)
shutil.copy2(path,folder/(datetime.datetime.now().strftime('%Y%m%d-%H%M%S-')+path.name))
# HA's scripts directory may be root-owned with just this helper writable.
if not os.access(path.parent, os.W_OK):
    with path.open('r+b') as f:
        fcntl.flock(f, fcntl.LOCK_EX)
        if f.read() != old.encode():
            raise SystemExit('HA-Datei wurde parallel geändert.')
        try:
            f.seek(0)
            f.write(new.encode())
            f.truncate()
            f.flush()
            os.fsync(f.fileno())
        except OSError:
            f.seek(0)
            f.write(old.encode())
            f.truncate()
            raise
    raise SystemExit(0)
with NamedTemporaryFile(dir=path.parent,mode='w',delete=False) as tmp:
    tmp.write(new)
shutil.copymode(path,tmp.name)
if old != path.read_text():
    Path(tmp.name).unlink()
    raise SystemExit('HA-Datei wurde parallel geändert.')
os.replace(tmp.name,path)
