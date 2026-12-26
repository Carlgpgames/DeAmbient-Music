#!/usr/bin/env python3
"""Create a private USB setup file. Never print its contents."""
import argparse
import ipaddress
import json
import os
from pathlib import Path
import re

repo = Path(__file__).resolve().parents[1]
data = Path(os.environ.get('XDG_DATA_HOME', Path.home()/'.local/share'))/'deambient'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('output', type=Path, help='New deambient.txt outside the project')
parser.add_argument('--read-only', action='store_true', help='Use the metadata-only bridge key')
parser.add_argument('--only', choices=['art', 'ma'])
args = parser.parse_args()


def service(folder, prefix, port, filename):
    env = {}
    for line in (repo/folder/'.env').read_text().splitlines():
        if '=' in line and not line.lstrip().startswith('#'):
            k, v = line.split('=',1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    host = ipaddress.IPv4Address(env[prefix+'BIND'])
    key = (data/filename).read_text().strip()
    port = int(env.get('MA_PORT' if folder == 'bridge' else 'ART_PORT', port))
    if (not any(host in ipaddress.ip_network(n) for n in ['192.168.0.0/16','172.16.0.0/12','10.0.0.0/8'])
            or not 0 < port <= 65535 or not re.fullmatch('[a-zA-Z0-9_-]{32,128}', key)):
        raise SystemExit('Check local address, port and service key')
    return dict(host=str(host), port=port, key=key), env


config = dict(version=1)
if args.only != 'ma':
    config['imageServer'], _ = service('gallery', 'ART_', 18766, 'art.key')
if args.only != 'art':
    keyfile = 'tv.key' if args.read_only or not (data/'control.key').is_file() else 'control.key'
    music, env = service('bridge', '', 18765, keyfile)
    if env.get('HEOS_ID'):
        music['player'] = env['HEOS_ID']
    music['metadata'] = 'auto'
    config['musicAssistant'] = music
out = args.output.expanduser()
if out.name != 'deambient.txt' or repo in out.resolve().parents:
    raise SystemExit('Choose deambient.txt outside the repository')
os.umask(0o077)
with out.open('x', encoding='utf-8') as f:
    json.dump(config, f, indent=2)
    f.write('\n')
print('Private USB settings saved to', out)
