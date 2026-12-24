#!/usr/bin/env bash
set -euo pipefail
umask 077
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
python3 - "$D/tv.key" "$stage/js/ma-local.js" <<'PY'
import re,sys
from pathlib import Path
key=Path(sys.argv[1]).read_text().strip()
assert re.fullmatch('[0-9a-f]{64}',key)
Path(sys.argv[2]).write_text("window.MA_KEY = '"+key+"';\n")
PY
"$T" package -t wgt -s DeAmbientMusic -- "$stage"
pkg=$(find "$stage" -name '*.wgt' -print -quit)
"$D/venv/bin/python" tools/verify-wgt.py "$pkg"
out=build/DeAmbient-Music.wgt
if test -f "$out"; then cp "$out" "build/archive/$(date +%Y%m%d-%H%M%S).wgt"; fi
mv "$pkg" "$out"
sha256sum "$out"
