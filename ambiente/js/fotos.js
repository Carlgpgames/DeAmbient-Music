// Busca carpetas con fotos, videos o música en la TV (biblioteca multimedia y memorias USB).
(function () {
  'use strict';

  var EXT = {
    IMAGE: /\.(jpe?g|png|webp|bmp|gif)$/i,
    VIDEO: /\.(mp4|m4v|mov|mkv|webm|ts)$/i,
    AUDIO: /\.(mp3|m4a|aac|ogg|oga|wav|flac)$/i
  };
  var TIPO = { IMAGE: 'imagen', VIDEO: 'video', AUDIO: 'audio' };
  var MAX_ARCHIVOS = 300;
  var ESPERA_MAX = 20000; // una TV que no responde no deja "Buscando…" para siempre

  function hayTizen() { return typeof window.tizen !== 'undefined'; }

  function nombreDeCarpeta(uri) {
    var partes = decodeURIComponent(String(uri || '')).replace(/\/+$/, '').split('/');
    return partes[partes.length - 1] || uri;
  }
  function sinExtension(nombre) { return String(nombre || '').replace(/\.[^.]+$/, ''); }
  // Clave para no repetir lo que ven las dos vías (biblioteca y recorrido del USB).
  function clave(uri) {
    var s = String(uri || '');
    try { s = decodeURIComponent(s); } catch (e) { /* se usa tal cual */ }
    return s.replace(/^file:\/\//, '').replace(/\/+$/, '');
  }

  // Cada carpeta: { nombre, origen: 'usb'|'tv', uri, archivos: [{ uri, titulo, tipo }] }
  // ---------- Vía 1: biblioteca multimedia de la TV (tizen.content) ----------
  function carpetasDesdeContenido(tipos, listo) {
    try {
      tizen.content.getDirectories(function (dirs) {
        var pendientes = dirs.length, resultado = [];
        if (!pendientes) { listo(null, []); return; }
        var filtros = tipos.map(function (t) { return new tizen.AttributeFilter('type', 'EXACTLY', t); });
        var filtro = filtros.length > 1 ? new tizen.CompositeFilter('UNION', filtros) : filtros[0];
        dirs.forEach(function (d) {
          tizen.content.find(function (items) {
            var archivos = items.filter(function (it) { return it.contentURI; }).map(function (it) {
              return { uri: it.contentURI, titulo: it.title || sinExtension(it.name), tipo: TIPO[it.type] || 'imagen' };
            });
            if (archivos.length) {
              resultado.push({
                nombre: d.title || nombreDeCarpeta(d.directoryURI),
                origen: d.storageType === 'EXTERNAL' ? 'usb' : 'tv',
                uri: d.directoryURI,
                archivos: archivos
              });
            }
            if (--pendientes === 0) listo(null, resultado);
          }, function () {
            if (--pendientes === 0) listo(null, resultado);
          }, d.id, filtro);
        });
      }, function (e) { listo(e); });
    } catch (e) { listo(e); }
  }

  // ---------- Vía 2: recorrer memorias USB (tizen.filesystem) ----------
  function tipoDeArchivo(nombre, tipos) {
    for (var i = 0; i < tipos.length; i++) if (EXT[tipos[i]].test(nombre)) return TIPO[tipos[i]];
    return null;
  }

  function recorrer(dir, tipos, profundidad, resultado, listo) {
    dir.listFiles(function (lista) {
      var archivos = [], subdirs = [];
      lista.forEach(function (f) {
        if (f.isDirectory) { if (f.name.charAt(0) !== '.') subdirs.push(f); return; }
        var tipo = tipoDeArchivo(f.name, tipos);
        if (tipo) archivos.push({ uri: f.toURI(), titulo: sinExtension(f.name), tipo: tipo });
      });
      if (archivos.length) resultado.push({ nombre: dir.name, origen: 'usb', path: dir.fullPath, uri: dir.toURI(), archivos: archivos });
      if (profundidad <= 0 || !subdirs.length) { listo(); return; }
      var pendientes = subdirs.length;
      subdirs.forEach(function (s) {
        recorrer(s, tipos, profundidad - 1, resultado, function () { if (--pendientes === 0) listo(); });
      });
    }, function () { listo(); });
  }

  function carpetasDesdeUsb(tipos, listo) {
    try {
      tizen.filesystem.listStorages(function (storages) {
        var usb = storages.filter(function (s) { return s.type === 'EXTERNAL' && s.state === 'MOUNTED'; });
        var resultado = [], pendientes = usb.length;
        if (!pendientes) { listo(null, []); return; }
        usb.forEach(function (s) {
          tizen.filesystem.resolve(s.label, function (raiz) {
            recorrer(raiz, tipos, 2, resultado, function () { if (--pendientes === 0) listo(null, resultado); });
          }, function () { if (--pendientes === 0) listo(null, resultado); }, 'r');
        });
      }, function (e) { listo(e); });
    } catch (e) { listo(e); }
  }

  // Une las carpetas de las dos vías sin repetir carpetas ni archivos.
  function unir(listas) {
    var porCarpeta = {}, orden = [];
    listas.forEach(function (carpetas) {
      (carpetas || []).forEach(function (c) {
        var k = clave(c.uri);
        var destino = porCarpeta[k];
        if (!destino) {
          destino = porCarpeta[k] = { nombre: c.nombre, origen: c.origen, uri: c.uri, archivos: [], vistos: {} };
          orden.push(destino);
        }
        if (c.path) destino.path = c.path;
        c.archivos.forEach(function (a) {
          var ka = clave(a.uri);
          if (destino.vistos[ka] || destino.archivos.length >= MAX_ARCHIVOS) return;
          destino.vistos[ka] = true;
          destino.archivos.push(a);
        });
      });
    });
    return orden.map(function (c) {
      c.archivos.sort(function (a, b) { return a.titulo < b.titulo ? -1 : a.titulo > b.titulo ? 1 : 0; });
      delete c.vistos;
      return c;
    });
  }

  // Carpetas con archivos de los tipos pedidos ('IMAGE', 'VIDEO', 'AUDIO'), de la biblioteca de la
  // TV y de los USB a la vez (un USB recién conectado puede no estar aún en la biblioteca).
  function buscar(tipos, listo) {
    // Para probar en la PC: window.MEDIOS_DEMO = [{ nombre, origen, uri, archivos: [{ uri, titulo, tipo }] }]
    if (!hayTizen()) {
      var demo = (window.MEDIOS_DEMO || []).map(function (c) {
        return { nombre: c.nombre, origen: c.origen, uri: c.uri, archivos: c.archivos.filter(function (a) {
          return tipos.some(function (t) { return TIPO[t] === a.tipo; });
        }) };
      }).filter(function (c) { return c.archivos.length; });
      setTimeout(function () { listo(demo); }, 300);
      return;
    }
    var resultados = [], pendientes = 2, terminado = false;
    function fin() {
      if (terminado) return;
      terminado = true;
      clearTimeout(limite);
      listo(unir(resultados));
    }
    var limite = setTimeout(fin, ESPERA_MAX);
    function parte(err, carpetas) {
      if (!err && carpetas) resultados.push(carpetas);
      if (--pendientes === 0) fin();
    }
    carpetasDesdeContenido(tipos, parte);
    carpetasDesdeUsb(tipos, parte);
  }

  // Informe técnico de lo que la app puede ver (solo se usa con settings.diagnostico).
  function diagnostico(listo) {
    var info = { tizen: hayTizen(), ua: navigator.userAgent };
    if (!hayTizen()) { listo(info); return; }
    carpetasDesdeContenido(['IMAGE', 'VIDEO'], function (err, carpetas) {
      info.contenido = err ? ('error: ' + (err.name || '') + ' ' + (err.message || err)) :
        carpetas.map(function (c) { return c.origen + ' ' + c.uri + ' (' + c.archivos.length + ')'; });
      try {
        tizen.filesystem.listStorages(function (st) {
          info.storages = st.map(function (s) { return s.label + ' ' + s.type + ' ' + s.state; });
          carpetasDesdeUsb(['IMAGE', 'VIDEO'], function (err2, usb) {
            info.usb = err2 ? ('error: ' + (err2.name || '') + ' ' + (err2.message || err2)) :
              usb.map(function (c) { return c.uri + ' (' + c.archivos.length + ')'; });
            listo(info);
          });
        }, function (e) { info.storages = 'error: ' + e.name + ' ' + e.message; listo(info); });
      } catch (e) { info.storages = 'excepción: ' + e.message; listo(info); }
    });
  }

  window.Fotos = {
    // Fotos y videos para "Crear ambiente".
    buscarMedios: function (listo) { buscar(['IMAGE', 'VIDEO'], listo); },
    buscarMusica: function (listo) { buscar(['AUDIO'], listo); },
    diagnostico: diagnostico
  };
})();
