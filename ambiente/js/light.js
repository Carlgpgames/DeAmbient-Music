// Passive light measurements only. No TV configuration, display or network writes.
(function () {
  'use strict';
  var limits = { min: [5, 10, 15, 20, 25, 30, 40, 50], max: [55, 60, 70, 80, 90, 100],
    daylight: [100, 250, 500, 1000, 2000], offset: [-30, -20, -10, 0, 10, 20, 30] };
  function profile(raw) {
    var value = { enabled: !!raw && raw.enabled === true, min: 15, max: 100, daylight: 500, offset: 0 };
    Object.keys(limits).forEach(function (k) {
      if (raw && limits[k].indexOf(raw[k]) >= 0) value[k] = raw[k];
    });
    return value;
  }
  var cfg = profile(), changed, diagnostic = false, running = false;
  var lux = null, provider = '', capability = 'unknown', status = 'off', reason = '';
  var generation = 0, dispose, timeout, refresh, poll;
  function level() {
    if (!cfg.enabled || lux === null) return null;
    // More resolution in the dark. The daylight threshold sets the upper limit.
    var ratio = Math.min(1, Math.log(1 + lux / 10) / Math.log(1 + cfg.daylight / 10));
    var target = Math.round(cfg.min + ratio * (cfg.max - cfg.min)) + cfg.offset;
    return Math.max(cfg.min, Math.min(cfg.max, target));
  }
  function notify() {
    if (diagnostic && !refresh) refresh = setTimeout(function () {
      refresh = null;
      if (diagnostic && window.Menu) Menu.refrescar();
    }, 400);
  }
  function release() {
    generation++;
    clearTimeout(timeout);
    clearInterval(poll);
    if (dispose) { try { dispose(); } catch (ignore) {} }
    dispose = null;
  }
  function probe(index) {
    release();
    var id = generation, sensor, last = 0;
    provider = ['Tizen', 'AmbientLightSensor', 'devicelight'][index] || '';
    status = provider ? 'testing' : 'unavailable';
    notify();
    if (!provider) return;

    function fail(error) {
      if (id !== generation) return;
      if (error && /^(SecurityError|NotAllowedError|PermissionDeniedError)$/.test(error.name)) reason = 'blocked';
      if (lux !== null) {
        lux = null;
        if (cfg.enabled) changed(true);
      }
      probe(index + 1);
    }
    function read(value) {
      if (id !== generation || typeof value !== 'number' || !isFinite(value) || value < 0 || value > 200000) return;
      clearTimeout(timeout);
      last = Date.now();
      var before = level();
      lux = value;
      status = 'reading';
      if (before !== level()) changed(true);
      notify();
    }
    timeout = setTimeout(fail, 4500);
    try {
      if (index === 0) {
        var service = window.tizen && tizen.sensorservice;
        if (!service || !service.getDefaultSensor) return fail();
        sensor = service.getDefaultSensor('LIGHT');
        dispose = function () {
          try { sensor.unsetChangeListener(); } catch (ignore) {}
          sensor.stop();
        };
        var sample = function (data) { read(data && data.lightLevel); };
        sensor.start(function () {
          if (id !== generation) return;
          try {
            if (sensor.setChangeListener) sensor.setChangeListener(sample, 1500);
          } catch (ignore) {}
          if (sensor.getLightSensorData) {
            function request() {
              if (id !== generation || Date.now() - last < 14000) return;
              try { sensor.getLightSensorData(sample, fail); } catch (e) { fail(e); }
            }
            poll = setInterval(request, 15000);
            request();
          }
        }, fail);
      } else if (index === 1) {
        if (!window.AmbientLightSensor) return fail();
        sensor = new window.AmbientLightSensor({ frequency: 1 });
        dispose = function () { sensor.stop(); };
        sensor.onreading = function () { read(sensor.illuminance); };
        sensor.onerror = function (event) { fail(event.error); };
        sensor.start();
      } else {
        var eventLight = function (event) { read(event.value); };
        window.addEventListener('devicelight', eventLight);
        dispose = function () { window.removeEventListener('devicelight', eventLight); };
      }
    } catch (e) { fail(e); }
  }
  function sync(force) {
    var need = (diagnostic || cfg.enabled) && !document.hidden;
    if (!force && need === running) return;
    running = need;
    var previous = level();
    lux = null;
    capability = 'unknown';
    reason = '';
    if (need) {
      try {
        var flag = tizen.systeminfo.getCapability('http://tizen.org/feature/sensor.photometer');
        if (typeof flag === 'boolean') capability = flag ? 'yes' : 'no';
      } catch (ignore) {}
      probe(0);
    } else {
      release();
      provider = '';
      status = 'off';
    }
    if (previous !== level()) changed(true);
  }
  window.RoomLight = {
    profile: profile, limits: limits, level: level,
    configure: function (settings, callback) { cfg = settings; changed = callback; sync(); },
    diagnose: function (open) {
      var retry = open && !diagnostic && status === 'unavailable';
      diagnostic = open;
      sync(retry);
    },
    retry: function () { sync(true); },
    report: function () {
      return { lux: lux, provider: provider, capability: capability,
        status: status === 'unavailable' && reason ? reason : status };
    }
  };
  document.addEventListener('visibilitychange', function () { sync(); });
})();
