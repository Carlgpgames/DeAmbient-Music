// Textos en español, inglés y alemán.
window.TEXTOS = {
  es: {
    dias: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
    meses: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
      'septiembre', 'octubre', 'noviembre', 'diciembre'],
    fecha: function (dia, n, mes) { return dia + ', ' + n + ' de ' + mes; },
    diasCortos: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'],
    mesesCortos: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'],
    fechaCorta: function (dia, n, mes) { return dia + ' ' + n + ' ' + mes; },
    fechaSemana: function (dia, n, mes, sem) { return dia + ' ' + n + ' ' + mes + ' · sem. ' + sem; },
    diasAbrev: ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'],
    am: 'a. m.', pm: 'p. m.',
    clima: {
      despejado: 'Despejado', nocheDespejada: 'Noche despejada', parcial: 'Parcialmente nublado',
      nublado: 'Nublado', niebla: 'Niebla', llovizna: 'Llovizna', lluvia: 'Lluvia', nieve: 'Nieve',
      chubascos: 'Chubascos', nevadas: 'Nevadas', tormenta: 'Tormenta'
    },
    menu: 'Menú',
    ambientes: 'Ambientes',
    ubicacion: 'Ubicación',
    idioma: 'Idioma',
    version: 'Versión',
    creador: 'Creador',
    buscarCiudad: 'Buscar ciudad…',
    escribeCiudad: 'Escribe una ciudad',
    buscando: 'Buscando…',
    sinResultados: 'Sin resultados',
    sinConexion: 'Sin conexión',
    brillo: 'Brillo',
    pistaMenu: 'Presiona ▶ para abrir el menú',
    escenas: { aurora: 'Aurora', minimal: 'Minimal', fotos: 'Fotos' },
    nombreIdioma: 'Español',
    relojClima: 'Reloj y clima',
    tipoReloj: 'Tipo de reloj',
    fuente: 'Fuente',
    tamano: 'Tamaño',
    posicion: 'Posición',
    mostrarFecha: 'Fecha',
    mostrarClima: 'Clima',
    formatoFecha: 'Formato de fecha',
    disenoClima: 'Diseño del clima',
    si: 'Activado', no: 'Desactivado',
    opciones: {
      tipo: { digital: 'Digital 24 h', digital12: 'Digital 12 h', porcelana: 'Porcelana', pronostico: 'Pronóstico',
        anillo: 'Anillo', cronografo: 'Cronógrafo', sector: 'Sector', orbital: 'Orbital', numeros: 'Números',
        contorno: 'Contorno', neumorfico: 'Relieve claro', 'neumorfico-oscuro': 'Relieve oscuro' },
      fuente: { sistema: 'Samsung', josefin: 'Geométrica', cormorant: 'Elegante', playfair: 'Clásica',
        quicksand: 'Redondeada', bebas: 'Condensada', spacemono: 'Máquina de escribir' },
      tamano: { pequeno: 'Pequeño', mediano: 'Mediano', grande: 'Grande' },
      posicion: { 'abajo-izq': 'Abajo a la izquierda', 'abajo-der': 'Abajo a la derecha',
        'arriba-izq': 'Arriba a la izquierda', 'arriba-der': 'Arriba a la derecha', centro: 'Centro' },
      formatoFecha: { larga: 'Larga', corta: 'Corta', semana: 'Con número de semana' },
      diseno: { linea: 'Bajo el reloj', tarjeta: 'Tarjeta · 3 días', barra: 'Barra · 5 días', columna: 'Columna · 5 días' }
    },
    detalleDiseno: { linea: 'Clima de ahora, en una línea', tarjeta: 'Junto al reloj',
      barra: 'Arriba o abajo, opuesta al reloj', columna: 'A un costado, opuesta al reloj' },
    crearAmbiente: 'Crear ambiente',
    buscandoFotos: 'Buscando fotos y videos…',
    sinFotos: 'No se encontraron fotos ni videos',
    conectaUsb: 'Conecta una memoria USB con fotos o videos',
    soloEnTv: 'Disponible solo en la TV',
    origen: { usb: 'USB', tv: 'TV' },
    nFotos: function (n) { return n + (n === 1 ? ' foto' : ' fotos'); },
    nVideos: function (n) { return n + (n === 1 ? ' video' : ' videos'); },
    eliminar: function (n) { return 'Eliminar «' + n + '»'; },
    // Crear y editar ambientes propios
    elegirArchivos: 'Elige qué mostrar',
    continuar: 'Continuar',
    nSeleccionados: function (n) { return n + (n === 1 ? ' elegido' : ' elegidos'); },
    nadaElegido: 'Elige al menos una foto o video',
    marcarTodo: 'Elegir todo',
    quitarTodo: 'Quitar todo',
    tipoArchivo: { imagen: 'Foto', video: 'Video' },
    presentacion: 'Presentación',
    modos: { pantalla: 'Pantalla completa', cuadro: 'Cuadro', galeria: 'Galería' },
    modosDetalle: {
      pantalla: 'Fotos y videos a pantalla completa',
      cuadro: 'Una obra enmarcada con paspartú',
      galeria: 'Varias obras enmarcadas en la pared'
    },
    paspartu: 'Paspartú',
    paspartus: { blanco: 'Blanco', crema: 'Crema', negro: 'Negro' },
    misAmbientes: 'Mis ambientes',
    editar: 'Editar',
    eliminarAmbiente: 'Eliminar ambiente',
    confirmarEliminar: 'Pulsa OK otra vez para eliminar',
    creado: function (n) { return 'Ambiente creado: ' + n; },
    eliminado: function (n) { return 'Eliminado: ' + n; },
    misAmbientes: 'Mis ambientes',
    musica: 'Música',
    musicaApagada: 'Apagada',
    sinMusica: 'Sin música',
    pausada: 'En pausa',
    miMusica: 'Mi música (USB)',
    buscandoMusica: 'Buscando música…',
    noHayMusica: 'No se encontró música',
    conectaUsbMusica: 'Conecta una memoria USB con MP3',
    buscarRadio: 'Buscar radio…',
    radios: 'Radios',
    nCanciones: function (n) { return n + (n === 1 ? ' canción' : ' canciones'); },
    errorRadio: function (n) { return 'No se pudo reproducir ' + n; },
    mostrarMusica: 'Música en pantalla',
    grupos: { paisajes: 'Paisajes', animados: 'Fondos animados', arte: 'Arte', espacio: 'Espacio', mios: 'Mis ambientes' },
    nombreApp: 'DeAmbient Mode',
    seccionAmbiente: 'Ambiente',
    seccionAjustes: 'Ajustes',
    enPantalla: 'En pantalla',
    pistaEspacio: 'Usa _ o . como espacio · ▶ al final agrega uno',
    cargandoGaleria: 'Cargando galería…',
    sinGaleria: 'No se pudo cargar la galería (sin conexión). Se reintentará.',
    sinVideo: 'No se encontró el video de este ambiente',
    descargandoVideo: function (p) { return 'Descargando a la TV… ' + p + ' %'; },
    videoEnLinea: 'En línea (se descargará a la TV)',
    // Atenuación
    atenuacion: 'Atenuación',
    noche: 'Noche',
    atenuarDeNoche: 'Atenuar de noche',
    desde: 'Desde',
    hasta: 'Hasta',
    nivel: 'Nivel',
    nivelNoche: 'Nivel nocturno',
    nivelInactivo: 'Nivel sin uso',
    sinUsarMando: 'Sin usar el mando',
    despuesDe: 'Atenuar después de',
    desactivada: 'Desactivada',
    pantallaNegra: 'Pantalla negra',
    minutos: function (n) { return n === 60 ? '1 h' : n + ' min'; },
    porcentaje: function (p) { return p + ' %'; }
  },
  en: {
    dias: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    meses: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
      'September', 'October', 'November', 'December'],
    fecha: function (dia, n, mes) { return dia + ', ' + mes + ' ' + n; },
    diasCortos: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    mesesCortos: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    fechaCorta: function (dia, n, mes) { return dia + ', ' + mes + ' ' + n; },
    fechaSemana: function (dia, n, mes, sem) { return dia + ', ' + mes + ' ' + n + ' · wk ' + sem; },
    diasAbrev: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
    am: 'AM', pm: 'PM',
    clima: {
      despejado: 'Clear', nocheDespejada: 'Clear night', parcial: 'Partly cloudy',
      nublado: 'Cloudy', niebla: 'Fog', llovizna: 'Drizzle', lluvia: 'Rain', nieve: 'Snow',
      chubascos: 'Showers', nevadas: 'Snow showers', tormenta: 'Thunderstorm'
    },
    menu: 'Menu',
    ambientes: 'Scenes',
    ubicacion: 'Location',
    idioma: 'Language',
    version: 'Version',
    creador: 'Creator',
    buscarCiudad: 'Search city…',
    escribeCiudad: 'Type a city',
    buscando: 'Searching…',
    sinResultados: 'No results',
    sinConexion: 'No connection',
    brillo: 'Brightness',
    pistaMenu: 'Press ▶ to open the menu',
    escenas: { aurora: 'Aurora', minimal: 'Minimal', fotos: 'Photos' },
    nombreIdioma: 'English',
    relojClima: 'Clock & weather',
    tipoReloj: 'Clock style',
    fuente: 'Font',
    tamano: 'Size',
    posicion: 'Position',
    mostrarFecha: 'Date',
    mostrarClima: 'Weather',
    formatoFecha: 'Date format',
    disenoClima: 'Weather layout',
    si: 'On', no: 'Off',
    opciones: {
      tipo: { digital: 'Digital 24 h', digital12: 'Digital 12 h', porcelana: 'Porcelain', pronostico: 'Forecast',
        anillo: 'Ring', cronografo: 'Chronograph', sector: 'Sector', orbital: 'Orbital', numeros: 'Numerals',
        contorno: 'Outline', neumorfico: 'Soft light', 'neumorfico-oscuro': 'Soft dark' },
      fuente: { sistema: 'Samsung', josefin: 'Geometric', cormorant: 'Elegant', playfair: 'Classic',
        quicksand: 'Rounded', bebas: 'Condensed', spacemono: 'Typewriter' },
      tamano: { pequeno: 'Small', mediano: 'Medium', grande: 'Large' },
      posicion: { 'abajo-izq': 'Bottom left', 'abajo-der': 'Bottom right',
        'arriba-izq': 'Top left', 'arriba-der': 'Top right', centro: 'Center' },
      formatoFecha: { larga: 'Long', corta: 'Short', semana: 'With week number' },
      diseno: { linea: 'Under the clock', tarjeta: 'Card · 3 days', barra: 'Bar · 5 days', columna: 'Column · 5 days' }
    },
    detalleDiseno: { linea: 'Current weather, one line', tarjeta: 'Next to the clock',
      barra: 'Top or bottom, opposite the clock', columna: 'On one side, opposite the clock' },
    crearAmbiente: 'Create scene',
    buscandoFotos: 'Looking for photos and videos…',
    sinFotos: 'No photos or videos found',
    conectaUsb: 'Plug in a USB drive with photos or videos',
    soloEnTv: 'Only available on the TV',
    origen: { usb: 'USB', tv: 'TV' },
    nFotos: function (n) { return n + (n === 1 ? ' photo' : ' photos'); },
    nVideos: function (n) { return n + (n === 1 ? ' video' : ' videos'); },
    eliminar: function (n) { return 'Delete “' + n + '”'; },
    // Create and edit your own scenes
    elegirArchivos: 'Choose what to show',
    continuar: 'Continue',
    nSeleccionados: function (n) { return n + ' selected'; },
    nadaElegido: 'Choose at least one photo or video',
    marcarTodo: 'Select all',
    quitarTodo: 'Clear all',
    tipoArchivo: { imagen: 'Photo', video: 'Video' },
    presentacion: 'Presentation',
    modos: { pantalla: 'Full screen', cuadro: 'Framed', galeria: 'Gallery wall' },
    modosDetalle: {
      pantalla: 'Photos and videos full screen',
      cuadro: 'One framed piece with a mat',
      galeria: 'Several framed pieces on the wall'
    },
    paspartu: 'Mat',
    paspartus: { blanco: 'White', crema: 'Cream', negro: 'Black' },
    misAmbientes: 'My scenes',
    editar: 'Edit',
    eliminarAmbiente: 'Delete scene',
    confirmarEliminar: 'Press OK again to delete',
    creado: function (n) { return 'Scene created: ' + n; },
    eliminado: function (n) { return 'Deleted: ' + n; },
    misAmbientes: 'My scenes',
    musica: 'Music',
    musicaApagada: 'Off',
    sinMusica: 'No music',
    pausada: 'Paused',
    miMusica: 'My music (USB)',
    buscandoMusica: 'Looking for music…',
    noHayMusica: 'No music found',
    conectaUsbMusica: 'Plug in a USB drive with MP3s',
    buscarRadio: 'Search radio…',
    radios: 'Radio stations',
    nCanciones: function (n) { return n + (n === 1 ? ' song' : ' songs'); },
    errorRadio: function (n) { return 'Could not play ' + n; },
    mostrarMusica: 'Music on screen',
    grupos: { paisajes: 'Landscapes', animados: 'Animated backgrounds', arte: 'Art', espacio: 'Space', mios: 'My scenes' },
    nombreApp: 'DeAmbient Mode',
    seccionAmbiente: 'Scene',
    seccionAjustes: 'Settings',
    enPantalla: 'On screen',
    pistaEspacio: 'Use _ or . for a space · ▶ at the end adds one',
    cargandoGaleria: 'Loading gallery…',
    sinGaleria: 'Could not load the gallery (no connection). Retrying.',
    sinVideo: 'The video for this scene was not found',
    descargandoVideo: function (p) { return 'Downloading to the TV… ' + p + '%'; },
    videoEnLinea: 'Streaming (will be saved to the TV)',
    // Dimming
    atenuacion: 'Dimming',
    noche: 'Night',
    atenuarDeNoche: 'Dim at night',
    desde: 'From',
    hasta: 'Until',
    nivel: 'Level',
    nivelNoche: 'Night level',
    nivelInactivo: 'Idle level',
    sinUsarMando: 'Without using the remote',
    despuesDe: 'Dim after',
    desactivada: 'Off',
    pantallaNegra: 'Black screen',
    minutos: function (n) { return n === 60 ? '1 h' : n + ' min'; },
    porcentaje: function (p) { return p + '%'; }
  }
};

