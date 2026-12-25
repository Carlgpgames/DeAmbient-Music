// Playback control is limited to an explicit remote key and the current MA queue.
(function () {
  'use strict';
  var legacy = 'ambiente.nowPlaying', key, cfg, $ = function (id) { return document.getElementById('np' + id); };
  var defaults = { enabled: false, mode: 'auto', changes: true, seconds: 10, cover: true,
    progress: true, transparency: 25, size: 26, server: '192.168.1.31', player: '' };
  function scene(id) {
    var next = legacy + '.' + id;
    if (key === next) return;
    key = next;
    var saved, previous = cfg;
    try {
      // Keep the original profile untouched, including for a rollback to 1.9.
      saved = JSON.parse(localStorage.getItem(key) || localStorage.getItem(legacy));
    } catch (ignore) {}
    cfg = Object.assign({}, defaults);
    Object.keys(defaults).forEach(function (k) {
      if (saved && typeof saved[k] === typeof defaults[k]) cfg[k] = saved[k];
    });
    if (!validServer(cfg.server)) cfg.server = defaults.server;
    if (previous && Object.keys(defaults).every(function (k) { return previous[k] === cfg[k]; })) return;
    players = {};
    delay = 1000;
    connect();
  }
  function validServer(value) {
    return /^192\.168\.1\.[1-9]\d?\d?$/.test(value) && Number(value.split('.')[3]) < 255;
  }
  var socket, retry, timeout, ticker, hideTimer, delay = 1000;
  var state = {}, players = {}, since = 0, shown = false, online = false;

  function clock(s) {
    s = Math.max(0, Math.floor(s));
    function two(n) { return (n < 10 ? '0' : '') + n; }
    return (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + two(Math.floor(s / 60) % 60) + ':' + two(s % 60);
  }
  function tick() {
    var length = state.duration || 0;
    var pos = (state.elapsed || 0) + (state.state === 'playing' ? (performance.now() - since) / 1000 : 0);
    if (length) pos = Math.min(length, pos);
    $('-elapsed').textContent = clock(pos);
    $('-left').textContent = length ? '−' + clock(length - Math.floor(pos)) : 'LIVE';
    $('-track').hidden = !cfg.progress || !length;
    $('-progress').style.transform = 'scaleX(' + (length ? pos / length : 0) + ')';
  }
  function show(on) {
    shown = on;
    document.body.classList.toggle('np-open', shown);
    clearTimeout(hideTimer);
    clearInterval(ticker);
    $('').classList.toggle('visible', shown);
    $('').setAttribute('aria-hidden', String(!shown));
    if (!shown) return;
    tick();
    if (state.state === 'playing') ticker = setInterval(tick, 1000);
    if (cfg.mode !== 'always' || state.state !== 'playing') {
      hideTimer = setTimeout(function () { show(false); }, cfg.seconds * 1000);
    }
  }
  function refreshMenu() {
    if (window.Menu && Menu.abierto() && document.getElementById('buscar') &&
        document.getElementById('buscar').getAttribute('data-tipo') === 'server') Menu.refrescar();
  }
  function quality(info) {
    var level = info && info.level || 0, meter = $('-meter');
    $('-quality').hidden = !(info && info.format);
    meter.hidden = !level;
    meter.setAttribute('data-level', String(level));
    for (var i = 0; i < 4; i++) meter.children[i].classList.toggle('filled', i < level);
    var parts = [];
    function format(n) { return App.idioma() === 'en' ? String(n) : String(n).replace('.', ','); }
    if (info && info.format) {
      parts.push(info.format);
      if (info.bits) parts.push(info.bits + ' Bit');
      if (info.kbps) parts.push(format(info.kbps) + ' kbit/s');
      if (info.rate) parts.push(info.rate >= 1000000 ? format(info.rate / 1000000) + ' MHz' : format(info.rate / 1000) + ' kHz');
      if (info.channels) parts.push(info.channels === 1 ? 'Mono' : info.channels === 2 ? 'Stereo' : info.channels + ' ' + App.t().ma.channels);
    }
    $('-format').textContent = parts.join(' · ');
  }

  var lastPress = -Infinity;
  function mediaKey(event) {
    var code = event.keyCode;
    if (!cfg.enabled || document.hidden || (code !== 19 && code !== 10252 && code !== 415) ||
        (window.Musica && Musica.actual())) return false;
    if (event.repeat || performance.now() - lastPress < 500) return true;
    if (!online || !state.control || !socket || socket.readyState !== 1) {
      App.aviso(!online ? App.t().sinConexion : App.t().ma.controlError, 2200);
      return true;
    }
    if (code === 415 && state.state !== 'paused') return true;
    lastPress = performance.now();
    try {
      socket.send(JSON.stringify({command: state.state === 'playing' ? 'pause' : 'play',
        track: state.track, player: state.player}));
    } catch (ignore) { reconnect(); }
    return true;
  }

  function render() {
    var t = App.t().ma;
    $('').style.fontSize = cfg.size + 'px';
    $('').style.backgroundColor = 'rgba(16,20,25,' + (1 - cfg.transparency / 100) + ')';
    $('-title').textContent = state.title || t.unknown;
    $('-byline').textContent = [state.artist, state.album].filter(Boolean).join('   ·   ');
    $('-status').textContent = state.state === 'paused' ? App.t().pausada : t.playing;
    quality(state.quality);
    $('-player').textContent = state.transport === 'spotify' ? 'Spotify · ' + (players[state.player] || '') : players[state.player] || '';
    if (typeof state.cover === 'string' && state.cover !== $('-cover').getAttribute('src')) {
      $('-cover').hidden = true;
      if (cfg.cover && state.cover.indexOf('data:image/jpeg;base64,') === 0) $('-cover').src = state.cover;
      else $('-cover').removeAttribute('src');
    }
    if (shown) tick();
  }
  $('-cover').onload = function () { this.hidden = !cfg.cover; };
  $('-cover').onerror = function () { this.hidden = true; };

  function update(data) {
    var changed = data.track !== state.track || data.title !== state.title || data.artist !== state.artist;
    var transition = data.state !== state.state;
    var redraw = !online || JSON.stringify(players) !== JSON.stringify(data.players);
    players = data.players || {};
    online = true;
    state = data;
    since = performance.now();
    if (redraw) refreshMenu();
    if (state.state !== 'playing' && state.state !== 'paused') { show(false); return; }
    render();
    if (cfg.mode === 'off') { show(false); return; }
    if (state.state === 'paused') {
      if (transition && (shown || performance.now() - lastPress < 5000)) show(true);
    } else if (transition || (changed && cfg.changes)) show(true);
  }
  function reset() {
    clearTimeout(retry);
    clearTimeout(timeout);
    if (socket) {
      socket.onclose = socket.onmessage = socket.onopen = null;
      socket.close();
      socket = null;
    }
    online = false;
    $('-cover').hidden = true;
    $('-cover').removeAttribute('src');
    state = {};
    show(false);
  }
  function reconnect() {
    reset();
    refreshMenu();
    retry = setTimeout(connect, delay);
    delay = Math.min(60000, delay * 2);
  }
  function connect() {
    reset();
    if (window.Musica) Musica.actualizarTeclas();
    if (!cfg.enabled || document.hidden || !window.MA_KEY) return;
    try {
      socket = new WebSocket('ws://' + cfg.server + ':18765/tv');
      timeout = setTimeout(reconnect, 14000);
      socket.onopen = function () {
        socket.send(JSON.stringify({ key: window.MA_KEY, player: cfg.player, cover: cfg.cover && cfg.mode !== 'off' }));
      };
      socket.onmessage = function (event) {
        try {
          var packet = JSON.parse(event.data);
          if (packet.controlError) App.aviso(App.t().ma.controlError, 2200);
          else if (!packet.heartbeat) update(packet);
          clearTimeout(timeout);
          timeout = setTimeout(reconnect, 55000);
          delay = 1000;
        } catch (ignore) { reconnect(); }
      };
      socket.onclose = reconnect;
    } catch (ignore) { reconnect(); }
  }
  function save(k, value) {
    cfg[k] = value;
    try { localStorage.setItem(key, JSON.stringify(cfg)); } catch (ignore) {}
    if (['server', 'enabled', 'mode', 'player', 'cover'].indexOf(k) !== -1) connect();
    else if (shown) { render(); show(true); }
  }
  function settings(items, t) {
    var m = t.ma;
    function option(k, label, values, names) {
      var i = values.indexOf(cfg[k]);
      items.push({ texto: label, valor: names ? names[i] : String(cfg[k]),
        accion: function () { save(k, values[(i + 1) % values.length]); } });
    }
    function toggle(k, label, hint) {
      items.push({ texto: label, detalle: hint, interruptor: cfg[k], accion: function () { save(k, !cfg[k]); } });
    }
    toggle('enabled', 'Music Assistant', m.hint);
    option('mode', m.bar, ['off', 'always', 'auto'], [t.no, m.always, m.auto]);
    var ids = [''].concat(Object.keys(players));
    if (ids.indexOf(cfg.player) < 0) ids.push(cfg.player);
    option('player', m.player, ids, ids.map(function (id) {
      return id ? players[id] || id : m.auto + (players['587783247'] ? ' · Denon' : '');
    }));
    toggle('changes', m.changes);
    option('seconds', m.duration, [5, 10, 15, 30], ['5 s', '10 s', '15 s', '30 s']);
    toggle('cover', m.cover);
    toggle('progress', m.progress);
    option('transparency', m.transparency, [10, 25, 40, 55, 70], ['10%', '25%', '40%', '55%', '70%']);
    option('size', t.tamano, [22, 26, 31], [t.opciones.tamano.pequeno, t.opciones.tamano.mediano, t.opciones.tamano.grande]);
    items.push({ seccion: online ? m.connected : cfg.enabled ? t.sinConexion : t.no });
    items.push({ buscar: 'server' });
  }
  window.NowPlaying = {
    scene: scene,
    mediaKey: mediaKey,
    settings: settings,
    enabled: function () { return cfg.enabled; },
    server: function () { return cfg.server; },
    setServer: function (value) {
      value = value.trim();
      if (validServer(value)) save('server', value);
      else App.aviso(App.t().maServer, 3000);
    },
    toggle: function () {
      if (!cfg.enabled || cfg.mode === 'off') return false;
      if (state.state === 'playing' || state.state === 'paused') { render(); show(!shown); }
      else App.aviso(online ? App.t().sinMusica : App.t().sinConexion, 2200);
      return true;
    }
  };
  document.addEventListener('visibilitychange', connect);
  window.addEventListener('online', connect);
  scene(App.escena());
})();
