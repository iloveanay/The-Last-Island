// Menu: tombol Main, Pengaturan, dan pilihan tersimpan
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var menu = $('menu'), panel = $('settings'), toast = $('toast'), timer;

  function show(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(function () { toast.classList.remove('show'); }, 2200);
  }

  function refreshSegs() {
    var segs = document.querySelectorAll('.seg');
    for (var i = 0; i < segs.length; i++) {
      var key = segs[i].getAttribute('data-key');
      var btns = segs[i].querySelectorAll('button');
      for (var j = 0; j < btns.length; j++) {
        btns[j].classList.toggle('on', btns[j].getAttribute('data-val') === Settings.data[key]);
      }
    }
  }

  document.querySelectorAll('.seg button').forEach(function (b) {
    b.addEventListener('click', function () {
      Settings.set(b.parentNode.getAttribute('data-key'), b.getAttribute('data-val'));
      refreshSegs();
    });
  });

  $('btnSet').addEventListener('click', function () { menu.hidden = true; panel.hidden = false; });
  $('btnBack').addEventListener('click', function () { panel.hidden = true; menu.hidden = false; });
  var armed = false, armT;
  function showMain() {
    $('mainBtns').hidden = false; $('playOpts').hidden = true;
    armed = false; $('btnNew').textContent = 'Ulangi dari awal';
  }
  function enter(mode) {
    var el = document.documentElement;
    if (el.requestFullscreen) { el.requestFullscreen().catch(function () {}); }
    if (screen.orientation && screen.orientation.lock) { screen.orientation.lock('landscape').catch(function () {}); }
    showMain();
    menu.hidden = true;
    if (window.Loading) {
      Loading.showBrief('Memasuki pulau...', function () { Game.start(mode); });
    } else {
      Game.start(mode);
    }
  }
  // Main -> pilihan Lanjutkan / Ulangi
  $('btnPlay').addEventListener('click', function () {
    var has = Game.hasSave();
    $('mainBtns').hidden = true; $('playOpts').hidden = false;
    $('btnCont').disabled = !has;
    $('saveHint').textContent = has ? 'Progresmu tersimpan. Ulangi akan menghapusnya.' : 'Belum ada permainan tersimpan.';
  });
  $('btnCont').addEventListener('click', function () { enter('continue'); });
  $('btnNew').addEventListener('click', function () {
    if (Game.hasSave() && !armed) {
      armed = true; $('btnNew').textContent = 'Yakin? Progres dihapus';
      clearTimeout(armT); armT = setTimeout(function () { armed = false; $('btnNew').textContent = 'Ulangi dari awal'; }, 3000);
      return;
    }
    enter('new');
  });
  $('btnPlayBack').addEventListener('click', showMain);

  window.addEventListener('error', function (e) { show('Error: ' + e.message); });
  refreshSegs();
})();
