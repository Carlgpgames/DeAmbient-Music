# DeAmbient Music setup guide

This guide describes version 1.14.0. The app can run as a standalone art display. Music Assistant metadata requires a local bridge. Version 1.14 supports setup directly on the TV.

## Install or update

Install the WGT with Apps2Samsung or the Tizen development tools. Enable developer mode on the TV and authorize the IP address of the device performing the installation.

Keep the same app ID and signing profile for updates. Do not uninstall the existing app if you want to retain its settings. The original DeAmbient Mode app has a separate ID and can remain installed.

## Set up services on the TV

Use the same universal WGT in each household. The gallery service and the Music Assistant bridge are independent. Set up one or both on the LAN first. No Home Assistant or Music Assistant API token belongs on the TV.

Press **Right → Settings → Image server** or **Right → Music Assistant → Track identification**. Choose **Find servers automatically** or **Add server manually**. The address can be a private IPv4 address, a single local hostname, or a name ending in `.local`, `.lan` or `.home.arpa`. Specify the service port and its TV key. **Test connection** checks access and reports the number of shares or players. **Save and use** repeats the check before saving. To switch or remove a connection, open it under **Saved servers**. Changing an address or port clears the draft key. Keys are stored in local app storage on the TV and never written to scene files.

Choose the active scene's **Music Assistant → Player** and **Title source**. Automatic uses the current stream metadata when present. Queue prefers the library entry. Player prefers current device metadata. Native playback such as Spotify Connect continues using its own metadata. Enable Music Assistant for each scene where you want the overlay. The title preference does not select an audio input or start playback.

### Optional USB import

From the repository root on the machine hosting the services, generate a private file with the existing service keys.

```bash
python3 tools/export-settings.py ~/Downloads/deambient.txt
```

The exporter refuses to overwrite a file. Use `--only art` or `--only ma` for a single service. It selects the transport key if available. Use `--read-only` for a metadata-only music connection. If the services run on separate hosts you can import separate files in turn.

Copy **deambient.txt** to the top level of the USB drive. Insert the drive, open **Right → General → Import from USB**, review the addresses and choose **Test and import connections**. The app only reads the file after this explicit action. It saves the connections after every supplied service passes. Importing an optional player and title source applies them to the current scene and supplies defaults for new scenes. Music Assistant stays off on a fresh install until enabled. Remove the stick after import and protect or delete the plaintext file. Never publish it or include it in a release.

The format is UTF-8 JSON up to 8 KiB. Replace the placeholders with the actual local service keys. Use separate keys for each service.

```json
{
  "version": 1,
  "imageServer": {"host": "photos.local", "port": 18766, "key": "<art.key>"},
  "musicAssistant": {"host": "media.local", "port": 18765, "key": "<tv.key or control.key>", "metadata": "auto"}
}
```

Each key must be 32–128 ASCII letters, numbers, underscores or hyphens. Optionally specify `player` as a string inside `musicAssistant`. Supported `metadata` values are `auto`, `queue` and `player`.

### Optional local discovery

Discovery checks the service-specific names `deambient-art.local` and `deambient-ma.local`, the common names `deambient.local` and `homeassistant.local`, the other service's host and previously saved addresses. The app checks the service marker at `/deambient` without credentials. New addresses use the default ports. For custom ports use USB or manual setup. The gallery lists only folders exposed by the gallery service.

You can configure local DNS or advertise the addresses using the optional Linux helper. It uses an existing Avahi daemon, Python D-Bus and GLib. Adjust the interface, address and list of services. Allow mDNS queries from the TV on the LAN interface if needed. Some TV networks cannot resolve multicast names.

```bash
getent passwd deambient-mdns >/dev/null || sudo useradd --system --no-create-home --shell /usr/sbin/nologin deambient-mdns
sudo install -D -m755 tools/announce.py /usr/local/lib/deambient/announce.py
sudo install -m644 tools/deambient-announce.service /etc/systemd/system/
printf 'INTERFACE=eth0\nADDRESS=192.168.1.10\nSERVICES="art ma"\n' | sudo tee /etc/deambient-announce
sudo systemctl daemon-reload
sudo systemctl enable --now deambient-announce.service
```

## Music Assistant bridge

The Python bridge reads player and queue metadata from Music Assistant and relays it to the TV over an authenticated WebSocket. It caches up to twelve cover images and supports authenticated pause and resume of the active session. The old reader key still authorizes metadata only.

Create `bridge/.env` with your network settings. The default port is 18765.

```ini
BIND=192.168.1.10
TV=192.168.1.20
MA_BASE=http://127.0.0.1:8095
MA_PORT=18765
```

