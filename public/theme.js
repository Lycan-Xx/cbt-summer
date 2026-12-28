(function () {
  var root = document.documentElement;
  root.dataset.theme = 'dark';
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = '#170F26';
})();
