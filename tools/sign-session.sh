#!/usr/bin/env bash
set -euo pipefail
umask 077
D="$HOME/.local/share/deambient"
export XDG_DATA_HOME="$D/keyring/data"
export XDG_RUNTIME_DIR="$D/keyring/run"
mkdir -p "$XDG_RUNTIME_DIR" "$XDG_DATA_HOME"
LD_LIBRARY_PATH="$D/keyring/usr/lib/x86_64-linux-gnu" "$D/keyring/usr/bin/gnome-keyring-daemon" --unlock --components=secrets <"$D/author.pass" >/dev/null
unset XDG_DATA_HOME
exec "$@"
