// Applies the saved theme (light/dark) as early as possible and wires toggle buttons.
(function () {
  var KEY = 'campora.theme';
  function current() {
    try { return localStorage.getItem(KEY) || 'light'; } catch (e) { return 'light'; }
  }
  function apply(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(theme === 'dark'));
    });
  }
  function save(theme) {
    try { localStorage.setItem(KEY, theme); } catch (e) { /* storage unavailable */ }
  }
  apply(current());
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-theme-toggle]');
    if (!btn) return;
    var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    save(next);
    apply(next);
  });
  window.CamporaTheme = { set: function (t) { save(t); apply(t); }, get: current };
})();