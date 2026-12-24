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
  var lux = null, provider = '', capability = 'unknown', status = 'off', details = {};
  var generation = 0, cleanup = [], timeout, refresh;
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
    cleanup.forEach(function (stop) { try { stop(); } catch (ignore) {} });
    cleanup = [];
  }

  // Some firmware only reports changes. A timeout changes the menu message,
  // never the subscription. Only readings in lux can drive the dimmer.
  function probe() {
    release();
    var id = generation, expired = false;
    var sources = ['Tizen', 'AmbientLightSensor', 'devicelight'];
    var readings = {};
    details = { Tizen: 'missing', AmbientLightSensor: 'missing', devicelight: 'missing' };
    function update() {
      if (id !== generation) return;
      var before = level();
      provider = '';
      lux = null;
      sources.some(function (name) {
        if (details[name] !== 'reading') return false;
        provider = name;
        lux = readings[name];
        return true;
      });
      status = lux !== null ? 'reading' : !expired ? 'testing' : 'unavailable';
      if (status === 'unavailable' && sources.some(function (k) { return details[k] === 'blocked'; })) {
        status = 'blocked';
      }
      if (before !== level()) changed(true);
      notify();
    }
    function read(name, value) {
      if (id !== generation || typeof value !== 'number' || !isFinite(value) || value < 0 || value > 200000) return;
      if (details[name] === 'reading' && readings[name] === value) return;
      readings[name] = value;
      details[name] = 'reading';
      update();
    }
    function fail(name, error) {
      if (id !== generation) return;
      var code = error && error.name;
      details[name] = /^(SecurityError|NotAllowedError|PermissionDeniedError)$/.test(code) ? 'blocked' :
        code === 'NotSupportedError' || code === 'NotFoundError' ? 'missing' : 'error';
      update();
    }
    function nativeLight() {
      var service = window.tizen && tizen.sensorservice;
      if (!service || !service.getDefaultSensor) return;
      var sensor = service.getDefaultSensor('LIGHT');
      if (!sensor) return;
      var poll, retry, last = 0, listener = false, stopped = false;
      details.Tizen = 'waiting';
      cleanup.push(function () {
        stopped = true;
        clearTimeout(retry);
        clearInterval(poll);
        try { sensor.unsetChangeListener(); } catch (ignore) {}
        sensor.stop();
      });
      function sample(data) {
        if (stopped || id !== generation || !data) return;
        read('Tizen', data.lightLevel);
        if (details.Tizen === 'reading') last = Date.now();
      }
      function request(secondTry) {
        if (stopped || id !== generation || !sensor.getLightSensorData) return;
        function problem(error) {
          if (stopped || id !== generation) return;
          // One unsuccessful read must not tear down a working change listener.
          if (!secondTry && !last) {
            retry = setTimeout(function () { if (!last) request(true); }, 1500);
          } else if (!listener || (error && error.name === 'SecurityError')) fail('Tizen', error);
        }
        try { sensor.getLightSensorData(sample, problem); } catch (error) { problem(error); }
      }
      sensor.start(function () {
        if (stopped || id !== generation) return;
        if (sensor.setChangeListener) {
          try { sensor.setChangeListener(sample, 1500); listener = true; }
          catch (first) {
            try { sensor.setChangeListener(sample); listener = true; }
            catch (e) { if (!sensor.getLightSensorData) fail('Tizen', e); }
          }
        }
        request(false);
        if (sensor.getLightSensorData) poll = setInterval(function () {
          if (Date.now() - last >= 14000 && details.Tizen !== 'blocked' && details.Tizen !== 'missing') request(true);
        }, 15000);
      }, function (e) { fail('Tizen', e); });
    }
    function browserLight() {
      if (!window.AmbientLightSensor) return;
      var sensor;
      try { sensor = new window.AmbientLightSensor({frequency: 1}); }
      catch (error) {
        if (error.name !== 'TypeError' && error.name !== 'RangeError') throw error;
        sensor = new window.AmbientLightSensor();
      }
      details.AmbientLightSensor = 'waiting';
      cleanup.push(function () { sensor.onreading = sensor.onerror = null; sensor.stop(); });
      sensor.onreading = function () { read('AmbientLightSensor', sensor.illuminance); };
      sensor.onerror = function (event) { fail('AmbientLightSensor', event.error); };
      sensor.start();
    }
    var eventLight = function (event) { read('devicelight', event.value); };
    if ('ondevicelight' in window || window.DeviceLightEvent) details.devicelight = 'waiting';
    window.addEventListener('devicelight', eventLight);
    cleanup.push(function () { window.removeEventListener('devicelight', eventLight); });
    try { nativeLight(); } catch (nativeError) { fail('Tizen', nativeError); }
    try { browserLight(); } catch (webError) { fail('AmbientLightSensor', webError); }
    update();
    timeout = setTimeout(function () { expired = true; update(); }, 4500);
  }
  function sync(force) {
    var need = (diagnostic || cfg.enabled) && !document.hidden;
    if (!force && need === running) return;
    running = need;
    var previous = level();
    lux = null;
    capability = 'unknown';
    details = {};
    if (need) {
      try {
        var flag = tizen.systeminfo.getCapability('http://tizen.org/feature/sensor.photometer');
        if (typeof flag === 'boolean') capability = flag ? 'yes' : 'no';
      } catch (ignore) {}
      if (capability === 'unknown') {
        try {
          var legacy = tizen.systeminfo.getCapabilities().photometer;
          if (typeof legacy === 'boolean') capability = legacy ? 'yes' : 'no';
        } catch (ignore) {}
      }
      probe();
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
      var retry = open && !diagnostic && (status === 'unavailable' || status === 'blocked');
      diagnostic = open;
      sync(retry);
    },
    retry: function () { sync(true); },
    report: function () {
      return { lux: lux, provider: provider, capability: capability,
        status: status, details: Object.assign({}, details) };
    }
  };
  document.addEventListener('visibilitychange', function () { sync(); });
})();
