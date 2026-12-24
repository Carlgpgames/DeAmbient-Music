// Valores por defecto del modo ambiente. Lo que se cambia desde el menú de la TV
// (ambiente, ubicación, idioma, brillo) se guarda en la TV y tiene prioridad.
window.AMBIENTE = {
  // Ubicación inicial para el clima (Open-Meteo, sin API key).
  ciudad: 'Santiago de Chile',
  latitud: -33.4489,
  longitud: -70.6693,

  // Idioma inicial: 'es' o 'en'
  idioma: 'de',

  // Formato de hora: true = 24 h, false = 12 h
  formato24h: true,

  // Ambiente inicial: 'aurora', 'minimal', 'fotos' o el id de un video de la lista de abajo
  escenaInicial: 'nga-paisajes',

  // Horario nocturno: entre estas horas se baja el brillo automáticamente.
  nocheDesde: 23,
  nocheHasta: 7,
  brilloNoche: 0.35,

  // Atenuación por inactividad: si no se toca el control en estos minutos, la pantalla
  // se oscurece hasta brilloInactivo. Cualquier tecla la devuelve al brillo normal.
  minutosInactividad: 10,
  brilloInactivo: 0.15,

  // Los videos de los ambientes están en data/catalogo.js (la app busca la versión más nueva en
  // GitHub) y se descargan en la TV la primera vez que hay internet (js/videos.js).


  // Galerías sin API key (js/galerias.js). fuente: 'nga', 'cleveland' o 'nasa'.
  //   nga:       coleccion de data/nga.js (paisajes, impresionismo, marinas, naturalezas, ciudades);
  //              se regenera con tools/build-galleries.js
  //   cleveland: tipo ('Painting', 'Print'…), consulta, destacadas
  //   nasa:      consulta, paginas (de 100 resultados, se elige una al azar), filtro (regex que debe
  //              aparecer en título, palabras clave o descripción; descarta fotos fuera de tema)
  galerias: [
    { id: 'nga-paisajes',      grupo: 'arte',    fuente: 'nga', coleccion: 'paisajes',
      es: 'Paisajes',                    en: 'Landscapes' },
    { id: 'nga-impresionismo', grupo: 'arte',    fuente: 'nga', coleccion: 'impresionismo',
      es: 'Impresionismo',               en: 'Impressionism' },
    { id: 'nga-marinas',       grupo: 'arte',    fuente: 'nga', coleccion: 'marinas',
      es: 'Mar y ríos',                  en: 'Sea and rivers' },
    { id: 'nga-naturalezas',   grupo: 'arte',    fuente: 'nga', coleccion: 'naturalezas',
      es: 'Naturalezas muertas y flores', en: 'Still lifes and flowers' },
    { id: 'nga-ciudades',      grupo: 'arte',    fuente: 'nga', coleccion: 'ciudades',
      es: 'Ciudades y arquitectura',     en: 'Cities and architecture' },
    { id: 'cma-hokusai',       grupo: 'arte',    fuente: 'cleveland', tipo: 'Print', consulta: 'Hokusai',
      es: 'Grabados de Hokusai',         en: 'Hokusai woodblock prints' },
    { id: 'cma-destacadas',    grupo: 'arte',    fuente: 'cleveland', tipo: 'Painting', destacadas: true,
      es: 'Pinturas destacadas',         en: 'Highlighted paintings' },
    { id: 'nasa-nebulosas',    grupo: 'espacio', fuente: 'nasa', consulta: 'nebula', filtro: 'nebula', paginas: 3,
      es: 'Nebulosas',                   en: 'Nebulae' },
    { id: 'nasa-galaxias',     grupo: 'espacio', fuente: 'nasa', consulta: 'hubble galaxy', filtro: 'galax', paginas: 6,
      es: 'Galaxias',                    en: 'Galaxies' },
    { id: 'nasa-tierra',       grupo: 'espacio', fuente: 'nasa', consulta: 'earth observation', filtro: 'earth|island|ocean|river|coast|lake|desert|mountain|volcano|glacier|aurora|cloud|storm|city lights', paginas: 20,
      es: 'La Tierra desde el espacio',  en: 'Earth from space' }
  ],
  segundosPorObra: 90,

  // Ciudades de acceso rápido en el menú Ubicación (además del buscador).
  ciudades: [
    { nombre: 'Santiago de Chile', lat: -33.4489, lon: -70.6693 },
    { nombre: 'Valparaíso',        lat: -33.0472, lon: -71.6127 },
    { nombre: 'Concepción',        lat: -36.8270, lon: -73.0503 },
    { nombre: 'La Serena',         lat: -29.9027, lon: -71.2519 },
    { nombre: 'Puerto Montt',      lat: -41.4693, lon: -72.9424 },
    { nombre: 'Buenos Aires',      lat: -34.6037, lon: -58.3816 },
    { nombre: 'Lima',              lat: -12.0464, lon: -77.0428 },
    { nombre: 'Madrid',            lat: 40.4168,  lon: -3.7038 }
  ],

  // Radios por internet de acceso rápido en el menú Música (además del buscador).
  // Streams MP3/AAC directos; se pueden agregar más con { nombre, detalle, url }.
  radios: [
    { nombre: 'Groove Salad',          detalle: 'SomaFM · Chill',         url: 'https://ice2.somafm.com/groovesalad-128-mp3' },
    { nombre: 'Drone Zone',            detalle: 'SomaFM · Ambient',       url: 'https://ice2.somafm.com/dronezone-128-mp3' },
    { nombre: 'Deep Space One',        detalle: 'SomaFM · Ambient',       url: 'https://ice2.somafm.com/deepspaceone-128-mp3' },
    { nombre: 'Lush',                  detalle: 'SomaFM · Vocal chill',   url: 'https://ice2.somafm.com/lush-128-mp3' },
    { nombre: 'Fluid',                 detalle: 'SomaFM · Instrumental',  url: 'https://ice2.somafm.com/fluid-128-mp3' },
    { nombre: 'Radio Paradise Mellow', detalle: 'Radio Paradise',         url: 'https://stream.radioparadise.com/mellow-128' },
    { nombre: 'Radio Paradise',        detalle: 'Radio Paradise · Mix',   url: 'https://stream.radioparadise.com/mp3-128' },
    { nombre: 'LITT Lofi',             detalle: 'Lo-fi',                  url: 'https://das-sa39.cdnstream1.com/5582_128' },
    { nombre: 'Beethoven FM',          detalle: 'Chile · Clásica',        url: 'https://unlimited4-us.dps.live/beethovenfm/aac/icecast.audio' },
    { nombre: 'Radio Swiss Classic',   detalle: 'Suiza · Clásica',        url: 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128' },
    { nombre: 'Radio Swiss Jazz',      detalle: 'Suiza · Jazz',           url: 'https://stream.srg-ssr.ch/m/rsj/mp3_128' },
    { nombre: 'Christmas Lounge',      detalle: 'SomaFM · Navidad',       url: 'https://ice2.somafm.com/christmas-128-mp3' }
  ],
  volumenMusica: 0.8,

  // Fotos para el ambiente 'fotos': ponlas en la carpeta photos/ y lístalas aquí.
  fotos: [
    // 'photos/playa.jpg',
  ],
  segundosPorFoto: 60,   // fotos propias y cuadros (un video dura lo que dure)

  // Solo para desarrollo: URL donde la app envía un informe técnico al arrancar
  // (ver tools/log-server.js). Déjalo vacío para desactivarlo.
  diagnostico: ''
};
