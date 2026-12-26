// Galerías sin API key: arte de dominio público (National Gallery of Art, Cleveland Museum of Art)
// e imágenes de la NASA. Cada obra lleva su crédito (título, autor, fecha y origen).
(function () {
  'use strict';

  var MAX_OBRAS = 40;          // obras por galería
  var DIAS_CACHE = 7;          // se vuelve a consultar la fuente cada semana

  var NOMBRES = {
    nga: 'National Gallery of Art',
    cleveland: 'Cleveland Museum of Art',
    nasa: 'NASA'
  };

  function pedirJSON(url, listo) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url);
    xhr.timeout = 20000;
    xhr.onload = function () {
      if (xhr.status !== 200) { listo(new Error('HTTP ' + xhr.status)); return; }
      var datos;
      try { datos = JSON.parse(xhr.responseText); } catch (e) { listo(e); return; }
      listo(null, datos); // fuera del try: un error posterior no debe llamar dos veces a listo
    };
    xhr.onerror = xhr.ontimeout = function () { listo(new Error('red')); };
    xhr.send();
  }

  function barajar(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function enc(s) { return encodeURIComponent(s || ''); }
  function azar(n) { return Math.floor(Math.random() * n); }

  // ---------- National Gallery of Art (Washington): lista curada en data/nga.js ----------
  // Se genera con tools/build-galleries.js; el servidor IIIF entrega cada obra al tamaño exacto de la TV.
  function nga(g, listo) {
    var lista = (window.GALERIAS_NGA || {})[g.coleccion] || [];
    var obras = lista.map(function (o) {
      return { src: 'https://api.nga.gov/iiif/' + o[0] + '/full/!1920,1080/0/default.jpg',
        titulo: o[1], fecha: o[2], autor: o[3], fuente: NOMBRES.nga };
    });
    listo(obras.length ? null : new Error('vacio'), obras);
  }
  // ---------- Cleveland Museum of Art (Open Access, CC0) ----------
  function cleveland(g, listo) {
    var url = 'https://openaccess-api.clevelandart.org/api/artworks/?cc0=1&has_image=1&limit=100' +
      '&fields=title,creators,creation_date,images' +
      (g.tipo ? '&type=' + enc(g.tipo) : '') + (g.consulta ? '&q=' + enc(g.consulta) : '') +
      (g.destacadas ? '&highlight=1' : '');
    pedirJSON(url, function (err, r) {
      if (err || !r || !r.data) { listo(err || new Error('vacio')); return; }
      var obras = r.data.map(function (o) {
        var img = o.images || {};
        // "print" (~1500 px) se ve bien en 1080p; "web" es demasiado pequeña.
        var p = img.print && Number(img.print.filesize) < 5000000 ? img.print : img.web;
        if (!p || !p.url) return null;
        var autor = o.creators && o.creators[0] ? String(o.creators[0].description || '').split(' (')[0] : '';
        return { src: p.url, titulo: o.title, autor: autor, fecha: o.creation_date, fuente: NOMBRES.cleveland };
      }).filter(Boolean);
      listo(null, barajar(obras).slice(0, MAX_OBRAS));
    });
  }

  // ---------- NASA Image and Video Library (sin key) ----------
  function mejorImagenNasa(links) {
    var mejor = null;
    (links || []).forEach(function (l) {
      if (l.render !== 'image' || !l.width) return;
      if (l.width > 3200 || (l.size && l.size > 4000000)) return; // demasiado pesada para la TV
      if (!mejor || l.width > mejor.width) mejor = l;
    });
    return mejor && mejor.width >= 1000 ? mejor : null;
  }

  // Descarta ilustraciones, animaciones, gráficos y fotos de eventos.
  var NO_ESCENICAS = /animation|artist|illustration|concept|diagram|chart|graph|history of|touch|briefing|conference|portrait|logo|poster|patch|model|launch|ceremony|spacelab|calendar|heao|\bKSC-\d/i;

  function nasa(g, listo, pagina) {
    if (!pagina) pagina = 1 + azar(g.paginas || 1);
    var url = 'https://images-api.nasa.gov/search?media_type=image&page_size=100&q=' + enc(g.consulta) +
      '&page=' + pagina;
    pedirJSON(url, function (err, r) {
      if (err || !r || !r.collection) { listo(err || new Error('vacio')); return; }
      // Página al azar fuera de rango (la búsqueda tiene menos resultados): vuelve a la primera.
      if (!r.collection.items.length && pagina > 1) { nasa(g, listo, 1); return; }
      var tema = g.filtro ? new RegExp(g.filtro, 'i') : null;
      var obras = r.collection.items.map(function (it) {
        var d = it.data && it.data[0];
        var img = mejorImagenNasa(it.links);
        if (!d || !img || d.center === 'KSC' || NO_ESCENICAS.test(d.title + ' ' + (d.keywords || []).join(' '))) return null;
        if (tema && !tema.test(d.title + ' ' + (d.keywords || []).join(' ') + ' ' + (d.description || ''))) return null;
        return { src: img.href, titulo: d.title, autor: d.secondary_creator || d.photographer || d.center || '',
          fecha: (d.date_created || '').slice(0, 4), fuente: NOMBRES.nasa };
      }).filter(Boolean);
      listo(null, barajar(obras).slice(0, MAX_OBRAS));
    });
  }

  var FUENTES = { nga: nga, cleveland: cleveland, nasa: nasa };

  // ---------- Caché en la TV para arrancar rápido y no consultar a cada rato ----------
  function leerCache(id) {
    try { return JSON.parse(localStorage.getItem('ambiente.galeria.v3.' + id)); } catch (e) { return null; }
  }
  function guardarCache(id, obras) {
    try { localStorage.setItem('ambiente.galeria.v3.' + id, JSON.stringify({ t: Date.now(), obras: obras })); } catch (e) { /* lleno */ }
  }

  // Entrega la lista de obras de una galería: { src, titulo, autor, fecha, fuente }.
  function cargar(g, listo) {
    if (g.fuente === 'nga') { nga(g, function (err, obras) { listo(obras && obras.length ? obras : null); }); return; }
    var cache = leerCache(g.id);
    var fresca = cache && cache.obras && cache.obras.length >= 8 && Date.now() - cache.t < DIAS_CACHE * 864e5;
    if (fresca) { listo(cache.obras.slice()); return; }
    var fuente = FUENTES[g.fuente];
    if (!fuente) { listo(null); return; }
    fuente(g, function (err, obras) {
      if (!err && obras && obras.length) { guardarCache(g.id, obras); listo(obras); return; }
      // Sin conexión: usa la última lista guardada aunque sea antigua.
      listo(cache && cache.obras && cache.obras.length ? cache.obras.slice() : null);
    });
  }

  window.Galerias = {
    cargar: cargar,
    nombreFuente: function (f) { return NOMBRES[f] || f; }
  };
})();
