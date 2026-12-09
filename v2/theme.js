/* light / dark switch: saved per device; swaps the illustrated scenes to their day or night version */
(function () {
  var root = document.documentElement;
  var btn = document.querySelector('.theme-toggle');
  function apply(t) {
    root.dataset.theme = t;
    root.dataset.tone = t === 'dark' ? 'dark' : 'light';
    document.querySelectorAll('img[data-light][data-dark]').forEach(function (img) {
      var want = img.getAttribute(t === 'dark' ? 'data-dark' : 'data-light');
      if (img.getAttribute('src') !== want) img.setAttribute('src', want);
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#0b1633' : '#f6f7fa');
    if (btn) {
      btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      btn.querySelector('.theme-toggle__text').textContent = t === 'dark' ? 'Light' : 'Dark';
    }
  }
  apply(root.dataset.theme === 'dark' ? 'dark' : 'light');
  if (btn) btn.addEventListener('click', function () {
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('mmf-theme', next); } catch (e) {}
    apply(next);
  });
  // the moment copies pictures into its frame after load: keep them on the current theme
  window.addEventListener('load', function () { setTimeout(function () { apply(root.dataset.theme); }, 300); });
})();
