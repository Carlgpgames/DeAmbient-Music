// Render colour into the artwork. Some TV compositors skip filters on a parent layer.
(function () {
  'use strict';
  var filter = 'none', matrix, bias, layers = [];
  var canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  var probe = canvas.getContext('2d');
  var nativeFilter = false;
  try {
    probe.filter = 'hue-rotate(120deg) saturate(0%)';
    probe.fillStyle = '#f00';
    probe.fillRect(0, 0, 1, 1);
    var test = probe.getImageData(0, 0, 1, 1).data;
    nativeFilter = test[0] > 0 && Math.abs(test[0] - test[1]) <= 1 && Math.abs(test[1] - test[2]) <= 1;
  } catch (ignore) {}

  // Matrix equivalent for Web engines without working Canvas 2D filters.
  function coefficients(deg, sat, contrast) {
    var rad = deg * Math.PI / 180, s = Math.sin(rad), c = Math.cos(rad);
    var luma = [.213, .715, .072];
    var rot = [-.213, -.715, .928, .143, .140, -.283, -.787, .715, .072];
    bias = 127.5 * (1 - contrast);
    matrix = rot.map(function (v, i) {
      var gray = luma[i % 3];
      return contrast * (gray + sat * (c * ((i % 4 === 0 ? 1 : 0) - gray) + s * v));
    });
  }
  function convert(d, i) {
    var r = d[i], g = d[i+1], b = d[i+2], m = matrix;
    d[i]   = bias + m[0]*r + m[1]*g + m[2]*b;
    d[i+1] = bias + m[3]*r + m[4]*g + m[5]*b;
    d[i+2] = bias + m[6]*r + m[7]*g + m[8]*b;
  }

  function clear(layer) {
    if (layer.frame) cancelAnimationFrame(layer.frame);
    layer.frame = 0;
    layer.host.style.filter = '';
    layer.host.style.webkitFilter = '';
    layer.host.classList.remove('color-rendered');
    if (layer.output) {
      layer.output.width = layer.output.height = 0;
      layer.host.removeChild(layer.output);
      layer.output = null;
    }
  }
  function fallback(layer) {
    clear(layer);
    if (layer.backdrop) layer.backdrop(layer.host, layer.src);
    layer.host.style.webkitFilter = filter;
    layer.host.style.filter = filter;
  }
  function draw(layer) {
    var src = layer.src, movie = src.tagName === 'VIDEO';
    if (filter === 'none') {
      clear(layer);
      if (layer.backdrop) layer.backdrop(layer.host, src);
      return;
    }
    if (movie && !nativeFilter) { fallback(layer); return; }
    if (movie && (src.readyState < 2 || !src.videoWidth)) return;
    var w = movie ? src.videoWidth : src.naturalWidth;
    var h = movie ? src.videoHeight : src.naturalHeight;
    if (!w || !h) return;
    // Keep large local originals on the native image layer. A second
    // full-resolution canvas for a 170 MP painting would exhaust TV memory.
    if (!movie && /^(file:|http:\/\/[^/]+:[0-9]+\/original\/)/.test(src.src) && (w > 1920 || h > 1080)) {
      fallback(layer); return;
    }
    try {
      var out = layer.output;
      if (!out) {
        out = layer.output = document.createElement('canvas');
        out.className = 'color-output';
        layer.host.appendChild(out);
      }
      var scale = Math.min(1, layer.contain ? Math.min(1920/w,1080/h) : Math.max(1920/w,1080/h));
      // Limit oversized panoramas and portraits to the visible TV region.
      var sw = Math.min(w, 1920/scale), sh = Math.min(h, 1080/scale);
      var width = Math.max(1, Math.round(sw*scale)), height = Math.max(1, Math.round(sh*scale));
      if (out.width !== width || out.height !== height) {
        out.width = width;
        out.height = height;
      }
      var ctx = out.getContext('2d');
      if (nativeFilter) ctx.filter = filter;
      ctx.drawImage(src, (w-sw)/2, (h-sh)/2, sw, sh, 0, 0, width, height);
      if (!nativeFilter) {
        var pixels = ctx.getImageData(0, 0, width, height);
        for (var i = 0; i < pixels.data.length; i += 4) convert(pixels.data, i);
        ctx.putImageData(pixels, 0, 0);
      }
      layer.host.style.filter = '';
      layer.host.style.webkitFilter = '';
      layer.host.classList.add('color-rendered');
      if (layer.backdrop) layer.backdrop(layer.host, out);
    } catch (ignore) { fallback(layer); return; }
    if (movie && !layer.frame && !src.paused && !src.ended) {
      layer.frame = requestAnimationFrame(function next() {
        if (!src.paused && src.currentTime === layer.time) {
          layer.frame = requestAnimationFrame(next);
          return;
        }
        layer.time = src.currentTime;
        layer.frame = 0;
        draw(layer);
      });
    }
  }
  function remove(host) {
    layers = layers.filter(function (layer) {
      if (layer.host !== host) return true;
      clear(layer);
      if (layer.start) layer.src.removeEventListener('playing', layer.start);
      return false;
    });
  }
  function attach(host, src, contain, backdrop) {
    remove(host);
    var layer = {host: host, src: src, contain: contain, backdrop: backdrop};
    layers.push(layer);
    if (src.tagName === 'VIDEO') {
      layer.start = function () { draw(layer); };
      src.addEventListener('playing', layer.start);
    }
    draw(layer);
  }
  function set(hue, saturation, contrast) {
    var next = hue || saturation !== 100 || contrast !== 100 ?
      'hue-rotate(' + hue + 'deg) saturate(' + saturation + '%) contrast(' + contrast + '%)' : 'none';
    if (next === filter) return;
    filter = next;
    coefficients(hue, saturation/100, contrast/100);
    layers.forEach(draw);
  }

  window.SceneColor = {
    attach: attach, remove: remove, set: set,
    source: function (img, url) {
      if (!nativeFilter && /^https?:/.test(url)) {
        // Prefer a readable image. If a server lacks CORS, still show the original.
        img.crossOrigin = 'anonymous';
        var failed = img.onerror;
        img.onerror = function () {
          img.onerror = failed;
          img.removeAttribute('crossorigin');
          img.src = url;
        };
      }
      img.src = url;
    },
    rgb: function (values) {
      if (filter !== 'none') convert(values, 0);
      return values;
    }
  };
})();
