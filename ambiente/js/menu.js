// Menú lateral: se abre con ▶ y se navega con la cruceta.
(function () {
  'use strict';

  var App = window.App;
  var S = window.AMBIENTE || {};
  var TECLA = window.TECLA;
  var IME_LISTO = 65376, IME_CANCELAR = 65385; // teclas del teclado en pantalla de Tizen

  var $ = function (id) { return document.getElementById(id); };
  var menu = $('menu'), lista = $('menu-lista'), titulo = $('menu-titulo');

  var abierto = false;
  var pila = ['raiz'];       // niveles abiertos; el último es el visible
  var foco = 0;
  var items = [];
  // Buscadores del menú (ciudades y radios). estado: '', 'buscando', 'vacio', 'error'
  var busquedas = {
    field: { texto:'', pista:'confirmInput' },
    ciudad: { texto: '', estado: '', resultados: [], nivel: 'ubicacion', pista: 'buscarCiudad' },
    radio: { texto: '', estado: '', resultados: [], nivel: 'musica', pista: 'buscarRadio' }
  };
  var selection, inputField;
  var artPages = [], moving = -1, artRequest = 0;
  var medios = { estado: '', carpetas: [] };                // fotos y videos del USB; estado: '', 'buscando', 'listo'
  var nuevo = null;     // ambiente que se está creando: { carpeta, elegidos: [bool], modo, paspartu }
  var editando = null;  // id del ambiente propio que se está editando
  var confirmarBorrado = false; // borrar pide un segundo OK (un OK de más con el control no debe borrar)
  var claves = [null];  // junto a `pila`: qué elemento abrió cada nivel (para volver a él con Atrás)
  var COLOR_PASPARTU = { blanco: '#f2efe8', crema: '#e7dcc5', negro: '#161616' };
  var musicaUsb = { estado: '', carpetas: [] };
  var temporizadorCierre = null;

  function nivel() { return pila[pila.length - 1]; }

  // ---------- Iconos (SVG de línea, toman el color del texto) ----------
  var ICONOS = {
    ambientes: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    crear: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M12 8v8M8 12h8"/>',
    musica: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    ubicacion: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    idioma: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
    paisajes: '<path d="M2.5 19.5l6.5-10 4.5 6.5 3-4 5 7.5z"/><circle cx="16.5" cy="6" r="2"/>',
    animados: '<path d="M10 3l1.9 5.1L17 10l-5.1 1.9L10 17l-1.9-5.1L3 10l5.1-1.9z"/><path d="M18 14l.9 2.1L21 17l-2.1.9L18 20l-.9-2.1L15 17l2.1-.9z"/>',
    arte: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.8 1.7-1.7 0-.9-.7-1.3-.7-2.1 0-.9.7-1.6 1.6-1.6H17a4 4 0 0 0 4-4C21 6.7 17 3 12 3z"/><circle cx="7.5" cy="11.5" r="1.2"/><circle cx="10" cy="7.3" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/>',
    espacio: '<circle cx="12" cy="12" r="5"/><path d="M7.6 14.6C4.3 16.9 2.6 19 3.3 19.8c1.1 1.2 6.4-1.4 11.4-6.4s7.6-10.3 6.4-11.4c-.7-.7-2.8.9-5.1 4.2"/>',
    mios: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-10 9"/>',
    tipo: '<rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 6l1-3h4l1 3M9 18l1 3h4l1-3M12 9.5V12l1.5 1.5"/>',
    fuente: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
    tamano: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
    posicion: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="6" y="12.5" width="7" height="4.5" rx="1"/>',
    fecha: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    clima: '<path d="M7 19h10a4 4 0 0 0 .6-8 6 6 0 0 0-11.4 1.6A3.3 3.3 0 0 0 7 19z"/>',
    silencio: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9.5l4 5M21 9.5l-4 5"/>',
    usb: '<path d="M12 3v13"/><path d="M9.5 5.5L12 3l2.5 2.5"/><circle cx="12" cy="19" r="2"/><path d="M12 14l-4-2.5V9M12 12l4-2V7.5"/>',
    buscar: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    borrar: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    carpeta: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    logo: '<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M3 14.5c3-2.4 6-2.4 9 0s6 2.4 9 0"/><circle cx="15.5" cy="8.5" r="1.8"/><path d="M9 21h6"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
    atras: '<path d="M15 5l-7 7 7 7"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    foto: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-10 9"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-3v9l-5-3z"/>',
    pantalla: '<rect x="2.5" y="4.5" width="19" height="13" rx="1.5"/><path d="M8 21h8"/>',
    cuadro: '<rect x="4" y="3" width="16" height="18" rx="1"/><rect x="7.5" y="6.5" width="9" height="11"/>',
    galeria: '<rect x="2" y="6" width="6" height="9" rx=".5"/><rect x="9.5" y="4" width="5" height="13" rx=".5"/><rect x="16" y="7" width="6" height="8" rx=".5"/><path d="M2 20.5h20"/>',
    paspartu: '<rect x="3" y="3" width="18" height="18" rx="1"/><rect x="8" y="8" width="8" height="8"/>',
    editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    atenuacion: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
    luna: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
    brillo: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    inactivo: '<path d="M6 3h12M6 21h12M7 3v3.5L12 12l-5 5.5V21M17 3v3.5L12 12l5 5.5V21"/>'
  };

  function svg(nombre) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round">' + (ICONOS[nombre] || '') + '</svg>';
  }

  function span(clase, html) {
    var el = document.createElement('span');
    el.className = clase;
    if (html) el.innerHTML = html;
    return el;
  }

  // ---------- Grupos de ambientes ----------
  var GRUPOS = ['paisajes', 'animados', 'arte', 'espacio', 'mios'];

  function grupoDe(e) {
    if (e.propio || e.id === 'fotos') return 'mios';
    if (e.galeria) return e.galeria.grupo === 'espacio' ? 'espacio' : 'arte';
    if (e.tipo === 'video') return e.grupo || 'paisajes';
    return 'animados'; // aurora y minimal
  }

  function escenasDe(grupo) {
    return App.escenas().filter(function (e) { return grupoDe(e) === grupo; });
  }

  // ---------- Contenido de cada nivel ----------
  function escenaActual() {
    var l = App.escenas();
    for (var i = 0; i < l.length; i++) if (l[i].id === App.escena()) return l[i];
    return null;
  }

  function nombreEscenaActual() {
    var e = escenaActual();
    return e ? e.nombre : '';
  }

  // Lista de opciones con ✓ para un ajuste del reloj (tipo, fuente, tamaño, posición).
  function opcionesReloj(clave) {
    var t = App.t();
    App.OPCIONES_RELOJ[clave].forEach(function (op) {
      items.push({
        texto: t.opciones[clave][op],
        fuente: clave === 'fuente' ? op : null,
        marcado: App.reloj()[clave] === op,
        previa: function () { App.previewReloj(clave, op); },
        accion: function () { App.setReloj(clave, op); }
      });
    });
  }

  function interruptor(t, clave, texto, icono) {
    var on = !!App.reloj()[clave];
    items.push({ texto: texto, icono: icono, interruptor: on,
      accion: function () { App.setReloj(clave, !App.reloj()[clave]); } });
  }

  // ---------- Atenuación ----------
  // Hora en el formato del reloj: 23.5 → "23:30" (24 h) o "11:30 p. m." (12 h).
  function textoHora(t, h) {
    var hh = Math.floor(h), mm = (h - hh) ? '30' : '00';
    if (App.reloj().tipo !== 'digital12') return (hh < 10 ? '0' : '') + hh + ':' + mm;
    return (hh % 12 || 12) + ':' + mm + ' ' + (hh < 12 ? t.am : t.pm);
  }

  function textoAtenuacion(t, clave, v) {
    if (clave === 'desde' || clave === 'hasta') return textoHora(t, v);
    if (clave === 'minutos') return v ? t.minutos(v) : t.desactivada;
    return t.porcentaje(v);
  }

  // Lista de opciones con ✓ para un ajuste de atenuación; los niveles se ven en vivo al recorrerlos.
  function opcionesAtenuacion(clave) {
    var t = App.t(), esNivel = clave === 'nivelNoche' || clave === 'nivelInactivo';
    App.OPCIONES_ATENUACION[clave].forEach(function (op) {
      items.push({
        texto: textoAtenuacion(t, clave, op),
        detalle: clave === 'nivelInactivo' && op === 0 ? t.pantallaNegra : null,
        marcado: App.atenuacion()[clave] === op,
        previa: esNivel ? function () { App.previewAtenuacion(clave, op); } : null,
        accion: function () { App.setAtenuacion(clave, op); }
      });
    });
  }

  // Resumen para la raíz: "Noche · 10 min", o "Desactivada" si no hay nada activo.
  function resumenAtenuacion(t) {
    var a = App.atenuacion(), partes = [];
    if (a.noche) partes.push(t.noche);
    if (a.minutos) partes.push(t.minutos(a.minutos));
    return partes.join(' · ') || t.desactivada;
  }

  // Lista de un grupo de ambientes.
  function nivelGrupo(grupo) {
    return function (t) {
      if (grupo === 'mios') items.push({ texto: t.crearAmbiente, icono: 'crear', sub: 'crear' });
      var l = escenasDe(grupo);
      if (grupo === 'mios' && l.length) items.push({ separador: true });
      l.forEach(function (e) {
        var detalle = null;
        if (e.propio) detalle = e.detalle;
        else if (e.fotos) detalle = t.nFotos(e.fotos.length);
        if (e.galeria) detalle = window.Galerias ? window.Galerias.nombreFuente(e.galeria.fuente) : e.galeria.fuente;
        if (e.tipo === 'video' && window.Videos) {
          var ev = window.Videos.estado(e.id);
          if (ev) detalle = ev.descargando !== undefined ? t.descargandoVideo(ev.descargando) : t.videoEnLinea;
        }
        items.push({
          texto: e.nombre, storage:e.storage,
          detalle: detalle,
          marcado: e.id === App.escena(),
          accion: function () { App.setEscena(e.id); }
        });
      });
      return t.grupos[grupo];
    };
  }

  var serviceType, draftServer, searchResults, setupMessage, forgetting, busySetup, setupTicket = 0;
  function serverMenu(type, t) {
    var art = type === 'art', service = art ? Servers.selected(type) : Servers.find(type, NowPlaying.server());
    return {texto:art ? t.serverArt : t.musicServer, icono:art ? 'carpeta' : 'musica',
      detalle:service ? Servers.id(service) : art ? t.unset : t.musicHint,
      sub:'servers', clave:type, alEntrar:function () { serviceType = type; }};
  }
  function serverRow(s, label) {
    var active = Servers.selected('art');
    return {texto:label || Servers.id(s), sub:'serverEdit', clave:Servers.id(s),
      marcado:!label && (serviceType === 'art' ? active && Servers.id(s) === Servers.id(active) : Servers.address(s) === NowPlaying.server()),
      alEntrar:function () {
        draftServer = Servers.find(s.type, Servers.id(s)) || Object.assign({},s);
        setupMessage = '';
        busySetup = forgetting = false;
      }};
  }
  function startSearch() {
    var ticket = ++setupTicket;
    searchResults = null;
    Servers.discover(serviceType).then(function (results) {
      if (ticket !== setupTicket || !abierto || nivel() !== 'serverSearch') return;
      searchResults = results;
      foco = 0;
      pintar();
    });
  }
  function setupError(e) {
    var t = App.t();
    return {denied:t.wrongKey, upstream:t.upstream, invalid:t.badService}[e.message] || t.noService;
  }
  function testServer(saveIt) {
    if (busySetup) return;
    var s = draftServer, ticket = ++setupTicket;
    busySetup = true;
    setupMessage = App.t().buscando;
    Servers.test(s).then(function (count) {
      if (ticket !== setupTicket || !abierto || nivel() !== 'serverEdit') return;
      var t = App.t();
      busySetup = false;
      setupMessage = t.ma.connected + ' · ' + (s.type === 'ma' ? t.players : t.shares) + ' · ' + count;
      if (saveIt) {
        try { Servers.save(s); } catch (e) { setupMessage = t.storeError; pintar(); return; }
        if (s.type === 'ma') NowPlaying.setServer(Servers.address(s),s);
        else SceneFiles.serviceChanged(s,false);
        atras();
        App.aviso(setupMessage);
      } else pintar();
    }).catch(function (e) {
      if (ticket !== setupTicket || !abierto || nivel() !== 'serverEdit') return;
      busySetup = false;
      setupMessage = setupError(e);
      pintar();
    });
  }
  function forgetServer() {
    if (!forgetting) { forgetting = true; return; }
    var s = draftServer;
    try { Servers.save(s,true); } catch (e) { setupMessage = App.t().storeError; return; }
    if (s.type === 'ma' && NowPlaying.server() === Servers.address(s)) NowPlaying.setServer('');
    if (s.type === 'art') SceneFiles.serviceChanged(s,true);
    atras();
  }

  var usb;
  function usbItem(t) {
    return {texto:t.usbImport, detalle:t.usbHint, icono:'usb', sub:'usbSetup', alEntrar:readUsb};
  }
  function readUsb() {
    var state = usb = {busy:true, message:App.t().buscando};
    UsbSettings.read().then(function (files) {
      if (usb !== state) return;
      state.busy = false;
      state.files = files;
      state.selection = files.length === 1 ? files[0] : null;
      state.message = '';
      foco = 0;
      pintar();
    }).catch(function (e) {
      if (usb !== state) return;
      state.busy = false;
      state.message = e.message === 'file' ? App.t().usbInvalid : App.t().usbMissing;
      pintar();
    });
  }
  function importUsb() {
    var state = usb, t = App.t(), services = state.selection.services;
    if (state.busy) return;
    state.busy = true;
    state.message = t.buscando;
    Promise.all(services.map(function (s) {
      return Servers.test(s).catch(function (err) {
        throw Error((s.type === 'art' ? t.serverArt : 'Music Assistant') + ' · ' + setupError(err));
      });
    })).then(function () {
      if (usb !== state || !abierto || nivel() !== 'usbSetup') return;
      try { Servers.saveAll(services); } catch (ignore) { throw Error(t.storeError); }
      services.forEach(function (s) {
        if (s.type === 'ma') NowPlaying.setServer(Servers.address(s),s);
        else SceneFiles.serviceChanged(s,false);
      });
      atras();
      App.aviso(t.usbDone);
    }).catch(function (err) {
      if (usb !== state) return;
      state.busy = false;
      state.message = err.message;
      pintar();
    });
  }

  var NIVELES = {
    usbSetup: function (t) {
      if (usb.selection) {
        items.push({seccion:usb.selection.label + ' · deambient.txt'});
        usb.selection.services.forEach(function (s) {
          items.push({texto:s.type === 'art' ? t.serverArt : 'Music Assistant',
            detalle:Servers.id(s) + (s.player ? ' · ' + t.playerId + ' ' + s.player : ''), info:true});
        });
        if (!usb.busy) items.push({texto:t.usbApply, icono:'check', accion:importUsb});
      } else if (usb.files) {
        usb.files.forEach(function (file) {
          items.push({texto:file.label, icono:'usb', accion:function () { usb.selection = file; foco = 0; }});
        });
      }
      if (usb.message) items.push({texto:usb.message, info:true});
      if (!usb.busy) items.push({texto:t.usbRetry, accion:readUsb});
      return t.usbImport;
    },

    servers: function (t) {
      items.push({texto:t.discover, detalle:t.searchHint, sub:'serverSearch', alEntrar:startSearch, inicio:true});
      items.push(serverRow(Servers.blank(serviceType), t.addServer));
      items.push(usbItem(t));
      var saved = Servers.list(serviceType);
      if (saved.length) items.push({seccion:t.savedServers});
      saved.forEach(function (s) { items.push(serverRow(s)); });
      if (serviceType === 'art' && Servers.selected('art'))
        items.push({texto:t.browseArt, detalle:Servers.id(Servers.selected('art')), icono:'carpeta', sub:'artServer'});
      return serviceType === 'art' ? t.serverArt : t.musicServer;
    },
    serverSearch: function (t) {
      if (!searchResults) items.push({texto:t.buscando, info:true});
      else {
        if (!searchResults.length) items.push({texto:t.noResults, info:true});
        searchResults.forEach(function (s) { items.push(serverRow(s)); });
        items.push(serverRow(Servers.blank(serviceType), t.addServer));
      }
      return t.discover;
    },
    serverEdit: function (t) {
      var s = draftServer;
      items.push(editField('address', s.host), editField('port',s.port));
      var password = editField('accessKey','');
      password.valor = s.key ? t.storedKey : t.unset;
      items.push(password);
      items.push({texto:t.testService, detalle:setupMessage, accion:function () { testServer(false); }});
      items.push({texto:t.useServer, accion:function () { testServer(true); }});
      if (Servers.find(s.type,Servers.id(s))) items.push({texto:forgetting ? t.confirmForget : t.forgetServer,
        peligro:true, accion:forgetServer});
      if (busySetup) items.forEach(function (item) { item.sub = null; item.accion = null; });
      return serviceType === 'art' ? t.serverArt : t.musicServer;
    },


    raiz: function (t) {
      var r = App.reloj();
      items.push({ seccion: t.seccionAmbiente });
      items.push({ texto: t.ambientes, icono: 'ambientes', valor: nombreEscenaActual(), storage: (escenaActual() || {}).storage, sub: 'ambientes' });
      items.push({ texto: t.crearAmbiente, icono: 'crear', sub: 'crear' });
      items.push({ texto: t.localMusic, icono: 'musica', valor: nombreMusica(t), sub: 'musica' });
      items.push({ seccion: t.sceneOnly + ' · ' + nombreEscenaActual(), scope: true });
      if (window.NowPlaying) items.push({ texto: 'Music Assistant', icono: 'musica',
        valor: NowPlaying.enabled() ? t.si : t.no, sub: 'ma' });
      items.push({ texto: t.seccionAjustes, icono: 'brillo', valor: App.imagen('brillo') + '%', sub: 'imagen' });
      items.push({ texto: t.relojClima, icono: 'reloj', valor: t.opciones.tipo[r.tipo], sub: 'reloj' });
      items.push({ texto: t.ubicacion, icono: 'ubicacion', valor: App.ubicacion().nombre, sub: 'ubicacion' });
      if (escenaActual().propio) items.push({texto:t.sceneEdit, icono:'carpeta', sub:'editar',
        alEntrar:function () { editando = App.escena(); }});
      items.push({ texto:t.reloadProfile, icono:'carpeta', detalle:SceneFiles.detail(), accion:App.reloadScene });
      items.push({ seccion: t.general });
      items.push(usbItem(t));
      items.push({ texto: t.idioma, icono: 'idioma', valor: t.nombreIdioma, sub: 'idioma' });
      return t.menu;
    },

    // Grupos como submenús: listas cortas, fáciles de recorrer con la cruceta.
    ambientes: function (t) {
      var actual = escenaActual();
      var grupoActual = actual ? grupoDe(actual) : '';
      GRUPOS.forEach(function (g) {
        var n = escenasDe(g).length;
        if (!n && g !== 'mios') return; // un grupo vacío no se muestra (Mis fotos sí: ahí se crea)
        items.push({
          texto: t.grupos[g],
          icono: g,
          detalle: g === grupoActual ? actual.nombre : null,
          activo: g === grupoActual,
          contador: String(n),
          sub: 'ambientes:' + g
        });
      });
      return t.ambientes;
    },

    // 1) Carpetas del USB con fotos y videos; abajo, los ambientes ya creados para editarlos.
    crear: function (t) {
      var active = Servers.selected('art');
      if (active) items.push({texto:t.browseArt, detalle:Servers.id(active) + ' · ' + t.originals,
        icono:'carpeta', sub:'artServer'});
      else items.push(serverMenu('art',t));
      if (medios.estado === 'buscando') items.push({ texto: t.buscandoFotos, info: true });
      if (medios.estado === 'listo' && !medios.carpetas.length) {
        items.push({ texto: t.sinFotos, info: true });
        items.push({ texto: typeof tizen === 'undefined' ? t.soloEnTv : t.conectaUsb, info: true });
      }
      medios.carpetas.forEach(function (c) {
        items.push({
          texto: c.nombre,
          icono: 'carpeta',
          detalle: t.origen[c.origen] + ' · ' + resumenArchivos(t, c.archivos),
          sub: 'crear:elegir',
          clave: c.uri,
          alEntrar: function () {
            nuevo = { carpeta: c, elegidos: c.archivos.map(function () { return true; }), modo: 'pantalla', paspartu: 'blanco' };
          }
        });
      });
      var mios = App.misAmbientes();
      if (mios.length) {
        items.push({ seccion: t.misAmbientes });
        mios.forEach(function (a) {
          items.push({
            texto: a.nombre,
            icono: a.modo,
            storage: SceneFiles.storage(a), detalle: App.resumenAmbiente(a),
            sub: 'editar',
            clave: a.id,
            alEntrar: function () { editando = a.id; }
          });
        });
      }
      return t.crearAmbiente;
    },

    artServer: function (t) {
      var page = artPages[artPages.length - 1];
      var linking = pila.indexOf('editar') >= 0;
      if (page.saving) items.push({texto:t.savingProfile, info:true});
      else if (!page.data) items.push({texto:t.loadingFolders, info:true});
      else {
        if (page.data.pictures && linking) items.push({texto:t.useFolder, detalle:t.linkHint,
          icono:'carpeta', accion:function () {
            var path = artPages.slice(1).map(function (p) { return p.name; }).join('/');
            page.saving = true;
            SceneFiles.connectFolder(page.id, path, page.server).then(function () {
              page.saving = false;
              if (!abierto || artPages[artPages.length - 1] !== page) return;
              while (nivel() === 'artServer') atras();
              App.aviso(t.fileSaved);
            }).catch(function (error) {
              page.saving = false;
              if (!abierto || artPages[artPages.length - 1] !== page) return;
              pintar();
              App.aviso(error.message === 'mismatch' ? t.differentFiles :
                error.message === 'conflict' ? t.fileConflict : t.noFolder);
            });
          }});
        else if (page.data.pictures) items.push({texto:t.choosePictures, detalle:t.originals,
          icono:'crear', accion:function () {
            var ticket = ++artRequest;
            SceneFiles.images(page.id,page.server).then(function (files) {
              if (ticket !== artRequest || !abierto || nivel() !== 'artServer') return;
              if (!files.length) return App.aviso(t.emptyFolder);
              var path = artPages.slice(1).map(function (p) { return p.name; }).join('/');
              nuevo = {carpeta:{nombre:page.name, path:path, uri:SceneFiles.sourceURI(page.id,page.server), archivos:files},
                elegidos:files.map(function () {return true;}), modo:'pantalla', paspartu:'blanco'};
              entrar('crear:elegir');
            }).catch(function () { if (ticket === artRequest) App.aviso(t.noFolder); });
          }});
        page.data.folders.forEach(function (folder) {
          items.push({texto:folder.name, icono:'carpeta', sub:'artServer', clave:folder.folder});
        });
        if (!items.length) items.push({texto:page.id ? t.emptyFolder : t.noShares, info:true});
      }
      return page.name || t.serverArt;
    },

    // 2) Qué fotos y videos de la carpeta se usan (todos, de entrada).
    'crear:elegir': function (t) {
      if (!nuevo) { pila.pop(); claves.pop(); return NIVELES[nivel()](t); }
      var c = nuevo.carpeta, n = elegidos().length, todos = n === c.archivos.length;
      items.push({
        texto: t.continuar,
        icono: 'crear',
        inicio: true,
        valor: t.nSeleccionados(n),
        sub: n ? 'crear:modo' : null,
        accion: n ? null : function () { App.aviso(t.nadaElegido); }
      });
      items.push(editField('sceneName', nuevo.name || c.nombre, SceneFiles.storage(c)));
      items.push({
        texto: todos ? t.quitarTodo : t.marcarTodo,
        icono: 'check',
        accion: function () {
          var valor = !todos;
          nuevo.elegidos = c.archivos.map(function () { return valor; });
        }
      });
      items.push({ seccion: t.elegirArchivos });
      c.archivos.forEach(function (a, i) {
        items.push({
          texto: a.titulo,
          icono: a.tipo === 'video' ? 'video' : 'foto',
          detalle: t.tipoArchivo[a.tipo] || '',
          marcado: nuevo.elegidos[i],
          accion: function () { nuevo.elegidos[i] = !nuevo.elegidos[i]; }
        });
      });
      return c.nombre;
    },

    // 3) Cómo se muestra: pantalla completa (se crea ya) o enmarcado (falta elegir el paspartú).
    'crear:modo': function (t) {
      if (!nuevo) { pila.pop(); claves.pop(); return NIVELES[nivel()](t); }
      App.MODOS.forEach(function (m) {
        var enmarcado = m !== 'pantalla';
        items.push({
          texto: t.modos[m],
          icono: m,
          detalle: t.modosDetalle[m],
          sub: enmarcado ? 'crear:paspartu' : null,
          clave: m,
          alEntrar: function () { nuevo.modo = m; },
          accion: enmarcado ? null : function () { nuevo.modo = m; crearNuevo(t); }
        });
      });
      return t.presentacion;
    },

    // 4) Color del paspartú: al elegirlo se crea el ambiente.
    'crear:paspartu': function (t) {
      if (!nuevo) { pila.pop(); claves.pop(); return NIVELES[nivel()](t); }
      App.PASPARTUS.forEach(function (p) {
        items.push({
          texto: t.paspartus[p],
          color: COLOR_PASPARTU[p],
          accion: function () { nuevo.paspartu = p; crearNuevo(t); }
        });
      });
      return t.paspartu;
    },

    // Editar un ambiente propio: presentación, paspartú o eliminarlo.
    editar: function (t) {
      var a = ambienteEditado();
      if (!a) { pila.pop(); claves.pop(); return NIVELES[nivel()](t); }
      items.push(editField('sceneName',a.nombre,SceneFiles.storage(a)));
      items.push({texto:t.chooseMedia, icono:'carpeta', valor:String(a.items.length), sub:'chooseMedia',
        alEntrar:function () { selectFiles(a); }});
      items.push({texto:t.editOrder, sub:'editOrder', alEntrar:function () {
        if (App.escena() !== a.id) App.setEscena(a.id);
        moving = -1;
      }});
      if (Servers.selected('art') && App.escena() === a.id && !/^art:/.test(a.uri))
        items.push({texto:t.connectFolder, icono:'carpeta', sub:'artServer'});
      items.push({ texto: t.presentacion, icono: a.modo, valor: t.modos[a.modo], sub: 'editar:modo' });
      items.push({ texto: t.paspartu, icono: 'paspartu', valor: t.paspartus[a.paspartu], sub: 'editar:paspartu' });
      items.push({ separador: true });
      items.push({
        texto: confirmarBorrado ? t.confirmarEliminar : t.eliminarAmbiente,
        icono: 'borrar',
        peligro: true,
        accion: function () {
          if (!confirmarBorrado) { confirmarBorrado = true; return; }
          confirmarBorrado = false;
          App.borrarAmbiente(a.id);
          App.aviso(t.eliminado(a.nombre));
          editando = null;
          atras();
        }
      });
      return a.nombre;
    },
    field: function (t) {
      items.push({buscar:'field'});
      return t[inputField];
    },
    chooseMedia: function (t) {
      var draft = selection;
      if (!draft || !draft.files) {
        items.push({texto:draft && draft.error ? t.noFolder : t.buscandoFotos, info:true});
        return t.chooseMedia;
      }
      items.push({texto:t.saveScene, icono:'check', inicio:true, accion:function () {
        var selected = draft.files.filter(function (_, i) {return draft.on[i];});
        if (!selected.length) return App.aviso(t.nadaElegido);
        if (App.escena() !== draft.id) App.setEscena(draft.id);
        App.actualizarAmbiente(draft.id, {items:selected, includeNew:draft.includeNew});
        atras();
      }});
      items.push({texto:t.allFuture, interruptor:draft.includeNew, accion:function () {
        draft.includeNew = !draft.includeNew;
        if (draft.includeNew) draft.on = draft.files.map(function () { return true; });
      }});
      var all = draft.on.every(Boolean);
      items.push({texto:all ? t.quitarTodo : t.marcarTodo, accion:function () {
        draft.on = draft.files.map(function () {return !all;});
        if (all) draft.includeNew = false;
      }});
      draft.files.forEach(function (file, index) {
        items.push({texto:SceneFiles.filename(file), marcado:draft.on[index], accion:function () {
          draft.on[index] = !draft.on[index];
          if (!draft.on[index]) draft.includeNew = false;
        }});
      });
      return t.chooseMedia;
    },
    'editar:modo': function (t) {
      var a = ambienteEditado();
      if (!a) { pila.pop(); claves.pop(); return NIVELES[nivel()](t); }
      App.MODOS.forEach(function (m) {
        items.push({
          texto: t.modos[m],
          icono: m,
          detalle: t.modosDetalle[m],
          marcado: a.modo === m,
          accion: function () { if (App.escena() !== a.id) App.setEscena(a.id); App.actualizarAmbiente(a.id, { modo: m }); }
        });
      });
      return t.presentacion;
    },
    'editar:paspartu': function (t) {
      var a = ambienteEditado();
      if (!a) { pila.pop(); claves.pop(); return NIVELES[nivel()](t); }
      App.PASPARTUS.forEach(function (p) {
        items.push({
          texto: t.paspartus[p],
          color: COLOR_PASPARTU[p],
          marcado: a.paspartu === p,
          accion: function () { if (App.escena() !== a.id) App.setEscena(a.id); App.actualizarAmbiente(a.id, { paspartu: p }); }
        });
      });
      return t.paspartu;
    },

    reloj: function (t) {
      var r = App.reloj();
      items.push({texto:t.showClock, interruptor:App.clockVisible(), accion:App.toggleClock});
      items.push({ texto: t.tipoReloj, icono: 'tipo', valor: t.opciones.tipo[r.tipo], sub: 'reloj:tipo' });
      items.push({ texto: t.fuente, icono: 'fuente', valor: t.opciones.fuente[r.fuente], sub: 'reloj:fuente' });
      items.push({ texto: t.tamano, icono: 'tamano', valor: t.opciones.tamano[r.tamano], sub: 'reloj:tamano' });
      items.push({ texto: t.posicion, icono: 'posicion', valor: t.opciones.posicion[r.posicion], sub: 'reloj:posicion' });
      items.push({ texto: t.formatoFecha, icono: 'fecha', valor: t.opciones.formatoFecha[r.formatoFecha], sub: 'reloj:formatoFecha' });
      items.push({ seccion: t.enPantalla });
      interruptor(t, 'fecha', t.mostrarFecha, 'fecha');
      interruptor(t, 'clima', t.mostrarClima, 'clima');
      items.push({ texto: t.disenoClima, icono: 'clima', valor: r.clima ? t.opciones.diseno[r.diseno] : '—',
        sub: r.clima ? 'reloj:diseno' : null, accion: r.clima ? null : function () {} });
      interruptor(t, 'musica', t.mostrarMusica, 'musica');
      return t.relojClima;
    },
    'reloj:tipo': function (t) { opcionesReloj('tipo'); return t.tipoReloj; },
    'reloj:fuente': function (t) { opcionesReloj('fuente'); return t.fuente; },
    'reloj:tamano': function (t) { opcionesReloj('tamano'); return t.tamano; },
    'reloj:posicion': function (t) { opcionesReloj('posicion'); return t.posicion; },
    'reloj:formatoFecha': function (t) { opcionesReloj('formatoFecha'); return t.formatoFecha; },
    'reloj:diseno': function (t) {
      opcionesReloj('diseno');
      items.forEach(function (it, i) { it.detalle = t.detalleDiseno[App.OPCIONES_RELOJ.diseno[i]]; });
      return t.disenoClima;
    },

    imagen: function (t) {
      var actual = escenaActual();
      if (actual && (actual.tipo === 'fotos' || actual.tipo === 'cuadros')) {
        items.push({ texto: t.intervalo, valor: duracionFoto(t, App.imagen('intervalo')), sub: 'intervalo' });
        items.push({texto:t.order, valor:t.orderNames[App.imagen('order')], sub:'order'});
      }
      function opcion(k) {
        items.push({ texto: t[k], valor: valorImagen(k, App.imagen(k)), sub: 'imagen:' + k });
      }
      ['brillo', 'tono', 'saturacion', 'contraste'].forEach(opcion);
      items.push({ texto: t.atenuacion, icono: 'atenuacion', valor: resumenAtenuacion(t), sub: 'atenuacion' });
      items.push({ texto: t.sombra, interruptor: App.imagen('sombra'),
        accion: function () { App.setImagen('sombra', !App.imagen('sombra')); } });
      if (App.imagen('sombra')) ['intensidad', 'altura'].forEach(opcion);
      items.push({ texto: t.resetPicture, sub: 'imagen:reset' });
      if (actual && !actual.propio) items.push(editField('sceneName', actual.nombre));
      items.push({seccion:t.general});
      items.push(serverMenu('art',t));
      items.push(usbItem(t));
      return t.seccionAjustes;
    },
    order: function (t) {
      SceneOrder.modes.forEach(function (mode) {
        items.push({texto:t.orderNames[mode], marcado:App.imagen('order') === mode,
          accion:function () { App.setImagen('order', mode); atras(); }});
      });
      if (escenaActual().propio) {
        items.push({texto:t.editOrder, sub:'editOrder', alEntrar:function () { moving = -1; }});
        items.push({texto:t.filesHint, info:true});
      }
      return t.order;
    },
    editOrder: function (t) {
      var profile = App.sceneProfile();
      items.push({seccion:moving < 0 ? t.moveFrom : t.moveTo});
      (profile.files || []).forEach(function (name, i) {
        items.push({texto:(i+1) + ' · ' + name, marcado:i === moving, accion:function () {
          if (moving < 0) { moving = i; return; }
          var from = moving;
          moving = -1;
          if (from !== i) App.movePicture(from, i);
        }});
      });
      return t.editOrder;
    },
    intervalo: function (t) {
      App.INTERVALOS.forEach(function (v) {
        items.push({ texto: duracionFoto(t, v), marcado: v === App.imagen('intervalo'),
          accion: function () { App.setImagen('intervalo', v); atras(); } });
      });
      return t.intervalo;
    },
    'imagen:reset': function (t) {
      items.push({ texto: nombreEscenaActual(), info: true });
      items.push({ texto: t.keepPicture, accion: atras });
      items.push({ texto: t.resetPicture, peligro: true, accion: function () { App.resetImagen(); atras(); } });
      return t.seccionAjustes;
    },

    atenuacion: function (t) {
      var a = App.atenuacion();
      items.push({ seccion: t.noche });
      items.push({ texto: t.atenuarDeNoche, icono: 'luna', interruptor: a.noche,
        accion: function () { App.setAtenuacion('noche', !App.atenuacion().noche); } });
      [['desde', t.desde, 'reloj'], ['hasta', t.hasta, 'reloj'], ['nivelNoche', t.nivel, 'brillo']].forEach(function (f) {
        items.push({ texto: f[1], icono: f[2], valor: a.noche ? textoAtenuacion(t, f[0], a[f[0]]) : '—',
          sub: a.noche ? 'atenuacion:' + f[0] : null, accion: a.noche ? null : function () {} });
      });
      items.push({ seccion: t.sinUsarMando });
      items.push({ texto: t.despuesDe, icono: 'inactivo', valor: textoAtenuacion(t, 'minutos', a.minutos), sub: 'atenuacion:minutos' });
      items.push({ texto: t.nivel, icono: 'brillo', valor: a.minutos ? textoAtenuacion(t, 'nivelInactivo', a.nivelInactivo) : '—',
        sub: a.minutos ? 'atenuacion:nivelInactivo' : null, accion: a.minutos ? null : function () {} });
      return t.atenuacion;
    },
    'atenuacion:desde': function (t) { opcionesAtenuacion('desde'); return t.desde; },
    'atenuacion:hasta': function (t) { opcionesAtenuacion('hasta'); return t.hasta; },
    'atenuacion:nivelNoche': function (t) { opcionesAtenuacion('nivelNoche'); return t.nivelNoche; },
    'atenuacion:minutos': function (t) { opcionesAtenuacion('minutos'); return t.despuesDe; },
    'atenuacion:nivelInactivo': function (t) { opcionesAtenuacion('nivelInactivo'); return t.nivelInactivo; },

    ubicacion: function (t) {
      items.push({texto:t.editLocation, sub:'editLocation'});
      itemsBusqueda('ciudad', t, itemCiudad);
      (S.ciudades || []).forEach(function (c) { items.push(itemCiudad(c)); });
      return t.ubicacion;
    },

    editLocation: function (t) {
      var u = App.ubicacion();
      items.push(editField('cityName',u.nombre), editField('latitude',u.lat), editField('longitude',u.lon));
      return t.editLocation;
    },

    musica: function (t) {
      var M = window.Musica, actual = M.actual();
      items.push({ texto: t.localMusic, detalle: t.localHint, interruptor: M.habilitada(),
        inicio: true, accion: function () { M.habilitar(!M.habilitada()); } });
      if (!M.habilitada()) return t.localMusic;
      items.push({
        texto: t.sinMusica,
        icono: 'silencio',
        marcado: !actual,
        accion: function () { M.detener(); }
      });
      items.push({ texto: t.miMusica, icono: 'usb', sub: 'musica:usb',
        valor: actual && actual.tipo === 'usb' ? actual.nombre : '' });
      items.push({ seccion: t.radios });
      itemsBusqueda('radio', t, itemRadio);
      M.radios().forEach(function (r) { items.push(itemRadio(r)); });
      return t.localMusic;
    },

    'musica:usb': function (t) {
      var M = window.Musica, actual = M.actual();
      if (musicaUsb.estado === 'buscando') items.push({ texto: t.buscandoMusica, info: true });
      if (musicaUsb.estado === 'listo' && !musicaUsb.carpetas.length) {
        items.push({ texto: t.noHayMusica, info: true });
        items.push({ texto: typeof tizen === 'undefined' ? t.soloEnTv : t.conectaUsbMusica, info: true });
      }
      musicaUsb.carpetas.forEach(function (c) {
        items.push({
          texto: c.nombre,
          icono: 'carpeta',
          detalle: t.origen[c.origen] + ' · ' + t.nCanciones(c.archivos.length),
          marcado: !!actual && actual.tipo === 'usb' && actual.uri === c.uri,
          accion: function () { M.reproducirCarpeta(c); }
        });
      });
      return t.miMusica;
    },

    ma: function (t) {
      NowPlaying.settings(items, t);
      items.push(serverMenu('ma',t));
      items.push(editField('playerId', NowPlaying.profile().player));
      return 'Music Assistant';
    },

    idioma: function (t) {
      [['es', 'Español'], ['en', 'English'], ['de', 'Deutsch']].forEach(function (par) {
        items.push({
          texto: par[1],
          marcado: App.idioma() === par[0],
          accion: function () { App.setIdioma(par[0]); }
        });
      });
      return t.idioma;
    }
  };
  function duracionFoto(t, segundos) {
    if (!segundos) return t.fija;
    return segundos % 60 ? segundos + ' s' : t.minutos(segundos / 60);
  }
  function valorImagen(k, v) {
    return k === 'tono' ? (v > 0 ? '+' : '') + v + '°' : v + '%';
  }
  Object.keys(App.OPCIONES_IMAGEN).forEach(function (k) {
    NIVELES['imagen:' + k] = function (t) {
      App.OPCIONES_IMAGEN[k].forEach(function (v) {
        items.push({ texto: valorImagen(k, v), marcado: v === App.imagen(k),
          previa: function () { App.previewAtenuacion(k, v); },
          accion: function () { App.setImagen(k, v); atras(); } });
      });
      return t[k];
    };
  });
  GRUPOS.forEach(function (g) { NIVELES['ambientes:' + g] = nivelGrupo(g); });

  // ---------- Asistente de ambientes propios ----------
  function resumenArchivos(t, archivos) {
    var f = 0, v = 0;
    archivos.forEach(function (a) { if (a.tipo === 'video') v++; else f++; });
    return [f ? t.nFotos(f) : '', v ? t.nVideos(v) : ''].filter(Boolean).join(' · ');
  }

  function elegidos() {
    return nuevo.carpeta.archivos.filter(function (a, i) { return nuevo.elegidos[i]; });
  }

  function selectFiles(a) {
    var draft = selection = {id:a.id, includeNew:a.includeNew};
    SceneFiles.media(a).then(function (files) {
      if (!files.length) throw Error('empty');
      var ranks = a.items.map(SceneFiles.filename);
      function rank(f) {
        var i = ranks.indexOf(SceneFiles.filename(f));
        return i < 0 ? Infinity : i;
      }
      draft.files = files.sort(function (a,b) { return rank(a)-rank(b); });
      draft.on = draft.files.map(function (f) { return a.includeNew || rank(f) !== Infinity; });
    }).catch(function () { draft.error = true; }).then(function () {
      if (abierto && nivel() === 'chooseMedia' && selection === draft) { foco = 0; pintar(); }
    });
  }

  function editField(field, value, storage) {
    return {texto:App.t()[field], storage:storage, valor:String(value), sub:'field', clave:field,
      alEntrar:function () { inputField = field; busquedas.field.texto = String(value); }};
  }

  function saveField(value) {
    var invalid = function () { App.aviso(App.t().invalidInput); };
    value = value.trim();
    if (inputField === 'address' || inputField === 'accessKey' || inputField === 'port') {
      var s = draftServer;
      if (inputField === 'accessKey') {
        if (!/^[a-zA-Z0-9_-]{32,128}$/.test(value)) return invalid();
        s.key = value;
      } else {
        var host = inputField === 'address' ? value.toLowerCase() : s.host;
        var port = inputField === 'port' ? Number(value) : s.port;
        if ((inputField === 'address' && !Servers.valid(host)) ||
            (inputField === 'port' && (!/^[0-9]{1,5}$/.test(value) || port < 1 || port > 65535))) return invalid();
        if (host !== s.host || port !== s.port) {
          s.key = '';
          delete s.player;
          delete s.metadata;
        }
        s.host = host;
        s.port = port;
      }
      setupMessage = '';
      forgetting = false;
      atras();
      return;
    }
    if (inputField === 'playerId') {
      NowPlaying.setPlayer(value);
      atras();
      return;
    }
    if (value.length > 120 || (!value && inputField !== 'sceneName')) return invalid();
    if (inputField === 'sceneName') {
      var parent = pila[pila.length - 2];
      if (parent === 'crear:elegir') nuevo.name = value || nuevo.carpeta.nombre;
      else if (parent === 'imagen') App.renameBuiltin(value);
      else {
        var folder = SceneFiles.storage(ambienteEditado()).replace(/\/+$/, '').split('/').pop();
        if (!value && (!folder || folder === '…')) return invalid();
        if (App.escena() !== editando) App.setEscena(editando);
        App.actualizarAmbiente(editando, {nombre:value || folder});
      }
    } else {
      var u = Object.assign({},App.ubicacion());
      if (inputField === 'cityName') u.nombre = value;
      else {
        var latitude = inputField === 'latitude', n = Number(value.replace(',', '.'));
        if (!isFinite(n) || Math.abs(n) > (latitude ? 90 : 180)) return invalid();
        u[latitude ? 'lat' : 'lon'] = n;
      }
      App.setUbicacion(u);
    }
    atras();
  }

  function ambienteEditado() {
    var l = App.misAmbientes();
    for (var i = 0; i < l.length; i++) if (l[i].id === editando) return l[i];
    return null;
  }

  function crearNuevo(t) {
    var c = nuevo.carpeta;
    var lista = elegidos().map(function (a) { return { uri: a.uri, name:SceneFiles.filename(a), tipo: a.tipo }; });
    var name = nuevo.name || c.nombre;
    var id = App.crearAmbiente({ nombre: name, uri: c.uri, path: c.path, items: lista, includeNew:lista.length === c.archivos.length, modo: nuevo.modo, paspartu: nuevo.paspartu });
    nuevo = null;
    App.setEscena(id);
    App.aviso(t.creado(name));
    artPages = [];
    // Muestra el ambiente nuevo dentro de "Mis ambientes", ya marcado.
    pila = ['raiz', 'ambientes', 'ambientes:mios'];
    claves = [null, null, null];
    construir();
    foco = indiceInicial();
  }

  function construir() {
    items = [];
    var t = App.t();
    var f = NIVELES[nivel()];
    if (!f) { pila = ['raiz']; claves = [null]; f = NIVELES.raiz; }
    var texto = f(t);
    var scope = $('menu-scene');
    scope.hidden = ['imagen','ma','reloj','ubicacion','editar'].indexOf(pila[1]) < 0;
    if (!scope.hidden) {
      scope.textContent = t.sceneOnly + ' · ';
      var title = document.createElement('strong');
      title.textContent = nombreEscenaActual();
      scope.appendChild(title);
    }
    var raiz = pila.length === 1;
    titulo.innerHTML = raiz ? '' : svg('atras');
    titulo.appendChild(document.createTextNode(texto));
    titulo.classList.toggle('con-atras', !raiz);
    menu.classList.toggle('en-raiz', raiz);
  }

  // Cabecera (logo + nombre) y tarjeta del pie (versión y creador).
  function pintarMarco() {
    var t = App.t();
    $('menu-version').textContent = 'v' + App.VERSION;
    $('menu-app').textContent = t.nombreApp;
    var pie = $('menu-pie');
    pie.innerHTML = '';
    pie.appendChild(span('pie-icono', svg('info')));
    var datos = span('pie-datos');
    [[t.version, 'DeAmbient Music ' + App.VERSION], [t.baseVersion, 'DeAmbient Mode 1.8.1'], [t.creador, App.CREADOR]].forEach(function (par) {
      var fila = span('pie-fila');
      fila.appendChild(span('pie-etiqueta'));
      fila.firstChild.textContent = par[0];
      fila.appendChild(span('pie-valor'));
      fila.lastChild.textContent = par[1];
      datos.appendChild(fila);
    });
    pie.appendChild(datos);
  }

  // Campo de búsqueda + estado + resultados de un buscador.
  function itemsBusqueda(tipo, t, crearItem) {
    var b = busquedas[tipo];
    items.push({ buscar: tipo });
    if (b.estado === 'buscando') items.push({ texto: t.buscando, info: true });
    if (b.estado === 'vacio') items.push({ texto: t.sinResultados, info: true });
    if (b.estado === 'error') items.push({ texto: t.sinConexion, info: true });
    b.resultados.forEach(function (r) {
      var it = crearItem(r);
      it.resultado = true;
      items.push(it);
    });
    items.push({ separador: true });
  }

  function nombreMusica(t) {
    var M = window.Musica;
    if (!M || !M.habilitada()) return t.no;
    if (!M.actual()) return t.si;
    return M.actual().nombre + (M.pausada() ? ' · ' + t.pausada : '');
  }

  function itemRadio(r) {
    var actual = window.Musica.actual();
    return {
      texto: r.nombre,
      detalle: r.detalle,
      marcado: !!actual && actual.tipo === 'radio' && actual.url === r.url,
      accion: function () { window.Musica.reproducirRadio(r); }
    };
  }

  function itemCiudad(c) {
    var u = App.ubicacion();
    var marcado = u && Math.abs(u.lat - c.lat) < 0.01 && Math.abs(u.lon - c.lon) < 0.01;
    return {
      texto: c.nombre,
      detalle: c.detalle,
      marcado: marcado,
      accion: function () {
        App.setUbicacion({ nombre: c.nombre, lat: c.lat, lon: c.lon });
        App.aviso(App.t().ubicacion + ': ' + c.nombre);
      }
    };
  }

  // ---------- Dibujo ----------
  function enfocable(i) { var it = items[i]; return it && !it.info && !it.separador && !it.seccion; }

  function primerEnfocable() {
    for (var i = 0; i < items.length; i++) if (enfocable(i)) return i;
    return 0;
  }

  // Al entrar a un nivel: la opción marcada (✓) o el grupo que contiene el ambiente activo.
  function indiceInicial() {
    for (var j = 0; j < items.length; j++) if (items[j].inicio) return j; // p. ej. "Continuar"
    for (var i = 0; i < items.length; i++) if (items[i].marcado || items[i].activo) return i;
    return primerEnfocable();
  }

  function pintarItem(it, i) {
    var li = document.createElement('li');
    var clases = [];
    if (it.separador) { li.className = 'separador'; return li; }
    if (it.seccion) { li.className = it.scope ? 'seccion scope' : 'seccion'; li.textContent = it.seccion; return li; }
    if (it.info) clases.push('info');
    if (i === foco) clases.push('foco');

    if (it.buscar) {
      clases.push('buscar');
      li.appendChild(span('icono', svg('buscar')));
      var campo = span('campo');
      var input = document.createElement('input');
      var secret = it.buscar === 'field' && inputField === 'accessKey';
      input.type = secret ? 'password' : 'text';
      input.spellcheck = false;
      input.id = 'buscar';
      input.setAttribute('data-tipo', it.buscar);
      input.placeholder = it.buscar === 'field' && inputField === 'playerId' ? App.t().autoPlayer : App.t()[busquedas[it.buscar].pista];
      input.value = busquedas[it.buscar].texto;
      input.setAttribute('autocomplete', 'off');
      if (it.buscar === 'field') {
        input.maxLength = secret ? 128 : 120;
        if (secret || inputField === 'address' || inputField === 'port') input.placeholder = App.t()[inputField];
      }
      input.addEventListener('input', programarCierre); // el teclado de la TV puede no enviar keydown
      campo.appendChild(input);
      var pista = document.createElement('small');
      pista.className = 'pista';
      pista.textContent = secret ? App.t().keyHint : it.buscar === 'field' ?
        (inputField === 'address' ? App.t().hostHint : App.t().confirmInput) : App.t().pistaEspacio; // el teclado de la TV no tiene barra espaciadora
      campo.appendChild(pista);
      li.appendChild(campo);
      li.className = clases.join(' ');
      return li;
    }

    if (it.icono) li.appendChild(span('icono', svg(it.icono)));
    var texto = span('texto');
    texto.textContent = it.texto;
    if (it.storage) {
      var path = document.createElement('small');
      path.className = 'storage';
      path.textContent = it.storage;
      texto.appendChild(path);
    }
    if (it.fuente) texto.className += ' muestra-' + it.fuente;
    if (it.detalle) {
      var det = document.createElement('small');
      det.textContent = it.detalle;
      if (it.activo) det.className = 'activo';
      texto.appendChild(det);
    }
    li.appendChild(texto);
    if (it.valor) {
      var valor = span('valor');
      valor.textContent = it.valor;
      li.appendChild(valor);
    }
    if (it.contador) {
      var cont = span('contador');
      cont.textContent = it.contador;
      li.appendChild(cont);
    }
    if (typeof it.interruptor === 'boolean') {
      clases.push(it.interruptor ? 'encendido' : 'apagado');
      li.appendChild(span('interruptor'));
    }
    if (it.color) {
      var muestra = span('muestra-color');
      muestra.style.backgroundColor = it.color;
      li.insertBefore(muestra, li.firstChild);
    }
    if (it.marcado) { clases.push('marcado'); li.appendChild(span('check', svg('check'))); }
    if (it.sub) { clases.push('con-sub'); li.appendChild(span('chev', svg('chev'))); }
    if (it.activo) clases.push('activo');
    if (it.peligro) clases.push('peligro');
    li.className = clases.join(' ');
    return li;
  }

  function pintar() {
    construir();
    pintarMarco();
    if (!enfocable(foco)) foco = primerEnfocable();
    lista.innerHTML = '';
    var frag = document.createDocumentFragment();
    items.forEach(function (it, i) { frag.appendChild(pintarItem(it, i)); });
    lista.appendChild(frag);
    // Desplaza solo la lista (scrollIntoView podía mover la página entera y descuadrar el fondo).
    var el = lista.children[foco];
    if (el) {
      // Si justo encima hay un título de sección, también se deja a la vista.
      var tope = el.previousSibling && el.previousSibling.classList.contains('seccion') ? el.previousSibling : el;
      var arriba = tope.offsetTop - lista.offsetTop - 8, abajo = el.offsetTop - lista.offsetTop + el.offsetHeight + 8;
      if (arriba < lista.scrollTop) lista.scrollTop = Math.max(0, arriba);
      else if (abajo > lista.scrollTop + lista.clientHeight) lista.scrollTop = abajo - lista.clientHeight;
    }
  }

  function mover(paso) {
    confirmarBorrado = false;
    var i = foco;
    for (var n = 0; n < items.length; n++) {
      i += paso;
      if (i < 0 || i >= items.length) return; // sin vuelta: se queda en el borde
      if (enfocable(i)) {
        foco = i;
        if (items[i].previa) items[i].previa(); // vista previa al pasar por la opción
        pintar();
        return;
      }
    }
  }

  // ---------- Buscadores ----------
  function buscarCiudades(texto, listo) {
    var url = 'https://geocoding-api.open-meteo.com/v1/search?count=6&format=json&language=' +
      App.idioma() + '&name=' + encodeURIComponent(texto);
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url);
    xhr.timeout = 15000;
    xhr.onload = function () {
      try {
        listo(null, (JSON.parse(xhr.responseText).results || []).map(function (c) {
          return {
            nombre: c.name,
            detalle: [c.admin1, c.country].filter(Boolean).join(', '),
            lat: c.latitude, lon: c.longitude
          };
        }));
      } catch (e) { listo(e); }
    };
    xhr.onerror = xhr.ontimeout = function () { listo(new Error('red')); };
    xhr.send();
  }

  var BUSCADORES = {
    ciudad: buscarCiudades,
    radio: function (texto, listo) { window.Musica.buscarRadios(texto, listo); }
  };

  function primerResultado() {
    for (var i = 0; i < items.length; i++) if (items[i].resultado) return i;
    return primerEnfocable();
  }

  // El teclado de la TV no tiene espacio: _ + . y - (o varios seguidos) cuentan como un espacio.
  function normalizar(texto) {
    return (texto || '').replace(/[_+.\-]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function buscar(tipo, escrito) {
    var b = busquedas[tipo];
    escrito = (escrito || '').trim();
    b.texto = escrito; // el campo sigue mostrando lo que se escribió
    var consulta = normalizar(escrito);
    if (consulta.length < 2) return;
    b.estado = 'buscando';
    b.resultados = [];
    foco = 0;
    pintar();
    BUSCADORES[tipo](consulta, function (err, resultados) {
      if (b.texto !== escrito) return; // llegó tarde: ya se buscó otra cosa
      b.resultados = resultados || [];
      b.estado = err ? 'error' : (b.resultados.length ? '' : 'vacio');
      if (abierto && nivel() === b.nivel) {
        construir();
        foco = primerResultado(); // primer resultado (o lo que sigue al buscador)
        pintar();
      }
    });
  }

  // ---------- Búsqueda de fotos y videos para "Crear ambiente" ----------
  function buscarFotos() {
    medios.estado = 'buscando';
    medios.carpetas = [];
    window.Fotos.buscarMedios(function (carpetas) {
      medios.estado = 'listo';
      medios.carpetas = carpetas;
      if (abierto && nivel() === 'crear') { foco = primerEnfocable(); pintar(); }
    });
  }

  // ---------- Búsqueda de música en USB ----------
  function buscarMusicaUsb() {
    musicaUsb.estado = 'buscando';
    musicaUsb.carpetas = [];
    window.Fotos.buscarMusica(function (carpetas) {
      musicaUsb.estado = 'listo';
      musicaUsb.carpetas = carpetas;
      if (abierto && nivel() === 'musica:usb') {
        construir();
        foco = indiceInicial();
        pintar();
      }
    });
  }

  // ---------- Abrir, cerrar y navegar ----------
  function programarCierre() {
    clearTimeout(temporizadorCierre);
    temporizadorCierre = setTimeout(function () {
      if (escribiendo()) { programarCierre(); return; } // no cierra mientras se escribe
      cerrar();
    }, 30000);
  }

  function escribiendo() {
    var input = $('buscar');
    return !!input && document.activeElement === input;
  }

  function abrir() {
    abierto = true;
    SceneFiles.resolveLegacyPaths();
    pila = ['raiz'];
    claves = [null];
    foco = 0;
    pintar();
    lista.scrollTop = 0;
    $('aviso').classList.remove('visible');
    menu.classList.add('abierto');
    menu.setAttribute('aria-hidden', 'false');
    document.body.classList.add('menu-abierto');
    App.encuadrar('rapido');
    programarCierre();
  }

  function restaurarPrevias() {
    App.restaurarReloj();
    App.restaurarAtenuacion();
  }

  function cerrar() {
    if (!abierto) return;
    abierto = false;
    setupTicket++;
    draftServer = usb = null;
    artRequest++;
    artPages = [];
    restaurarPrevias();
    var input = $('buscar');
    if (input) input.blur();
    menu.classList.remove('abierto');
    menu.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('menu-abierto');
    App.encuadrar('rapido');
    clearTimeout(temporizadorCierre);
  }

  function entrarEn(it) {
    if (it.alEntrar) it.alEntrar();
    entrar(it.sub, it.clave);
  }

  function entrar(sub, clave) {
    confirmarBorrado = false;
    var focoAnterior = foco;
    pila.push(sub);
    claves.push(clave === undefined ? null : clave);
    foco = 0;
    lista.scrollTop = 0;
    if (sub === 'crear') buscarFotos();
    if (sub === 'artServer') {
      var page = {server:Servers.selected('art'), id:clave, name:clave ? items[focoAnterior].texto : ''};
      artPages.push(page);
      var ticket = ++artRequest;
      SceneFiles.browse(clave,page.server).then(function (data) {
        if (ticket !== artRequest || !abierto || nivel() !== sub) return;
        page.data = data; foco = 0; pintar();
      }).catch(function () {
        if (ticket === artRequest && abierto && nivel() === sub) { atras(); App.aviso(clave ? App.t().noFolder : App.t().noServer); }
      });
    }
    if (sub === 'musica:usb') buscarMusicaUsb();
    // Empieza sobre la opción activa, si la hay.
    construir();
    foco = indiceInicial();
    pintar();
  }

  function atras() {
    confirmarBorrado = false;
    if (pila.length === 1) { cerrar(); return; }
    var origen = pila.pop();
    if (origen === 'serverEdit' || origen === 'serverSearch') setupTicket++;
    if (origen === 'serverEdit') draftServer = null;
    if (origen === 'usbSetup') usb = null;
    if (origen === 'artServer') { artRequest++; artPages.pop(); }
    var claveOrigen = claves.pop();
    restaurarPrevias(); // descarta una vista previa que no se confirmó con OK
    construir();
    foco = 0;
    lista.scrollTop = 0;
    for (var i = 0; i < items.length; i++) {
      if (items[i].sub === origen && (claveOrigen === null || items[i].clave === claveOrigen)) foco = i;
    }
    pintar();
  }

  function activar() {
    var it = items[foco];
    if (!it) return;
    if (it.sub) { entrarEn(it); return; }
    if (it.buscar) { var input = $('buscar'); if (input) input.focus({ preventScroll: true }); return; }
    if (it.accion) { it.accion(); pintar(); }
  }

  function teclaEnBuscador(ev, input) {
    var k = ev.keyCode;
    if (k === TECLA.OK || k === IME_LISTO) {
      input.blur();
      if (input.getAttribute('data-tipo') === 'field') {
        var value = input.value;
        if (input.type === 'password') input.value = '';
        saveField(value);
      } else buscar(input.getAttribute('data-tipo'), input.value);
    } else if (k === IME_CANCELAR || k === TECLA.ESC || k === TECLA.RETURN) {
      input.blur();
    } else if (k === TECLA.ABAJO || k === TECLA.ARRIBA) {
      if (input.type !== 'password') busquedas[input.getAttribute('data-tipo')].texto = input.value;
      input.blur();
      mover(k === TECLA.ABAJO ? 1 : -1);
    } else if (input.getAttribute('data-tipo') !== 'field' && k === TECLA.DER && input.value && input.selectionStart === input.value.length &&
        input.selectionEnd === input.value.length && input.value.charAt(input.value.length - 1) !== ' ') {
      // ▶ con el cursor al final agrega un espacio (el teclado de la TV no lo tiene).
      input.value += ' ';
      input.setSelectionRange(input.value.length, input.value.length);
      programarCierre();
    } else {
      return; // deja escribir normalmente
    }
    ev.preventDefault();
  }

  function tecla(ev) {
    programarCierre();
    var input = $('buscar');
    if (input && document.activeElement === input) { teclaEnBuscador(ev, input); return; }

    switch (ev.keyCode) {
      case TECLA.ARRIBA: mover(-1); break;
      case TECLA.ABAJO: mover(1); break;
      case TECLA.DER: if (items[foco] && items[foco].sub) entrarEn(items[foco]); break;
      case TECLA.OK: activar(); break;
      case TECLA.IZQ: case TECLA.RETURN: case TECLA.ESC: atras(); break;
      default: return;
    }
    ev.preventDefault();
  }

  window.Menu = {
    abrir: abrir,
    cerrar: cerrar,
    tecla: tecla,
    musicOpen:function () { return abierto && nivel() === 'ma'; },
    abierto: function () { return abierto; },
    // No repinta mientras se escribe: rehacer la lista destruiría el buscador y su teclado.
    refrescar: function () { if (abierto && !escribiendo()) pintar(); }
  };
})();
