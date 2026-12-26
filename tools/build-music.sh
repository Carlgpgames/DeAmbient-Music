#!/usr/bin/env bash
set -euo pipefail
umask 077
if [[ "${1:-}" == "--public" ]]; then
  export MUSIC_PUBLIC=1
elif [[ -n "${1:-}" ]]; then
  echo "Usage: tools/build-music.sh [--public]" >&2
  exit 2
fi
if [[ "${MUSIC_SIGNING:-}" != 1 ]]; then
  export MUSIC_SIGNING=1
  exec dbus-run-session -- "$(dirname "$0")/sign-session.sh" "$0"
fi
cd "$(dirname "$0")/.."
D="${XDG_DATA_HOME:-$HOME/.local/share}/deambient"
T="${TIZEN_HOME:-$HOME/tizen-studio}/tools/ide/bin/tizen"
mkdir -p build/archive
stage=$(mktemp -d "$PWD/build/package.XXXXXX")
trap 'python3 -c "import shutil,sys;shutil.rmtree(sys.argv[1])" "$stage"' EXIT
cp -R ambiente/. "$stage/"
if [[ "${MUSIC_PUBLIC:-}" == 1 ]]; then
  echo "// Universal build. Configure local services on the TV." > "$stage/js/ma-local.js"
else
key="$D/control.key"
test -f "$key" || key="$D/tv.key"
python3 - "$key" "$stage/js/ma-local.js" <<'PY'
import ipaddress,re,sys
from pathlib import Path
key=Path(sys.argv[1]).read_text().strip()
assert re.fullmatch('[0-9a-f]{64}',key)
cfg=dict(line.split('=',1) for line in Path('bridge/.env').read_text().splitlines() if '=' in line)
ip=ipaddress.IPv4Address(cfg['BIND'])
assert ip.is_private
port=int(cfg.get('MA_PORT','18765'))
Path(sys.argv[2]).write_text(f"window.MA_HOST = '{ip}'; window.MA_PORT = {port}; " + "window.MA_KEY = '"+key+"';\n")
PY
if [[ -s "$D/art.key" && -f gallery/.env ]]; then
  python3 - "$D/art.key" "$stage/js/ma-local.js" <<'ART'
import ipaddress,re,sys
from pathlib import Path
key=Path(sys.argv[1]).read_text().strip()
assert re.fullmatch('[0-9a-f]{64}',key)
ip=ipaddress.IPv4Address(re.search(r'^ART_BIND=(.+)$',Path('gallery/.env').read_text(),re.M)[1])
assert ip.is_private
cfg=dict(line.split('=',1) for line in Path('gallery/.env').read_text().splitlines() if '=' in line)
port=int(cfg.get('ART_PORT','18766'))
with Path(sys.argv[2]).open('a') as f:
    f.write(f"window.ART_HOST = '{ip}'; window.ART_PORT = {port}; window.ART_KEY = '{key}';\n")
ART
fi
fi
"$T" package -t wgt -s DeAmbientMusic -- "$stage"
pkg=$(find "$stage" -name '*.wgt' -print -quit)
"$D/venv/bin/python" tools/verify-wgt.py "$pkg"
out=build/DeAmbient-Music.wgt
if [[ "${MUSIC_PUBLIC:-}" == 1 ]]; then
  version=$(python3 -c "import xml.etree.ElementTree as E; print(E.parse('ambiente/config.xml').getroot().get('version'))")
  out="build/DeAmbient-Music-$version.wgt"
fi
if test -f "$out"; then cp "$out" "build/archive/$(date +%Y%m%d-%H%M%S).wgt"; fi
mv "$pkg" "$out"
sha256sum "$out"
