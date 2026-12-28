(function () {
  var root = document.documentElement;
  var media = window.matchMedia('(prefers-color-scheme: dark)');
  var saved = null;
  try {
    saved = localStorage.getItem('theme');
  } catch (e) {}
  root.dataset.theme = saved === 'light' || saved === 'dark' ? saved : 'dark';

  function isDark() {
    return root.dataset.theme !== 'light';
  }

  document.addEventListener('DOMContentLoaded', function () {
    var meta = document.querySelector('meta[name="theme-color"]');
    var bar = document.querySelector('.topbar-meta');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'micro-button';

    function paint() {
      btn.textContent = isDark() ? 'Light mode' : 'Dark mode';
      if (meta) meta.content = isDark() ? '#170F26' : '#5B21B6';
    }
    btn.addEventListener('click', function () {
      root.dataset.theme = isDark() ? 'light' : 'dark';
      try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
      paint();
    });
    if (bar) bar.appendChild(btn);
    paint();
  });
})();
