#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
sdk="${TIZEN_HOME:-$HOME/tizen-studio}"
sdb="$sdk/tools/sdb"
cli="$sdk/tools/ide/bin/tizen"
tv="${TV:-}"
if [[ -z "$tv" && -f bridge/.env ]]; then tv=$(sed -n 's/^TV=//p' bridge/.env); fi
: "${tv:?Set TV in the environment or bridge/.env}"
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
"$sdb" devices | awk -v id="$tv:26101" '$1 == id && $2 == "device" {found=1} END {exit !found}'
if [[ $1 == deploy ]]; then
  "$cli" install -n "$(basename "$package")" -s "$tv:26101" -- "$(dirname "$package")"
fi
"$cli" run -p "$app" -s "$tv:26101"
sleep 3
curl -fsS --max-time 4 "http://$tv:8001/api/v2/applications/$app" |
  python3 -c 'import sys,json; a=json.load(sys.stdin); print(a); sys.exit(0 if a.get("visible") else 1)'