1. In `bridge/.env`, set `MA_BASE` to your Music Assistant HTTP address. Host networking in Compose allows a bridge on the same server to use the loopback address.
2. Set `BIND` and `TV` in `bridge/.env` to your server's LAN address and your TV's address.
3. Place a Music Assistant access token in `~/.local/share/deambient/ma.token`. This file is mounted into the bridge and is never included in the TV package.
4. Generate separate keys for read-only clients and clients with pause/resume access. Retain existing keys when upgrading.
5. For native Spotify Connect on HEOS, set `HEOS_HOST` in `bridge/.env` to the receiver IP and set `HEOS_ID` to its Music Assistant player ID. The bridge observes local HEOS events on port 1255 and checks source 4 and the current track before each Spotify command. Without a host it relies on the active HEOS source reported by Music Assistant.
6. For a Home Assistant library that handles Plex on a Denon DLNA output, the optional private file `~/.local/share/deambient/ha-webhook` contains a local-only webhook ID (40 to 128 characters using letters, digits, underscores and hyphens). Mount this file read-only inside the container as `/ha-webhook`. Omit that volume mapping for standalone installations. Keep the ID private.

The optional adapter expects Home Assistant on port 8123 of the same host and Music Assistant streams served from the configured LAN address. The bridge reads the Denon transport state on port 60006. It checks the queue and stream before sending a request to the local webhook. The webhook receives an action (`play` or `pause`) and a queue ID. For a closed flow it also receives the parked track URI. Configure the automation to check the active player and use the library's `media_player.media_play` and `media_player.media_pause` services. A closed flow can resume using `media_player.media_seek` at the player's saved position after checking the track URI. Keep the target entity fixed within Home Assistant. The TV receives neither the webhook ID nor any Home Assistant credentials.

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

The bridge prefers a configured HEOS player when available. Otherwise it looks for an active player before falling back to the first available entry. Select the desired player explicitly on the TV for a fixed target.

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

The public output is `build/DeAmbient-Music-1.14.0.wgt`. It accepts manual or USB setup on the TV. The public build leaves your personalized package intact.

Samsung distributor signing and TV authorization may depend on your installation method. Apps2Samsung can apply the signing profile used for your TV. A locally verified signature alone does not establish installation authorization for every Samsung TV.

## Gallery and scene files

The optional gallery service reads the original JPEG, PNG, WebP, GIF and BMP files in the configured shares and their subfolders. A share can be a local directory or a mounted SMB share. Only the current directory is listed, on demand. Hidden names and symbolic links are skipped. The TV never needs SMB credentials. The server streams the original bytes. Actual display resolution, memory limits and decoding depend on the TV. An 8K panel alone does not establish the rendering resolution of a web app.

Set the gallery container's UID and GID to an account that can read the pictures and write profiles in the chosen directories. Adapt the following example to your network. Keep the service on a trusted LAN, allow TCP 18766 only from the TV in each active host firewall, and disable external port forwarding. The service uses unencrypted local HTTP, an IP allowlist, a separate key for folder and profile requests and scoped URLs for image reads.

```bash
umask 077
mkdir -p ~/.local/share/deambient
test -f ~/.local/share/deambient/art.key || openssl rand -hex 32 > ~/.local/share/deambient/art.key
cat > gallery/.env <<'ENV'
ART_BIND=192.168.1.10
ART_TV=192.168.1.20
ART_DIRECTORY=/srv/media
ART_SHARE=Media
ART_PORT=18766
ENV
(cd gallery && docker compose up -d --build)
```

The first mount appears under the name in `ART_SHARE`. Use a single directory name. Add other shares in `gallery/compose.override.yaml` with unique names, for example

```yaml
services:
  gallery:
    volumes:
      - /srv/photos:/shares/Photos
```

Run `(cd gallery && docker compose up -d --build)` to apply changes. Only mount data intended for this TV. Avoid mounting system directories. Keep share names stable. When upgrading from 1.12 with a broader mount, set `ART_LEGACY=Media/OldFolder` in `gallery/.env` to the original folder relative to the share list. This preserves existing IDs and keeps the old client's flat list working. New clients start at the share list.

Use the universal WGT and configure the gallery on the TV or import the USB file. **Create scene → Browse server** lists folders on demand. Open a share, navigate to a folder and choose **Choose pictures**. Use Back to go up one level. Edit **Scene name** or keep the folder name, select files and confirm the layout. The name and source path are displayed separately. Renaming a scene leaves its source folder unchanged. **Edit scene** lets you change the name, selection, inclusion of new files, order, layout and mat. Selecting individual files turns off automatic inclusion. Enabling it selects the whole folder. **Settings → Picture order → Shuffle** randomizes the order. Each pass visits every image once, avoiding the previous image at the next pass or restart when there is a choice.

To link an active local scene to matching originals on the server, open **Edit scene → Connect to server folder**. Choose a folder and select **Use this folder**. This requires all selected filenames to match and creates a new profile without replacing existing ones. No pictures are copied or moved. Built-in scenes can be renamed under **Settings → Scene name**.

The first scene for each writable USB or server folder uses `deambient.json`. Additional scenes use `deambient-mio-<id>.json`. Built-in scenes use `documents/deambient-<id>.json` on the TV where supported. The app also keeps its local settings. If a USB device is unavailable or read-only, the TV retains them locally. Temporary server failures trigger retries for the active scene. Only a successful read or confirmed save shows **Synced**. A server save keeps the previous file as `.bak`. To import external edits, select **Reload scene file** or reopen the scene. Resolve conflicts before making more changes. The TV does not replace malformed files automatically.

