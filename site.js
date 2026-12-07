/**
 * Renderizador mínimo das páginas do portfólio.
 *
 * Cada página traz o próprio template em <template id="dc-tpl"> (com {{a.b}}, <sc-for list as>,
 * <sc-if value> e onClick/onKeyDown) e uma classe Component com state/setState/renderVals.
 * O HTML já vem pré-renderizado em #dc-root (scripts/prerender.py); aqui o estado é aplicado
 * por cima, reaproveitando os nós existentes para não perder foco nem reiniciar animações.
 */
(function () {
  'use strict';
  var HOLE = /\{\{\s*([\w$]+(?:\.[\w$]+)*)\s*\}\}/g;
  var ONE = /^\{\{\s*([\w$]+(?:\.[\w$]+)*)\s*\}\}$/;

  function get(scope, path) {
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, scope);
  }
  function fill(text, scope) {
    return text.replace(HOLE, function (_, p) { var v = get(scope, p); return v == null ? '' : String(v); });
  }
  function holeOf(el, attr) {
    var m = (el.getAttribute(attr) || '').match(ONE);
    return m ? m[1] : '';
  }

  // Um ouvinte por tipo de evento; o manipulador atual fica em el.__h e muda a cada render.
  function bind(el) {
    if (!el.__h) return;
    el.__l = el.__l || {};
    Object.keys(el.__h).forEach(function (type) {
      if (el.__l[type]) return;
      el.__l[type] = true;
      el.addEventListener(type, function (e) { var f = el.__h && el.__h[type]; if (typeof f === 'function') f(e); });
    });
  }

  function kids(node, scope, parent) {
    node.childNodes.forEach(function (n) { build(n, scope, parent); });
  }

  function build(node, scope, parent) {
    if (node.nodeType === 3) { parent.appendChild(document.createTextNode(fill(node.data, scope))); return; }
    if (node.nodeType !== 1) return;
    var tag = node.localName;
    if (tag === 'sc-for') {
      var list = get(scope, holeOf(node, 'list')) || [], as = node.getAttribute('as');
      list.forEach(function (item) {
        var s = Object.create(scope); s[as] = item;
        kids(node, s, parent);
      });
      return;
    }
    if (tag === 'sc-if') { if (get(scope, holeOf(node, 'value'))) kids(node, scope, parent); return; }
    var el = document.createElementNS(node.namespaceURI, tag);
    Array.prototype.forEach.call(node.attributes, function (a) {
      if (a.name.indexOf('hint-') === 0) return;
      if (/^on[a-z]+$/.test(a.name)) {
        var m = a.value.match(ONE);
        if (m) { el.__h = el.__h || {}; el.__h[a.name.slice(2)] = get(scope, m[1]); }
        return;
      }
      el.setAttribute(a.name, fill(a.value, scope));
    });
    bind(el);
    kids(node, scope, el);
    parent.appendChild(el);
  }

  // Aplica a árvore nova (b) sobre a existente (a), nó a nó, pela posição.
  function morph(a, b) {
    var news = Array.prototype.slice.call(b.childNodes);
    news.forEach(function (n, i) {
      var o = a.childNodes[i];
      if (!o) { a.appendChild(n); return; }
      // data-key diferente = outro conteúdo: recria o nó para as animações começarem do zero
      if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || o.namespaceURI !== n.namespaceURI ||
          (n.nodeType === 1 && o.getAttribute('data-key') !== n.getAttribute('data-key'))) { a.replaceChild(n, o); return; }
      if (n.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; }
      if (n.nodeType !== 1) return;
      Array.prototype.slice.call(o.attributes).forEach(function (at) { if (!n.hasAttribute(at.name)) o.removeAttribute(at.name); });
      Array.prototype.forEach.call(n.attributes, function (at) { if (o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value); });
      o.__h = n.__h; bind(o);
      morph(o, n);
    });
    while (a.childNodes.length > news.length) a.removeChild(a.lastChild);
  }

  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.renderVals = function () { return {}; };
  DCLogic.prototype.setState = function (patch) {
    var self = this;
    Object.assign(this.state, typeof patch === 'function' ? patch(this.state) : patch);
    if (this.__q) return;
    this.__q = true;
    Promise.resolve().then(function () { self.__q = false; self.__render(); });
  };

  function mount(Component) {
    var tpl = document.getElementById('dc-tpl'), root = document.getElementById('dc-root');
    if (!tpl || !root) return;
    var c = new Component({});
    c.__render = function () {
      var frag = document.createDocumentFragment();
      kids(tpl.content, c.renderVals(), frag);
      morph(root, frag);
    };
    c.__render();
    if (!window.__PRERENDER && typeof c.componentDidMount === 'function') c.componentDidMount();
  }

  window.DCLogic = DCLogic;
  window.dcMount = mount;
})();
