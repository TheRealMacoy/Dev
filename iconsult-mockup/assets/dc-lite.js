/* Minimal renderer for the mockup's interactive screens. */
(function () {
  function get(scope, path) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, scope);
  }
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  function interp(str, scope) {
    return str.replace(HOLE, function (_, p) { var v = get(scope, p); return v == null ? '' : String(v); });
  }
  function process(node, scope) {
    var kids = Array.prototype.slice.call(node.childNodes);
    kids.forEach(function (n) {
      if (n.nodeType === 3) { if (n.data.indexOf('{{') >= 0) n.data = interp(n.data, scope); return; }
      if (n.nodeType !== 1) return;
      if (n.tagName === 'TEMPLATE' && (n.hasAttribute('data-for') || n.hasAttribute('data-if'))) {
        var frag = document.createDocumentFragment();
        if (n.hasAttribute('data-for')) {
          var list = get(scope, n.getAttribute('data-for').replace(/[{}]/g, '')) || [];
          var as = n.getAttribute('data-as');
          list.forEach(function (item) {
            var s = Object.create(scope); s[as] = item;
            var c = n.content.cloneNode(true); process(c, s); frag.appendChild(c);
          });
        } else if (get(scope, n.getAttribute('data-if').replace(/[{}]/g, ''))) {
          var c2 = n.content.cloneNode(true); process(c2, scope); frag.appendChild(c2);
        }
        n.parentNode.replaceChild(frag, n);
        return;
      }
      Array.prototype.slice.call(n.attributes).forEach(function (a) {
        if (a.value.indexOf('{{') < 0) return;
        if (/^on/i.test(a.name)) {
          var fn = get(scope, a.value.replace(/[{}]/g, ''));
          n.removeAttribute(a.name);
          if (typeof fn === 'function') n.addEventListener(a.name.slice(2).toLowerCase(), fn);
        } else {
          var v = interp(a.value, scope);
          n.setAttribute(a.name, v);
          if (a.name === 'value') n.value = v;
        }
      });
      process(n, scope);
    });
  }
  window.DCLogic = function DCLogic(props) { this.props = props || {}; this.state = {}; };
  window.DCLogic.prototype.setState = function (patch) {
    this.state = Object.assign({}, this.state, patch); this.__render();
  };
  window.mountDC = function (Component) {
    var tpl = document.getElementById('dc-template');
    var root = document.getElementById('dc-root');
    var inst = new Component({});
    var first = true;
    inst.__render = function () {
      var active = document.activeElement, id = active && active.id, sel = null;
      try { if (id && active.selectionStart != null) sel = [active.selectionStart, active.selectionEnd]; } catch (e) {}
      var frag = tpl.content.cloneNode(true);
      process(frag, inst.renderVals());
      if (!first) frag.querySelectorAll('.rise,.rise-s,.fade-in,.enter,.reveal').forEach(function (el) { el.style.animation = 'none'; });
      root.replaceChildren(frag);
      first = false;
      if (id) { var el = document.getElementById(id); if (el) { el.focus(); if (sel) try { el.setSelectionRange(sel[0], sel[1]); } catch (e) {} } }
    };
    inst.__render();
  };
})();
