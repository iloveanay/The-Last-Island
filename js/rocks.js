// Timbunan tanah longsor di mulut gua tambang: menutupi penuh mulut gua, bisa digali dari atas maupun bawah untuk membuat celah masuk.
(function () {
  var W = window.World, Pl = window.Places, M = window.Chunks.mine;
  var group = new THREE.Group(), list = [], shown = false, cb = {}, pool = [], poolI = 0, wasBlocked = false;
  var COL = [0x5c432c, 0x6b4f35, 0x4e3824, 0x73563a], DIRT_DARK = 0x3e2b1b;
  var boxGeo = null;

  function init() {
    if (boxGeo) return;
    boxGeo = new THREE.BoxGeometry(1, 1, 1);
    var pg = new THREE.BoxGeometry(0.14, 0.14, 0.14),
        ms = [new THREE.MeshLambertMaterial({ color: COL[1] }), new THREE.MeshLambertMaterial({ color: DIRT_DARK })];
    for (var i = 0; i < 40; i++) {
      var m = new THREE.Mesh(pg, ms[i % 2]);
      m.visible = false; group.add(m);
      pool.push({ m: m, vx: 0, vy: 0, vz: 0, life: 0 });
    }
  }

  // ---------- Blok Tanah ----------
  function addDirt(x, y, z, w, h, d, hp, dmg) {
    var col = COL[list.length % 4];
    var mesh = new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color: col }));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = mesh.receiveShadow = true;
    if (dmg) mesh.material.color.multiplyScalar(Math.max(0.55, 1 - 0.18 * dmg));
    group.add(mesh);
    var r = {
      type: 'dirt', x: x, y: y, z: z, w: w, h: h, d: d, hp: hp, dmg: dmg || 0, mesh: mesh, shake: 0,
      solid: Pl.addBox(x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2)
    };
    list.push(r);
    return r;
  }

  function removeDirt(r) {
    group.remove(r.mesh); r.mesh.material.dispose(); Pl.removeBox(r.solid);
    list.splice(list.indexOf(r), 1);
  }

  function blockedPile() { return list.length > 0; }

  function checkCleared() {
    var b = blockedPile();
    if (wasBlocked && !b && cb.note) cb.note('Mulut gua bersih!');
    wasBlocked = b;
  }

  function clearAll() {
    while (list.length) removeDirt(list[0]);
    wasBlocked = false;
  }

  // Tumpukan tanah menutup penuh mulut gua (lebar -4..+4, tinggi 0..5.5 m)
  function buildPile() {
    var ox = M.x, oz = M.z, fy = W.height(ox, oz) - 0.3;
    var cols = [-3.05, -1.02, 1.02, 3.05];
    var rows = [
      { dy: 0.92, h: 1.9, z: 1.15, d: 1.9, hp: 2 },
      { dy: 2.8,  h: 1.9, z: 0.95, d: 1.8, hp: 2 },
      { dy: 4.65, h: 1.85, z: 0.75, d: 1.7, hp: 2 }
    ];
    rows.forEach(function (rw) {
      cols.forEach(function (cx) {
        addDirt(ox + cx, fy + rw.dy, oz + rw.z, 2.08, rw.h, rw.d, rw.hp, 0);
      });
    });
    // Gundukan tanah kecil di bagian depan
    [[-2.2, 2.35, 1.8, 0.95, 1.1], [0.0, 2.45, 2.0, 1.05, 1.2], [2.2, 2.35, 1.8, 0.95, 1.1]].forEach(function (q) {
      addDirt(ox + q[0], fy + q[3] / 2 - 0.1, oz + q[1], q[2], q[3], q[4], 1, 0);
    });
    wasBlocked = true;
  }

  function setup(arr, cleared) {
    init(); clearAll();
    if (cleared) return;
    if (Array.isArray(arr)) {
      arr.forEach(function (e) {
        if (e.length >= 8) addDirt(e[0], e[1], e[2], e[3], e[4], e[5], e[6], e[7]);
      });
      wasBlocked = blockedPile();
    } else buildPile();
  }

  function save() {
    return list.map(function (r) {
      return [+r.x.toFixed(2), +r.y.toFixed(2), +r.z.toFixed(2), +r.w.toFixed(2), +r.h.toFixed(2), +r.d.toFixed(2), r.hp, r.dmg];
    });
  }

  // ---------- Interaksi 3D (gali dari atas maupun bawah) ----------
  function target(px, py, pz, yaw, pitch) {
    if (!shown || !list.length) return null;
    var cp = Math.cos(pitch || 0), fx = -Math.sin(yaw) * cp, fy = Math.sin(pitch || 0), fz = -Math.cos(yaw) * cp;
    var best = null, bScore = -1;
    for (var i = 0; i < list.length; i++) {
      var r = list[i], dx = r.x - px, dy = r.y - py, dz = r.z - pz;
      var rad = Math.max(r.w, r.h, r.d) * 0.55;
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz), reach = d - rad;
      if (reach > 2.9 || d < 0.05) continue;
      var dot = (dx * fx + dy * fy + dz * fz) / d;
      if (dot < 0.72) continue;
      var score = dot - reach * 0.05;
      if (score > bScore) { bScore = score; best = r; }
    }
    return best;
  }

  function burst(x, y, z, n) {
    for (var i = 0; i < n; i++) {
      var q = pool[poolI++ % pool.length], a = Math.random() * 6.28, sp = 1.4 + Math.random() * 2.2;
      q.m.visible = true; q.m.position.set(x, y, z);
      q.vx = Math.cos(a) * sp; q.vz = Math.sin(a) * sp; q.vy = 1.8 + Math.random() * 2.6; q.life = 0.85;
    }
  }

  function hit(r) {
    r.dmg++; r.shake = 0.25; r.mesh.material.color.multiplyScalar(0.84);
    burst(r.x, r.y, r.z, 6);
    if (window.Sfx) Sfx.tone(110, 55, 0.08, 0.2, 'triangle');
    r.hp--;
    if (r.hp > 0) return;
    var x = r.x, y = r.y, z = r.z;
    removeDirt(r);
    burst(x, y, z, 14);
    if (window.Sfx) Sfx.tone(85, 42, 0.22, 0.24, 'sine');
    checkCleared();
  }

  function update(dt) {
    if (!shown) return;
    var i;
    for (i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.shake > 0) {
        r.shake = Math.max(0, r.shake - dt);
        var a = Math.sin(r.shake * 70) * r.shake * 0.22;
        r.mesh.position.x = r.x + a; r.mesh.position.z = r.z - a * 0.6;
      }
    }
    for (i = 0; i < pool.length; i++) {
      var q = pool[i];
      if (q.life <= 0) continue;
      q.life -= dt; q.vy -= 14 * dt;
      q.m.position.x += q.vx * dt; q.m.position.y += q.vy * dt; q.m.position.z += q.vz * dt;
      var g = W.height(q.m.position.x, q.m.position.z);
      if (q.m.position.y < g) { q.m.position.y = g; q.vy = 0; q.vx *= 0.6; q.vz *= 0.6; }
      var sc = Math.max(0.05, q.life / 0.85); q.m.scale.set(sc, sc, sc);
      if (q.life <= 0) q.m.visible = false;
    }
  }

  window.Rocks = {
    init: function (c) { cb = c || {}; }, setup: setup, save: save, target: target, hit: hit, pickup: function () {}, update: update,
    blocked: blockedPile,
    show: function (v) { init(); shown = v; if (v && !group.parent) W.scene.add(group); else if (!v && group.parent) group.parent.remove(group); }
  };
})();
