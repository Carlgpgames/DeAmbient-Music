// Takes the README screenshots (1920×1080) with headless Chrome/Edge.
// Toma las capturas del README (1920×1080) con Chrome/Edge sin ventana.
//
//   node tools/serve.js            (in another terminal / en otra terminal)
//   node tools/screenshots.js
//
// Needs Node 22+ (built-in WebSocket) and the videos (node tools/download-videos.js).
'use strict';

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const URL_APP = process.env.APP_URL || 'http://localhost:5180/';
const OUT = path.join(__dirname, '..', 'docs', 'screenshots');
const PORT = 9333;
const BROWSERS = [
  process.env.CHROME,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium'
].filter(Boolean);

const RADIO = { tipo: 'radio', nombre: 'Radio Paradise', detalle: '', url: 'https://stream.radioparadise.com/mp3-128' };
const RELOJ = { tipo: 'digital', fuente: 'sistema', tamano: 'mediano', posicion: 'abajo-izq', fecha: true, clima: true, musica: true };
const reloj = (r) => Object.assign({}, RELOJ, r);

// Own ambiences for the framed shots: public-domain paintings (NGA) + a bundled video.
// Ambientes propios para las capturas de cuadros: pinturas de dominio público (NGA) + un video.
const propio = (id, nombre, modo, paspartu, coleccion, n, video) => ({ id, nombre, modo, paspartu, coleccion, n, video });
// Fake USB folder for the "Create ambience" wizard / carpeta de USB simulada para el asistente.
const MIOS = [
  propio('mio-galeria', 'Living room wall', 'galeria', 'blanco', 'impresionismo', 6),
  propio('mio-cuadro', 'Marinas', 'cuadro', 'crema', 'marinas', 3),
  propio('mio-negro', 'Sea', 'cuadro', 'negro', null, 0, 'videos/mar.mp4')
];
const DEMO_USB = { nombre: 'Vacaciones 2026', origen: 'usb', coleccion: 'paisajes', n: 9, videos: ['videos/mar.mp4', 'videos/bosque.mp4'] };

