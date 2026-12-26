// Cuadros con paspartú sobre una pared: una obra a la vez (modo 'cuadro') o varias (modo 'galeria').
// Las obras son fotos y videos del USB. Los cuadros se acomodan en la zona libre de la pantalla,
// fuera del reloj, para que el paspartú claro nunca quede detrás del texto.
// En la TV más lenta solo un video se decodifica con fluidez: nunca hay más de un video a la vez.
(function () {
  'use strict';

  var cont = document.getElementById('cuadros');
  var MOLDURA = 12;      // grosor del marco (px)
  var BORDE = 50;        // margen con el borde de la pantalla
  var AIRE = 60;         // separación con el reloj
  var SEPARACION = 70;   // entre cuadros de la galería
  var MAX_GALERIA = 3;

  var escena = null, piezas = [], deck, seg = 60;
  var gen = 0;           // cambia al iniciar/detener: descarta cargas de un ambiente anterior
  var temporizador = null, proximo = 0, fallos = 0;
  var slots = [];        // { nodo, medio, w, h, pendiente, carga }
  var cajas = [];        // zona de cada hueco de la galería

  // ---------- Carga de una obra (foto o video) ----------
  function soltar(m) {
    if (m && m.parentNode) SceneColor.remove(m.parentNode);
    if (!m || m.tagName !== 'VIDEO') return;
    m.pause();
    m.removeAttribute('src');
    try { m.load(); } catch (e) { /* libera el decodificador */ }
  }

  function reproducir(v) {
    var p = v.play();
    if (p && p.catch) p.catch(function () { /* se reintenta al poder reproducir */ });
  }

  function cargar(p, listo) {
    if (p.tipo === 'video') {
      var v = document.createElement('video');
      v.muted = true;
      v.setAttribute('muted', '');
      v.setAttribute('playsinline', '');
      v.preload = 'auto';
      var hecho = false;
      v.addEventListener('loadedmetadata', function () {
        if (hecho) return;
        hecho = true;
        listo(v, v.videoWidth || 1920, v.videoHeight || 1080);
      });
      v.addEventListener('error', function () {
        if (hecho) return;
        hecho = true;
        soltar(v);
        listo(null);
      });
      v.src = p.uri;
      return;
    }
    var img = new Image();
    img.onload = function () { listo(img, img.naturalWidth, img.naturalHeight); };
    img.onerror = function () { listo(null); };
    SceneColor.source(img, p.uri);
  }

  // ---------- Dónde caben los cuadros ----------
  // Zonas rectangulares libres alrededor del reloj (o la pantalla completa si está oculto).
  function zonasLibres() {
    // La pantalla menos la barra o columna del clima (si hay).
    var rz = (window.App && window.App.reservaClima && window.App.reservaClima()) || { arriba: 0, abajo: 0, izq: 0, der: 0 };
    var x0 = BORDE + rz.izq, y0 = BORDE + rz.arriba, x1 = 1920 - BORDE - rz.der, y1 = 1080 - BORDE - rz.abajo;
    var pantalla = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    var c = window.App && window.App.cajaReloj();
    if (!c) return [pantalla];
    var der = c.x + c.w + AIRE, abajo = c.y + c.h + AIRE;
    var zonas = [
      { x: der, y: y0, w: x1 - der, h: pantalla.h },                       // a la derecha del reloj
      { x: x0, y: y0, w: c.x - AIRE - x0, h: pantalla.h },                 // a la izquierda
      { x: x0, y: y0, w: pantalla.w, h: c.y - AIRE - y0 },                 // arriba
      { x: x0, y: abajo, w: pantalla.w, h: y1 - abajo }                    // abajo
    ].filter(function (z) { return z.w >= 320 && z.h >= 260; });
    return zonas.length ? zonas : [pantalla];
  }

  // Tamaño y posición de un cuadro (obra + paspartú + moldura) centrado en una caja.
  function encajar(w, h, caja) {
    var mat = Math.round(Math.max(22, Math.min(90, Math.min(caja.w, caja.h) * 0.075)));
    var borde = mat + MOLDURA;
    var k = Math.min((caja.w * 0.94 - 2 * borde) / w, (caja.h * 0.94 - 2 * borde) / h, 3);
    var pw = Math.max(16, Math.round(w * k)), ph = Math.max(16, Math.round(h * k));
    var fw = pw + 2 * borde, fh = ph + 2 * borde;
    return {
      pw: pw, ph: ph, mat: mat, area: pw * ph,
      x: Math.round(caja.x + (caja.w - fw) / 2),
      y: Math.round(caja.y + (caja.h - fh) / 2)
    };
  }

  // Modo cuadro: la zona libre donde la obra queda más grande.
  function mejorEncaje(w, h) {
    var mejor = null;
    zonasLibres().forEach(function (z) {
      var e = encajar(w, h, z);
      if (!mejor || e.area > mejor.area) mejor = e;
    });
    return mejor;
  }

  // Modo galería: huecos iguales en fila (o en columna si la zona es alta) dentro de la zona mayor.
  function calcularCajas(n) {
    var zona = null;
    zonasLibres().forEach(function (z) { if (!zona || z.w * z.h > zona.w * zona.h) zona = z; });
    var fila = zona.w >= zona.h;
    var largo = fila ? zona.w : zona.h;
    while (n > 1 && (largo - SEPARACION * (n - 1)) / n < 300) n--; // que no queden diminutos
    var tam = (largo - SEPARACION * (n - 1)) / n;
    var res = [];
    for (var i = 0; i < n; i++) {
      res.push(fila ?
        { x: zona.x + i * (tam + SEPARACION), y: zona.y + zona.h * 0.04, w: tam, h: zona.h * 0.92 } :
        { x: zona.x, y: zona.y + i * (tam + SEPARACION), w: zona.w, h: tam });
    }
    return res;
  }

  function ubicar(nodo, medio, e) {
    medio.style.width = e.pw + 'px';
    medio.style.height = e.ph + 'px';
    nodo.style.padding = e.mat + 'px';
    nodo.style.borderWidth = MOLDURA + 'px';
    nodo.style.left = e.x + 'px';
    nodo.style.top = e.y + 'px';
  }

  function encajeDe(i, w, h) {
    return escena.modo === 'galeria' ? encajar(w, h, cajas[i]) : mejorEncaje(w, h);
  }

  // Pone una obra en un hueco con fundido; la anterior se desvanece y se libera.
  function poner(i, medio, w, h) {
    var nodo = document.createElement('div');
    nodo.className = 'cuadro';
    var obra = document.createElement('div');
    obra.className = 'obra';
    medio.className = 'pieza';
    obra.appendChild(medio);
    nodo.appendChild(obra);
    ubicar(nodo, medio, encajeDe(i, w, h));
    cont.appendChild(nodo);
    SceneColor.attach(obra, medio, true);
    void nodo.offsetWidth;

    var viejo = slots[i];
    // En modo cuadro la obra nueva puede quedar en otro lugar (según su forma): primero se va la
    // anterior y luego aparece la nueva, para no superponer dos marcos. En la galería cada hueco
    // está fijo y se funden en el mismo sitio.
    var esperar = escena.modo === 'cuadro' && viejo && viejo.nodo;
    if (esperar) {
      var g = gen;
      setTimeout(function () { if (g === gen) nodo.classList.add('visible'); }, 1300);
    } else {
      nodo.classList.add('visible');
    }
    if (viejo && viejo.nodo) {
      var vn = viejo.nodo, vm = viejo.medio;
      if (esperar) vn.style.transition = 'opacity 1.2s ease';
      vn.classList.remove('visible');
      setTimeout(function () { soltar(vm); if (vn.parentNode) vn.parentNode.removeChild(vn); }, 2600);
    }
    slots[i] = { nodo: nodo, medio: medio, w: w, h: h, pendiente: null, carga: slots[i] ? slots[i].carga : 0 };
  }

  // ---------- Elección de la próxima obra ----------
  function hayOtroVideo(i) {
    for (var j = 0; j < slots.length; j++) {
      if (j === i || !slots[j]) continue;
      var s = slots[j];
      if ((s.medio && s.medio.tagName === 'VIDEO') || (s.pendiente && s.pendiente.tipo === 'video')) return true;
    }
    return false;
  }

  function elegir(i) {
    for (var n = 0; n < piezas.length; n++) {
      var p = deck.next();
      if (p.tipo === 'video' && escena.modo === 'galeria' && hayOtroVideo(i)) continue;
      return p;
    }
    return null; // solo quedan videos y ya hay uno a la vista: se mantiene lo que hay
  }

  // Carga la próxima obra en el hueco i. En modo cuadro, un video se ve entero y después sigue.
  function llenar(i) {
    var g = gen;
    if (!slots[i]) slots[i] = { nodo: null, medio: null, w: 0, h: 0, pendiente: null, carga: 0 };
    var p = elegir(i);
    if (!p) return;
    var n = ++slots[i].carga;
    slots[i].pendiente = p;
    cargar(p, function (m, w, h) {
      if (g !== gen || !slots[i] || n !== slots[i].carga) { soltar(m); return; }
      slots[i].pendiente = null;
      if (!m) {
        // Obra ilegible (formato no soportado o USB retirado): prueba con la siguiente.
        if (++fallos < piezas.length) llenar(i);
        return;
      }
      fallos = 0;
      deck.shown(p);
      poner(i, m, w, h);
      if (m.tagName !== 'VIDEO') return;
      var unico = piezas.length === 1;
      m.loop = escena.modo === 'galeria' || unico;
      if (escena.modo === 'cuadro' && !unico) {
        // El video marca el ritmo: al terminar, la próxima obra (como mucho 10 minutos).
        clearTimeout(temporizador);
        temporizador = setTimeout(siguienteCuadro, 600000);
        m.addEventListener('ended', function () { if (g === gen && slots[0] && slots[0].medio === m) siguienteCuadro(); });
      }
      m.addEventListener('error', function () { if (g === gen && slots[i] && slots[i].medio === m) llenar(i); });
      reproducir(m);
    });
  }

  function siguienteCuadro() {
    clearTimeout(temporizador);
    if (seg) temporizador = setTimeout(siguienteCuadro, seg * 1000);
    llenar(0);
  }

  function rotarGaleria() {
    clearTimeout(temporizador);
    if (seg) temporizador = setTimeout(rotarGaleria, seg * 1000);
    llenar(proximo);
    proximo = (proximo + 1) % cajas.length;
  }

  // ---------- API ----------
  function detener() {
    gen++;
    clearTimeout(temporizador);
    slots.forEach(function (s) { if (s) soltar(s.medio); });
    slots = [];
    cajas = [];
    cont.innerHTML = '';
    escena = null;
  }

  function iniciar(e, segundos) {
    detener();
    escena = e;
    piezas = e.piezas || [];
    seg = segundos === 0 ? 0 : segundos || 60;
    deck = SceneOrder.deck(e.id, piezas, e.order, e.modo === 'galeria' ? MAX_GALERIA : 1);
    fallos = 0;
    proximo = 0;
    cont.className = 'paspartu-' + (e.paspartu || 'blanco');
    if (!piezas.length) return;
    if (e.modo === 'galeria') {
      cajas = calcularCajas(Math.min(MAX_GALERIA, piezas.length));
      var g = gen;
      // Los cuadros aparecen uno tras otro.
      cajas.forEach(function (c, i) { setTimeout(function () { if (g === gen) llenar(i); }, i * 700); });
      // Si hay más obras que huecos, cada cierto tiempo cambia una (de a una, por turnos).
      if (seg && piezas.length > cajas.length) temporizador = setTimeout(rotarGaleria, seg * 1000);
    } else {
      siguienteCuadro();
      if (piezas.length === 1) clearTimeout(temporizador); // una sola obra: queda fija
    }
  }

  // El reloj cambió de lugar o tamaño: se reacomodan los cuadros visibles sin recargarlos.
  function reubicar() {
    if (!escena) return;
    if (escena.modo === 'galeria') {
      var nuevas = calcularCajas(Math.min(MAX_GALERIA, piezas.length));
      if (nuevas.length !== cajas.length) { iniciar(escena, seg); return; }
      cajas = nuevas;
    }
    slots.forEach(function (s, i) { if (s && s.nodo) ubicar(s.nodo, s.medio, encajeDe(i, s.w, s.h)); });
  }

  function intervalo(segundos) {
    seg = segundos;
    if (!escena) return;
    if (escena.modo !== 'galeria' && slots[0] && slots[0].medio && slots[0].medio.tagName === 'VIDEO') return;
    clearTimeout(temporizador);
    if (!seg) return;
    if (escena.modo === 'galeria') {
      if (piezas.length > cajas.length) temporizador = setTimeout(rotarGaleria, seg * 1000);
    } else if (piezas.length > 1) temporizador = setTimeout(siguienteCuadro, seg * 1000);
  }

  window.Cuadros = { intervalo: intervalo, iniciar: iniciar, detener: detener, reubicar: reubicar };
})();
