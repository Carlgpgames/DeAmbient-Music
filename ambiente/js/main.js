(function () {
  'use strict';

  var VERSION = '1.14.0';
  var S = window.AMBIENTE || {};
  var $ = function (id) { return document.getElementById(id); };

  // ---------- Preferencias guardadas en la TV ----------
  function leer(clave, porDefecto) {
    try {
      var v = localStorage.getItem('ambiente.' + clave);
      return v === null ? porDefecto : JSON.parse(v);
    } catch (e) { return porDefecto; }
  }
  function guardar(clave, valor) {
    try { localStorage.setItem('ambiente.' + clave, JSON.stringify(valor)); } catch (e) { /* sin almacenamiento */ }
  }

  // Opciones de reloj, fecha y clima (los nombres visibles están en i18n.js).
  var OPCIONES_RELOJ = {
    tipo: ['digital', 'digital12'].concat(window.Relojes ? window.Relojes.tipos : []),
    fuente: ['sistema', 'josefin', 'cormorant', 'playfair', 'quicksand', 'bebas', 'spacemono'],
    tamano: ['pequeno', 'mediano', 'grande'],
    posicion: ['abajo-izq', 'abajo-der', 'arriba-izq', 'arriba-der', 'centro'],
    formatoFecha: ['larga', 'corta', 'semana'],
    diseno: ['linea', 'tarjeta', 'barra', 'columna']   // cómo se muestra el clima
  };
  var RELOJ_POR_DEFECTO = {
    tipo: S.formato24h === false ? 'digital12' : 'digital',
    fuente: 'sistema',
    tamano: 'mediano',
    posicion: 'arriba-izq',
    formatoFecha: 'larga',
    diseno: 'linea',
    fecha: true,
    clima: false,
    musica: true
  };
  function leerReloj(profile) {
    var r = profile || leer('reloj', {}) || {};
    if (r.tipo === 'clasico') r.tipo = 'porcelana'; // nombre usado en la versión 1.2.0
    var out = {};
    for (var k in RELOJ_POR_DEFECTO) {
      var v = r[k];
      var valido = OPCIONES_RELOJ[k] ? OPCIONES_RELOJ[k].indexOf(v) >= 0 : typeof v === 'boolean';
      out[k] = valido ? v : RELOJ_POR_DEFECTO[k];
    }
    return out;
  }

  // Atenuación de noche y por inactividad. Los valores de settings.js son los predeterminados;
  // lo elegido en el menú se guarda y manda. Horas en múltiplos de 0.5 (23.5 = 23:30), niveles en %.
  var HORAS = [], NIVELES_NOCHE = [], NIVELES_INACTIVO = [];
  for (var hh = 0; hh < 24; hh += 0.5) HORAS.push(hh);
  for (var nn = 10; nn <= 80; nn += 5) NIVELES_NOCHE.push(nn);
  for (var ni = 0; ni <= 50; ni += 5) NIVELES_INACTIVO.push(ni);
  var OPCIONES_ATENUACION = {
    desde: HORAS,
    hasta: HORAS,
    nivelNoche: NIVELES_NOCHE,
    minutos: [0, 5, 10, 15, 30, 60],   // 0 = sin atenuar por inactividad
    nivelInactivo: NIVELES_INACTIVO     // 0 = pantalla negra
  };
  // Los valores de settings.js se ajustan a la opción más cercana del menú (así siempre hay ✓).
  function masCercano(lista, v) {
    var mejor = lista[0];
    lista.forEach(function (op) { if (Math.abs(op - v) < Math.abs(mejor - v)) mejor = op; });
    return mejor;
  }
  function atenuacionPorDefecto() {
    var num = function (v) { return typeof v === 'number' && isFinite(v); };
    var O = OPCIONES_ATENUACION;
    var hora = function (v) { return masCercano(HORAS, ((v % 24) + 24) % 24); };
    var hay = num(S.nocheDesde) && num(S.nocheHasta);
    return {
      noche: hay,
      desde: hay ? hora(S.nocheDesde) : 23,
      hasta: hay ? hora(S.nocheHasta) : 7,
      // 0 o sin definir = 35 %, como antes (`S.brilloNoche || 0.35`)
      nivelNoche: masCercano(O.nivelNoche, S.brilloNoche > 0 && num(S.brilloNoche) ? S.brilloNoche * 100 : 35),
      minutos: num(S.minutosInactividad) && S.minutosInactividad > 0 ? masCercano(O.minutos.slice(1), S.minutosInactividad) : 0,
      nivelInactivo: masCercano(O.nivelInactivo, num(S.brilloInactivo) ? S.brilloInactivo * 100 : 15)
    };
  }
  function leerAtenuacion(g) {
    var def = atenuacionPorDefecto();
    var out = {};
    for (var k in def) {
      var v = g[k];
      var valido = k === 'noche' ? typeof v === 'boolean' : OPCIONES_ATENUACION[k].indexOf(v) >= 0;
      out[k] = valido ? v : def[k];
    }
    return out;
  }

  var estado = {
    reloj: leerReloj(),
    idioma: leer('idioma', S.idioma || 'es'),
    escena: leer('escena', S.escenaInicial || 'aurora'),
    ubicacion: leer('ubicacion', { nombre: S.ciudad, lat: S.latitud, lon: S.longitud }),
    imagen: null,
    atenuacion: null,
    misAmbientes: (function (a) { return Array.isArray(a) ? a : []; })(leer('misAmbientes', [])),
    panelVisible: false
  };

  function T() { return window.TEXTOS[estado.idioma] || window.TEXTOS.es; }

  // ---------- Ambientes propios (fotos y videos del USB) ----------
  // { id, nombre, uri, items: [{ uri, tipo: 'imagen'|'video' }], modo, paspartu }
  //   modo: 'pantalla' (pantalla completa), 'cuadro' (una obra enmarcada) o 'galeria' (varias en la pared)
  //   paspartu: 'blanco', 'crema' o 'negro'
  // Los creados con la versión 1.5 o anterior solo tienen `fotos` (lista de URIs).
  var MODOS = ['pantalla', 'cuadro', 'galeria'];
  var PASPARTUS = ['blanco', 'crema', 'negro'];
  function normalizarAmbiente(a) {
    if (Servers.legacy() && /^art:\/\/(?:[0-9a-f]{24}|v2_[a-zA-Z0-9_-]+)$/.test(a.uri))
      a.uri = 'art://' + Servers.legacy() + '/' + a.uri.slice(6);
    var items = Array.isArray(a.items) ? a.items : (a.fotos || []).map(function (u) { return { uri: u, tipo: 'imagen' }; });
    return {
      id: a.id, nombre: a.nombre, uri: a.uri, path:a.path, includeNew: a.includeNew === true,
      file: a.file || 'deambient.json',
      items: items.filter(function (i) { return i && typeof i.uri === 'string'; }),
      modo: MODOS.indexOf(a.modo) >= 0 ? a.modo : 'pantalla',
      paspartu: PASPARTUS.indexOf(a.paspartu) >= 0 ? a.paspartu : 'blanco'
    };
  }
  estado.misAmbientes = estado.misAmbientes.filter(function (a) { return a && a.id; }).map(normalizarAmbiente);

  estado.misAmbientes.forEach(function (a, i, all) {
    if (all.slice(0,i).some(function (other) { return other.uri === a.uri && other.file === a.file; }))
      a.file = 'deambient-' + a.id + '.json';
  });
  function propia(id) {
    return estado.misAmbientes.filter(function (a) { return a.id === id; })[0];
  }
  function resumenAmbiente(a) {
    var t = T(), f = 0, v = 0;
    a.items.forEach(function (i) { if (i.tipo === 'video') v++; else f++; });
    var partes = [t.modos[a.modo]];
    if (/^art:\/\//.test(a.uri)) partes.unshift(t.serverArt);
    if (f) partes.push(t.nFotos(f));
    if (v) partes.push(t.nVideos(v));
    return partes.join(' · ');
  }

  function escenaPropia(a) {
    var e = { id: a.id, nombre: a.nombre, propio: true, storage:SceneFiles.storage(a), detalle: resumenAmbiente(a), modo: a.modo };
    if (a.modo === 'pantalla') {
      e.tipo = 'fotos';
      e.fotos = a.items.map(function (i) { return { src: i.uri, tipo: i.tipo, name:i.name }; });
    } else {
      e.tipo = 'cuadros';
      e.piezas = a.items;
      e.paspartu = a.paspartu;
    }
    return e;
  }

  // ---------- Catálogo de ambientes ----------
  var sceneNames = leer('sceneNames', {}) || {};
  function nameScene(id, name) {
    if (name) sceneNames[id] = name;
    else delete sceneNames[id];
    guardar('sceneNames', sceneNames);
  }
  function catalogName(entry) {
    var names = T().catalog;
    return entry[estado.idioma] || (names && Object.prototype.hasOwnProperty.call(names, entry.id) && names[entry.id]) ||
      entry.en || entry.es || entry.id;
  }
  function escenas() {
    var lista = [];
    estado.misAmbientes.forEach(function (a) { lista.push(escenaPropia(a)); });
    (window.Videos ? window.Videos.lista() : []).forEach(function (v) {
      lista.push({ id: v.id, tipo: 'video', grupo: v.grupo, nombre: catalogName(v), autor: v.autor });
    });
    (S.galerias || []).forEach(function (g) {
      lista.push({ id: g.id, tipo: 'fotos', galeria: g, nombre: catalogName(g),
        detalle: (T().grupos[g.grupo] || '') + ' · ' + (window.Galerias ? window.Galerias.nombreFuente(g.fuente) : g.fuente) });
    });
    lista.push({ id: 'aurora', tipo: 'aurora', nombre: T().escenas.aurora });
    lista.push({ id: 'minimal', tipo: 'minimal', nombre: T().escenas.minimal });
    if (S.fotos && S.fotos.length) lista.push({ id: 'fotos', tipo: 'fotos', fotos: S.fotos, nombre: T().escenas.fotos });
    lista.forEach(function (entry) {
      if (!entry.propio && typeof sceneNames[entry.id] === 'string') entry.nombre = sceneNames[entry.id];
    });
    return lista;
  }
  function buscarEscena(id) {
    var l = escenas();
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return l[0];
  }

  // ---------- Reloj ----------
  function dosDigitos(n) { return n < 10 ? '0' + n : '' + n; }
  function mayuscula(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // Escribe un texto solo si cambió: reescribir cada segundo la hora (grande y con sombra)
  // obliga a la TV a repintarla aunque sea igual.
  var textos = {};
  function poner(id, texto) {
    if (textos[id] === texto) return false;
    textos[id] = texto;
    $(id).textContent = texto;
    return true;
  }

  // Semana ISO 8601 (lunes a domingo; la semana 1 es la del primer jueves del año).
  function semanaIso(d) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() + 3 - (x.getDay() + 6) % 7);
    var enero4 = new Date(x.getFullYear(), 0, 4);
    return 1 + Math.round(((x - enero4) / 86400000 - 3 + (enero4.getDay() + 6) % 7) / 7);
  }

  function textoFecha(d, t, formato) {
    var dia = d.getDay(), n = d.getDate(), mes = d.getMonth();
    if (formato === 'corta') return t.fechaCorta(t.diasCortos[dia], n, t.mesesCortos[mes]);
    if (formato === 'semana') return mayuscula(t.fechaSemana(t.dias[dia], n, t.mesesCortos[mes], semanaIso(d)));
    return mayuscula(t.fecha(t.dias[dia], n, t.meses[mes]));
  }

  function actualizarReloj() {
    var d = new Date();
    var t = T();
    var h = d.getHours();
    var sufijo = '';
    var formato24 = relojVisible.tipo !== 'digital12' && S.formato24h !== false;
    if (!formato24) {
      sufijo = h < 12 ? t.am : t.pm;
      h = h % 12 || 12;
    }
    var cambio = poner('hm', (formato24 ? dosDigitos(h) : h) + ':' + dosDigitos(d.getMinutes()));
    cambio = poner('ampm', sufijo) || cambio;
    if (window.Relojes) window.Relojes.actualizar(d, { formato24: formato24, pronostico: pronostico });
    cambio = poner('fecha', textoFecha(d, t, relojVisible.formatoFecha)) || cambio;
    if (cambio) { aplicarBrillo(); encuadrar(); } // una vez por minuto
  }

  // ---------- Apariencia del reloj, fecha y clima ----------
  // relojVisible es lo que se ve ahora: lo guardado o una vista previa desde el menú.
  var relojVisible = estado.reloj;
  var tipoMontado = null;

  function cambiarClase(prefijo, valor) {
    var c = document.body.className.split(' ').filter(function (x) { return x && x.indexOf(prefijo) !== 0; });
    c.push(prefijo + valor);
    document.body.className = c.join(' ');
  }
  function aplicarReloj(r) {
    r = r || estado.reloj;
    relojVisible = r;
    var analogico = !!(window.Relojes && window.Relojes.existe(r.tipo));
    cambiarClase('reloj-', analogico ? 'analogico' : 'digital');
    document.body.classList.toggle('con-digital', analogico && window.Relojes.tieneDigital(r.tipo));
    if (tipoMontado !== r.tipo) {
      tipoMontado = r.tipo;
      if (window.Relojes) window.Relojes.montar(analogico ? r.tipo : null, $('analogico'));
    }
    cambiarClase('fuente-', r.fuente);
    cambiarClase('tam-', r.tamano);
    cambiarClase('pos-', r.posicion);
    document.body.classList.toggle('sin-fecha', !r.fecha);
    document.body.classList.toggle('sin-clima', !r.clima);
    document.body.classList.toggle('sin-musica', !r.musica);
    actualizarReloj();
    if (r.posicion !== posicionEncuadrada) { posicionEncuadrada = r.posicion; deriva = { x: 0, y: 0 }; }
    pintarVistaClima(r);
    encuadrar('ya');
    if (escenaActiva.tipo === 'cuadros' && window.Cuadros) window.Cuadros.reubicar();
  }

  // ---------- Encuadre del reloj ----------
  // El bloque del reloj siempre queda dentro de la pantalla: si no cabe (tamaño grande, estilos
  // analógicos con hora digital, una línea larga, el menú abierto) se reduce, y con el menú abierto
  // se corre a la zona libre. Todo con transform, que mueve la GPU sin rehacer el diseño cuadro a
  // cuadro (antes se animaba el padding, lo que tironeaba en las TV más lentas).
  var MARGEN = { arriba: 110, abajo: 120, lados: 140 };
  var ANCHO_MENU = 700;  // menú (640 px) + aire
  var SANGRIA = 60;      // lo que el dibujo de la esfera puede invadir del margen
  var deriva = { x: 0, y: 0 }, posicionEncuadrada = null, ultimoEncuadre = '', cajaReloj = null;

  function escalaActual() {
    return parseFloat(getComputedStyle(document.body).getPropertyValue('--escala')) || 1;
  }

  // modo: 'ya' (sin animación), 'rapido' (menú) o nada (deriva lenta).
  function encuadrar(modo) {
    var c = $('contenido');
    var w = c.offsetWidth, h = c.offsetHeight;
    if (!w || !h) return;
    var pos = relojVisible.posicion || 'abajo-izq';
    var menu = document.body.classList.contains('menu-abierto');
    // La barra o columna del clima va al lado opuesto del reloj y le quita ese espacio (+ aire).
    var rz = reservaClima(), AIRE_CLIMA = 40;
    var mIzq = rz.izq ? rz.izq + AIRE_CLIMA : MARGEN.lados, mDer = rz.der ? rz.der + AIRE_CLIMA : MARGEN.lados;
    var mArr = rz.arriba ? rz.arriba + AIRE_CLIMA : MARGEN.arriba, mAba = rz.abajo ? rz.abajo + AIRE_CLIMA : MARGEN.abajo;
    // Con el menú abierto, una columna izquierda se corre a la derecha del menú (660 px).
    var ax = menu ? (rz.izq ? 660 + rz.izq + AIRE_CLIMA : ANCHO_MENU) : mIzq, ay = mArr;
    var aw = 1920 - mDer - ax, ah = 1080 - mAba - ay;
    moverBarraClima(rz, menu, modo);
    var e = window.Relojes && document.body.classList.contains('reloj-analogico') ?
      window.Relojes.desborde() * escalaActual() : 0;
    var k = Math.min(1, aw / w, ah / h, (aw + 2 * SANGRIA) / (w + 2 * e), (ah + 2 * SANGRIA) / (h + 2 * e));
    var sw = w * k, sh = h * k, se = e * k;
    var der = pos.indexOf('-der') > 0, centro = pos === 'centro', arriba = pos.indexOf('arriba') === 0;
    var nx = (der ? ax + aw - sw : centro ? ax + (aw - sw) / 2 : ax) + deriva.x;
    var ny = (arriba ? ay : centro ? ay + (ah - sh) / 2 : ay + ah - sh) + deriva.y;
    nx = Math.max(ax - SANGRIA + se, Math.min(nx, ax + aw + SANGRIA - se - sw));
    ny = Math.max(ay - SANGRIA + se, Math.min(ny, ay + ah + SANGRIA - se - sh));
    // Dónde queda el reloj sin el menú: los cuadros de la pared se acomodan fuera de esa zona.
    if (!menu) {
      var antes = cajaReloj;
      cajaReloj = { x: nx - se, y: ny - se, w: sw + 2 * se, h: sh + 2 * se };
      // El bloque cambió de tamaño (llegó el clima, cargó la fuente…): los cuadros se apartan.
      // La deriva anti-quemado (unos píxeles) no los mueve: cabe en el aire que dejan.
      if (antes && (Math.abs(antes.w - cajaReloj.w) > 4 || Math.abs(antes.h - cajaReloj.h) > 4 ||
          Math.abs(antes.x - cajaReloj.x) > 40 || Math.abs(antes.y - cajaReloj.y) > 40) &&
          escenaActiva && escenaActiva.tipo === 'cuadros' && window.Cuadros) {
        window.Cuadros.reubicar();
      }
    }
    var t = 'translate(' + Math.round(nx - c.offsetLeft) + 'px,' + Math.round(ny - c.offsetTop) + 'px) scale(' +
      (Math.floor(k * 1000) / 1000) + ')';
    if (t === ultimoEncuadre) return;
    ultimoEncuadre = t;
    c.style.transition = modo === 'ya' ? 'none' : modo === 'rapido' ? 'transform .35s ease' : 'transform 4s ease';
    c.style.transform = t;
  }

  function desplazarPanel() {
    // Corre el reloj unos píxeles de vez en cuando para no dejar imágenes fijas (siempre dentro
    // de los márgenes). The Frame es QLED: basta con poco.
    deriva = { x: Math.round((Math.random() - 0.5) * 24), y: Math.round((Math.random() - 0.5) * 20) };
    encuadrar();
  }

  // Nada debe desplazar la página: un foco o el teclado de la TV podrían hacerlo y descuadrar el
  // fondo y el reloj. Solo la lista del menú se desplaza.
  window.addEventListener('scroll', function (ev) {
    var el = ev.target;
    if (el && el.id === 'menu-lista') return;
    if (el && el.nodeType === 1 && (el.scrollTop || el.scrollLeft)) { el.scrollTop = 0; el.scrollLeft = 0; }
    if (window.pageXOffset || window.pageYOffset) window.scrollTo(0, 0);
    var raiz = document.scrollingElement || document.documentElement;
    if (raiz.scrollTop || raiz.scrollLeft) { raiz.scrollTop = 0; raiz.scrollLeft = 0; }
  }, true);
  if (document.fonts && document.fonts.addEventListener) {
    document.fonts.addEventListener('loadingdone', function () { ultimoEncuadre = ''; encuadrar('ya'); });
  }

  // ---------- Clima (Open-Meteo) ----------
  var ICONOS = {
    sol: '<svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="20" cy="20" r="7"/><path d="M20 3v5M20 32v5M3 20h5M32 20h5M8 8l3.5 3.5M28.5 28.5L32 32M8 32l3.5-3.5M28.5 11.5L32 8"/></svg>',
    nube: '<svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M12 30h17a7 7 0 0 0 0-14 10 10 0 0 0-19 3 5.5 5.5 0 0 0 2 11z"/></svg>',
    lluvia: '<svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 24h17a7 7 0 0 0 0-14 10 10 0 0 0-19 3 5.5 5.5 0 0 0 2 11z"/><path d="M14 29l-2 5M21 29l-2 5M28 29l-2 5"/></svg>',
    nieve: '<svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M20 4v32M6 12l28 16M6 28l28-16"/></svg>',
    tormenta: '<svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 24h17a7 7 0 0 0 0-14 10 10 0 0 0-19 3 5.5 5.5 0 0 0 2 11z"/><path d="M21 26l-4 6h6l-4 6"/></svg>',
    niebla: '<svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 14h28M4 21h32M8 28h24"/></svg>',
    parcial: '<svg width="40" height="40" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="15" cy="14" r="5.5"/><path d="M15 3v2.5M4 14h2.5M7.2 6.2l1.8 1.8M22.8 6.2L21 8"/><path d="M15 33h14a6 6 0 0 0 0-12 8.5 8.5 0 0 0-16 2.5 4.8 4.8 0 0 0 2 9.5z"/></svg>'
  };

  function describirClima(codigo, esDia) {
    if (codigo === 0) return [esDia ? 'sol' : 'nube', esDia ? 'despejado' : 'nocheDespejada'];
    if (codigo <= 2) return [esDia ? 'parcial' : 'nube', 'parcial'];
    if (codigo === 3) return ['nube', 'nublado'];
    if (codigo === 45 || codigo === 48) return ['niebla', 'niebla'];
    if (codigo >= 51 && codigo <= 57) return ['lluvia', 'llovizna'];
    if (codigo >= 61 && codigo <= 67) return ['lluvia', 'lluvia'];
    if (codigo >= 71 && codigo <= 77) return ['nieve', 'nieve'];
    if (codigo >= 80 && codigo <= 82) return ['lluvia', 'chubascos'];
    if (codigo >= 85 && codigo <= 86) return ['nieve', 'nevadas'];
    if (codigo >= 95) return ['tormenta', 'tormenta'];
    return ['nube', ''];
  }

  var ultimoClima = null;
  var pronostico = []; // próximas 12 horas: { hora, temp, icono }
  var diario = [];      // hoy y los próximos 5 días: { fecha: 'AAAA-MM-DD', dia (0-6), icono, max, min, lluvia }

  function leerDiario(daily) {
    var lista = [];
    if (!daily || !daily.time) return lista;
    for (var i = 0; i < daily.time.length && lista.length < 6; i++) {
      var p = daily.time[i].split('-');
      var lluvia = daily.precipitation_probability_max ? daily.precipitation_probability_max[i] : null;
      lista.push({
        fecha: daily.time[i],
        dia: new Date(+p[0], +p[1] - 1, +p[2]).getDay(),
        icono: describirClima(daily.weather_code[i], true)[0],
        max: daily.temperature_2m_max[i],
        min: daily.temperature_2m_min[i],
        lluvia: typeof lluvia === 'number' ? lluvia : null,
        amanecer: daily.sunrise ? String(daily.sunrise[i]).slice(11, 16) : '',
        atardecer: daily.sunset ? String(daily.sunset[i]).slice(11, 16) : ''
      });
    }
    return lista;
  }

  function leerPronostico(hourly, desfaseSeg) {
    var lista = [];
    if (!hourly || !hourly.time) return lista;
    var ahora = Date.now();
    for (var i = 0; i < hourly.time.length && lista.length < 12; i++) {
      // Hora local de la ubicación ("2026-12-02T16:00", puede ser otra zona horaria) → instante
      // real → hora en el reloj de la TV, que es el que marcan las agujas.
      var instante = Date.parse(hourly.time[i] + 'Z') - (desfaseSeg || 0) * 1000;
      if (isNaN(instante) || instante + 3600000 <= ahora) continue;
      lista.push({
        hora: new Date(instante).getHours(),
        temp: hourly.temperature_2m[i],
        icono: describirClima(hourly.weather_code[i], hourly.is_day ? hourly.is_day[i] === 1 : true)[0]
      });
    }
    return lista;
  }

  function pintarClima() {
    if (!ultimoClima) return;
    var info = describirClima(ultimoClima.weather_code, ultimoClima.is_day === 1);
    $('clima-icono').innerHTML = ICONOS[info[0]];
    $('clima-temp').textContent = Math.round(ultimoClima.temperature_2m) + '°';
    var desc = info[1] ? T().clima[info[1]] : '';
    var ciudad = estado.ubicacion && estado.ubicacion.nombre;
    $('clima-desc').textContent = desc + (ciudad ? ' · ' + ciudad : '');
    pintarVistaClima(relojVisible);
    encuadrar();
  }

  // ---------- Clima con pronóstico: tarjeta, barra o columna ----------
  function fechaIso(d) { return d.getFullYear() + '-' + dosDigitos(d.getMonth() + 1) + '-' + dosDigitos(d.getDate()); }

  // Días desde hoy (los ya pasados se descartan: datos en caché o pasada la medianoche).
  function diasVigentes() {
    var hoy = fechaIso(new Date());
    return diario.filter(function (d) { return d.fecha >= hoy; });
  }

  // El diseño que de verdad se ve: sin pronóstico (aún sin datos o sin red) queda la línea de siempre.
  function disenoEfectivo(r) {
    if (!r.clima || !ultimoClima) return 'linea';
    return r.diseno !== 'linea' && diasVigentes().length >= (r.diseno === 'tarjeta' ? 4 : 6) ? r.diseno : 'linea';
  }

  // Lado de la barra o columna: siempre opuesto al reloj.
  function ladoClima(r, diseno) {
    var pos = r.posicion || 'abajo-izq';
    if (diseno === 'barra') return pos.indexOf('abajo') === 0 ? 'arriba' : 'abajo';
    if (diseno === 'columna') return pos.indexOf('-der') > 0 ? 'izq' : 'der';
    return '';
  }

  var ALTO_BARRA = 200, ANCHO_COLUMNA = 420;
  function reservaClima() {
    var r = relojVisible, d = disenoEfectivo(r), lado = ladoClima(r, d), z = { arriba: 0, abajo: 0, izq: 0, der: 0 };
    if (lado) z[lado] = d === 'barra' ? ALTO_BARRA : ANCHO_COLUMNA;
    return z;
  }

  function hora12(hhmm) {
    if (!hhmm || relojVisible.tipo !== 'digital12') return hhmm;
    var p = hhmm.split(':'), h = +p[0];
    return (h % 12 || 12) + ':' + p[1];
  }

  var vistaActual = '';
  function pintarVistaClima(r) {
    var d = disenoEfectivo(r), lado = ladoClima(r, d);
    cambiarClase('clima-', d);
    cambiarClase('lado-', lado || 'ninguno');
    var clave = d + lado;
    var cambioLugar = clave !== vistaActual;
    vistaActual = clave;
    $('tarjeta-clima').innerHTML = '';
    $('barra-fila').innerHTML = '';
    if (d !== 'linea') {
      var t = T(), dias = diasVigentes(), info = describirClima(ultimoClima.weather_code, ultimoClima.is_day === 1);
      var hoy = dias[0] && dias[0].fecha === fechaIso(new Date()) ? dias[0] : null;
      var html = window.ClimaVista.html({
        diseno: d, t: t, iconos: ICONOS,
        actual: { icono: info[0], temp: ultimoClima.temperature_2m, desc: info[1] ? t.clima[info[1]] : '' },
        hoy: hoy,
        dias: hoy ? dias.slice(1) : dias,
        ciudad: estado.ubicacion && estado.ubicacion.nombre,
        sol: hoy && hoy.amanecer ? '↑ ' + hora12(hoy.amanecer) + '   ↓ ' + hora12(hoy.atardecer) : ''
      });
      $(d === 'tarjeta' ? 'tarjeta-clima' : 'barra-fila').innerHTML = html;
    }
    // Los cuadros de la pared se apartan de la barra o columna nueva.
    if (cambioLugar && escenaActiva && escenaActiva.tipo === 'cuadros' && window.Cuadros) {
      setTimeout(function () { window.Cuadros.reubicar(); }, 0);
    }
  }

  // La fila de la barra/columna se corre con la deriva anti-quemado; con el menú abierto, la barra se
  // reduce a la zona libre (vista previa) y la columna izquierda se corre a la derecha del menú (CSS).
  var ultimaBarra = '';
  function moverBarraClima(rz, menu, modo) {
    var fila = $('barra-fila'), t = '';
    if (rz.arriba || rz.abajo) t = 'translate(' + deriva.x + 'px,0)' + (menu ? ' scale(.66)' : '');
    else if (rz.izq || rz.der) t = 'translate(0,' + deriva.y + 'px)';
    if (t === ultimaBarra) return;
    ultimaBarra = t;
    fila.style.transition = modo === 'ya' ? 'none' : modo === 'rapido' ? 'transform .35s ease' : 'transform 4s ease';
    fila.style.transform = t;
  }

  var idClima = 0, fallosClima = 0, reintentoClima = null;
  function actualizarClima() {
    clearTimeout(reintentoClima);
    var u = estado.ubicacion;
    if (!u || typeof u.lat !== 'number' || typeof u.lon !== 'number') return;
    var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + u.lat +
      '&longitude=' + u.lon + '&current=temperature_2m,weather_code,is_day' +
      '&hourly=temperature_2m,weather_code,is_day' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset' +
      '&forecast_days=6&timezone=auto';
    var pet = ++idClima; // si se eligen dos ciudades seguidas, solo cuenta la última respuesta
    var fallo = function () {
      if (pet !== idClima) return;
      // Sin red o servicio caído: se mantiene el último dato y se reintenta en 2, 4… hasta 10 min.
      fallosClima++;
      reintentoClima = setTimeout(actualizarClima, Math.min(10, 2 * fallosClima) * 60000);
    };
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url);
    xhr.timeout = 15000;
    xhr.onload = function () {
      if (pet !== idClima) return;
      var datos = null;
      try { datos = JSON.parse(xhr.responseText); } catch (e) { /* respuesta inválida */ }
      if (xhr.status !== 200 || !datos || !datos.current) { fallo(); return; }
      fallosClima = 0;
      ultimoClima = datos.current;
      pronostico = leerPronostico(datos.hourly, datos.utc_offset_seconds);
      diario = leerDiario(datos.daily);
      guardar('climaCache', { t: Date.now(), lat: u.lat, lon: u.lon, actual: ultimoClima, diario: diario });
      pintarClima();
      actualizarReloj();
    };
    xhr.onerror = xhr.ontimeout = fallo;
    xhr.send();
  }

  // ---------- Fondo aurora (canvas a baja resolución, escalado suave) ----------
  var canvas = $('fondo');
  var ctx = canvas.getContext('2d');
  var W = canvas.width, H = canvas.height;
  var PALETAS = [
    [[34, 90, 160], [120, 60, 170], [20, 150, 140], [200, 90, 120]],
    [[200, 110, 60], [150, 50, 90], [60, 40, 120], [230, 170, 90]],
    [[30, 120, 90], [20, 80, 140], [110, 170, 120], [40, 60, 110]]
  ];
  var manchas = [];
  for (var i = 0; i < 5; i++) {
    manchas.push({
      fx: 0.00007 + Math.random() * 0.00008,
      fy: 0.00006 + Math.random() * 0.00008,
      px: Math.random() * 6.28,
      py: Math.random() * 6.28,
      r: 55 + Math.random() * 45,
      c: i % 4
    });
  }

  function mezclar(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function colorActual(indice, t) {
    var ciclo = (t / 600000) % PALETAS.length;
    var p = Math.floor(ciclo);
    var f = ciclo - p;
    f = f * f * (3 - 2 * f);
    return mezclar(PALETAS[p][indice], PALETAS[(p + 1) % PALETAS.length][indice], f);
  }

  var ultimoCuadro = 0;
  function dibujar(t) {
    requestAnimationFrame(dibujar);
    if (escenaActiva.tipo !== 'aurora' || t - ultimoCuadro < 50) return; // ~20 fps
    ultimoCuadro = t;

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#05060a';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';

    for (var i = 0; i < manchas.length; i++) {
      var m = manchas[i];
      var x = W / 2 + Math.sin(t * m.fx + m.px) * W * 0.45;
      var y = H / 2 + Math.cos(t * m.fy + m.py) * H * 0.45;
      var c = SceneColor.rgb(colorActual(m.c, t));
      var g = ctx.createRadialGradient(x, y, 0, x, y, m.r);
      var rgb = Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]);
      g.addColorStop(0, 'rgba(' + rgb + ',0.55)');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ---------- Fotos ----------
  var photoDeck, capaActiva = 'fotoA', temporizadorFotos = null, intentosFallidos = 0, cargaFoto = 0;
  var temporizadorCredito = null;

  // Crédito de la obra (galerías): título y fecha; autor y origen.
  // ms: si se indica, el crédito se oculta después de ese tiempo (videos); en galerías queda fijo.
  function mostrarCredito(item, ms) {
    var el = $('credito');
    el.classList.remove('visible');
    clearTimeout(temporizadorCredito);
    if (!item || typeof item === 'string' || !item.titulo) return;
    temporizadorCredito = setTimeout(function () {
      $('credito-titulo').textContent = item.titulo + (item.fecha ? ', ' + item.fecha : '');
      $('credito-autor').textContent = [item.autor, item.fuente].filter(Boolean).join(' · ');
      el.classList.add('visible');
      if (ms) temporizadorCredito = setTimeout(function () { el.classList.remove('visible'); }, ms);
    }, 1200);
  }

  // Fondo difuminado de las galerías: la obra se dibuja en un canvas de 32×18 que el CSS estira a
  // pantalla completa; el estirado suaviza la imagen como un desenfoque, sin filtros (que son muy
  // costosos en las TV más lentas). Una imagen de otro dominio puede dibujarse y mostrarse aunque
  // no se pueda leer el canvas.
  function dibujarFondoDifuminado(capa, img) {
    var c = capa.querySelector('canvas');
    if (!c) return;
    var ctx = c.getContext('2d');
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    var escala = Math.max(c.width / w, c.height / h); // recorte tipo "cover"
    var sw = c.width / escala, sh = c.height / escala;
    try {
      ctx.drawImage(img, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, c.width, c.height);
    } catch (e) { ctx.clearRect(0, 0, c.width, c.height); }
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.fillRect(0, 0, c.width, c.height);
  }

  // Cada elemento es una URL (fotos de settings), { src, tipo } (ambientes propios: foto o video)
  // o { src, titulo, autor, fecha, fuente } (galerías). Cada foto dura segFoto; un video, lo que dure.
  var intervalos = [0, 10, 15, 30, 60, 90, 120, 180, 300, 600, 900, 1800, 3600];
  var segFoto = 60;
  function aplicarIntervalo(reprogramar) {
    segFoto = estado.imagen.intervalo;
    document.documentElement.style.setProperty('--seg-foto', (segFoto || 60) + 's');
    document.body.classList.toggle('foto-fija', !segFoto);
    if (!reprogramar) return;
    if (escenaActiva.tipo === 'cuadros') window.Cuadros.intervalo(segFoto);
    else if (escenaActiva.tipo === 'fotos' && !videoEnPresentacion && escenaActiva.fotos) {
      programarSiguiente(segFoto * 1000);
    }
  }
  function programarSiguiente(ms) {
    clearTimeout(temporizadorFotos);
    if (ms > 0) temporizadorFotos = setTimeout(siguienteFoto, ms);
  }

  function siguienteFoto() {
    var escena = escenaActiva;
    var lista = escena.fotos || [];
    if (!lista.length) return;
    var item = photoDeck.next();
    var src = typeof item === 'string' ? item : item.src;
    programarSiguiente(escena.propio ? 90000 : 30000); // watchdog while loading, separate from the visible duration
    if (item.tipo === 'video') {
      cargaFoto++; // una foto anterior que aún esté cargando ya no debe tapar el video
      photoDeck.shown(item);
      mostrarVideoEnPresentacion(src, escena, lista);
      return;
    }
    // Solo cuenta la última carga pedida: si una foto pesada tarda y entretanto se pidió otra (o
    // se cambió de ambiente), la vieja se descarta en vez de pisar la capa visible y dejar negro.
    var n = ++cargaFoto;
    var img = new Image();
    img.onload = function () {
      if (n !== cargaFoto || escena !== escenaActiva) return;
      intentosFallidos = 0;
      photoDeck.shown(item);
      programarSiguiente(segFoto * 1000);
      mostrarCredito(item);
      terminarVideoEnPresentacion();
      var anterior = $(capaActiva);
      capaActiva = capaActiva === 'fotoA' ? 'fotoB' : 'fotoA';
      var capa = $(capaActiva);
      capa.style.backgroundImage = 'url("' + src.replace(/"/g, '%22') + '")';
      SceneColor.attach(capa, img, !!escena.galeria, escena.galeria ? dibujarFondoDifuminado : null);
      // Reinicia el zoom lento para cada foto.
      capa.classList.remove('visible');
      capa.classList.remove('saliendo');
      void capa.offsetWidth;
      capa.classList.add('visible');
      // La que sale conserva su zoom mientras se desvanece (si no, salta de tamaño).
      anterior.classList.add('saliendo');
      anterior.classList.remove('visible');
    };
    img.onerror = function () {
      // Foto ilegible (o USB retirado): salta a la siguiente sin quedar en bucle infinito.
      if (n === cargaFoto && escena === escenaActiva && ++intentosFallidos < lista.length) siguienteFoto();
    };
    SceneColor.source(img, src);
  }

  // ---------- Videos ----------
  var video = $('video');
  SceneColor.attach($('video-layer'), video, false);
  function reproducirVideo(src, enBucle) {
    video.classList.remove('listo');
    video.loop = enBucle !== false;
    if (video.getAttribute('src') !== src) video.setAttribute('src', src);
    else video.currentTime = 0;
    var p = video.play();
    if (p && p.catch) p.catch(function () { /* reintenta cuando el video esté listo */ });
  }

  // Un video dentro de una presentación propia: se ve a pantalla completa una vez y sigue la
  // próxima foto o video. Usa el mismo <video> que los ambientes de video (uno solo a la vez:
  // las TV más lentas decodifican bien un único video).
  var videoEnPresentacion = false, soltarTrasFundido = null;
  function mostrarVideoEnPresentacion(src, escena, lista) {
    clearTimeout(soltarTrasFundido);
    videoEnPresentacion = true;
    document.body.classList.add('presentacion-video');
    mostrarCredito(null);
    reproducirVideo(src, lista.length === 1); // si es el único, en bucle
    // Por si el video no termina nunca (archivo dañado): como mucho 10 minutos.
    programarSiguiente(lista.length === 1 ? 864e5 : 600000);
  }
  function terminarVideoEnPresentacion() {
    if (!videoEnPresentacion) return;
    videoEnPresentacion = false;
    document.body.classList.remove('presentacion-video');
    // La foto nueva tapa el video mientras aparece; después se libera el decodificador.
    clearTimeout(soltarTrasFundido);
    soltarTrasFundido = setTimeout(function () { if (!videoEnPresentacion && escenaActiva.tipo !== 'video') soltarVideo(); }, 3200);
  }
  video.addEventListener('playing', function () {
    if (!videoEnPresentacion) return;
    // Con el video ya en marcha se desvanece la foto anterior.
    $('fotoA').classList.remove('visible');
    $('fotoB').classList.remove('visible');
  });
  video.addEventListener('ended', function () {
    if (videoEnPresentacion && escenaActiva.tipo === 'fotos') siguienteFoto();
  });
  video.addEventListener('playing', function () { video.classList.add('listo'); });
  // Video que falta o no se puede leer (p. ej. no se descargaron los videos): en vez de pantalla
  // negra, avisa y muestra la aurora (sin guardarla: al reabrir se vuelve a intentar).
  video.addEventListener('error', function () {
    if (!video.getAttribute('src')) return;
    if (videoEnPresentacion && escenaActiva.tipo === 'fotos') {
      // Video ilegible (formato no soportado o USB retirado): pasa al siguiente.
      if (++intentosFallidos < (escenaActiva.fotos || []).length) siguienteFoto();
      return;
    }
    if (escenaActiva.tipo !== 'video') return;
    // El archivo descargado (o el de la PC) no se pudo leer: se intenta en línea antes de rendirse.
    var enLinea = window.Videos.invalidar(escenaActiva.id);
    if (enLinea && video.getAttribute('src') !== enLinea) { reproducirVideo(enLinea); return; }
    aviso(T().sinVideo, 5000);
    estado.escena = 'aurora';
    aplicarEscena();
  });
  function soltarVideo() {
    // Pausar no basta: libera el decodificador para que no compita con las fotos en TV lentas.
    if (!video.getAttribute('src')) return;
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.classList.remove('listo');
  }
  video.addEventListener('canplay', function () {
    if (escenaActiva.tipo === 'video' && video.paused) reproducir(video);
  });
  function reproducir(medio) {
    var p = medio.play();
    if (p && p.catch) p.catch(function () { /* se reintenta en 'canplay' */ });
  }

  // ---------- Aplicar ambiente ----------
  var escenaActiva = { tipo: 'aurora' };

  var avisoCarga = null, reintentoGaleria = null;

  // Pide la lista de obras; sin conexión (p. ej. la TV encendió antes que el Wi-Fi) reintenta en
  // 30 s, 1 min, 2 min… hasta 10 min, mientras siga elegida esa galería.
  function cargarGaleria(escena, empezar, intento) {
    intento = intento || 0;
    clearTimeout(avisoCarga);
    if (!intento) avisoCarga = setTimeout(function () { aviso(T().cargandoGaleria, 4000); }, 600);
    window.Galerias.cargar(escena.galeria, function (obras) {
      clearTimeout(avisoCarga);
      if (escena !== escenaActiva) return;
      if (!obras || !obras.length) {
        if (!intento) aviso(T().sinGaleria, 5000);
        reintentoGaleria = setTimeout(function () {
          if (escena === escenaActiva) cargarGaleria(escena, empezar, intento + 1);
        }, Math.min(600000, 30000 * Math.pow(2, intento)));
        return;
      }
      escena.fotos = obras;
      empezar();
    });
  }
  window.addEventListener('online', function () {
    if (escenaActiva.galeria && !escenaActiva.fotos) aplicarEscena();
  });

  function aplicarEscena(restored) {
    escenaActiva = buscarEscena(estado.escena);
    estado.escena = escenaActiva.id;
    SceneColor.remove($('fotoA'));
    SceneColor.remove($('fotoB'));
    cargarImagen();
    escenaActiva.order = estado.imagen.order;
    estado.reloj = leerReloj(leer('reloj.' + estado.escena, null));
    var location = leer('ubicacion.' + estado.escena, null) ||
      leer('ubicacion', {nombre:S.ciudad, lat:S.latitud, lon:S.longitud});
    if (location.lat !== estado.ubicacion.lat || location.lon !== estado.ubicacion.lon) {
      estado.ubicacion = location;
      if (window.NowPlaying) actualizarClima();
    } else estado.ubicacion = location;
    estado.panelVisible = leer('panel.' + estado.escena, false) === true;
    document.body.classList.toggle('oculto', !estado.panelVisible);
    if (window.NowPlaying) NowPlaying.scene(estado.escena, restored === true);
    if (window.Menu) Menu.refrescar();
    cambiarClase('tipo-', escenaActiva.tipo);

    clearTimeout(temporizadorFotos);
    clearTimeout(avisoCarga);
    if (videoEnPresentacion) { videoEnPresentacion = false; document.body.classList.remove('presentacion-video'); }
    if (window.Cuadros) {
      if (escenaActiva.tipo === 'cuadros') window.Cuadros.iniciar(escenaActiva, segFoto);
      else window.Cuadros.detener();
    }
    clearTimeout(reintentoGaleria);
    cargaFoto++; // descarta fotos que aún estén cargando del ambiente anterior
    mostrarCredito(null);
    document.body.classList.toggle('modo-arte', !!escenaActiva.galeria);
    if (escenaActiva.tipo === 'fotos') {
      var empezar = function () {
        photoDeck = SceneOrder.deck(escenaActiva.id, escenaActiva.fotos, escenaActiva.order);
        intentosFallidos = 0;
        siguienteFoto();
      };
      if (escenaActiva.galeria) {
        // Mientras llega la lista, quita la obra del ambiente anterior.
        $('fotoA').classList.remove('visible');
        $('fotoB').classList.remove('visible');
        cargarGaleria(escenaActiva, empezar);
      } else {
        empezar();
      }
    }
    if (escenaActiva.tipo === 'video') {
      reproducirVideo(window.Videos.fuente(escenaActiva.id));
      window.Videos.descargarTodo(escenaActiva.id); // el que se ve, primero
      if (escenaActiva.autor) mostrarCredito({ titulo: escenaActiva.nombre, autor: escenaActiva.autor, fuente: 'Pixabay' }, 15000);
    } else {
      soltarVideo();
    }
    aplicarReloj();
    if (!restored && window.NowPlaying) SceneFiles.open(estado.escena, propia(estado.escena));
  }

  // Picture profiles use stable scene IDs, independent of the current artwork or language.
  var rangos = { brillo: [20, 100, 5], tono: [-180, 180, 5],
    saturacion: [0, 200, 5], contraste: [50, 150, 5],
    intensidad: [5, 100, 5], altura: [5, 100, 5] };
  var valoresImagen = {};
  Object.keys(rangos).forEach(function (clave) {
    var r = rangos[clave], lista = [];
    for (var v = r[0]; v <= r[1]; v += r[2]) lista.push(v);
    valoresImagen[clave] = lista;
  });

  function cargarImagen(restablecer) {
    // Use 1.8.1 preferences as read-only defaults for scenes without their own profile.
    var anterior = leer('brillo', 1);
    var perfil = restablecer ? {} : leer('imagen.' + estado.escena, {}) || {};
    var duracion = escenaActiva.galeria ? (S.segundosPorObra || 90) : (S.segundosPorFoto || 60);
    var inicial = { intervalo: intervalos.indexOf(perfil.intervalo) >= 0 ? perfil.intervalo : duracion,
      order: SceneOrder.modes.indexOf(perfil.order) >= 0 ? perfil.order :
        (escenaActiva.galeria || /^art:/.test((propia(estado.escena) || {}).uri) ? 'shuffle' : 'sequence'),
      brillo: 100, tono: 0, saturacion: 100, contraste: 100,
      sombra: perfil.sombra === true, intensidad: 55, altura: 60 };
    if (!restablecer && typeof anterior === 'number' && anterior >= .2 && anterior <= 1) {
      inicial.brillo = masCercano(valoresImagen.brillo, anterior * 100);
    }
    Object.keys(valoresImagen).forEach(function (clave) {
      if (valoresImagen[clave].indexOf(perfil[clave]) >= 0) inicial[clave] = perfil[clave];
    });
    estado.imagen = inicial;
    aplicarIntervalo(restablecer);
    estado.atenuacion = leerAtenuacion(perfil.atenuacion || (!restablecer && leer('atenuacion', {})) || {});
    previaBrillo = null;
    inactivo = false;
    reiniciarInactividad();
    aplicarBrillo();
  }

  function guardarImagen() {
    guardar('imagen.' + estado.escena, Object.assign({}, estado.imagen, { atenuacion: estado.atenuacion }));
    SceneFiles.changed();
    previaBrillo = null;
    aplicarBrillo();
  }

  function ajustarImagen(clave, valor) {
    if (clave === 'order') {
      if (SceneOrder.modes.indexOf(valor) < 0) return;
      estado.imagen.order = valor;
      guardarImagen();
      aplicarEscena(true);
      return;
    }
    if (clave === 'intervalo') {
      if (intervalos.indexOf(valor) < 0) return;
    } else if (clave === 'sombra') {
      if (typeof valor !== 'boolean') return;
    } else if (!valoresImagen[clave] || valoresImagen[clave].indexOf(valor) < 0) return;
    estado.imagen[clave] = valor;
    if (clave === 'intervalo') aplicarIntervalo(true);
    guardarImagen();
  }

  var layouts = ['fullscreen', 'frame', 'wall'], mats = ['white','cream','black'];
  function sceneProfile() {
    var a = propia(estado.escena), i = estado.imagen, d = estado.atenuacion;
    var out = {
      version:1, order:i.order, intervalSeconds:i.intervalo,
      picture:{brightness:i.brillo, hue:i.tono, saturation:i.saturacion, contrast:i.contraste,
        gradient:i.sombra, gradientStrength:i.intensidad, gradientHeight:i.altura},
      dimming:{night:d.noche, from:d.desde, until:d.hasta, nightLevel:d.nivelNoche,
        idleMinutes:d.minutos, idleLevel:d.nivelInactivo},
      clock:Object.assign({visible:estado.panelVisible}, estado.reloj),
      location:{name:estado.ubicacion.nombre, latitude:estado.ubicacion.lat, longitude:estado.ubicacion.lon},
      musicAssistant:NowPlaying.profile()
    };
    if (escenaActiva.tipo !== 'fotos' && escenaActiva.tipo !== 'cuadros') {
      delete out.order; delete out.intervalSeconds;
    }
    if (a) {
      out.name = a.nombre;
      out.layout = layouts[MODOS.indexOf(a.modo)];
      out.mat = mats[PASPARTUS.indexOf(a.paspartu)];
      out.includeNew = a.includeNew;
      out.files = a.items.map(SceneFiles.filename);
    } else if (sceneNames[estado.escena]) out.name = sceneNames[estado.escena];
    return out;
  }

  function restoreScene(p, media) {
    var id = estado.escena, a = propia(id), cur = sceneProfile();
    var all = media && media.length ? media : a && a.items;
    var chosen;
    if (a) {
      if (!Array.isArray(p.files) || !p.files.every(function (f) { return typeof f === 'string'; })) throw Error('files');
      var index = Object.create(null);
      all.forEach(function (item) { index[SceneFiles.filename(item)] = item; });
      chosen = [];
      p.files.forEach(function (name) {
        if (index[name]) { chosen.push(index[name]); delete index[name]; }
      });
      if (p.includeNew === true) Object.keys(index).forEach(function (name) { chosen.push(index[name]); });
      if (!chosen.length || MODOS[layouts.indexOf(p.layout)] === undefined || mats.indexOf(p.mat) < 0) throw Error('layout');
    }
    if (!p.picture || !p.dimming || !p.clock || !p.musicAssistant ||
        (cur.order && (SceneOrder.modes.indexOf(p.order) < 0 || intervalos.indexOf(p.intervalSeconds) < 0))) throw Error('invalid');
    var b = p.picture, d = p.dimming, c = p.clock, loc = p.location || cur.location;
    if (typeof loc.name !== 'string' || loc.name.length > 160 ||
        typeof loc.latitude !== 'number' || Math.abs(loc.latitude) > 90 ||
        typeof loc.longitude !== 'number' || Math.abs(loc.longitude) > 180) throw Error('location');
    var img = {order:p.order, intervalo:p.intervalSeconds, brillo:b.brightness, tono:b.hue, saturacion:b.saturation,
      contraste:b.contrast, sombra:b.gradient, intensidad:b.gradientStrength, altura:b.gradientHeight,
      atenuacion:{noche:d.night, desde:d.from, hasta:d.until, nivelNoche:d.nightLevel,
        minutos:d.idleMinutes, nivelInactivo:d.idleLevel}};
    if (typeof b.gradient !== 'boolean' || typeof d.night !== 'boolean' ||
        Object.keys(valoresImagen).some(function (k) { return valoresImagen[k].indexOf(img[k]) < 0; }) ||
        Object.keys(OPCIONES_ATENUACION).some(function (k) { return OPCIONES_ATENUACION[k].indexOf(img.atenuacion[k]) < 0; }))
      throw Error('picture');
    // An imported file must never redirect the private transport key to another host.
    // Profiles saved before 1.14 have no title preference. Bind them to the TV's configured service.
    if (!p.musicAssistant.metadata) p.musicAssistant.metadata = 'auto';
    if (p.musicAssistant.server !== cur.musicAssistant.server && !Servers.find('ma', p.musicAssistant.server))
      p.musicAssistant.server = cur.musicAssistant.server;
    if (['auto','queue','player'].indexOf(p.musicAssistant.metadata) < 0) throw Error('music');
    if (Object.keys(cur.musicAssistant).some(function (key) {
      return typeof p.musicAssistant[key] !== typeof cur.musicAssistant[key];
    }) || ['off','auto','always'].indexOf(p.musicAssistant.mode) < 0 ||
      [5,10,15,30].indexOf(p.musicAssistant.seconds) < 0 ||
      [10,25,40,55,70].indexOf(p.musicAssistant.transparency) < 0 ||
      [22,26,31].indexOf(p.musicAssistant.size) < 0) throw Error('music');
    var validated = leerReloj(c);
    if (typeof c.visible !== 'boolean' || Object.keys(validated).some(function (k) {
      return c[k] !== validated[k];
    })) throw Error('clock');
    var sameList = !a || (chosen.length === a.items.length && chosen.every(function (item, idx) {
      return item.uri === a.items[idx].uri && item.tipo === a.items[idx].tipo;
    }));
    if (JSON.stringify(p) === JSON.stringify(cur) && sameList) return;
    if (a) {
      a.items = chosen;
      if (typeof p.name === 'string' && p.name.trim()) a.nombre = p.name.trim().slice(0,120);
      a.modo = MODOS[layouts.indexOf(p.layout)];
      a.paspartu = PASPARTUS[mats.indexOf(p.mat)];
      a.includeNew = p.includeNew === true;
      guardar('misAmbientes', estado.misAmbientes);
    }
    if (!a) nameScene(id, typeof p.name === 'string' ? p.name.trim().slice(0,120) : '');
    guardar('imagen.' + id, img);
    guardar('reloj.' + id, validated);
    guardar('ubicacion.' + id, {nombre:loc.name, lat:loc.latitude, lon:loc.longitude});
    guardar('panel.' + id, c.visible === true);
    guardar('nowPlaying.' + id, p.musicAssistant);
    aplicarEscena(true);
  }

  // ---------- Brillo, noche e inactividad ----------
  function esNoche() {
    var a = estado.atenuacion;
    if (!a.noche) return false;
    var d = new Date(), h = d.getHours() + d.getMinutes() / 60;
    return a.desde > a.hasta ? (h >= a.desde || h < a.hasta) : (h >= a.desde && h < a.hasta);
  }

  var inactivo = false, temporizadorInactividad = null;
  function reiniciarInactividad() {
    clearTimeout(temporizadorInactividad);
    var min = estado.atenuacion.minutos;
    if (!min) { inactivo = false; return; }
    temporizadorInactividad = setTimeout(function () {
      inactivo = true;
      if (window.Menu) window.Menu.cerrar();
      aplicarBrillo();
    }, min * 60 * 1000);
  }

  // previaBrillo: { nivelNoche } o { nivelInactivo } en %, un nivel que se ve sin guardarlo
  // mientras se recorren las opciones del menú.
  // Also used for picture controls. Back discards the preview without writing the scene profile.
  var previaBrillo = null;
  function aplicarBrillo() {
    var a = estado.atenuacion, p = previaBrillo || {};
    var imagen = estado.imagen;
    function valor(k) { return p[k] === undefined ? imagen[k] : p[k]; }
    var b = valor('brillo') / 100;
    SceneColor.set(valor('tono'), valor('saturacion'), valor('contraste'));
    var sombra = $('sombra');
    sombra.hidden = !imagen.sombra;
    sombra.style.height = valor('altura') + '%';
    sombra.style.opacity = valor('intensidad') / 100;
    if (p.nivelNoche !== undefined) b *= p.nivelNoche / 100;
    else if (esNoche()) b *= a.nivelNoche / 100;
    if (p.nivelInactivo !== undefined) b = Math.min(b, p.nivelInactivo / 100);
    else if (inactivo) b = Math.min(b, a.nivelInactivo / 100);
    var op = (1 - b).toFixed(2);
    if ($('atenuador').style.opacity !== op) $('atenuador').style.opacity = op;
  }

  function cambiarBrillo(paso) {
    ajustarImagen('brillo', Math.max(20, Math.min(100, estado.imagen.brillo + paso * 100)));
    aviso(T().brillo + ' ' + estado.imagen.brillo + '%');
  }

  var temporizadorAviso = null;
  function aviso(texto, ms) {
    var el = $('aviso');
    el.textContent = texto;
    el.classList.add('visible');
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(function () { el.classList.remove('visible'); }, ms || 1800);
  }

  function salir() {
    try { tizen.application.getCurrentApplication().exit(); } catch (e) { /* fuera de la TV */ }
  }

  // ---------- API para el menú ----------
  window.App = {
    VERSION: VERSION,
    CREADOR: 'ECEDO 2026',
    t: T,
    escenas: escenas,
    escena: function () { return estado.escena; },
    sceneProfile: sceneProfile, restoreScene: restoreScene,
    movePicture: function (from, to) {
      var a = propia(estado.escena);
      if (!a || !a.items[from] || !a.items[to]) return;
      a.items.splice(to, 0, a.items.splice(from, 1)[0]);
      guardar('misAmbientes', estado.misAmbientes);
      ajustarImagen('order', 'sequence');
    },
    reloadScene: function () { SceneFiles.open(estado.escena, propia(estado.escena), true); },
    setEscena: function (id) {
      estado.escena = id;
      guardar('escena', id);
      aplicarEscena();
    },
    idioma: function () { return estado.idioma; },
    setIdioma: function (l) {
      estado.idioma = l;
      guardar('idioma', l);
      document.documentElement.lang = l;
      actualizarReloj();
      pintarClima();
      if (window.Musica) window.Musica.pintar();
    },
    OPCIONES_RELOJ: OPCIONES_RELOJ,
    reloj: function () { return estado.reloj; },
    clockVisible: function () { return estado.panelVisible; },
    toggleClock: function () {
      estado.panelVisible = !estado.panelVisible;
      guardar('panel.' + estado.escena, estado.panelVisible);
      SceneFiles.changed();
      document.body.classList.toggle('oculto', !estado.panelVisible);
      if (escenaActiva.tipo === 'cuadros') window.Cuadros.reubicar();
    },
    setReloj: function (clave, valor) {
      estado.reloj[clave] = valor;
      guardar('reloj.' + estado.escena, estado.reloj);
      SceneFiles.changed();
      aplicarReloj();
    },
    // Muestra un ajuste sin guardarlo (al recorrer opciones en el menú).
    previewReloj: function (clave, valor) {
      var copia = {};
      for (var k in estado.reloj) copia[k] = estado.reloj[k];
      copia[clave] = valor;
      aplicarReloj(copia);
    },
    encuadrar: encuadrar,
    restaurarReloj: function () {
      if (relojVisible !== estado.reloj) aplicarReloj();
    },
    INTERVALOS: intervalos,
    OPCIONES_IMAGEN: valoresImagen,
    imagen: function (clave) { return estado.imagen[clave]; },
    setImagen: ajustarImagen,
    resetImagen: function () { cargarImagen(true); guardarImagen(); aplicarEscena(true); },
    OPCIONES_ATENUACION: OPCIONES_ATENUACION,
    atenuacion: function () { return estado.atenuacion; },
    setAtenuacion: function (clave, valor) {
      estado.atenuacion[clave] = valor;
      if (clave === 'minutos') reiniciarInactividad();
      guardarImagen();
    },
    // Muestra un nivel sin guardarlo (al recorrer opciones en el menú): clave 'nivelNoche' o 'nivelInactivo'.
    previewAtenuacion: function (clave, valor) {
      previaBrillo = {};
      previaBrillo[clave] = valor;
      aplicarBrillo();
    },
    restaurarAtenuacion: function () {
      if (!previaBrillo) return;
      previaBrillo = null;
      aplicarBrillo();
    },
    misAmbientes: function () { return estado.misAmbientes; },
    renameBuiltin: function (value) {
      if (propia(estado.escena)) return;
      nameScene(estado.escena, value);
      SceneFiles.changed();
    },
    linkSource: function (id, source) {
      var a = propia(id);
      if (!a) return;
      Object.assign(a, source);
      guardar('misAmbientes', estado.misAmbientes);
      try { localStorage.removeItem('ambiente.pending.' + id); } catch (ignore) {}
      if (estado.escena === id) aplicarEscena();
    },
    bindLegacyFolders: function () {
      if (estado.misAmbientes.some(function (a) { return /^art:\/\/(?:[0-9a-f]{24}|v2_[a-zA-Z0-9_-]+)$/.test(a.uri); })) {
        estado.misAmbientes = estado.misAmbientes.map(normalizarAmbiente);
        guardar('misAmbientes',estado.misAmbientes);
      }
    },
    rememberPaths: function (folders) {
      var paths = Object.create(null);
      folders.forEach(function (f) { if (f.path) paths['art://' + Servers.legacy() + '/' + f.folder] = f.path; });
      estado.misAmbientes.forEach(function (a) {
        if (!a.path && paths[a.uri]) a.path = paths[a.uri];
      });
      guardar('misAmbientes', estado.misAmbientes);
    },
    MODOS: MODOS,
    PASPARTUS: PASPARTUS,
    resumenAmbiente: resumenAmbiente,
    // datos: { nombre, uri, items: [{ uri, tipo }], modo, paspartu }
    crearAmbiente: function (datos) {
      var id = 'mio-' + Date.now();
      datos.id = id;
      if (estado.misAmbientes.some(function (a) { return a.uri === datos.uri && a.file === 'deambient.json'; }))
        datos.file = 'deambient-' + id + '.json';
      estado.misAmbientes.push(normalizarAmbiente(datos));
      guardar('misAmbientes', estado.misAmbientes);
      return id;
    },
    // cambios: { modo } o { paspartu }. Si es el ambiente visible, se vuelve a aplicar.
    actualizarAmbiente: function (id, cambios) {
      estado.misAmbientes.forEach(function (a, i) {
        if (a.id !== id) return;
        for (var k in cambios) a[k] = cambios[k];
        estado.misAmbientes[i] = normalizarAmbiente(a);
      });
      guardar('misAmbientes', estado.misAmbientes);
      if (estado.escena === id) {
        if (cambios.items || cambios.modo || cambios.paspartu) aplicarEscena(true);
        SceneFiles.changed();
      }
    },
    cajaReloj: function () { return document.body.classList.contains('oculto') ? null : cajaReloj; },
    reservaClima: function () { return document.body.classList.contains('oculto') ? { arriba: 0, abajo: 0, izq: 0, der: 0 } : reservaClima(); },
    borrarAmbiente: function (id) {
      try {
        ['reloj','panel','pending','lastImage','ubicacion'].forEach(function (key) { localStorage.removeItem('ambiente.'+key+'.'+id); });
        localStorage.removeItem('ambiente.imagen.' + id);
        localStorage.removeItem('ambiente.nowPlaying.' + id);
      } catch (ignore) {}
      estado.misAmbientes = estado.misAmbientes.filter(function (a) { return a.id !== id; });
      guardar('misAmbientes', estado.misAmbientes);
      if (estado.escena === id) { estado.escena = S.escenaInicial || 'aurora'; guardar('escena', estado.escena); }
      aplicarEscena();
    },
    ubicacion: function () { return estado.ubicacion; },
    setUbicacion: function (u) {
      estado.ubicacion = u;
      guardar('ubicacion.' + estado.escena, u);
      SceneFiles.changed();
      $('clima-desc').textContent = u.nombre;
      actualizarClima();
    },
    aviso: aviso
  };

  // ---------- Control remoto ----------
  var TECLA = { IZQ: 37, ARRIBA: 38, DER: 39, ABAJO: 40, OK: 13, RETURN: 10009, ESC: 27 };
  window.TECLA = TECLA;

  document.addEventListener('keydown', function (ev) {
    reiniciarInactividad();
    var maKey = window.NowPlaying && NowPlaying.mediaKey(ev);
    if (inactivo) {
      inactivo = false;
      aplicarBrillo();
      // La primera tecla tras la inactividad solo despierta la pantalla (Return sí sale).
      if (ev.keyCode !== TECLA.RETURN && ev.keyCode !== TECLA.ESC) { ev.preventDefault(); return; }
    }

    if (maKey) { ev.preventDefault(); return; }

    // Play/Pausa, CH+/CH- y demás teclas multimedia funcionan siempre, con o sin menú.
    if (window.Musica && window.Musica.tecla(ev.keyCode)) {
      ev.preventDefault();
      if (window.Menu && window.Menu.abierto()) window.Menu.refrescar();
      return;
    }

    if (window.Menu && window.Menu.abierto()) {
      window.Menu.tecla(ev);
      return;
    }

    switch (ev.keyCode) {
      case TECLA.IZQ: if (!window.NowPlaying || !NowPlaying.toggle()) return; break;
      case TECLA.DER: window.Menu.abrir(); break;
      case TECLA.ARRIBA: cambiarBrillo(0.1); break;
      case TECLA.ABAJO: cambiarBrillo(-0.1); break;
      case TECLA.OK:
        App.toggleClock();
        break;
      case TECLA.RETURN: case TECLA.ESC: salir(); break;
      default: return;
    }
    ev.preventDefault();
  });

  // Vuelve a reproducir el video si la app regresa al primer plano.
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && escenaActiva.tipo === 'video') reproducir(video);
  });

  // ---------- Arranque ----------
  document.documentElement.lang = estado.idioma;
  (function () {
    var c = leer('climaCache', null), u = estado.ubicacion;
    if (!c || !u || c.lat !== u.lat || c.lon !== u.lon || !(Date.now() - c.t < 24 * 3600000)) return;
    if (c.actual && Array.isArray(c.diario)) { ultimoClima = c.actual; diario = c.diario; }
  })();
  aplicarEscena();
  document.addEventListener('DOMContentLoaded', function () { SceneFiles.open(estado.escena, propia(estado.escena)); });
  requestAnimationFrame(dibujar);
  actualizarReloj();
  pintarClima();
  actualizarClima();
  // Lista de escenas más reciente (GitHub) y progreso de las descargas en el menú.
  window.Videos.alCambiar(function () { if (window.Menu) window.Menu.refrescar(); });
  window.Videos.actualizarCatalogo(function () { if (window.Menu) window.Menu.refrescar(); });
  setInterval(actualizarReloj, 1000);
  setInterval(actualizarClima, 15 * 60 * 1000);
  setInterval(desplazarPanel, 5 * 60 * 1000);
  setTimeout(function () { aviso(T().pistaMenu, 5000); }, 1500);

  // Diagnóstico opcional: envía a la PC lo que la app puede leer en la TV.
  if (S.diagnostico && window.Fotos) {
    setTimeout(function () {
      window.Fotos.diagnostico(function (info) {
        info.version = VERSION;
        var xhr = new XMLHttpRequest();
        xhr.open('POST', S.diagnostico);
        xhr.setRequestHeader('Content-Type', 'text/plain');
        xhr.send(JSON.stringify(info));
      });
    }, 3000);
  }
})();
