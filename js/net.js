// Multiplayer (Mabar) berbasis PeerJS (WebRTC Peer-to-Peer) - Tahap 1
// Maksimal 3 pemain, 1 server = 1 peran unik (mc / p2 / p3)
(function () {
  var PREFIX = 'tli-s9-';
  var ROLES = {
    mc: { label: 'Penambang (MC)', icon: '\u26CF\uFE0F', shirt: 0x3b6ea5, pants: 0x2c3e50, hat: 0xf1c40f, skin: 0xe6b89c },
    p2: { label: 'Si Terdampar', icon: '\u26F5', shirt: 0x2f8f83, pants: 0x5d4633, hat: 0x6b4f35, skin: 0xdcb08a },
    p3: { label: 'Kakek', icon: '\uD83D\uDC74', shirt: 0x7c5a3c, pants: 0x3f3a35, hat: 0xdedede, skin: 0xd8b295 }
  };

  var peer = null, isHost = false, roomCode = '', myId = '', myName = 'Pemain', myRole = '';
  var conns = {};       // Host: peerId -> DataConnection
  var hostConn = null;  // Client: DataConnection ke Host
  var players = {};     // peerId -> { id, name, role, isHost }
  var avatars = {};     // peerId -> { grp, targetPos, targetYaw, label, role }
  var inGame = false, syncT = 0, uiCb = null, startCb = null;

  function genCode() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 4; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    return s;
  }

  function roleTaken(role, excludeId) {
    var keys = Object.keys(players);
    for (var i = 0; i < keys.length; i++) {
      var id = keys[i];
      if (id !== excludeId && players[id].role === role) return true;
    }
    return false;
  }

  function emitUI(status, err) {
    if (uiCb) uiCb({
      connected: !!peer && !peer.destroyed,
      isHost: isHost,
      roomCode: roomCode,
      myId: myId,
      myRole: myRole,
      players: players,
      status: status || '',
      error: err || ''
    });
  }

  function broadcast(msg) {
    var ids = Object.keys(conns);
    for (var i = 0; i < ids.length; i++) {
      var c = conns[ids[i]];
      if (c && c.open) try { c.send(msg); } catch (e) {}
    }
  }

  function sendToHost(msg) {
    if (hostConn && hostConn.open) try { hostConn.send(msg); } catch (e) {}
  }

  function pushLobby() {
    broadcast({ t: 'lobby', players: players });
    emitUI();
  }

  function handleData(fromId, msg) {
    if (!msg || !msg.t) return;
    if (isHost) {
      if (msg.t === 'join') {
        if (Object.keys(players).length >= 3 && !players[fromId]) {
          if (conns[fromId]) conns[fromId].send({ t: 'full' });
          return;
        }
        players[fromId] = { id: fromId, name: String(msg.name || 'Teman').slice(0, 14), role: '', isHost: false };
        pushLobby();
      } else if (msg.t === 'pickRole') {
        if (!players[fromId]) return;
        var r = msg.role;
        if (r && ROLES[r] && !roleTaken(r, fromId)) {
          players[fromId].role = r;
        }
        pushLobby();
      } else if (msg.t === 'state') {
        if (players[fromId]) {
          players[fromId].st = msg.st;
          broadcast({ t: 'state', id: fromId, st: msg.st });
          updateRemoteState(fromId, msg.st);
        }
      }
    } else {
      if (msg.t === 'full') {
        emitUI('', 'Server sudah penuh (maksimal 3 pemain).');
        leave();
      } else if (msg.t === 'lobby') {
        players = msg.players || {};
        if (players[myId]) myRole = players[myId].role || '';
        emitUI('Terhubung ke server');
      } else if (msg.t === 'start') {
        players = msg.players || players;
        if (players[myId]) myRole = players[myId].role || '';
        inGame = true;
        if (startCb) startCb();
      } else if (msg.t === 'state') {
        if (msg.id && msg.id !== myId) updateRemoteState(msg.id, msg.st);
      }
    }
  }

  function bindConn(conn) {
    conn.on('data', function (data) { handleData(conn.peer, data); });
    conn.on('close', function () {
      if (isHost) {
        delete conns[conn.peer];
        delete players[conn.peer];
        removeAvatar(conn.peer);
        pushLobby();
      } else if (conn.peer === hostConn.peer) {
        emitUI('', 'Host keluar dari server.');
        leave();
      }
    });
    conn.on('error', function () {});
  }

  function createRoom(name, cb) {
    leave();
    if (typeof window.Peer === 'undefined') {
      emitUI('', 'PeerJS belum termuat. Cek koneksi internet kamu.');
      return;
    }
    myName = String(name || 'Host').trim().slice(0, 14) || 'Host';
    isHost = true;
    roomCode = genCode();
    if (cb) uiCb = cb;
    emitUI('Membuat server...');
    peer = new Peer(PREFIX + roomCode);
    peer.on('open', function (id) {
      myId = id;
      players = {};
      players[myId] = { id: myId, name: myName, role: '', isHost: true };
      emitUI('Server siap! Bagikan kode di atas ke teman.');
    });
    peer.on('connection', function (conn) {
      if (Object.keys(players).length >= 3) {
        conn.on('open', function () { conn.send({ t: 'full' }); conn.close(); });
        return;
      }
      conns[conn.peer] = conn;
      bindConn(conn);
    });
    peer.on('error', function (err) {
      if (err && err.type === 'unavailable-id') {
        roomCode = genCode();
        createRoom(myName, uiCb);
      } else {
        emitUI('', 'Gagal membuat server: ' + (err && err.type ? err.type : 'koneksi'));
      }
    });
  }

  function joinRoom(name, code, cb) {
    leave();
    if (typeof window.Peer === 'undefined') {
      emitUI('', 'PeerJS belum termuat. Cek koneksi internet kamu.');
      return;
    }
    var cleanCode = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleanCode.length < 4) {
      emitUI('', 'Masukkan 4 huruf/angka kode server.');
      return;
    }
    myName = String(name || 'Teman').trim().slice(0, 14) || 'Teman';
    isHost = false;
    roomCode = cleanCode;
    if (cb) uiCb = cb;
    emitUI('Menghubungkan ke ' + roomCode + '...');
    peer = new Peer();
    peer.on('open', function (id) {
      myId = id;
      hostConn = peer.connect(PREFIX + roomCode, { reliable: true });
      hostConn.on('open', function () {
        bindConn(hostConn);
        sendToHost({ t: 'join', name: myName });
        emitUI('Terhubung! Pilih peranmu.');
      });
      hostConn.on('error', function () {
        emitUI('', 'Tidak bisa terhubung ke server ' + roomCode + '.');
      });
    });
    peer.on('error', function (err) {
      var msg = err && err.type === 'peer-unavailable'
        ? 'Kode server ' + roomCode + ' tidak ditemukan.'
        : 'Koneksi gagal: ' + (err && err.type ? err.type : 'error');
      emitUI('', msg);
    });
  }

  function pickRole(role) {
    if (!ROLES[role]) return;
    if (roleTaken(role, myId)) {
      emitUI('', 'Peran itu sudah diambil pemain lain.');
      return;
    }
    if (isHost) {
      myRole = role;
      if (players[myId]) players[myId].role = role;
      pushLobby();
    } else {
      sendToHost({ t: 'pickRole', role: role });
    }
  }

  function startMatch() {
    if (!isHost) return;
    var list = Object.keys(players);
    for (var i = 0; i < list.length; i++) {
      if (!players[list[i]].role) {
        emitUI('', 'Semua pemain harus memilih peran dulu!');
        return;
      }
    }
    inGame = true;
    broadcast({ t: 'start', players: players });
    if (startCb) startCb();
  }

  // ---------- Avatar 3D Pemain Lain + Nickname ----------
  function makeLabel(text, role) {
    var cv = document.createElement('canvas');
    cv.width = 256; cv.height = 64;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    ctx.fillRect(8, 12, 240, 40);
    ctx.strokeStyle = role === 'p3' ? '#e8c06a' : role === 'p2' ? '#4ad4c4' : '#8bc34a';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 12, 240, 40);
    ctx.font = 'bold 24px Barlow, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 33);
    var tex = new THREE.CanvasTexture(cv);
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    sp.scale.set(1.9, 0.48, 1);
    sp.position.y = 2.25;
    sp.renderOrder = 10;
    return sp;
  }

  function createAvatar(id, info) {
    var W = window.World;
    if (!W || !W.scene || !window.THREE) return null;
    var def = ROLES[info.role] || ROLES.mc;
    var g = new THREE.Group();

    var skinMat = new THREE.MeshLambertMaterial({ color: def.skin });
    var shirtMat = new THREE.MeshLambertMaterial({ color: def.shirt });
    var pantsMat = new THREE.MeshLambertMaterial({ color: def.pants });
    var hatMat = new THREE.MeshLambertMaterial({ color: def.hat });

    var legs = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.78, 0.28), pantsMat);
    legs.position.y = 0.39;
    var body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.32), shirtMat);
    body.position.y = 1.12;
    var head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), skinMat);
    head.position.y = 1.66;
    var hat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.44), hatMat);
    hat.position.y = 1.9;

    g.add(legs, body, head, hat);

    // Lampu helm kecil khusus Penambang (MC)
    if (info.role === 'mc') {
      var lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.08, 0.08),
        new THREE.MeshBasicMaterial({ color: 0xfff5a8 })
      );
      lamp.position.set(0, 1.9, -0.22);
      g.add(lamp);
    }

    var tagName = info.role === 'p3' ? ('Kakek (' + info.name + ')') : info.name;
    var lbl = makeLabel(tagName, info.role);
    g.add(lbl);

    W.scene.add(g);
    avatars[id] = { grp: g, tx: 0, ty: 0, tz: 0, tyaw: 0, stance: 0, role: info.role };
    return avatars[id];
  }

  function removeAvatar(id) {
    var a = avatars[id];
    if (!a) return;
    if (window.World && World.scene) World.scene.remove(a.grp);
    delete avatars[id];
  }

  function clearAvatars() {
    var ids = Object.keys(avatars);
    for (var i = 0; i < ids.length; i++) removeAvatar(ids[i]);
  }

  function updateRemoteState(id, st) {
    if (!inGame || !st || id === myId) return;
    var info = players[id];
    if (!info) return;
    var a = avatars[id] || createAvatar(id, info);
    if (!a) return;
    a.tx = st.x; a.ty = st.y; a.tz = st.z; a.tyaw = st.yaw; a.stance = st.s || 0;
  }

  function update(p, stance, dt) {
    if (!inGame || !peer || peer.destroyed) return;
    syncT += dt;
    if (syncT >= 0.066) {
      syncT = 0;
      var st = {
        x: Math.round(p.x * 100) / 100,
        y: Math.round((p.y - 1.7) * 100) / 100,
        z: Math.round(p.z * 100) / 100,
        yaw: Math.round(p.yaw * 100) / 100,
        s: stance || 0
      };
      if (isHost) broadcast({ t: 'state', id: myId, st: st });
      else sendToHost({ t: 'state', st: st });
    }
    // Interpolasi halus karakter pemain lain
    var k = Math.min(1, dt * 10);
    var ids = Object.keys(avatars);
    for (var i = 0; i < ids.length; i++) {
      var a = avatars[ids[i]];
      a.grp.position.x += (a.tx - a.grp.position.x) * k;
      a.grp.position.y += (a.ty - a.grp.position.y) * k;
      a.grp.position.z += (a.tz - a.grp.position.z) * k;
      var da = Math.atan2(Math.sin(a.tyaw - a.grp.rotation.y), Math.cos(a.tyaw - a.grp.rotation.y));
      a.grp.rotation.y += da * k;
      a.grp.scale.y = a.stance === 2 ? 0.55 : a.stance === 1 ? 0.78 : 1;
    }
  }

  function spawnForRole() {
    var bs = Chunks.spawn();
    if (myRole === 'p3') return [Chunks.at.house.x, Chunks.at.house.z + 6, 0];
    if (myRole === 'p2') return [bs[0] + 4, bs[1], Math.PI];
    return [bs[0], bs[1], Math.PI];
  }

  function leave() {
    inGame = false;
    clearAvatars();
    var ids = Object.keys(conns);
    for (var i = 0; i < ids.length; i++) { try { conns[ids[i]].close(); } catch (e) {} }
    conns = {};
    if (hostConn) { try { hostConn.close(); } catch (e) {} hostConn = null; }
    if (peer) { try { peer.destroy(); } catch (e) {} peer = null; }
    players = {}; isHost = false; roomCode = ''; myId = ''; myRole = '';
  }

  window.Net = {
    ROLES: ROLES,
    createRoom: createRoom,
    joinRoom: joinRoom,
    pickRole: pickRole,
    startMatch: startMatch,
    update: update,
    leave: leave,
    spawnForRole: spawnForRole,
    onUI: function (fn) { uiCb = fn; },
    onStart: function (fn) { startCb = fn; },
    active: function () { return inGame && !!peer && !peer.destroyed; },
    role: function () { return myRole; },
    code: function () { return roomCode; },
    isHost: function () { return isHost; }
  };
})();
