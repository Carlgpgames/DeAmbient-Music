// An explicit menu action is the only trigger. Read one small, named file at the USB root.
(function () {
  'use strict';
  function parse(raw) {
    var doc = JSON.parse(raw.replace(/^\uFEFF/,''));
    if (!doc || doc.version !== 1 || (!doc.imageServer && !doc.musicAssistant)) throw Error('file');
    var services = [];
    ['imageServer','musicAssistant'].forEach(function (name) {
      if (!(name in doc)) return;
      var entry = doc[name], type = name === 'imageServer' ? 'art' : 'ma';
      if (!entry || typeof entry.host !== 'string' || typeof entry.key !== 'string' ||
          !/^[a-zA-Z0-9_-]{32,128}$/.test(entry.key)) throw Error('file');
      var s = {type:type, host:entry.host.trim().toLowerCase(), port:entry.port, key:entry.key};
      if (!Servers.allowed(s)) throw Error('file');
      if (type === 'ma') {
        if ('player' in entry) {
          if (typeof entry.player !== 'string' || entry.player.length > 120) throw Error('file');
          s.player = entry.player;
        }
        if ('metadata' in entry) {
          if (['auto','player','queue'].indexOf(entry.metadata) === -1) throw Error('file');
          s.metadata = entry.metadata;
        }
      }
      services.push(s);
    });
    return services;
  }
  function call(start) {
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () { reject(Error('usb')); }, 5500);
      start(function (value) { clearTimeout(timer); resolve(value); },
        function () { clearTimeout(timer); reject(Error('usb')); });
    });
  }
  function load(label) {
    return call(function (ok, fail) { tizen.filesystem.resolve(label,ok,fail,'r'); })
      .then(function (root) {
        return call(function (ok, fail) { root.listFiles(ok,fail); });
      }).then(function (files) {
        var file = files.filter(function (f) {
          return !f.isDirectory && f.name.toLowerCase() === 'deambient.txt';
        })[0];
        if (!file) return null;
        if (!file.fileSize || file.fileSize > 8192) throw Error('file');
        return call(function (ok, fail) {
          file.openStream('r', function (stream) {
            try { ok(stream.read(stream.bytesAvailable)); }
            catch (ignore) { fail(); }
            finally { stream.close(); }
          }, fail, 'UTF-8');
        }).then(function (raw) { return {label:label, services:parse(raw)}; });
      });
  }
  function read() {
    if (!window.tizen || !tizen.filesystem) return Promise.reject(Error('usb'));
    return call(function (ok,fail) { tizen.filesystem.listStorages(ok,fail); }).then(function (drives) {
      var invalid = false;
      return Promise.all(drives.filter(function (d) {
        return d.type === 'EXTERNAL' && (d.state === 'MOUNTED' || d.state === 'MOUNTED_READ_ONLY');
      }).map(function (d) {
        return load(d.label).catch(function () { invalid = true; });
      })).then(function (rows) {
        rows = rows.filter(Boolean);
        if (!rows.length) throw Error(invalid ? 'file' : 'usb');
        return rows;
      });
    });
  }
  window.UsbSettings = {read:read};
})();
