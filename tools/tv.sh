#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
sdk="${TIZEN_HOME:-$HOME/tizen-studio}"
sdb="$sdk/tools/sdb"
cli="$sdk/tools/ide/bin/tizen"
tv=192.168.1.141
app=AmbMusic01.DeAmbientMusic
case "${1:-}" in
  deploy)
    package=$(realpath "${2:-build/DeAmbient-Music.wgt}")
    "$HOME/.local/share/deambient/venv/bin/python" tools/verify-wgt.py "$package"
    ;;
  original) app=AmbFrame01.Ambiente ;;
  *) echo "Usage: $0 deploy [verified.wgt] | original" >&2; exit 2 ;;
esac
"$sdb" connect "$tv:26101"
"$sdb" devices | grep -E "^192\.168\.1\.141:26101[[:space:]]+device"
if [[ $1 == deploy ]]; then
  "$cli" install -n "$(basename "$package")" -s "$tv:26101" -- "$(dirname "$package")"
fi
"$cli" run -p "$app" -s "$tv:26101"
sleep 3
curl -fsS --max-time 4 "http://$tv:8001/api/v2/applications/$app" |
  python3 -c 'import sys,json; a=json.load(sys.stdin); print(a); sys.exit(0 if a.get("visible") else 1)'
