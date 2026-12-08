// Shared UI utilities: escaping, toasts, modals, table helpers, and validation.
(function (global) {
  'use strict';

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function toast(message, type) {
    var stack = document.getElementById('toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'toast-stack';
      stack.className = 'toast-stack';
      stack.setAttribute('role', 'status');
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    var el = document.createElement('div');
    el.className = 'toast toast-' + (type || 'info');
    el.textContent = message;
    stack.appendChild(el);
    setTimeout(function () {
      el.classList.add('is-leaving');
      setTimeout(function () { el.remove(); }, 250);
    }, 3200);
  }

  // Modal with focus trap. Returns { close }.
  function openModal(options) {
    var previous = document.activeElement;
    var backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    var titleId = 'modal-title-' + Date.now();
    backdrop.innerHTML =
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="' + titleId + '">' +
        '<div class="modal-head"><h2 id="' + titleId + '" style="font-size:var(--fs-lg);margin:0">' + esc(options.title) + '</h2>' +
        '<button type="button" class="icon-btn" data-close aria-label="Close dialog">&times;</button></div>' +
        '<div class="modal-body"></div>' +
      '</div>';
    var body = backdrop.querySelector('.modal-body');
    if (options.content instanceof Node) body.appendChild(options.content);
    else body.innerHTML = options.content || '';
    document.body.appendChild(backdrop);
    document.body.style.overflow = 'hidden';

    var modal = backdrop.querySelector('.modal');
    function close() {
      backdrop.remove();
      document.body.style.overflow = '';
      document.removeEventListener('keydown', onKey, true);
      if (previous && previous.focus) previous.focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = $$('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])', modal);
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKey, true);
    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop || e.target.closest('[data-close]')) close();
    });
    setTimeout(function () {
      var first = $('input, select, textarea, button:not([data-close])', modal) || modal.querySelector('[data-close]');
      if (first) first.focus();
    }, 20);
    return { close: close, element: modal, body: body };
  }

  function confirmDialog(message, onConfirm) {
    var wrap = document.createElement('div');
    wrap.innerHTML =
      '<p>' + esc(message) + '</p>' +
      '<div class="modal-foot">' +
        '<button type="button" class="btn btn-outline" data-cancel>Cancel</button>' +
        '<button type="button" class="btn btn-danger" data-confirm>Delete</button>' +
      '</div>';
    var m = openModal({ title: 'Confirm deletion', content: wrap });
    wrap.querySelector('[data-cancel]').addEventListener('click', m.close);
    wrap.querySelector('[data-confirm]').addEventListener('click', function () {
      m.close();
      onConfirm();
    });
  }

  // Validation helpers
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function isEmail(v) { return EMAIL_RE.test(String(v || '').trim()); }
  function isDate(v) { return /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)); }
  function isPositive(v) { return typeof v === 'number' && isFinite(v) && v >= 0; }

  // Mark a field invalid and show its message, linked via aria-describedby.
  function setFieldError(input, message) {
    var id = input.id + '-error';
    var err = document.getElementById(id);
    if (!err) {
      err = document.createElement('div');
      err.id = id;
      err.className = 'error-text';
      input.parentNode.appendChild(err);
    }
    err.textContent = message || '';
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', id);
    } else {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
  }

  // Generic sortable/filterable/paginated table controller.
  function createTable(config) {
    var state = { page: 1, pageSize: 10, sortKey: config.defaultSort || null, sortDir: 1, query: '', filters: {} };
    var root = config.root;

    function filtered() {
      var q = state.query.trim().toLowerCase();
      var rows = config.rows().filter(function (r) {
        if (q && !config.searchText(r).toLowerCase().includes(q)) return false;
        for (var k in state.filters) {
          if (state.filters[k] && String(config.filterValue(r, k)) !== state.filters[k]) return false;
        }
        return true;
      });
      if (state.sortKey) {
        var col = config.columns.find(function (c) { return c.key === state.sortKey; });
        rows.sort(function (a, b) {
          var av = col.value(a), bv = col.value(b);
          if (av < bv) return -1 * state.sortDir;
          if (av > bv) return 1 * state.sortDir;
          return 0;
        });
      }
      return rows;
    }

    function render() {
      var rows = filtered();
      var total = rows.length;
      var pages = Math.max(1, Math.ceil(total / state.pageSize));
      if (state.page > pages) state.page = pages;
      var start = (state.page - 1) * state.pageSize;
      var slice = rows.slice(start, start + state.pageSize);

      var thead = config.columns.map(function (c) {
        var cls = c.num ? ' class="num"' : '';
        if (!c.sortable) return '<th' + cls + '>' + esc(c.label) + '</th>';
        var ind = state.sortKey === c.key ? (state.sortDir === 1 ? ' ↑' : ' ↓') : '';
        var aria = state.sortKey === c.key ? (state.sortDir === 1 ? 'ascending' : 'descending') : 'none';
        return '<th' + cls + ' aria-sort="' + aria + '"><button type="button" class="sort" data-sort="' + c.key + '">' + esc(c.label) + ind + '</button></th>';
      }).join('');

      var tbody = slice.length
        ? slice.map(function (r) {
            return '<tr>' + config.columns.map(function (c) {
              var cls = c.num ? ' class="num"' : '';
              return '<td' + cls + '>' + c.render(r) + '</td>';
            }).join('') + '</tr>';
          }).join('')
        : '<tr><td class="table-empty" colspan="' + config.columns.length + '">' + esc(config.emptyText || 'No records match your filters.') + '</td></tr>';

      root.querySelector('thead').innerHTML = '<tr>' + thead + '</tr>';
      root.querySelector('tbody').innerHTML = tbody;

      var info = root.parentNode.querySelector('[data-page-info]');
      if (info) info.textContent = total ? 'Showing ' + (start + 1) + '–' + Math.min(start + state.pageSize, total) + ' of ' + total : 'No results';
      var pager = root.parentNode.querySelector('[data-pages]');
      if (pager) {
        var btns = '<button type="button" class="btn btn-outline btn-sm" data-page="' + (state.page - 1) + '"' + (state.page <= 1 ? ' disabled' : '') + '>Previous</button>' +
          '<span style="align-self:center">Page ' + state.page + ' of ' + pages + '</span>' +
          '<button type="button" class="btn btn-outline btn-sm" data-page="' + (state.page + 1) + '"' + (state.page >= pages ? ' disabled' : '') + '>Next</button>';
        pager.innerHTML = btns;
      }
    }

    root.addEventListener('click', function (e) {
      var s = e.target.closest('[data-sort]');
      if (s) {
        var key = s.getAttribute('data-sort');
        if (state.sortKey === key) state.sortDir *= -1; else { state.sortKey = key; state.sortDir = 1; }
        render();
      }
    });
    var container = root.parentNode;
    container.addEventListener('click', function (e) {
      var p = e.target.closest('[data-page]');
      if (p && !p.disabled) { state.page = parseInt(p.getAttribute('data-page'), 10); render(); }
    });
    var search = config.search;
    if (search) search.addEventListener('input', function () { state.query = search.value; state.page = 1; render(); });
    (config.filters || []).forEach(function (f) {
      f.el.addEventListener('change', function () { state.filters[f.key] = f.el.value; state.page = 1; render(); });
    });
    var size = config.sizeSelect;
    if (size) size.addEventListener('change', function () { state.pageSize = parseInt(size.value, 10); state.page = 1; render(); });

    return { render: render, state: state };
  }

  global.CamporaUI = {
    esc: esc, $: $, $$: $$, toast: toast, openModal: openModal, confirmDialog: confirmDialog,
    isEmail: isEmail, isDate: isDate, isPositive: isPositive, setFieldError: setFieldError,
    createTable: createTable
  };
})(window);