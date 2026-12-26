// Local service credentials never enter scene profiles or discovery requests.
(function () {
  'use strict';
  var name = 'ambiente.services.v1', ports = {art:18766, ma:18765};
  var db, tested = {};
  function valid(host) {
    if (typeof host !== 'string' || host.length > 253) return false;
    if (/^[0-9.]+$/.test(host)) {
      var n = host.split('.');
      return n.length === 4 && n.every(function (v) { return /^(0|[1-9][0-9]{0,2})$/.test(v) && +v < 256; }) &&
        (+n[0] === 10 || (+n[0] === 172 && +n[1] >= 16 && +n[1] <= 31) || (+n[0] === 192 && +n[1] === 168));
    }
    return (/^[a-z][a-z0-9-]*$/.test(host) || /\.(local|lan|home\.arpa)$/.test(host)) &&
      host.split('.').every(function (part) { return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(part); });
  }
  function id(s) { return s.host + ':' + s.port; }
  function address(s) { return s.port === ports[s.type] ? s.host : id(s); }
  function allowed(s) {
    return s && (s.type === 'art' || s.type === 'ma') && valid(s.host) &&
      Number.isInteger(s.port) && s.port > 0 && s.port <= 65535;
  }
  function blank(type) { return {type:type, host:'', port:ports[type], key:''}; }
  function list(type) { return db[type].map(function (s) { return Object.assign({},s); }); }
  function find(type, endpoint) {
    return list(type).filter(function (s) { return id(s) === endpoint || address(s) === endpoint; })[0];
  }
  function selected(type) { return find(type, db.active[type]); }
  function write(next) {
    localStorage.setItem(name, JSON.stringify(next));
    db = next;
  }
  function update(next, s, remove) {
    if (!allowed(s)) throw Error('invalid');
    var type = s.type;
    next[type] = next[type].filter(function (a) { return id(a) !== id(s); });
    if (!remove) {
      var row = {type:type, host:s.host, port:s.port, key:s.key};
      if (type === 'ma') {
        if (s.player !== undefined) row.player = s.player;
        if (s.metadata) row.metadata = s.metadata;
      }
      next[type].push(row);
      next.active[type] = id(s);
    } else if (next.active[type] === id(s)) next.active[type] = next[type].length ? id(next[type][0]) : '';
    if (type === 'art' && !next.legacy && !remove) next.legacy = id(s);
  }
  function saveAll(services, remove) {
    var next = JSON.parse(JSON.stringify(db));
    services.forEach(function (s) { update(next,s,remove); });
    write(next);
  }
  function save(s, remove) { saveAll([s],remove); }
  try { db = JSON.parse(localStorage.getItem(name)); } catch (ignore) {}
  if (!db || !db.active || !Array.isArray(db.ma) || !Array.isArray(db.art)) {
    db = {art:[], ma:[], active:{}};
    ['art','ma'].forEach(function (type) {
      var prefix = type.toUpperCase() + '_', s = blank(type);
      s.host = window[prefix + 'HOST'];
      s.port = window[prefix + 'PORT'] || s.port;
      s.key = window[prefix + 'KEY'];
      if (allowed(s) && s.key) {
        db[type].push(s);
        db.active[type] = id(s);
        if (type === 'art') db.legacy = id(s);
      }
    });
    if (db.art.length || db.ma.length) try { write(db); } catch (ignore) {}
  }
  function request(s, path, data) {
    if (!allowed(s) || (data && !s.key)) return Promise.reject(Error('offline'));
    var opts = {redirect:'error', credentials:'omit', cache:'no-store'};
    if (data) {
      opts.method = 'POST';
      opts.headers = {'Content-Type':'text/plain;charset=UTF-8'};
      opts.body = JSON.stringify(Object.assign({}, data, {key:s.key}));
    }
    return new Promise(function (resolve,reject) {
      var ctrl = window.AbortController ? new AbortController() : null;
      if (ctrl) opts.signal = ctrl.signal;
      var timer = setTimeout(function () {
        if (ctrl) ctrl.abort();
        reject(Error('offline'));
      }, data ? 7000 : 2400);
      fetch('http://' + id(s) + path, opts).then(function (r) {
        if (!r.ok) throw Error(r.status === 409 ? 'conflict' : r.status === 403 ? 'denied' :
          r.status === 502 ? 'upstream' : r.status < 500 ? 'invalid' : 'offline');
        return r.json();
      }).then(function (v) { clearTimeout(timer); resolve(v); }, function (e) {
        clearTimeout(timer);
        reject(e instanceof TypeError ? Error('offline') : e);
      });
    });
  }
  function test(s) {
    if (!allowed(s) || !/^[a-zA-Z0-9_-]{32,128}$/.test(s.key)) return Promise.reject(Error('invalid'));
    var art = s.type === 'art';
    return request(s, art ? '/art' : '/test', art ? {op:'browse'} : {}).then(function (r) {
      if (art && Array.isArray(r.folders)) return r.folders.length;
      if (!art && r.players && typeof r.players === 'object') {
        tested[id(s)] = r.players;
        return Object.keys(r.players).length;
      }
      throw Error('invalid');
    });
  }
  function discover(type) {
    var seen = Object.create(null), candidates = [];
    function add(s) {
      if (allowed(s) && !seen[id(s)]) { seen[id(s)] = true; candidates.push(s); }
    }
    list(type).forEach(add);
    ['deambient-' + type + '.local','deambient.local','homeassistant.local'].concat(
      list(type === 'ma' ? 'art' : 'ma').map(function (s) { return s.host; })
    ).forEach(function (host) { add(Object.assign(blank(type),{host:host})); });
    return Promise.all(candidates.map(function (s) {
      return request(s, '/deambient').then(function (r) {
        if (r.service === 'deambient-' + type && valid(r.host))
          return {type:type,host:r.host,port:s.port,key:''};
      }).catch(function () {});
    })).then(function (all) {
      var found = Object.create(null);
      return all.filter(function (s) {
        if (!s || found[id(s)]) return false;
        found[id(s)] = true;
        return true;
      });
    });
  }
  window.Servers = {id:id, address:address, blank:blank, valid:valid, allowed:allowed, list:list, find:find,
    legacy:function () { return db.legacy; }, selected:selected, save:save, saveAll:saveAll, request:request, test:test, discover:discover,
    players:function (s) { return s && tested[id(s)] || {}; }};
})();
