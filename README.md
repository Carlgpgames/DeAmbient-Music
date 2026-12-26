# DeAmbient Music

**Art and music on your Samsung TV** · [Version 1.14.0](ambiente/config.xml) · [MIT license](LICENSE)

DeAmbient Music displays artwork, photos and videos across your TV screen. Its optional Music Assistant overlay shows the current track while playback continues on your existing player.

This project builds on **[DeAmbient Mode](https://github.com/dropdream/DeAmbient-Mode) by [ECEDO (@dropdream)](https://github.com/dropdream)**. Thank you to ECEDO for creating the original Tizen app and making this extension possible through an open license.

![DeAmbient Music with a clock and a Music Assistant track overlay](docs/screenshots/deambient-music.jpg)

*Browser preview from version 1.10.1 using sample metadata.*

## Download and installation

Download the public WGT from the [latest release](https://github.com/Carlgpgames/DeAmbient-Music/releases/latest). Install it using [Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung) with developer mode enabled on your TV.

Version 1.14 supports setup on the TV with a universal WGT. Connect the local services through **Settings → Image server** and **Music Assistant → Track identification**, or choose **Import from USB** with a private `deambient.txt` at the root of the drive. See the [setup guide](README-Music.md#set-up-services-on-the-tv) for discovery, manual entry and USB export.

The app uses the ID `AmbMusic01.DeAmbientMusic` and can coexist with the original DeAmbient Mode app. Keep the same signing profile when updating an existing installation. If your installer re-signs the package, use its existing profile to preserve update compatibility.

## Features

- Full-screen art galleries, space images, animated backgrounds and USB photos or videos.
- Optional Music Assistant overlay with track title, artist, album, cover, elapsed and remaining time, a progress bar and four quality bars when source information is available.
- Per-scene image controls, including brightness, hue, saturation, contrast, night dimming, idle dimming and an optional bottom gradient.
- Per-scene Music Assistant preferences, including player, server, visibility mode, track-change behavior, duration, cover, progress, transparency and size.
- Original images from a manually selected server folder, editable JSON profiles and a remote-controlled picture order editor.
- Configurable slideshow intervals from 10 seconds to 60 minutes, plus an option to keep the current image.
- Customizable clocks and weather inherited from the original app.
- English, German and Spanish menus.

Music Assistant and internal TV audio playback are disabled on a fresh installation. The clock and date start hidden. Press OK to show them. With the local transport key and Music Assistant enabled for a scene, the Samsung remote can pause or continue the active Music Assistant queue or Spotify Connect session on the selected HEOS player. The bridge cannot select an input, change volume or start a new track.

## Scene settings

Press **Right**, select a scene, then use the **This scene only** section. The scene name stays visible in the image and Music Assistant submenus. All images within one gallery share its profile.

| Scope | Settings |
| --- | --- |
| Per scene | File selection, order, layout, image controls, slideshow timing, dimming, clock, weather location and all Music Assistant preferences |
| App-wide | Language and internal radio/USB playback |

After setting up the gallery service choose **Create scene → Browse server**, open a share and any subfolders, then select **Choose pictures**. The folder name is proposed as the scene name. The source path appears below the name even after renaming. Only folders you add become scenes. The private gallery service streams original files unchanged. See [Gallery and scene files](README-Music.md#gallery-and-scene-files) for setup, storage and format details.

Open **Settings → Picture order** to choose shuffle, custom order, reverse or alphabetical order. Set the interval under **Settings → Change picture**. In **Edit scene** you can rename the scene, select files, include future files, move pictures or change the layout. Select a picture with OK and press OK again on its new position. A manual move activates custom order.

Existing image settings are preserved when updating. Earlier global Music Assistant preferences provide the initial values for scenes without their own saved profile.

Version 1.10.2 removes the experimental light-sensor feature. On the tested Samsung QE65QN800BTXXH (2022), the app cannot obtain ambient lux readings. Manual brightness and scheduled dimming remain available.

## Remote control

| Button | While viewing art | In menus |
| --- | --- | --- |
| Right | Open the menu | Open a submenu |
| Left | Toggle the Music Assistant overlay when enabled | Go back |
| Up / Down | Adjust scene brightness | Move the selection or preview an image setting |
| Pause or Play/Pause | Pause or resume the active session | Same |
| Play | Resume a paused session | Same |
| OK | Toggle the clock | Confirm or toggle a setting |
| Return | Exit the app | Cancel a preview or go back |

Internal radio and USB playback are optional. Enable them explicitly in the internal music menu if you want the TV itself to play audio.

## Setup and development

See the [setup guide](README-Music.md) for bridge configuration, local builds, signing, tests and updates.

The repository contains the [TV app](ambiente/), the [local bridge](bridge/) and [tests](tests/). Build outputs, private keys and authentication tokens are excluded from Git.

Keep personalized packages and USB setup files private. The universal package contains no service keys.

## Credits and license

The project is based on [DeAmbient Mode 1.8.1 by ECEDO](https://github.com/dropdream/DeAmbient-Mode/tree/b1750d390dd19dce7d3665532b92b3c185afeddf). The original project provides galleries, USB scenes, clocks, weather and remote navigation. DeAmbient Music adds the Music Assistant overlay, scene profiles and additional image controls.

Code is distributed under the [MIT license](LICENSE). Copyright © 2026 ECEDO and DeAmbient Mode contributors. Other content retains its respective license.

- **Artwork and space imagery** · [National Gallery of Art](https://www.nga.gov/open-access-images.html), [Cleveland Museum of Art](https://www.clevelandart.org/open-access) and [NASA Image and Video Library](https://images.nasa.gov/).
- **Background videos** · [Pixabay](https://pixabay.com/videos/), with credits to favorisxp, tommyvideo, mario_krimer, amit_artios, olenchic and motionvision. Individual sources are listed in the [video catalog](ambiente/data/catalogo.js).
- **Fonts** · Josefin Sans, Cormorant Garamond, Playfair Display, Quicksand, Bebas Neue and Space Mono under the [SIL Open Font License](ambiente/fonts/OFL.txt).
- **Weather and radio directory** · [Open-Meteo](https://open-meteo.com/) and [Radio Browser](https://www.radio-browser.info/).

DeAmbient Music is an independent community project with no official affiliation with Samsung or NASA.
