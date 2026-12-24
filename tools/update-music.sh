#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
test "$(git branch --show-current)" = feature/music-assistant
if [[ -n $(git status --porcelain) ]]; then echo "Bitte zuerst lokale Änderungen sichern."; exit 1; fi
git fetch origin main
git branch "backup/music-$(date +%Y%m%d-%H%M%S)" HEAD
git merge --no-edit origin/main
tools/build-music.sh
"$HOME/.local/share/deambient/venv/bin/python" tests/picture.py
"$HOME/.local/share/deambient/venv/bin/python" tests/colors.py
"$HOME/.local/share/deambient/venv/bin/python" tests/check.py --isolated
