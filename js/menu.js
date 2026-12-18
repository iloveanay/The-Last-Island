// Menu: tombol Main, Pengaturan, Server Mabar (PeerJS), dan pilihan tersimpan
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var menu = $('menu'), panel = $('settings'), lobby = $('lobbyScreen'), toast = $('toast'), timer;
  var lobbyMode = 'host';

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
    $('mainBtns').hidden = false; $('playOpts').hidden = true; $('serverOpts').hidden = true;
    armed = false; $('btnNew').textContent = 'Ulangi dari awal';
  }
  function enter(mode) {
    var el = document.documentElement;
    if (el.requestFullscreen) { el.requestFullscreen().catch(function () {}); }
    if (screen.orientation && screen.orientation.lock) { screen.orientation.lock('landscape').catch(function () {}); }
    showMain();
    menu.hidden = true;
    lobby.hidden = true;
    if (window.Loading) {
      Loading.showBrief(mode === 'multi' ? 'Memasuki server mabar...' : 'Memasuki pulau...', function () { Game.start(mode); });
    } else {
      Game.start(mode);
    }
  }

  // Main -> pilihan Lanjutkan / Ulangi / Server
  $('btnPlay').addEventListener('click', function () {
    var has = Game.hasSave();
    $('mainBtns').hidden = true; $('playOpts').hidden = false; $('serverOpts').hidden = true;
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

  // Server -> Buat Server / Gabung ke Server
  $('btnServer').addEventListener('click', function () {
    $('playOpts').hidden = true;
    $('serverOpts').hidden = false;
  });
  $('btnServerBack').addEventListener('click', function () {
    $('serverOpts').hidden = true;
    $('playOpts').hidden = false;
  });

  function openLobby(mode) {
    lobbyMode = mode;
    menu.hidden = true;
    lobby.hidden = false;
    $('lobbyTitle').textContent = mode === 'host' ? 'Buat Server Mabar' : 'Gabung ke Server';
    $('lobbyCodeInputRow').hidden = mode !== 'join';
    $('lobbyCodeBox').hidden = true;
    $('lobbyRoomBody').hidden = true;
    $('lobbyConnectRow').hidden = false;
    $('btnLobbyConnect').textContent = mode === 'host' ? 'Buat Kode Server' : 'Masuk Server';
    $('btnLobbyStart').hidden = true;
    $('lobbyStatus').textContent = mode === 'host' ? 'Isi nickname lalu buat kode server.' : 'Isi nickname dan 4 kode server dari Host.';
  }

  function renderLobby(st) {
    if (st.error) {
      $('lobbyStatus').textContent = st.error;
      show(st.error);
    } else if (st.status) {
      $('lobbyStatus').textContent = st.status;
    }
    if (!st.connected) return;
    $('lobbyConnectRow').hidden = true;
    $('lobbyCodeInputRow').hidden = true;
    $('lobbyCodeBox').hidden = false;
    $('lobbyCodeTxt').textContent = st.roomCode || '----';
    $('lobbyRoomBody').hidden = false;

    var ids = Object.keys(st.players || {});
    $('lobbyCount').textContent = ids.length;
    var taken = {};
    var html = '';
    for (var i = 0; i < ids.length; i++) {
      var pl = st.players[ids[i]];
      if (pl.role) taken[pl.role] = pl.name;
      var rName = pl.role && Net.ROLES[pl.role] ? (Net.ROLES[pl.role].icon + ' ' + Net.ROLES[pl.role].label) : 'Belum pilih peran';
      var safeName = String(pl.name || 'Pemain').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
      html += '<div class="lobby-item"><span>' + safeName + (pl.isHost ? ' (Host)' : '') + '</span><span class="role-tag">' + rName + '</span></div>';
    }
    $('lobbyList').innerHTML = html;

    var rBtns = document.querySelectorAll('.role-btn');
    for (var j = 0; j < rBtns.length; j++) {
      var r = rBtns[j].getAttribute('data-role');
      var owner = taken[r];
      rBtns[j].classList.toggle('on', st.myRole === r);
      rBtns[j].disabled = !!owner && st.myRole !== r;
    }
    $('btnLobbyStart').hidden = !st.isHost;
  }

  $('btnHost').addEventListener('click', function () { openLobby('host'); });
  $('btnJoin').addEventListener('click', function () { openLobby('join'); });
  $('btnLobbyConnect').addEventListener('click', function () {
    var nick = $('lobbyNick').value.trim() || (lobbyMode === 'host' ? 'fatih' : 'keanu');
    if (lobbyMode === 'host') Net.createRoom(nick, renderLobby);
    else Net.joinRoom(nick, $('lobbyCodeIn').value, renderLobby);
  });
  document.querySelectorAll('.role-btn').forEach(function (b) {
    b.addEventListener('click', function () { Net.pickRole(b.getAttribute('data-role')); });
  });
  $('btnLobbyStart').addEventListener('click', function () { Net.startMatch(); });
  $('btnLobbyClose').addEventListener('click', function () {
    Net.leave();
    lobby.hidden = true;
    menu.hidden = false;
  });

  if (window.Net) Net.onStart(function () { enter('multi'); });

  window.addEventListener('error', function (e) { show('Error: ' + e.message); });
  refreshSegs();
})();
