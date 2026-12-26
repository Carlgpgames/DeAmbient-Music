// Keep the source list untouched. A new deck is drawn only after a full pass.
(function () {
  'use strict';
  function source(item) { return typeof item === 'string' ? item : item.uri || item.src; }
  function title(item) {
    return (item.titulo || item.name || source(item).split('/').pop()).toLowerCase();
  }
  function deck(id, list, mode, slots) {
    var key = 'ambiente.lastImage.' + id, last, remaining = [], recent = [];
    try { last = localStorage.getItem(key); } catch (ignore) {}
    if (last && list.length > 1) recent.push(last);
    function fill() {
      remaining = list.slice();
      if (mode === 'reverse') remaining.reverse();
      if (mode === 'name') remaining.sort(function (a, b) { return title(a).localeCompare(title(b)); });
      if (mode !== 'shuffle') return;
      for (var i = remaining.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1)), tmp = remaining[i];
        remaining[i] = remaining[j]; remaining[j] = tmp;
      }
    }
    return {
      next: function () {
        if (!remaining.length) fill();
        var index = 0;
        if (mode === 'shuffle') {
          while (index < remaining.length && recent.indexOf(source(remaining[index])) >= 0) index++;
        }
        var item = remaining.splice(index === remaining.length ? 0 : index, 1)[0];
        recent.push(source(item));
        while (recent.length > Math.min(slots || 1, list.length - 1)) recent.shift();
        return item;
      },
      shown: function (item) {
        try { localStorage.setItem(key, source(item)); } catch (ignore) {}
      }
    };
  }
  window.SceneOrder = { deck: deck, modes: ['sequence', 'shuffle', 'name', 'reverse'] };
})();
