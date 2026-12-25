// Música de fondo: radios por internet y MP3 desde una memoria USB.
(function () {
  'use strict';

  var App = window.App;
  var S = window.AMBIENTE || {};
  var $ = function (id) { return document.getElementById(id); };

  function leer() {
    try { return JSON.parse(localStorage.getItem('ambiente.musica')); } catch (e) { return null; }
  }
  function guardar(v) {
    try { localStorage.setItem('ambiente.musica', JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ }
  }

  // An old saved station is not permission to start the TV player.
  var habilitada = false;
  try { habilitada = localStorage.getItem('ambiente.audioEnabled') === 'true'; } catch (ignore) {}
  var audio = new Audio();
  audio.preload = 'none';
  audio.volume = typeof S.volumenMusica === 'number' ? S.volumenMusica : 0.8;

  // fuente: { tipo: 'radio', nombre, detalle, url }
  //       | { tipo: 'usb', nombre, uri, archivos: [{ uri, titulo }], indice }
  var fuente = null;
  var pausada = false;
  var reintentos = 0, temporizadorReintento = null;

  function radios() { return S.radios || []; }

  function tituloActual() {
    if (!fuente) return '';
    if (fuente.tipo === 'usb') {
      var a = fuente.archivos[fuente.indice];
      return a ? a.titulo : fuente.nombre;
    }
    return fuente.nombre;
  }

  function pintar() {
    var sonando = !!fuente && !pausada;
    document.body.classList.toggle('con-musica', !!fuente);
    document.body.classList.toggle('musica-pausada', !!fuente && pausada);
    $('musica-nombre').textContent = fuente ? tituloActual() + (pausada ? ' · ' + App.t().pausada : '') : '';
    if (App.encuadrar) App.encuadrar(); // la línea de música cambia el alto del reloj
    return sonando;
  }

  function cargar() {
    clearTimeout(temporizadorReintento);
    if (!fuente) return;
    var src = fuente.tipo === 'usb' ? fuente.archivos[fuente.indice].uri : fuente.url;
    audio.src = src;
    var p = audio.play();
    if (p && p.catch) p.catch(function () { /* el error lo maneja el evento 'error' */ });
    pintar();
  }

  var vigilante = null; // detecta una radio que se quedó cargando sin sonar
  function vigilar() {
    clearTimeout(vigilante);
    if (!fuente || pausada || fuente.tipo !== 'radio') return;
    vigilante = setTimeout(function () { fallaRadio(); }, 20000);
  }

  // Radio: una caída de red o del servidor no la apaga; reintenta cada vez más espaciado
  // (3 s, 6 s, 12 s… hasta 5 min) mientras siga elegida.
  function fallaRadio() {
    clearTimeout(vigilante);
    clearTimeout(temporizadorReintento);
    if (!fuente || pausada || fuente.tipo !== 'radio') return;
    reintentos++;
    if (reintentos === 3) App.aviso(App.t().errorRadio(fuente.nombre), 4000);
    var espera = Math.min(300000, 3000 * Math.pow(2, reintentos - 1));
    temporizadorReintento = setTimeout(cargar, espera);
  }

  audio.addEventListener('playing', function () {
    clearTimeout(vigilante);
    reintentos = 0;
    pintar();
  });
  audio.addEventListener('waiting', vigilar);
  audio.addEventListener('stalled', vigilar);
  audio.addEventListener('ended', function () {
    if (!fuente) return;
    if (fuente.tipo === 'usb') siguiente(true);
    else fallaRadio(); // el servidor cerró la transmisión
  });
  audio.addEventListener('error', function () {
    if (!fuente || pausada) return;
    if (fuente.tipo === 'usb') {
      // Archivo ilegible (o USB retirado): salta, pero sin dar vueltas infinitas.
      if (++reintentos < fuente.archivos.length) siguiente(true);
      else { App.aviso(App.t().errorRadio(fuente.nombre), 4000); detener(true); }
      return;
    }
    fallaRadio();
  });
  // Volvió la red: reconecta de inmediato en vez de esperar el próximo reintento.
  window.addEventListener('online', function () {
    if (fuente && !pausada && fuente.tipo === 'radio' && reintentos > 0) cargar();
  });

  function reproducir(f, sinAviso) {
    if (!habilitada) return;
    fuente = f;
    pausada = false;
    reintentos = 0;
    guardar(f);
    cargar();
    if (!sinAviso) App.aviso('♪ ' + tituloActual(), 3000);
  }

  // conservar: deja guardada la elección para reintentar al volver a abrir la app (p. ej. sin red).
  function detener(conservar) {
    clearTimeout(temporizadorReintento);
    clearTimeout(vigilante);
    fuente = null;
    pausada = false;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    if (conservar !== true) guardar(null);
    pintar();
  }

  function pausar() {
    if (!fuente || pausada) return;
    pausada = true;
    clearTimeout(temporizadorReintento);
    clearTimeout(vigilante);
    audio.pause();
    pintar();
    App.aviso('❚❚ ' + App.t().pausada);
  }

  function reanudar() {
    if (!fuente) {
      // Sin música elegida: empieza con la primera radio de la lista.
      if (radios().length) reproducir(radioComoFuente(radios()[0]));
      return;
    }
    if (!pausada) return;
    pausada = false;
    if (fuente.tipo === 'radio') cargar(); // una radio en vivo se reconecta para no quedar atrasada
    else { var p = audio.play(); if (p && p.catch) p.catch(function () {}); }
    pintar();
    App.aviso('♪ ' + tituloActual(), 3000);
  }

  function alternar() { if (fuente && !pausada) pausar(); else reanudar(); }

  function radioComoFuente(r) {
    return { tipo: 'radio', nombre: r.nombre, detalle: r.detalle || '', url: r.url };
  }

  // CH+/CH- y ⏭/⏮: siguiente o anterior radio de la lista, o canción de la carpeta.
  function siguiente(automatico, paso) {
    paso = paso || 1;
    if (fuente && fuente.tipo === 'usb') {
      var n = fuente.archivos.length;
      fuente.indice = (fuente.indice + paso + n) % n;
      pausada = false;
      guardar(fuente);
      cargar();
      if (!automatico) App.aviso('♪ ' + tituloActual(), 3000);
      return;
    }
    var lista = radios();
    if (!lista.length) return;
    var i = -1;
    if (fuente) for (var k = 0; k < lista.length; k++) if (lista[k].url === fuente.url) i = k;
    if (i < 0) i = paso > 0 ? -1 : 0;
    reproducir(radioComoFuente(lista[(i + paso + lista.length) % lista.length]));
  }

  // ---------- Teclas multimedia del control ----------
  var TECLAS = {
    MediaPlayPause: 10252, MediaPlay: 415, MediaPause: 19, MediaStop: 413,
    ChannelUp: 427, ChannelDown: 428, MediaTrackNext: 10233, MediaTrackPrevious: 10232,
    MediaFastForward: 417, MediaRewind: 412
  };
  var teclasRegistradas = {};
  function teclasMultimedia() {
    if (!window.tizen || !tizen.tvinputdevice) return;
    Object.keys(TECLAS).forEach(function (k) {
      var activar = habilitada || (window.NowPlaying && NowPlaying.enabled() &&
        (k === 'MediaPlayPause' || k === 'MediaPause' || k === 'MediaPlay'));
      if (!!activar === !!teclasRegistradas[k]) return;
      try {
        if (activar) tizen.tvinputdevice.registerKey(k);
        else tizen.tvinputdevice.unregisterKey(k);
        teclasRegistradas[k] = activar;
      } catch (ignore) {}
    });
  }
  if (habilitada) teclasMultimedia();

  // Devuelve true si la tecla era de música.
  function tecla(codigo) {
    if (!habilitada) return false;
    switch (codigo) {
      case TECLAS.MediaPlayPause: alternar(); break;
      case TECLAS.MediaPlay: reanudar(); break;
      case TECLAS.MediaPause: pausar(); break;
      case TECLAS.MediaStop: detener(); break;
      case TECLAS.ChannelUp: case TECLAS.MediaTrackNext: case TECLAS.MediaFastForward: siguiente(false, 1); break;
      case TECLAS.ChannelDown: case TECLAS.MediaTrackPrevious: case TECLAS.MediaRewind: siguiente(false, -1); break;
      default: return false;
    }
    return true;
  }

  // ---------- Búsqueda de radios (radio-browser.info, directorio libre) ----------
  function buscarRadios(texto, listo) {
    var url = 'https://all.api.radio-browser.info/json/stations/search?limit=25&hidebroken=true' +
      '&order=clickcount&reverse=true&name=' + encodeURIComponent(texto);
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url);
    xhr.timeout = 15000;
    xhr.onload = function () {
      try {
        var vistas = {};
        var r = JSON.parse(xhr.responseText).filter(function (s) {
          var codec = String(s.codec || '').toUpperCase();
          var url = s.url_resolved || s.url;
          if (!url || !/^(MP3|AAC|AAC\+)$/.test(codec) || /\.m3u8(\?|$)/i.test(url) || vistas[url]) return false;
          vistas[url] = true;
          return true;
        }).slice(0, 12).map(function (s) {
          return {
            nombre: String(s.name || '').trim(),
            detalle: [s.countrycode, s.codec + (s.bitrate ? ' ' + s.bitrate + 'k' : '')].filter(Boolean).join(' · '),
            url: s.url_resolved || s.url
          };
        });
        listo(null, r);
      } catch (e) { listo(e); }
    };
    xhr.onerror = xhr.ontimeout = function () { listo(new Error('red')); };
    xhr.send();
  }

  window.Musica = {
    actualizarTeclas: teclasMultimedia,
    habilitada: function () { return habilitada; },
    habilitar: function (valor) {
      habilitada = valor === true;
      try { localStorage.setItem('ambiente.audioEnabled', String(habilitada)); } catch (ignore) {}
      teclasMultimedia();
      if (!habilitada) detener();
      else guardar(null); // opt-in never starts a previously saved station
    },
    actual: function () { return fuente; },
    titulo: tituloActual,
    pausada: function () { return pausada; },
    reproducirRadio: function (r) { reproducir(radioComoFuente(r)); },
    reproducirCarpeta: function (c) {
      reproducir({ tipo: 'usb', nombre: c.nombre, uri: c.uri, archivos: c.archivos, indice: 0 });
    },
    detener: detener,
    alternar: alternar,
    siguiente: function () { siguiente(false, 1); },
    anterior: function () { siguiente(false, -1); },
    tecla: tecla,
    buscarRadios: buscarRadios,
    radios: radios,
    pintar: pintar,
    // Diagnóstico: estado del reproductor.
    estado: function () {
      return { pausado: audio.paused, listo: audio.readyState, tiempo: audio.currentTime,
        error: audio.error && audio.error.code, src: audio.currentSrc };
    }
  };

  // Retoma la última música elegida al abrir la app.
  var guardada = habilitada && leer();
  if (guardada && (guardada.url || (guardada.archivos && guardada.archivos.length))) {
    if (guardada.tipo === 'usb' && !(guardada.indice < guardada.archivos.length)) guardada.indice = 0;
    reproducir(guardada, true);
  } else {
    pintar();
  }
})();