window.TEXTOS.de = Object.assign({}, window.TEXTOS.en, {
  catalog:{
    cascada:'Wasserfall im Dschungel', niebla:'Wasserfall im Nebel', islandia:'Island', bosque:'Wolkenwald',
    arboles:'Bäume im Nebel', mar:'Ruhiges Meer', nubes:'Wolkenhimmel', atardecer:'Sonnenuntergang',
    galaxia:'Galaxie', polvo:'Sternenstaub', hexagonos:'Sechseckiges Bokeh', bokeh:'Lichter im Bokeh',
    dorado:'Goldenes Bokeh', particulas:'Partikelwellen', fluido:'Farbfluss', navidad:'Weihnachten',
    'nga-paisajes':'Landschaften', 'nga-impresionismo':'Impressionismus', 'nga-marinas':'Meer und Flüsse',
    'nga-naturalezas':'Stillleben und Blumen', 'nga-ciudades':'Städte und Architektur',
    'cma-hokusai':'Holzschnitte von Hokusai', 'cma-destacadas':'Ausgewählte Gemälde',
    'nasa-nebulosas':'Sternennebel', 'nasa-galaxias':'Galaxien', 'nasa-tierra':'Die Erde aus dem All'
  },
  dias: ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'],
  meses: ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'],
  fecha: function (d, n, m) { return d + ', ' + n + '. ' + m; },
  diasCortos: ['So','Mo','Di','Mi','Do','Fr','Sa'],
  mesesCortos: ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'],
  fechaCorta: function (d, n, m) { return d + ' ' + n + '. ' + m; },
  fechaSemana: function (d, n, m, w) { return d + ' ' + n + '. ' + m + ' · KW ' + w; },
  diasAbrev: ['SO','MO','DI','MI','DO','FR','SA'],
  clima: { despejado:'Klar', nocheDespejada:'Klare Nacht', parcial:'Heiter', nublado:'Bewölkt',
    niebla:'Nebel', llovizna:'Nieselregen', lluvia:'Regen', nieve:'Schnee', chubascos:'Schauer',
    nevadas:'Schneeschauer', tormenta:'Gewitter' },
  menu:'Menü', ambientes:'Szenen', ubicacion:'Ort', idioma:'Sprache', creador:'Entwickler',
  buscarCiudad:'Stadt suchen…', escribeCiudad:'Stadt eingeben', buscando:'Suche läuft…',
  sinResultados:'Keine Ergebnisse', sinConexion:'Keine Verbindung', brillo:'Helligkeit',
  pistaMenu:'Mit ▶ das Menü öffnen', escenas:{aurora:'Polarlicht',minimal:'Minimal',fotos:'Fotos'},
  nombreIdioma:'Deutsch', relojClima:'Uhr und Wetter', tipoReloj:'Uhrstil', fuente:'Schriftart',
  tamano:'Grösse', mostrarFecha:'Datum', mostrarClima:'Wetter', formatoFecha:'Datumsformat',
  disenoClima:'Wetteranzeige', si:'Ein', no:'Aus',
  opciones:{
    tipo:{digital:'Digital 24 h',digital12:'Digital 12 h',porcelana:'Porzellan',pronostico:'Vorhersage',
      anillo:'Ring',cronografo:'Chronograph',sector:'Sektor',orbital:'Umlaufbahn',numeros:'Ziffern',
      contorno:'Kontur',neumorfico:'Sanft hell','neumorfico-oscuro':'Sanft dunkel'},
    fuente:{sistema:'Samsung',josefin:'Geometrisch',cormorant:'Elegant',playfair:'Klassisch',
      quicksand:'Rund',bebas:'Schmal',spacemono:'Schreibmaschine'},
    tamano:{pequeno:'Klein',mediano:'Mittel',grande:'Gross'},
    posicion:{'abajo-izq':'Unten links','abajo-der':'Unten rechts','arriba-izq':'Oben links','arriba-der':'Oben rechts',centro:'Mitte'},
    formatoFecha:{larga:'Lang',corta:'Kurz',semana:'Mit Kalenderwoche'},
    diseno:{linea:'Unter der Uhr',tarjeta:'Karte · 3 Tage',barra:'Leiste · 5 Tage',columna:'Spalte · 5 Tage'}
  },
  detalleDiseno:{linea:'Aktuelles Wetter in einer Zeile',tarjeta:'Neben der Uhr',barra:'Oben oder unten gegenüber der Uhr',columna:'Seitlich gegenüber der Uhr'},
  crearAmbiente:'Szene erstellen', buscandoFotos:'Suche Fotos und Videos…', sinFotos:'Keine Fotos oder Videos gefunden',
  conectaUsb:'USB-Stick mit Fotos oder Videos anschliessen', soloEnTv:'Nur am TV verfügbar',
  nVideos:function(n){return n+' Video'+(n===1?'':'s');},
  nFotos:function(n){return n+' Foto'+(n===1?'':'s');}, eliminar:function(n){return '„'+n+'“ löschen';},
  elegirArchivos:'Inhalte wählen', continuar:'Weiter', nSeleccionados:function(n){return n+' ausgewählt';},
  nadaElegido:'Mindestens ein Foto oder Video wählen', marcarTodo:'Alle wählen', quitarTodo:'Auswahl aufheben',
  tipoArchivo:{imagen:'Foto',video:'Video'}, presentacion:'Darstellung',
  modos:{pantalla:'Vollbild',cuadro:'Rahmen',galeria:'Bilderwand'},
  modosDetalle:{pantalla:'Fotos und Videos im Vollbild',cuadro:'Ein Bild mit Passepartout',galeria:'Mehrere Bilder an der Wand'},
  paspartu:'Passepartout',paspartus:{blanco:'Weiss',crema:'Creme',negro:'Schwarz'},
  misAmbientes:'Meine Szenen',editar:'Bearbeiten',eliminarAmbiente:'Szene löschen',confirmarEliminar:'Zum Löschen erneut OK drücken',
  creado:function(n){return '„'+n+'“ erstellt';},eliminado:function(n){return '„'+n+'“ gelöscht';},
  musica:'Musik',musicaApagada:'Aus',sinMusica:'Keine Wiedergabe',pausada:'Pausiert',miMusica:'Meine Musik (USB)',
  buscandoMusica:'Suche Musik…', noHayMusica:'Keine Musik gefunden',conectaUsbMusica:'USB-Stick mit MP3s anschliessen',
  buscarRadio:'Radio suchen…',radios:'Radiosender',nCanciones:function(n){return n+' Titel';},
  errorRadio:function(n){return 'Wiedergabe von „'+n+'“ fehlgeschlagen';},mostrarMusica:'Musik anzeigen',
  grupos:{paisajes:'Landschaften',animados:'Bewegte Hintergründe',arte:'Kunst',espacio:'Weltall',mios:'Meine Szenen'},
  seccionAmbiente:'Szene',seccionAjustes:'Einstellungen',enPantalla:'Auf dem Bildschirm',
  pistaEspacio:'Leerschritt mit _ oder . oder am Ende mit ▶',cargandoGaleria:'Galerie wird geladen…',
  sinGaleria:'Galerie nicht erreichbar. Neuer Versuch läuft.',sinVideo:'Video nicht gefunden',
  descargandoVideo:function(p){return 'Download auf den TV · '+p+'%';}, videoEnLinea:'Stream wird auf dem TV gespeichert',
  atenuacion:'Dimmung',noche:'Nacht',atenuarDeNoche:'Nachts dimmen',desde:'Von',hasta:'Bis',nivel:'Stufe',
  nivelNoche:'Nachthelligkeit',nivelInactivo:'Ruhehelligkeit',sinUsarMando:'Bei Inaktivität',despuesDe:'Dimmen nach',
  desactivada:'Aus',pantallaNegra:'Schwarzer Bildschirm'
});
window.TEXTOS.de.ma = {
  hint:'◀ Anzeige · ⏯ Pause / Fortsetzen',channels:'Kanäle',controlError:'Wiedergabe konnte nicht geändert werden',bar:'Wiedergabeleiste',always:'Dauerhaft',auto:'Automatisch',
  player:'Player',changes:'Bei Titelwechsel anzeigen',duration:'Anzeigedauer',cover:'Albumcover',
  progress:'Fortschrittsbalken',transparency:'Transparenz',connected:'Verbunden',playing:'Wiedergabe',unknown:'Unbekannter Titel'
};
window.TEXTOS.en.ma = {
  hint:'◀ Overlay · ⏯ Pause / resume',channels:'channels',controlError:'Playback control unavailable',bar:'Playback bar',always:'Always',auto:'Automatic',
  player:'Player',changes:'Show on track change',duration:'Show for',cover:'Album cover',
  progress:'Progress bar',transparency:'Transparency',connected:'Connected',playing:'Now playing',unknown:'Unknown track'
};
window.TEXTOS.es.ma = {
  hint:'◀ Barra · ⏯ Pausar / continuar',channels:'canales',controlError:'Control de reproducción no disponible',bar:'Barra de reproducción',always:'Siempre',auto:'Automática',
  player:'Reproductor',changes:'Mostrar al cambiar de pista',duration:'Duración',cover:'Portada',
  progress:'Barra de progreso',transparency:'Transparencia',connected:'Conectado',playing:'Reproduciendo',unknown:'Pista desconocida'
};
Object.keys(window.TEXTOS).forEach(function (lang) { window.TEXTOS[lang].nombreApp = 'DeAmbient Music'; });

