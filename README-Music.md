# DeAmbient Music setup guide

This guide describes version 1.11.0. The app can run as a standalone art display. Music Assistant metadata requires a local bridge and a personalized build.

## Install or update

Install the WGT with Apps2Samsung or the Tizen development tools. Enable developer mode on the TV and authorize the IP address of the device performing the installation.

Keep the same app ID and signing profile for updates. Do not uninstall the existing app if you want to retain its settings. The original DeAmbient Mode app has a separate ID and can remain installed.

## Music Assistant bridge

The Python bridge reads player and queue metadata from Music Assistant and relays it to the TV over an authenticated WebSocket. It caches up to twelve cover images and supports authenticated pause and resume of the active session. The old reader key still authorizes metadata only.

The current source and Compose file include deployment defaults. Adjust them for your network before building or starting a bridge.

1. In `bridge/server.py`, set `BASE` to your Music Assistant HTTP address. Host networking in Compose allows a bridge on the same server to use the loopback address.
2. Set `BIND` and `TV` in `bridge/compose.yaml` to your server's LAN address and your TV's address.
3. Place a Music Assistant access token in `~/.local/share/deambient/ma.token`. This file is mounted into the bridge and is never included in the TV package.
4. Generate separate keys for read-only clients and clients with pause/resume access. Retain existing keys when upgrading.
5. For native Spotify Connect on HEOS, set `HEOS_HOST` in `bridge/.env` to the receiver IP and set `HEOS_ID` in the Compose environment if the default player ID differs. The bridge observes local HEOS events on port 1255 and checks source 4 and the current track before each Spotify command. Without a host it relies on the active HEOS source reported by Music Assistant.

```bash
mkdir -p ~/.local/share/deambient
chmod 700 ~/.local/share/deambient
umask 077
for file in tv.key control.key; do
  target="$HOME/.local/share/deambient/$file"
  test -f "$target" || openssl rand -hex 32 > "$target"
done
chmod 600 ~/.local/share/deambient/control.key ~/.local/share/deambient/tv.key ~/.local/share/deambient/ma.token
docker compose -f bridge/compose.yaml up -d --build
```

The bridge listens on port 18765. Restrict access to the TV using your host firewall. It also checks the source IP, Origin and client key. The WebSocket connection is unencrypted and intended for a trusted LAN.

Set the bridge address in `ambiente/js/now-playing.js` before building, or through the Music Assistant menu after installation. The current address validator accepts IPv4 addresses in the 192.168.1.0/24 subnet. Adapt `validServer()` if your network uses a different subnet.

The current bridge automatically prefers a predefined player ID when available and otherwise chooses the first player. Select your preferred player explicitly in the app, or adapt this preference in `Session.status()`.

## Local builds and signing

The build scripts expect the Tizen CLI under `~/tizen-studio`, an author profile named `DeAmbientMusic`, and a Python environment at `~/.local/share/deambient/venv` with `lxml`, `xmlsec` and the test dependencies installed.

The supplied signing helper uses a local GNOME keyring. Configure your own signing credentials and keyring, or adapt `tools/sign-session.sh` to your existing Tizen signing environment. The package verifier expects your author certificate in `music.p12` and its password in `author.pass` under the same data directory. Certificates and passwords are not distributed.

```bash
tools/build-music.sh
```

The output is `build/DeAmbient-Music.wgt`. It includes `control.key` if present, otherwise the legacy reader key from `tv.key`. Keep this personalized package private.

To build a distributable package without a bridge key, use the public build option.

```bash
tools/build-music.sh --public
```

The public output is `build/DeAmbient-Music-1.11.0.wgt`. This build can show artwork but cannot connect to a bridge until rebuilt with a bridge key. The public build leaves your personalized package intact.

Samsung distributor signing and TV authorization may depend on your installation method. Apps2Samsung can apply the signing profile used for your TV. A locally verified signature alone does not establish installation authorization for every Samsung TV.

## Controls and saved settings

Press Right to open the menu. The **This scene only** section identifies the active scene. All artworks in a gallery share one profile.

- Image settings are stored in `ambiente.imagen.<scene-id>`.
- Music Assistant settings are stored in `ambiente.nowPlaying.<scene-id>`.
- Earlier global Music Assistant settings remain the initial defaults for scenes without a profile.
- Resetting image settings affects the active scene and preserves its Music Assistant preferences.
- Deleting a custom scene removes both profiles.
- Clock, weather, location, language and internal audio are app-wide settings.

The clock and date start hidden. OK toggles them for the session.

The TV displays the source codec, bit depth or bitrate, sample rate and channels when supplied. Four rising bars use the same source-file thresholds as the library. No bitrate or quality is inferred for Spotify Connect. Press Pause or Play/Pause to toggle the current session. Play only resumes a paused session. Internal TV playback retains priority when selected. Enabling Music Assistant while hiding the overlay keeps remote control connected without requesting cover images.

The Music Assistant overlay is disabled initially. Once enabled, Left toggles it while viewing art. Automatic mode shows it briefly. Always mode keeps it visible during playback. Pause uses the configured timeout, and stop or connection loss hides it.

Up and Down adjust manual brightness for the active scene. Night and idle dimming remain configurable. Version 1.10.2 removes experimental ambient-light sensing because no lux values were available on the tested QN800B. Old sensor preferences are ignored and are omitted when the image profile is next saved.

## Tests

Run tests from the repository root after building the personalized package.

```bash
~/.local/share/deambient/venv/bin/python tests/scenes.py
~/.local/share/deambient/venv/bin/python tests/picture.py
~/.local/share/deambient/venv/bin/python tests/colors.py
~/.local/share/deambient/venv/bin/python tests/transport.py
~/.local/share/deambient/venv/bin/python tests/heos.py
~/.local/share/deambient/venv/bin/python tests/check.py --isolated
```

The first five use simulated devices. The transport test requires a local build containing the transport key. The final test reads an actual Music Assistant queue and gallery images through a separate test bridge, so it needs a populated queue, local credentials and internet access. Some tests contain deployment defaults that must be adapted for another installation.

The package verifier checks file coverage, both XML signatures and the expected author certificate. Browser tests cover scene persistence, upgrades from sensor-enabled profiles, image adjustments, remote navigation metadata handling, and explicit remote commands.

Installation, rendering, remote behavior and long-running operation still require testing on the physical TV. Chromium tests do not replace tests on the TV's Tizen engine.

## Updating and recovery

Keep the original project as an upstream remote and your own repository as the push destination. In the original development checkout, `origin` points to DeAmbient Mode and the working branch is `feature/music-assistant`.

`tools/update-music.sh` fetches `origin/main`, creates a backup branch, merges upstream changes, rebuilds and tests. Adapt its remote and branch assumptions when using a fresh clone. Resolve merge conflicts before building.

Previous packages are retained under `build/archive/`. Keep a known-working package and your signing profile before installing an update. Samsung may reject downgrades. The separately installed original app remains a fallback.

Optional scripts `tools/tv.sh` and `tools/ha-target.py` were written for a specific deployment. Review their addresses, Home Assistant paths and app IDs before adapting them. They are not required for Apps2Samsung installation.