All user settings in the file have menu controls. The `version` value identifies the file format. To edit by hand, start with the generated UTF-8 file. Save it as plain JSON and keep the types and menu ranges. The file includes the selected weather location and local player address. It contains no access keys.

| JSON fields | TV controls |
| --- | --- |
| `name`, `files`, `includeNew` | Edit scene, including the file picker and manual reordering |
| `layout`, `mat` | Fullscreen, frame or wall and white, cream or black mat |
| `order`, `intervalSeconds` | Picture order (`sequence`, `shuffle`, `name`, `reverse`) and picture interval. Zero holds the image. |
| `picture`, `dimming` | Brightness, hue, saturation, contrast, gradient, night schedule and inactivity |
| `clock`, `location` | Clock and weather, including visibility, layout, city and manual coordinates |
| `musicAssistant` | Enable, mode, track changes, duration, cover, progress, transparency, size, player, title source and server. Change the server address on the TV first to prevent a file from redirecting its credentials. |

To test, run `tests/scene_files.py` with the project Python environment. For a live gallery check, set `ART_DIRECTORY` to a test directory with JPEG files in its subfolders, set `ART_TEST_PATH` to the corresponding path beginning with the share name and run `tests/art_server.py`. It creates a temporary subfolder with copies of two JPEGs, verifies TV menu actions and JSON edits and removes the temporary folder on exit.

## Controls and saved settings

Press Right to open the menu. The **This scene only** section identifies the active scene. All artworks in a gallery share one profile.

- Image settings are stored in `ambiente.imagen.<scene-id>`.
- Music Assistant settings are stored in `ambiente.nowPlaying.<scene-id>`.
- Earlier global Music Assistant settings remain the initial defaults for scenes without a profile.
- Resetting image settings affects the active scene and preserves its Music Assistant preferences.
- Deleting a custom scene removes its local profiles. The editable file stays in the media folder.
- Clock style, visibility and weather location belong to each scene. Language and internal audio remain app-wide.

The clock and date start hidden. OK toggles them for the current scene.

The TV displays the source codec, bit depth or bitrate, sample rate and channels when supplied. Four rising bars use the same source-file thresholds as the library. No bitrate or quality is inferred for Spotify Connect. Press Pause or Play/Pause to toggle the current session. Play only resumes a paused session. Internal TV playback retains priority when selected. Enabling Music Assistant while hiding the overlay keeps remote control connected without requesting cover images.

The Music Assistant overlay is disabled initially. Once enabled, Left toggles it while viewing art. Automatic mode shows it briefly. Always mode keeps it visible during playback. Pause uses the configured timeout, and stop or connection loss hides it.

Up and Down adjust manual brightness for the active scene. Night and idle dimming remain configurable. Version 1.10.2 removes experimental ambient-light sensing because no lux values were available on the tested QN800B. Old sensor preferences are ignored and are omitted when the image profile is next saved.

## Tests

After building the public WGT, run `tests/setup.py` with the project Python interpreter to test a simulated second household, including a USB import and a browser restart. An optional path to a trusted local `deambient.txt` checks both live services without sending playback commands. Run `tests/title_sources.py` for the three metadata preferences.

Run the other tests from the repository root after building the personalized package.

```bash
~/.local/share/deambient/venv/bin/python tests/scenes.py
~/.local/share/deambient/venv/bin/python tests/picture.py
~/.local/share/deambient/venv/bin/python tests/colors.py
~/.local/share/deambient/venv/bin/python tests/transport.py
~/.local/share/deambient/venv/bin/python tests/heos.py
~/.local/share/deambient/venv/bin/python tests/ha_transport.py
~/.local/share/deambient/venv/bin/python tests/check.py --isolated
```

The first six use simulated devices. The transport test requires a local build containing the transport key. The final test reads an actual Music Assistant queue and gallery images through a separate test bridge, so it needs a populated queue, local credentials and internet access. Some tests contain deployment defaults that must be adapted for another installation.

The package verifier checks file coverage, both XML signatures and the expected author certificate. Browser tests cover scene persistence, upgrades from sensor-enabled profiles, image adjustments, remote navigation metadata handling, and explicit remote commands.

Installation, rendering, remote behavior and long-running operation still require testing on the physical TV. Chromium tests do not replace tests on the TV's Tizen engine.

## Updating and recovery

Keep the original project as an upstream remote and your own repository as the push destination. In the original development checkout, `origin` points to DeAmbient Mode and the working branch is `feature/music-assistant`.

`tools/update-music.sh` fetches `origin/main`, creates a backup branch, merges upstream changes, rebuilds and tests. Adapt its remote and branch assumptions when using a fresh clone. Resolve merge conflicts before building.

Previous packages are retained under `build/archive/`. Keep a known-working package and your signing profile before installing an update. Samsung may reject downgrades. The separately installed original app remains a fallback.

Optional scripts `tools/tv.sh` and `tools/ha-target.py` were written for a specific deployment. Set the TV address through the `TV` environment variable or `bridge/.env`. Review the Home Assistant path and app IDs before using them. They are not required for Apps2Samsung installation.