Object.assign(window.TEXTOS.de, {
  localMusic: 'Interne Musik', localHint: 'Radio und USB am TV abspielen', baseVersion: 'Basis',
  tono: 'Farbton', saturacion: 'Sättigung', contraste: 'Kontrast',
  sombra: 'Verlauf unten', intensidad: 'Stärke', altura: 'Höhe',
  resetPicture: 'Bildwerte zurücksetzen', keepPicture: 'Werte behalten'
});
Object.assign(window.TEXTOS.en, {
  localMusic: 'Internal music', localHint: 'Play radio and USB audio on the TV', baseVersion: 'Based on',
  tono: 'Hue', saturacion: 'Saturation', contraste: 'Contrast',
  sombra: 'Bottom gradient', intensidad: 'Strength', altura: 'Height',
  resetPicture: 'Reset picture settings', keepPicture: 'Keep settings'
});
Object.assign(window.TEXTOS.es, {
  localMusic: 'Música interna', localHint: 'Reproducir radio y USB en la TV', baseVersion: 'Base',
  tono: 'Tono', saturacion: 'Saturación', contraste: 'Contraste',
  sombra: 'Degradado inferior', intensidad: 'Intensidad', altura: 'Altura',
  resetPicture: 'Restablecer imagen', keepPicture: 'Conservar ajustes'
});

