(function () {
  var root = document.documentElement;
  var btn = document.querySelector('[data-theme-toggle]');

  function isDark() {
    return root.getAttribute('data-theme') === 'dark';
  }

  function sync() {
    if (!btn) return;
    btn.textContent = isDark() ? '☀️' : '🌙';
    btn.setAttribute('aria-pressed', isDark() ? 'true' : 'false');
  }

  if (btn) {
    btn.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      if (next === 'dark') root.setAttribute('data-theme', 'dark');
      else root.removeAttribute('data-theme');
      try { localStorage.setItem('sooda_theme', next); } catch (e) {}
      sync();
    });
  }

  sync();
})();
