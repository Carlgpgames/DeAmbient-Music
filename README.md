[DeAmbient Music · Installation, Bedienung und Rückfall auf gserver](README-Music.md)

# DeAmbient Mode

**An open-source replacement for Samsung's discontinued Ambient Mode, for The Frame and other Tizen TVs.**
**Un reemplazo de código abierto para el Modo Ambiente que Samsung dejó de ofrecer, para The Frame y otras TV Tizen.**

![Version](https://img.shields.io/badge/version-1.8.1-blue) ![Tizen](https://img.shields.io/badge/Tizen-5.5%20%7C%206.5-1428a0) ![License: MIT](https://img.shields.io/badge/license-MIT-green)

[English](#english) · [Español](#español)

![DeAmbient Mode on a Samsung The Frame](docs/screenshots/home.jpg)

| | |
|---|---|
| ![Gallery wall: your own photos framed with a white mat](docs/screenshots/frames-gallery.jpg) | ![Single framed piece with a cream mat](docs/screenshots/frames-single.jpg) |
| ![Your own video framed with a black mat](docs/screenshots/frames-video.jpg) | ![Art gallery: National Gallery of Art](docs/screenshots/gallery-art.jpg) |
| ![Space gallery: NASA](docs/screenshots/gallery-space.jpg) | ![Porcelain clock](docs/screenshots/clock-porcelain.jpg) |
| ![Forecast clock](docs/screenshots/clock-forecast.jpg) | ![Ring clock](docs/screenshots/clock-ring.jpg) |
| ![Soft dark clock](docs/screenshots/clock-soft-dark.jpg) | ![Chronograph clock](docs/screenshots/clock-chronograph.jpg) |
| ![Side menu](docs/screenshots/menu.jpg) | ![Ambiences grouped: landscapes, animated, art, space and your own](docs/screenshots/menu-ambiences.jpg) |
| ![Weather card with a 3-day forecast](docs/screenshots/weather-card.jpg) | ![Weather bar with a 5-day forecast](docs/screenshots/weather-bar.jpg) |
| ![Weather column with a 5-day forecast](docs/screenshots/weather-column.jpg) | ![Weather layout menu with live preview](docs/screenshots/menu-weather-layout.jpg) |
| ![Art group](docs/screenshots/menu-art.jpg) | ![Create an ambience: choose photos and videos from a USB stick](docs/screenshots/menu-create.jpg) |
| ![Create an ambience: full screen, framed or gallery wall](docs/screenshots/menu-frame-style.jpg) | ![Clock style menu with live preview](docs/screenshots/menu-clock-styles.jpg) |
| ![Music menu: radio search and stations](docs/screenshots/menu-music.jpg) | ![Dimming menu: night schedule and level, and dimming when idle](docs/screenshots/menu-dimming.jpg) |

---

## English

DeAmbient Mode is a regular TV app (it does not use Art Mode) that turns the screen into a calm ambient display: a looping nature video, a clock, the date, the weather and, if you want, background music. Everything is controlled with the TV remote.

**Current version: 1.8.1** · Tested on Samsung The Frame 32" (QN32LS03BB, Tizen 6.5) and 43" (QN43LS03TA, 2020, Tizen 5.5).

### Features

- **Ambiences**: 16 looping videos (nature: jungle waterfall, misty waterfall, Iceland, cloudy forest, foggy trees, calm sea, cloudy sky, zen sunset, galaxy, stardust; motion backgrounds: hexagon bokeh, bokeh lights, golden bokeh, particle waves, colour flow; and Christmas), each credited on screen, an animated *Aurora* background and a *Minimal* black screen.
  The videos are not inside the app: the TV downloads them the first time it's online (meanwhile they play streaming), so the package is under 1 MB and fits older TVs. The list of ambiences is updated from this repository, so new ones appear without reinstalling.
- **Art and space galleries** (no API key, public domain), shown whole over a blurred backdrop, with title, artist, date and source on screen:
  - [National Gallery of Art](https://www.nga.gov/open-access-images.html) (Washington): Landscapes, Impressionism, Sea and rivers, Still lifes and flowers, Cities and architecture.
  - [Cleveland Museum of Art](https://www.clevelandart.org/open-access): Hokusai woodblock prints, Highlighted paintings.
  - [NASA Image Library](https://images.nasa.gov): Nebulae, Galaxies, Earth from space.
- **Your own photos and videos**: create an ambience from any folder on a USB drive, choosing which photos and videos to show and how:
  - *Full screen*: a slideshow (slow zoom on photos, one per minute; each video plays to the end).
  - *Framed*: one piece at a time in a frame with a white, cream or black mat, on a softly lit wall.
  - *Gallery wall*: up to three framed pieces that change one at a time (at most one video playing, so slower TVs stay smooth).
  The frames always sit in the free area of the screen, away from the clock. Presentation and mat can be changed later from *Create ambience → My ambiences*.
- **12 clock styles**: Digital 24 h, Digital 12 h and 10 analog designs: Porcelain, Forecast (12-hour weather ring), Ring, Chronograph, Sector, Orbital, Numerals, Outline, Soft light and Soft dark.
- **Clock customization**: 7 fonts, 3 sizes, 5 screen positions, 3 date formats (long, short, with week number), show or hide the date, the weather and the song that's playing. Styles preview live as you move through the menu.
- **Weather** from [Open-Meteo](https://open-meteo.com) (no API key), in 4 layouts:
  - *Under the clock*: current conditions in one line.
  - *Card · 3 days*: a translucent card next to the clock.
  - *Bar · 5 days* and *Column · 5 days*: today (with sunrise and sunset) and the next 5 days with icons, max/min and chance of rain. They always sit on the side opposite the clock.
  Search any city with the on-screen keyboard. The forecast is kept, so it shows right away when the TV turns on.
- **Music**:
  - Internet radio: 12 built-in stations (SomaFM, Radio Paradise, Radio Swiss Jazz/Classic, lo-fi…) plus a worldwide station search powered by [Radio Browser](https://www.radio-browser.info).
  - Your MP3s: play any folder from a USB drive (MP3, M4A, AAC, OGG, WAV, FLAC).
  - The last choice resumes when the app opens.
- **Brightness and dimming**: adjust with ▲/▼, automatic night dimming (23:00–07:00 by default) and dimming after 10 minutes without using the remote. Both are configurable from the menu (**Dimming**: hours, level, delay and level when idle; 0 % = black screen).
- **Burn-in care**: the clock shifts a few pixels every minute.
- **English and Spanish** interface.

### Remote control

| Key | Action |
|---|---|
| ▶ (right) | Open the side menu |
| ▲ / ▼ | Brightness |
| OK | Show / hide the clock |
| Play/Pause | Pause or resume music |
| CH+ / CH- (or ⏭ / ⏮) | Next / previous station or song |
| Stop | Turn music off |
| Return | Exit the app |

In the menu: ▲/▼ to move, OK or ▶ to enter or choose, ◀ or Return to go back. The menu closes by itself after 30 seconds.

### Install on your TV

You need a Samsung Tizen TV on the same network as your PC, [Node.js](https://nodejs.org) 18+ and the [Tizen Studio](https://developer.tizen.org/development/tizen-studio/download) CLI. A plain Tizen author certificate is enough (no Samsung certificate needed). [ffmpeg](https://ffmpeg.org) is optional.

1. **Get the code**
   ```bash
   git clone https://github.com/dropdream/DeAmbient-Mode.git
   cd DeAmbient-Mode
   ```
   The TV downloads the videos by itself. `node tools/download-videos.js` is only needed for the preview on your PC.
2. **Turn on developer mode on the TV**: open *Apps*, type `1 2 3 4 5` with the remote (on some models through the ⚙ settings icon in Apps), switch *Developer mode* **On**, enter your PC's IP address and restart the TV.
3. **Create a certificate and a security profile** (once):
   ```bash
   tizen certificate -a ambiente -p <password> -n DeAmbient -f ambiente -- <folder>
   tizen security-profiles add -n ambiente -a <folder>/ambiente.p12 -p <password>
   ```
   Keep the `.p12` file and its password: you need the same certificate to update the app later.
4. **Install** (Windows):
   ```powershell
   powershell -ExecutionPolicy Bypass -File tools\deploy.ps1 -TvIp 192.168.1.50
   ```
   You can also save the IP in `tools/.tv-ip`. On macOS/Linux run the same steps by hand: `sdb connect <ip>`, `tizen package -t wgt -s ambiente -- <copy of ambiente/>`, `tizen install -n DeAmbient.wgt -s <ip>:26101`, `tizen run -p AmbFrame01.Ambiente -s <ip>:26101`.

The app then appears in the TV's app list as **Ambiente**.

### Customize

- `ambiente/data/catalogo.js`: the video ambiences (Pixabay links, credits, names). TVs fetch the latest version from GitHub.
- `ambiente/js/settings.js`: default city, default night hours and inactivity timeout (changeable from the menu), galleries (add your own NASA or Cleveland searches), quick cities and radio stations.
- Everything chosen from the menu is saved on the TV.
- Preview on your PC: `node tools/serve.js` → http://localhost:5180 (arrow keys, Enter and Esc act as the remote).

### Project structure

| Path | What it is |
|---|---|
| `ambiente/` | The TV app (plain HTML, CSS and JavaScript, no build step) |
| `ambiente/js/relojes.js` | Analog clock designs (SVG) |
| `ambiente/js/musica.js` | Radio and USB music player |
| `ambiente/js/cuadros.js` | Framed pieces with a mat (framed and gallery wall modes) |
| `ambiente/js/clima.js` | Weather card, bar and column |
| `ambiente/js/videos.js` · `ambiente/data/catalogo.js` | Video downloads on the TV · list of video ambiences |
| `ambiente/js/menu.js` | Side menu |
| `ambiente/js/i18n.js` | English and Spanish texts |
| `tools/deploy.ps1` | Package, install and launch on the TV |
| `tools/download-videos.js` | Download the background videos for the PC preview |
| `ambiente/js/galerias.js` · `ambiente/data/nga.js` | Art and space galleries · curated National Gallery of Art list |
| `tools/build-galleries.js` | Rebuild `nga.js` from the National Gallery of Art open data |
| `tools/serve.js` | Local preview server |
| `tools/screenshots.js` | Regenerate the README screenshots |

### Known limitations

- Photos stored in Art Mode ("My Photos") are not accessible to apps; use a USB drive.
- Spotify, YouTube Music and other streaming services can't be played inside the app.
- The TV browser is Chromium 85: new CSS/JS features may not work (see [CONTRIBUTING](CONTRIBUTING.md)).

### Contributing

Forks and pull requests are welcome: new clock styles, ambiences, translations, and reports from other TV models. See [CONTRIBUTING.md](CONTRIBUTING.md).

---

## Español

DeAmbient Mode es una app normal de la TV (no usa el Modo Arte) que convierte la pantalla en un ambiente tranquilo: un video de naturaleza en bucle, reloj, fecha, clima y, si quieres, música de fondo. Todo se maneja con el control remoto.

**Versión actual: 1.8.1** · Probada en Samsung The Frame de 32" (QN32LS03BB, Tizen 6.5) y 43" (QN43LS03TA, 2020, Tizen 5.5).

### Funciones

- **Ambientes**: 16 videos en bucle (naturaleza: cascada en la selva, cascada en la niebla, Islandia, bosque nublado, árboles en la bruma, mar en calma, cielo con nubes, atardecer zen, galaxia, polvo de estrellas; fondos en movimiento: bokeh hexagonal, luces bokeh, bokeh dorado, ondas de partículas, fluido de color; y Navidad), cada uno con su crédito en pantalla, un fondo animado *Aurora* y una pantalla negra *Minimal*.
  Los videos no vienen dentro de la app: la TV los descarga la primera vez que tiene internet (mientras tanto se ven en línea), así el paquete pesa menos de 1 MB y entra en TV antiguas. La lista de ambientes se actualiza desde este repositorio: los nuevos aparecen sin reinstalar.
- **Galerías de arte y del espacio** (sin API key, dominio público): cada obra se muestra completa sobre un fondo difuminado, con título, autor, fecha y origen en pantalla:
  - [National Gallery of Art](https://www.nga.gov/open-access-images.html) (Washington): Paisajes, Impresionismo, Mar y ríos, Naturalezas muertas y flores, Ciudades y arquitectura.
  - [Cleveland Museum of Art](https://www.clevelandart.org/open-access): Grabados de Hokusai, Pinturas destacadas.
  - [Biblioteca de imágenes de la NASA](https://images.nasa.gov): Nebulosas, Galaxias, La Tierra desde el espacio.
- **Tus fotos y videos**: crea un ambiente con cualquier carpeta de una memoria USB, eligiendo qué fotos y videos mostrar y cómo:
  - *Pantalla completa*: presentación (zoom lento en las fotos, una por minuto; cada video se ve completo).
  - *Cuadro*: una obra a la vez, enmarcada con paspartú blanco, crema o negro, sobre una pared con luz suave.
  - *Galería*: hasta tres cuadros en la pared que cambian de a uno (como mucho un video a la vez, para que las TV más lentas vayan fluidas).
  Los cuadros siempre se ubican en la zona libre de la pantalla, fuera del reloj. La presentación y el paspartú se cambian después en *Crear ambiente → Mis ambientes*.
- **12 estilos de reloj**: Digital 24 h, Digital 12 h y 10 diseños analógicos: Porcelana, Pronóstico (anillo con el clima de las próximas 12 horas), Anillo, Cronógrafo, Sector, Orbital, Números, Contorno, Relieve claro y Relieve oscuro.
- **Personalización del reloj**: 7 fuentes, 3 tamaños, 5 posiciones, 3 formatos de fecha (larga, corta, con número de semana), mostrar u ocultar fecha, clima y la canción que suena. Los estilos se previsualizan al recorrer el menú.
- **Clima** de [Open-Meteo](https://open-meteo.com) (sin API key), en 4 diseños:
  - *Bajo el reloj*: el clima de ahora en una línea.
  - *Tarjeta · 3 días*: una tarjeta translúcida junto al reloj.
  - *Barra · 5 días* y *Columna · 5 días*: hoy (con salida y puesta del sol) y los próximos 5 días con íconos, máxima/mínima y probabilidad de lluvia. Siempre van al lado opuesto del reloj.
  Busca cualquier ciudad con el teclado de la TV. El pronóstico queda guardado y se ve apenas se enciende la TV.
- **Música**:
  - Radio por internet: 12 radios incluidas (SomaFM, Radio Paradise, Radio Swiss Jazz/Classic, lo-fi…) y un buscador de radios de todo el mundo con [Radio Browser](https://www.radio-browser.info).
  - Tus MP3: reproduce cualquier carpeta de una memoria USB (MP3, M4A, AAC, OGG, WAV, FLAC).
  - La última elección vuelve a sonar al abrir la app.
- **Brillo y atenuación**: se ajusta con ▲/▼, se atenúa solo de noche (23:00–07:00 por defecto) y tras 10 minutos sin usar el control. Ambos se configuran desde el menú (**Atenuación**: horario, nivel, tiempo y nivel sin uso; 0 % = pantalla negra).
- **Cuidado de la pantalla**: el reloj se desplaza unos píxeles cada minuto.
- Interfaz en **español e inglés**.

### Control remoto

| Tecla | Acción |
|---|---|
| ▶ (derecha) | Abre el menú lateral |
| ▲ / ▼ | Brillo |
| OK | Muestra u oculta el reloj |
| Play/Pausa | Pausa o reanuda la música |
| CH+ / CH- (o ⏭ / ⏮) | Radio o canción siguiente / anterior |
| Stop | Apaga la música |
| Return | Sale de la app |

En el menú: ▲/▼ para moverse, OK o ▶ para entrar o elegir, ◀ o Return para volver. El menú se cierra solo a los 30 segundos.

### Instalar en tu TV

Necesitas una TV Samsung con Tizen en la misma red que tu PC, [Node.js](https://nodejs.org) 18+ y la CLI de [Tizen Studio](https://developer.tizen.org/development/tizen-studio/download). Basta un certificado de autor Tizen común (no hace falta el de Samsung). [ffmpeg](https://ffmpeg.org) es opcional.

1. **Descarga el código**
   ```bash
   git clone https://github.com/dropdream/DeAmbient-Mode.git
   cd DeAmbient-Mode
   ```
   La TV descarga los videos sola. `node tools/download-videos.js` solo hace falta para la vista previa en la PC.
2. **Activa el modo desarrollador en la TV**: abre *Apps*, escribe `1 2 3 4 5` con el control (en algunos modelos desde el ícono ⚙ de Apps), activa *Modo desarrollador*, ingresa la IP de tu PC y reinicia la TV.
3. **Crea un certificado y un perfil de seguridad** (una sola vez):
   ```bash
   tizen certificate -a ambiente -p <contraseña> -n DeAmbient -f ambiente -- <carpeta>
   tizen security-profiles add -n ambiente -a <carpeta>/ambiente.p12 -p <contraseña>
   ```
   Guarda el `.p12` y su contraseña: para actualizar la app se necesita el mismo certificado.
4. **Instala** (Windows):
   ```powershell
   powershell -ExecutionPolicy Bypass -File tools\deploy.ps1 -TvIp 192.168.1.50
   ```
   También puedes guardar la IP en `tools/.tv-ip`. En macOS/Linux haz los mismos pasos a mano: `sdb connect <ip>`, `tizen package -t wgt -s ambiente -- <copia de ambiente/>`, `tizen install -n DeAmbient.wgt -s <ip>:26101`, `tizen run -p AmbFrame01.Ambiente -s <ip>:26101`.

La app aparece en la lista de apps de la TV como **Ambiente**.

### Personalizar

- `ambiente/data/catalogo.js`: los ambientes de video (enlaces de Pixabay, créditos, nombres). Las TV buscan la última versión en GitHub.
- `ambiente/js/settings.js`: ciudad inicial, horario nocturno y tiempo de inactividad por defecto (se cambian desde el menú), galerías (puedes sumar tus propias búsquedas de la NASA o de Cleveland), ciudades rápidas y radios.
- Todo lo que eliges en el menú queda guardado en la TV.
- Vista previa en la PC: `node tools/serve.js` → http://localhost:5180 (las flechas, Enter y Esc hacen de control remoto).

### Estructura

| Ruta | Qué es |
|---|---|
| `ambiente/` | La app de la TV (HTML, CSS y JavaScript, sin compilación) |
| `ambiente/js/relojes.js` | Diseños de relojes analógicos (SVG) |
| `ambiente/js/musica.js` | Reproductor de radio y música USB |
| `ambiente/js/cuadros.js` | Cuadros con paspartú (modos cuadro y galería) |
| `ambiente/js/clima.js` | Tarjeta, barra y columna del clima |
| `ambiente/js/videos.js` · `ambiente/data/catalogo.js` | Descarga de videos en la TV · lista de ambientes de video |
| `ambiente/js/menu.js` | Menú lateral |
| `ambiente/js/i18n.js` | Textos en español e inglés |
| `tools/deploy.ps1` | Empaqueta, instala y abre la app en la TV |
| `tools/download-videos.js` | Descarga los videos de fondo para la vista previa en la PC |
| `ambiente/js/galerias.js` · `ambiente/data/nga.js` | Galerías de arte y espacio · lista curada de la National Gallery of Art |
| `tools/build-galleries.js` | Regenera `nga.js` desde los datos abiertos de la National Gallery of Art |
| `tools/serve.js` | Servidor de vista previa |
| `tools/screenshots.js` | Vuelve a generar las capturas del README |

### Limitaciones conocidas

- Las fotos guardadas en el Modo Arte ("Mis fotos") no son accesibles para las apps; usa una memoria USB.
- Spotify, YouTube Music y otros servicios de streaming no se pueden reproducir dentro de la app.
- El navegador de la TV es Chromium 85: funciones nuevas de CSS/JS pueden no funcionar (ver [CONTRIBUTING](CONTRIBUTING.md)).

### Colaborar

Los forks y pull requests son bienvenidos: nuevos relojes, ambientes, traducciones y pruebas en otros modelos de TV. Lee [CONTRIBUTING.md](CONTRIBUTING.md).

---

## Credits / Créditos

- Created by / Creado por **ECEDO** · 2026
- Background videos / Videos de fondo: [Pixabay](https://pixabay.com/videos/) (Pixabay Content License, downloaded separately / se descargan aparte) by / de [favorisxp](https://pixabay.com/users/favorisxp-7789641/), [tommyvideo](https://pixabay.com/users/tommyvideo-3092371/), [mario_krimer](https://pixabay.com/users/mario_krimer-34815979/), [amit_artios](https://pixabay.com/users/amit_artios-34265881/), [olenchic](https://pixabay.com/users/olenchic-16658974/) and / y [motionvision](https://pixabay.com/users/motionvision-8194567/). Each video's page is listed in / La página de cada video está en `ambiente/data/catalogo.js`.
- Art / Arte: [National Gallery of Art](https://www.nga.gov/open-access-images.html) and [Cleveland Museum of Art](https://www.clevelandart.org/open-access) open access (CC0) · Space / Espacio: [NASA Image and Video Library](https://images.nasa.gov) (NASA does not endorse this project / la NASA no respalda este proyecto)
- Weather / Clima: [Open-Meteo](https://open-meteo.com) · Radio directory / Directorio de radios: [Radio Browser](https://www.radio-browser.info)
- Fonts / Fuentes: Josefin Sans, Cormorant Garamond, Playfair Display, Quicksand, Bebas Neue, Space Mono — SIL Open Font License ([OFL.txt](ambiente/fonts/OFL.txt))

DeAmbient Mode is an independent project, not affiliated with or endorsed by Samsung. "Samsung", "The Frame" and "Tizen" are trademarks of their respective owners.
DeAmbient Mode es un proyecto independiente, sin relación ni respaldo de Samsung.

Code license / Licencia del código: [MIT](LICENSE).