Object.assign(window.TEXTOS.de, { intervalo: 'Bildwechsel', fija: 'Aus · Bild behalten' });
Object.assign(window.TEXTOS.en, { intervalo: 'Change picture', fija: 'Off · Keep picture' });
Object.assign(window.TEXTOS.es, { intervalo: 'Cambio de imagen', fija: 'No cambiar' });

Object.assign(window.TEXTOS.de, { sceneOnly: 'Nur für diese Szene', general: 'Allgemein' });
Object.assign(window.TEXTOS.en, { sceneOnly: 'This scene only', general: 'General' });
Object.assign(window.TEXTOS.es, { sceneOnly: 'Solo esta escena', general: 'General' });

Object.assign(window.TEXTOS.de, {
  connectFolder:'Mit Serverordner verbinden', useFolder:'Diesen Ordner verbinden',
  differentFiles:'Nicht alle Bilder sind in diesem Ordner vorhanden.', savingProfile:'Szenendatei wird gespeichert…',
  linkHint:'Die Szene verwendet danach die Bilder und die JSON-Datei in diesem Ordner.',
  loadingFolders:'Ordner werden geladen…', choosePictures:'Bilder auswählen', emptyFolder:'Keine Bilder oder Unterordner',
  noShares:'Keine Freigaben verfügbar', live:'LIVE',
  serverArt:'Bildserver', browseArt:'Server durchsuchen', order:'Bildreihenfolge',
  orderNames:{sequence:'Eigene Reihenfolge', shuffle:'Zufällig (Shuffle)', name:'Name A–Z', reverse:'Umgekehrt'},
  fileSaved:'Synchronisiert', fileLocal:'Nur auf dem TV', fileConflict:'Datei extern geändert',
  reloadProfile:'Szenendatei neu laden', originals:'Originaldateien', noServer:'Bildserver nicht erreichbar',
  filesHint:'Dateiauswahl und Reihenfolge lassen sich auch in der JSON-Datei ändern.'
});
Object.assign(window.TEXTOS.en, {
  connectFolder:'Connect to server folder', useFolder:'Use this folder',
  differentFiles:'Some pictures are missing from this folder.', savingProfile:'Saving scene file…',
  linkHint:'The scene will use the pictures and JSON file in this folder.',
  loadingFolders:'Loading folders…', choosePictures:'Choose pictures', emptyFolder:'No pictures or subfolders',
  noShares:'No shares available', live:'LIVE',
  serverArt:'Image server', browseArt:'Browse server', order:'Picture order',
  orderNames:{sequence:'Custom order', shuffle:'Shuffle', name:'Name A–Z', reverse:'Reverse'},
  fileSaved:'Synced', fileLocal:'TV only', fileConflict:'File changed externally',
  reloadProfile:'Reload scene file', originals:'Original files', noServer:'Image server unavailable',
  filesHint:'Selection and order can also be edited in the JSON file.'
});
Object.assign(window.TEXTOS.es, {
  connectFolder:'Vincular a carpeta del servidor', useFolder:'Vincular esta carpeta',
  differentFiles:'Faltan imágenes en esta carpeta.', savingProfile:'Guardando el archivo del ambiente…',
  linkHint:'El ambiente usará las imágenes y el archivo JSON de esta carpeta.',
  loadingFolders:'Cargando carpetas…', choosePictures:'Elegir imágenes', emptyFolder:'No hay imágenes ni subcarpetas',
  noShares:'No hay carpetas compartidas disponibles', live:'EN DIRECTO',
  serverArt:'Servidor de imágenes', browseArt:'Explorar servidor', order:'Orden de imágenes',
  orderNames:{sequence:'Personalizado', shuffle:'Aleatorio', name:'Nombre A–Z', reverse:'Inverso'},
  fileSaved:'Sincronizado', fileLocal:'Solo en TV', fileConflict:'Archivo modificado',
  reloadProfile:'Recargar archivo', originals:'Originales', noServer:'Servidor no disponible',
  filesHint:'También puedes editar la selección y el orden en el archivo JSON.'
});
Object.assign(window.TEXTOS.de, { editOrder:'Bilder verschieben', moveFrom:'Bild mit OK auswählen', moveTo:'Zielposition mit OK bestätigen' });
Object.assign(window.TEXTOS.en, { editOrder:'Reorder pictures', moveFrom:'Select a picture with OK', moveTo:'Confirm the new position with OK' });
Object.assign(window.TEXTOS.es, { editOrder:'Mover fotos', moveFrom:'Elige una foto con OK', moveTo:'Confirma su posición con OK' });
Object.assign(window.TEXTOS.de, { sceneEdit:'Szene bearbeiten', sceneName:'Szenenname', chooseMedia:'Dateiauswahl',
  allFuture:'Neue Dateien automatisch aufnehmen', saveScene:'Auswahl speichern', showClock:'Uhr einblenden',
  editLocation:'Ort manuell eingeben', cityName:'Ortsname', latitude:'Breitengrad', longitude:'Längengrad',
  confirmInput:'Mit OK speichern', invalidInput:'Ungültige Eingabe', noFolder:'Ordner nicht erreichbar' });