// Each shot: saved settings (localStorage) + remote-control keys to press.
const SHOTS = [
  { name: 'home', idioma: 'en', escena: 'cascada', reloj: reloj({}), musica: RADIO },
  { name: 'clock-porcelain', idioma: 'en', escena: 'niebla', reloj: reloj({ tipo: 'porcelana', posicion: 'centro' }) },
  { name: 'clock-forecast', idioma: 'en', escena: 'islandia', reloj: reloj({ tipo: 'pronostico', posicion: 'abajo-der' }) },
  { name: 'clock-ring', idioma: 'en', escena: 'galaxia', reloj: reloj({ tipo: 'anillo', posicion: 'centro' }), musica: RADIO },
  { name: 'clock-soft-dark', idioma: 'es', escena: 'bosque', reloj: reloj({ tipo: 'neumorfico-oscuro', fuente: 'quicksand' }) },
  { name: 'clock-chronograph', idioma: 'es', escena: 'atardecer', reloj: reloj({ tipo: 'cronografo', posicion: 'abajo-der', fuente: 'cormorant' }) },
  { name: 'gallery-art', idioma: 'en', escena: 'nga-impresionismo', reloj: reloj({ fuente: 'cormorant' }) },
  { name: 'gallery-space', idioma: 'en', escena: 'nasa-nebulosas', reloj: reloj({ tipo: 'orbital', posicion: 'abajo-der' }) },
  { name: 'frames-gallery', idioma: 'en', escena: 'mio-galeria', reloj: reloj({ tipo: 'porcelana', posicion: 'abajo-izq' }),
    mios: [propio('mio-galeria', 'Living room wall', 'galeria', 'blanco', 'impresionismo', 6)] },
  { name: 'frames-single', idioma: 'es', escena: 'mio-cuadro', reloj: reloj({ posicion: 'abajo-der', fuente: 'cormorant' }),
    mios: [propio('mio-cuadro', 'Marinas', 'cuadro', 'crema', 'marinas', 3)] },
  { name: 'frames-video', idioma: 'en', escena: 'mio-negro', reloj: reloj({ tipo: 'anillo', posicion: 'abajo-izq' }),
    mios: [propio('mio-negro', 'Sea', 'cuadro', 'negro', null, 0, 'videos/mar.mp4')] },
  { name: 'weather-card', idioma: 'es', escena: 'islandia', reloj: reloj({ diseno: 'tarjeta' }) },
  { name: 'weather-bar', idioma: 'en', escena: 'cascada', reloj: reloj({ diseno: 'barra' }) },
  { name: 'weather-bar-bottom', idioma: 'es', escena: 'atardecer', reloj: reloj({ diseno: 'barra', posicion: 'arriba-der', formatoFecha: 'semana' }) },
  { name: 'weather-column', idioma: 'en', escena: 'bosque', reloj: reloj({ diseno: 'columna', formatoFecha: 'corta' }) },
  { name: 'weather-column-left', idioma: 'es', escena: 'nubes', reloj: reloj({ diseno: 'columna', posicion: 'abajo-der', tipo: 'porcelana' }) },
  { name: 'weather-column-frames', idioma: 'en', escena: 'mio-galeria', reloj: reloj({ diseno: 'columna', posicion: 'abajo-izq' }),
    mios: [propio('mio-galeria', 'Living room wall', 'galeria', 'blanco', 'impresionismo', 6)] },
  { name: 'weather-column-menu', idioma: 'es', escena: 'nubes', reloj: reloj({ diseno: 'columna', posicion: 'abajo-der' }), keys: [39] },
  { name: 'menu-weather-layout', idioma: 'es', escena: 'islandia', reloj: reloj({ diseno: 'tarjeta' }),
    keys: [39, 40, 40, 40, 13, 40, 40, 40, 40, 40, 40, 40, 13, 40, 40] },
  { name: 'weather-bar-menu', idioma: 'en', escena: 'cascada', reloj: reloj({ diseno: 'barra' }), keys: [39] },
  { name: 'menu', idioma: 'en', escena: 'atardecer', reloj: reloj({ posicion: 'abajo-der' }), musica: RADIO, keys: [39] },
  { name: 'menu-ambiences', idioma: 'en', escena: 'nga-paisajes', reloj: reloj({ posicion: 'abajo-der' }), mios: MIOS, keys: [39, 13] },
  { name: 'menu-art', idioma: 'en', escena: 'nga-impresionismo', reloj: reloj({ posicion: 'abajo-der' }), mios: MIOS, keys: [39, 13, 13] },
  { name: 'menu-create', idioma: 'en', escena: 'bosque', reloj: reloj({ posicion: 'abajo-der' }), demo: true,
    keys: [39, 40, 13, 'wait', 13] },
  { name: 'menu-frame-style', idioma: 'en', escena: 'bosque', reloj: reloj({ posicion: 'abajo-der' }), demo: true,
    keys: [39, 40, 13, 'wait', 13, 13, 40] },
  { name: 'menu-music', idioma: 'es', escena: 'cascada', reloj: reloj({ posicion: 'abajo-der' }), musica: RADIO, keys: [39, 40, 40, 13, 38, 38, 38, 38, 38, 38, 38] },
  { name: 'menu-dimming', idioma: 'en', escena: 'cascada', reloj: reloj({ posicion: 'abajo-der' }), keys: [39, 40, 40, 40, 40, 13] },
  { name: 'menu-clock-styles', idioma: 'en', escena: 'arboles', reloj: reloj({ posicion: 'centro' }),
    keys: [39, 40, 40, 40, 13, 13, 40, 40, 40, 40, 40, 40, 40] }
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  };
  const send = (method, params = {}) => new Promise((ok, fail) => {
    const n = ++id;
    pending.set(n, (msg) => (msg.error ? fail(new Error(method + ': ' + msg.error.message)) : ok(msg.result)));
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  return { send, close: () => ws.close() };
}

async function main() {
  const exe = BROWSERS.find((b) => fs.existsSync(b));
  if (!exe) throw new Error('Chrome/Edge not found: set CHROME=/path/to/chrome');
  fs.mkdirSync(OUT, { recursive: true });

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'deambient-shots-'));
  const browser = spawn(exe, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
    '--window-size=1920,1080', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required',
    'about:blank'], { stdio: 'ignore' });

  try {
    let target;
    for (let i = 0; i < 50 && !target; i++) {
      await wait(200);
      try {
        const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
        target = list.find((t) => t.type === 'page');
      } catch (e) { /* still starting */ }
    }
    if (!target) throw new Error('Could not connect to the browser');
    const c = await cdp(target.webSocketDebuggerUrl);
    await c.send('Page.enable');
    await c.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    const run = async (expr) => (await c.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value;

    await c.send('Page.navigate', { url: URL_APP });
    await wait(1500);

    const solo = process.env.ONLY ? process.env.ONLY.split(',') : null; // ONLY=home,menu
    for (const s of SHOTS.filter((x) => !solo || solo.includes(x.name))) {
      await run(`(() => {
        localStorage.clear();
        const set = (k, v) => localStorage.setItem('ambiente.' + k, JSON.stringify(v));
        set('idioma', ${JSON.stringify(s.idioma)});
        set('escena', ${JSON.stringify(s.escena)});
        set('reloj', ${JSON.stringify(s.reloj)});
        set('musica', ${JSON.stringify(s.musica || null)});
        set('brillo', 1);
        const nga = (col, n) => ((window.GALERIAS_NGA || {})[col] || []).slice(0, n)
          .map((o) => ({ uri: 'https://api.nga.gov/iiif/' + o[0] + '/full/!1200,1200/0/default.jpg', tipo: 'imagen' }));
        set('misAmbientes', ${JSON.stringify(s.mios || [])}.map((a) => ({ id: a.id, nombre: a.nombre, uri: 'demo', modo: a.modo,
          paspartu: a.paspartu, items: (a.coleccion ? nga(a.coleccion, a.n) : []).concat(a.video ? [{ uri: a.video, tipo: 'video' }] : []) })));
      })()`);
      await c.send('Page.reload', { ignoreCache: true });
      await wait(1500);
      // Wait for the video and the weather, then hide the startup hint.
      await run(`new Promise((ok) => { const t0 = Date.now(); (function check() {
        const v = document.getElementById('video'), clima = document.getElementById('clima-temp');
        const b = document.body.classList;
        const listo = v.classList.contains('listo') || (b.contains('tipo-fotos') && document.querySelector('.foto.visible')) ||
          (b.contains('tipo-cuadros') && document.querySelectorAll('.cuadro.visible').length >= Math.min(3, ${(s.mios && s.mios[0] && (s.mios[0].modo === 'galeria' ? 3 : 1)) || 1}));
        if ((listo && clima.textContent) || Date.now() - t0 > 45000) ok(true); else setTimeout(check, 250);
      })(); })`);
      await run(`document.getElementById('aviso').style.display = 'none'; document.getElementById('contenido').style.transition = 'none'; document.getElementById('contenido').style.transform = 'none'`);
      if (s.demo) {
        await run(`(() => { const u = ${JSON.stringify(DEMO_USB)};
          const fotos = ((window.GALERIAS_NGA || {})[u.coleccion] || []).slice(0, u.n).map((o, i) => ({
            uri: 'https://api.nga.gov/iiif/' + o[0] + '/full/!1200,1200/0/default.jpg', titulo: 'IMG_' + (2041 + i) + '.jpg', tipo: 'imagen' }));
          const videos = u.videos.map((v, i) => ({ uri: v, titulo: 'VID_' + (3107 + i) + '.mp4', tipo: 'video' }));
          window.MEDIOS_DEMO = [{ nombre: u.nombre, origen: u.origen, uri: 'demo', archivos: videos.concat(fotos) }];
        })()`);
      }
      for (const k of s.keys || []) {
        if (k === 'wait') { await wait(900); continue; }
        await run(`document.dispatchEvent(new KeyboardEvent('keydown', { keyCode: ${k}, bubbles: true }))`);
        await wait(120);
      }
      await wait(s.keys ? 900 : 3500);
      const shot = await c.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
      const file = path.join(OUT, s.name + '.jpg');
      fs.writeFileSync(file, Buffer.from(shot.data, 'base64'));
      console.log('✓', path.relative(process.cwd(), file));
    }
    c.close();
  } finally {
    browser.kill();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
