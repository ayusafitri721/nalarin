(function () {
  try {
    var admin = window.location.pathname.indexOf('/admin') === 0;
    var raw = localStorage.getItem(admin ? 'evenlyns-admin-theme' : 'evenlyns-store');
    if (!raw) return;
    var t = JSON.parse(raw).state.theme;
    if (!t) return;
    var mode = t.mode || 'system';
    var dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    if (t.accent && /^#[0-9a-fA-F]{6}$/.test(t.accent)) {
      if (t.accent.toLowerCase() === '#7563e8') t.accent = '#4e85fd';
      document.documentElement.style.setProperty('--accent', t.accent);
      var color = dark ? '#081226' : t.accent;
      var metas = document.querySelectorAll('meta[name="theme-color"]');
      for (var i = 0; i < metas.length; i++) metas[i].setAttribute('content', color);
      var manifest = document.querySelector('link[rel="manifest"]');
      if (manifest) manifest.setAttribute('href', '/manifest.webmanifest?theme=' + encodeURIComponent(color) + '&dark=' + (dark ? 1 : 0));
    }
    if (t.density) document.documentElement.dataset.density = t.density;
  } catch (e) {}
})();
