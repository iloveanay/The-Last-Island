// Loading screen awal + pengecekan WebGL + transisi ke menu
(function () {
  var screen = document.getElementById('loadingScreen');
  var bar = document.getElementById('loadBar');
  var pctEl = document.getElementById('loadPct');
  var statusEl = document.getElementById('loadStatus');
  var errEl = document.getElementById('loadErr');

  if (!screen) return;

  function hasWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) {
      return false;
    }
  }

  function setProgress(pct, text) {
    var v = Math.max(0, Math.min(100, Math.round(pct)));
    bar.style.width = v + '%';
    pctEl.textContent = v + '%';
    if (text) statusEl.textContent = text;
  }

  function fail(msg) {
    statusEl.textContent = 'Gagal memuat';
    errEl.textContent = msg;
    errEl.hidden = false;
  }

  var steps = [
    { p: 18, t: 'Memeriksa grafis WebGL...' },
    { p: 42, t: 'Memuat engine 3D...' },
    { p: 68, t: 'Membentuk pulau & lautan...' },
    { p: 88, t: 'Menyiapkan hutan & lingkungan...' },
    { p: 100, t: 'Siap dimainkan' }
  ];

  function startInitialLoad() {
    if (!hasWebGL()) {
      fail('Game tidak dapat dimulai: Perangkat atau browser tidak mendukung WebGL.');
      return;
    }

    var idx = 0;
    function nextStep() {
      var s = steps[idx];
      setProgress(s.p, s.t);
      idx++;

      if (idx < steps.length) {
        setTimeout(nextStep, 260);
      } else {
        var waitWorld = setInterval(function () {
          if (window.World && window.Game) {
            clearInterval(waitWorld);
            setTimeout(function () {
              screen.classList.add('done');
            }, 250);
          }
        }, 50);
      }
    }
    nextStep();
  }

  window.Loading = {
    showBrief: function (text, done) {
      screen.classList.remove('done');
      setProgress(25, text || 'Memuat dunia...');
      setTimeout(function () { setProgress(75, 'Menyiapkan karakter...'); }, 180);
      setTimeout(function () {
        setProgress(100, 'Masuk ke pulau...');
        setTimeout(function () {
          screen.classList.add('done');
          if (done) done();
        }, 220);
      }, 420);
    }
  };

  startInitialLoad();
})();
