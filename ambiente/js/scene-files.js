// Only explicit server browsing or an already selected server folder uses the network.
(function () {
  'use strict';
  var current, queues = Object.create(null), max = 262144;
  function sourceURI(folder, server) {
    return 'art://' + Servers.id(server) + '/' + folder;
  }
  function parse(uri) {
    var match = /^art:\/\/(?:([a-z0-9.:-]+)\/)?([a-f0-9]{24}|v2_[A-Za-z0-9_-]{23,5600})$/.exec(uri);
    if (!match) return null;
    return {server:Servers.find('art', match[1] || Servers.legacy()), folder:match[2]};
  }
  function api(op, data, server) {
    return Servers.request(server, '/art', Object.assign({op:op},data));
  }
  function images(folder, server) {
    return api('images', {folder:folder}, server).then(function (files) {
      return files.map(function (f) {
        return {uri:'http://' + Servers.id(server) + '/original/' + folder + '/' + f.id, name:f.name,
          titulo:f.name.replace(/\.[^.]+$/, ''), tipo:'imagen'};
      });
    });
  }
  // Link an existing local scene only after all filenames match. Empty revision means create only.
  function connectFolder(folder, path, server) {
    var scene = App.misAmbientes().filter(function (a) { return a.id === App.escena(); })[0];
    if (!scene || /^art:/.test(scene.uri)) return Promise.reject(Error('invalid'));
    var uri = sourceURI(folder, server);
    var primary = 'deambient.json', separate = 'deambient-' + scene.id + '.json';
    var taken = App.misAmbientes().some(function (a) { return a.uri === uri && a.file === primary; });
    return images(folder, server).then(function (files) {
      var available = Object.create(null);
      files.forEach(function (file) { available[file.name] = file; });
      var selected = scene.items.map(function (item) { return available[filename(item)]; });
      if (!selected.length || selected.some(function (item) { return !item; })) throw Error('mismatch');
      if (App.escena() !== scene.id) throw Error('invalid');
      var profile = App.sceneProfile();
      function create(file) {
        return api('save', {folder:folder, file:file, revision:'', profile:profile},server).then(function () {
          return file;
        });
      }
      var save = taken ? create(separate) : create(primary).catch(function (error) {
        if (error.message !== 'conflict') throw error;
        return create(separate);
      });
      return save.then(function (file) {
        App.linkSource(scene.id, {uri:uri, path:path, file:file, items:selected});
      });
    });
  }
  // Older installations stored a folder ID without its display path.
  var lookingUp = false;
  function resolveLegacyPaths() {
    if (lookingUp || !App.misAmbientes().some(function (a) {
      return !a.path && a.uri && a.uri.indexOf('art://' + Servers.legacy() + '/') === 0;
    })) return;
    lookingUp = true;
    api('list', {}, Servers.find('art',Servers.legacy())).then(function (folders) {
      App.rememberPaths(folders);
      Menu.refrescar();
    }).catch(function () {}).then(function () { lookingUp = false; });
  }
  function storage(source) {
    if (!source || !source.uri) return '';
    if (/^art:/.test(source.uri)) {
      var parsed = parse(source.uri);
      return '//' + (parsed && parsed.server ? Servers.address(parsed.server) : '…') + '/' + (source.path || '…');
    }
    if (source.path) return source.path;
    var path = source.uri.replace(/^file:\/\//i, '');
    try { return decodeURIComponent(path); } catch (ignore) { return path; }
  }
  function filename(i) {
    var name = i.name || i.uri.split('/').pop();
    if (i.name) return name;
    try { return decodeURIComponent(name); } catch (ignore) { return name; }
  }
  function localDirectory(uri, mode) {
    return new Promise(function (resolve, reject) {
      tizen.filesystem.resolve(uri, resolve, reject, mode || 'rw');
    });
  }
  function contents(dir) {
    return new Promise(function (resolve, reject) { dir.listFiles(resolve, reject); });
  }
  function readLocal(dir, name) {
    return contents(dir).then(function (files) {
      var target = files.filter(function (f) { return f.name === name; })[0];
      var media = files.filter(function (f) {
        return !f.isDirectory && /\.(jpe?g|png|webp|bmp|gif|mp4|m4v|mov|mkv|webm|ts)$/i.test(f.name);
      }).map(function (f) {
        return {uri:f.toURI(), name:f.name, tipo:/\.(mp4|m4v|mov|mkv|webm|ts)$/i.test(f.name) ? 'video' : 'imagen'};
      }).sort(function (a,b) { return a.name.localeCompare(b.name); });
      if (!target) return {profile:null, revision:'', media:media};
      if (target.fileSize > max) throw Error('invalid');
      return new Promise(function (resolve, reject) {
        target.openStream('r', function (stream) {
          try {
            var raw = stream.read(stream.bytesAvailable);
            resolve({profile:JSON.parse(raw.replace(/^\uFEFF/, '')), revision:raw, media:media});
          } catch (e) { reject(e); } finally { stream.close(); }
        }, reject, 'UTF-8');
      });
    });
  }
  function writeLocal(dir, name, raw, revision) {
    return readLocal(dir, name).then(function (file) {
      if (file.revision !== revision) throw Error('conflict');
      return new Promise(function (resolve, reject) {
        var temp = dir.createFile(name + '.' + Date.now() + '.tmp');
        temp.openStream('w', function (stream) {
          try {
            stream.write(raw);
            stream.close();
            var dst = dir.fullPath.replace(/\/$/, '') + '/' + name;
            dir.moveTo(temp.fullPath, dst, true, function () { resolve({revision:raw}); }, reject);
          } catch (e) { reject(e); }
        }, reject, 'UTF-8');
      });
    });
  }
  function read(s) {
    if (s.folder) return Promise.all([api('read', {folder:s.folder, file:s.name},s.server), images(s.folder,s.server)])
      .then(function (result) { result[0].media = result[1]; return result[0]; });
    return localDirectory(s.path || s.uri).catch(function () {
      return localDirectory(s.uri);
    }).catch(function () {
      return localDirectory(s.path || s.uri, 'r');
    }).then(function (dir) {
      s.dir = dir;
      return readLocal(dir, s.name);
    });
  }
  function media(source) {
    if (/^art:/.test(source.uri)) {
      var parsed = parse(source.uri);
      return parsed ? images(parsed.folder, parsed.server) : Promise.reject(Error('invalid'));
    }
    return localDirectory(source.path || source.uri, 'r')
      .then(function (dir) { return readLocal(dir, source.file); })
      .then(function (result) { return result.media; });
  }
  function report(s, code) {
    s.status = code;
    if (current === s && window.Menu) Menu.refrescar();
  }
  // A slow or missing Tizen filesystem callback must never stall a server profile.
  function enqueue(job, s) {
    var key = s.uri + '/' + s.name;
    var queue = queues[key] = (queues[key] || Promise.resolve()).then(job).catch(function (error) {
      report(s, error && error.message === 'conflict' ? 'fileConflict' : 'fileLocal');
      if (s.folder && current === s && error && error.message === 'offline') {
        clearTimeout(s.retry);
        s.retry = setTimeout(function () { reconnect(s); }, s.delay);
        s.delay = Math.min(120000, s.delay * 3);
      }
    });
    queue.then(function () { if (queues[key] === queue) delete queues[key]; });
  }
  function reconnect(s) {
    if (!s || s !== current || !s.retry) return;
    clearTimeout(s.retry);
    s.retry = 0;
    sync(s, false);
  }
  function saveProfile(s, data) {
    if (!s.ready || s.status === 'fileConflict') return;
    report(s, 'savingProfile');
    var save = s.folder ? api('save', {folder:s.folder, file:s.name, profile:data, revision:s.revision},s.server)
      : writeLocal(s.dir, s.name, JSON.stringify(data, null, 2) + '\n', s.revision);
    return save.then(function (result) {
      s.revision = result.revision;
      clearTimeout(s.retry);
      s.retry = 0;
      s.delay = 2000;
      if (s.pending === data) {
        s.pending = null;
        try {
          var pending = JSON.parse(localStorage.getItem(s.dirty));
          if (pending && JSON.stringify(pending.profile) === JSON.stringify(data)) localStorage.removeItem(s.dirty);
        } catch (ignore) {}
      }
      report(s, 'fileSaved');
    });
  }
  function flush() {
    if (current && current.timer) {
      clearTimeout(current.timer);
      current.timer = 0;
      var s = current, data = s.pending;
      if (data && s.ready) enqueue(function () { return saveProfile(s, data); }, s);
    }
  }
  function changed() {
    var s = current;
    if (!s || s.id !== App.escena()) return;
    s.pending = App.sceneProfile();
    try { localStorage.setItem(s.dirty, JSON.stringify({profile:s.pending, revision:s.revision})); } catch (ignore) {}
    clearTimeout(s.timer);
    s.timer = setTimeout(flush, 400);
  }
  function open(id, source, reload) {
    flush();
    var previous = current;
    if (previous) clearTimeout(previous.retry);
    var s = current = {id:id, delay:2000, path:source && source.path, name:source ? source.file : 'deambient-' + id.replace(/[^a-z0-9_-]/ig, '_') + '.json',
      uri:source ? source.uri : 'documents', dirty:'ambiente.pending.' + id, status:'fileLocal'};
    var parsed = parse(s.uri);
    if (parsed) {
      s.folder = parsed.folder;
      s.server = parsed.server;
      if (!s.server) return;
    } else if (/^art:/.test(s.uri)) return;
    if (previous && previous.id === id && previous.uri === s.uri && previous.name === s.name)
      s.revision = previous.revision;
    if (!s.folder && !(window.tizen && tizen.filesystem)) return;
    s.initial = App.sceneProfile();
    sync(s, reload);
  }
  function sync(s, reload) {
    s.ready = false;
    enqueue(function () {
      var pending;
      try { pending = !reload && JSON.parse(localStorage.getItem(s.dirty)); } catch (ignore) {}
      if (current !== s && !s.pending && !s.folder) return;
      return read(s).then(function (result) {
        var profile = result.profile;
        if (profile !== null && (!profile || profile.version !== 1)) throw Error('invalid');
        s.revision = result.revision;
        if (pending && pending.revision !== s.revision && (pending.revision !== undefined || profile) &&
            JSON.stringify(pending.profile) !== JSON.stringify(profile)) throw Error('conflict');
        s.ready = true;
        if (s.pending || pending) {
          // Malformed external profiles are never overwritten by queued edits.
          if (profile && (!profile.picture || !profile.musicAssistant || !profile.clock || !profile.dimming)) {
            s.ready = false; throw Error('invalid');
          }
          s.pending = s.pending || pending.profile;
          clearTimeout(s.timer); s.timer = 0;
          return saveProfile(s, s.pending);
        }
        if (!profile) return saveProfile(s, current === s ? App.sceneProfile() : s.initial);
        if (current !== s) return;
        s.ready = false;
        App.restoreScene(profile, result.media);
        s.ready = true;
        if (reload) localStorage.removeItem(s.dirty);
        report(s, 'fileSaved');
      });
    }, s);
  }
  window.addEventListener('online', function () { reconnect(current); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) flush();
    else reconnect(current);
  });
  window.addEventListener('pagehide', flush);
  function serviceChanged(server, removed) {
    if (!removed && Servers.legacy() === Servers.id(server)) App.bindLegacyFolders();
    var s = current;
    if (!s || !s.folder) return;
    var parsed = parse(s.uri);
    if (removed && s.server && Servers.id(s.server) === Servers.id(server)) {
      clearTimeout(s.retry);
      s.retry = 0;
      s.server = null;
      s.ready = false;
      report(s, 'fileLocal');
    } else if (!removed && parsed && parsed.server && Servers.id(parsed.server) === Servers.id(server)) {
      s.server = parsed.server;
      sync(s,false);
    }
  }
  window.SceneFiles = {serviceChanged:serviceChanged, connectFolder:connectFolder, storage:storage, resolveLegacyPaths:resolveLegacyPaths, media:media, open:open, changed:changed, flush:flush, filename:filename,
    sourceURI:sourceURI, browse:function (folder,server) { return api('browse', folder ? {folder:folder} : {},server); }, images:images,
    detail:function () { return current ? App.t()[current.status] + ' · ' + current.name : ''; }};
})();
