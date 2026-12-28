(function () {
  var root = document.documentElement;
  var media = window.matchMedia('(prefers-color-scheme: dark)');
  try {
    var saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') root.dataset.theme = saved;
  } catch (e) {}

  function isDark() {
    return root.dataset.theme ? root.dataset.theme === 'dark' : media.matches;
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
    media.addEventListener('change', paint);
    if (bar) bar.appendChild(btn);
    paint();
  });
})();