Object.assign(window.TEXTOS.en, { sceneEdit:'Edit scene', sceneName:'Scene name', chooseMedia:'Choose files',
  allFuture:'Include new files automatically', saveScene:'Save selection', showClock:'Show clock',
  editLocation:'Enter location manually', cityName:'Location name', latitude:'Latitude', longitude:'Longitude',
  confirmInput:'Press OK to save', invalidInput:'Invalid value', noFolder:'Folder unavailable' });
Object.assign(window.TEXTOS.es, { sceneEdit:'Editar ambiente', sceneName:'Nombre del ambiente', chooseMedia:'Elegir archivos',
  allFuture:'Incluir nuevos archivos', saveScene:'Guardar selección', showClock:'Mostrar reloj',
  editLocation:'Introducir ubicación', cityName:'Localidad', latitude:'Latitud', longitude:'Longitud',
  confirmInput:'OK para guardar', invalidInput:'Valor no válido', noFolder:'Carpeta no disponible' });
Object.assign(window.TEXTOS.de, { playerId:'Player-ID', autoPlayer:'Automatisch' });
Object.assign(window.TEXTOS.en, { playerId:'Player ID', autoPlayer:'Automatic' });
Object.assign(window.TEXTOS.es, { playerId:'ID del reproductor', autoPlayer:'Automático' });

Object.assign(window.TEXTOS.de, {
  musicServer:'Titelerkennung', metadata:'Titelquelle', queueTitle:'Warteschlange', playerTitle:'Player-Metadaten',
  discover:'Server automatisch suchen', addServer:'Server manuell hinzufügen', savedServers:'Gespeicherte Server',
  noResults:'Kein Dienst gefunden. Adresse manuell eingeben.', address:'IP-Adresse oder Hostname', port:'Port',
  accessKey:'Zugriffsschlüssel', keyHint:'Lokaler Dienstschlüssel, kein HA-Token', testService:'Verbindung testen',
  useServer:'Speichern und verwenden', forgetServer:'Server entfernen', confirmForget:'Erneut OK zum Entfernen',
  unset:'Nicht eingerichtet', wrongKey:'Zugriff verweigert. Schlüssel und TV-Adresse prüfen.',
  upstream:'Bridge erreichbar, Music Assistant nicht erreichbar', shares:'Freigaben', players:'Player',
  badService:'Lokale Adresse, Port und Zugriffsschlüssel prüfen', storeError:'Speichern auf dem TV fehlgeschlagen',
  musicHint:'Verbindung zur lokalen Music-Assistant-Bridge', searchHint:'Sucht lokale DeAmbient-Dienste',
  storedKey:'Hinterlegt', hostHint:'Lokale IPv4-Adresse oder lokaler DNS-Name', noService:'Dienst nicht erreichbar'
});
Object.assign(window.TEXTOS.en, {
  musicServer:'Track identification', metadata:'Title source', queueTitle:'Queue', playerTitle:'Player metadata',
  discover:'Find servers automatically', addServer:'Add server manually', savedServers:'Saved servers',
  noResults:'No service found. Enter the address manually.', address:'IP address or hostname', port:'Port',
  accessKey:'Access key', keyHint:'Local service key, never an HA token', testService:'Test connection',
  useServer:'Save and use', forgetServer:'Remove server', confirmForget:'Press OK again to remove',
  unset:'Not configured', wrongKey:'Access denied. Check the key and TV address.',
  upstream:'Bridge connected, Music Assistant unavailable', shares:'Shares', players:'Players',
  badService:'Check local address, port and access key', storeError:'Could not save on the TV',
  musicHint:'Connect to the local Music Assistant bridge', searchHint:'Find local DeAmbient services',
  storedKey:'Saved', hostHint:'Local IPv4 address or local DNS name', noService:'Service unavailable'
});
Object.assign(window.TEXTOS.es, {
  musicServer:'Identificación de pistas', metadata:'Fuente del título', queueTitle:'Cola', playerTitle:'Metadatos del reproductor',
  discover:'Buscar servidores automáticamente', addServer:'Añadir servidor manualmente', savedServers:'Servidores guardados',
  noResults:'No se encontró el servicio. Introduce la dirección.', address:'Dirección IP o nombre de host', port:'Puerto',
  accessKey:'Clave de acceso', keyHint:'Clave del servicio local, nunca un token de HA', testService:'Probar conexión',
  useServer:'Guardar y usar', forgetServer:'Eliminar servidor', confirmForget:'Pulsa OK de nuevo para eliminar',
  unset:'Sin configurar', wrongKey:'Acceso denegado. Revisa la clave y la dirección del televisor.',
  upstream:'Puente conectado, Music Assistant no disponible', shares:'Carpetas compartidas', players:'Reproductores',
  badService:'Revisa la dirección local, el puerto y la clave', storeError:'No se pudo guardar en el televisor',
  musicHint:'Conexión al puente local de Music Assistant', searchHint:'Busca servicios locales de DeAmbient',
  storedKey:'Guardada', hostHint:'Dirección IPv4 local o nombre DNS local', noService:'Servicio no disponible'
});

Object.assign(window.TEXTOS.de, {
  usbImport:'Von USB importieren', usbHint:'deambient.txt im Hauptverzeichnis',
  usbMissing:'Keine deambient.txt auf dem USB-Stick gefunden', usbInvalid:'deambient.txt ist ungültig oder nicht lesbar',
  usbApply:'Verbindungen prüfen und übernehmen', usbDone:'Verbindungen importiert', usbRetry:'Erneut suchen'
});
Object.assign(window.TEXTOS.en, {
  usbImport:'Import from USB', usbHint:'deambient.txt in the root directory',
  usbMissing:'No deambient.txt found on the USB drive', usbInvalid:'Invalid or unreadable deambient.txt',
  usbApply:'Test and import connections', usbDone:'Connections imported', usbRetry:'Search again'
});
Object.assign(window.TEXTOS.es, {
  usbImport:'Importar desde USB', usbHint:'deambient.txt en el directorio raíz',
  usbMissing:'No se encontró deambient.txt en el USB', usbInvalid:'deambient.txt no es válido o no se puede leer',
  usbApply:'Probar e importar conexiones', usbDone:'Conexiones importadas', usbRetry:'Volver a buscar'
});
