// Mini-game pancingan ala Fish It khusus Kakek (Player 3) saat mabar
// Syarat: wajib berada di dekat laut / dermaga menghadap air. Dilengkapi joran, tali pancing 3D, & pelampung.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var FISH_LIST = [
    { name: 'Ikan Teri', rarity: 'Biasa', color: '#cfd8dc', w: [0.2, 0.9], minLuck: 0 },
    { name: 'Ikan Baronang', rarity: 'Biasa', color: '#cfd8dc', w: [0.5, 1.8], minLuck: 0 },
    { name: 'Ikan Kakap', rarity: 'Bagus', color: '#8bc34a', w: [1.2, 3.6], minLuck: 0.2 },
    { name: 'Ikan Tongkol', rarity: 'Bagus', color: '#8bc34a', w: [1.5, 4.4], minLuck: 0.2 },
    { name: 'Ikan Tuna Sirip Kuning', rarity: 'Langka', color: '#4fc3f7', w: [4.0, 12.5], minLuck: 0.45 },
    { name: 'Ikan Marlin', rarity: 'Epik', color: '#ba68c8', w: [9.0, 24.0], minLuck: 0.7 },
    { name: 'Coelacanth Purba', rarity: 'Mitos', color: '#ffd54f', w: [18.0, 42.0], minLuck: 0.85 }
  ];

  var active = false, phase = 'idle', raf = 0, lastT = 0;
  var cur = 0.5, dir = 1, luck = 0.5, waitT = 0, prog = 0, decay = 15;
  var ctx = null;

  // ---------- Objek 3D Joran, Tali Pancing & Pelampung ----------
  var rodGrp = null, rodTip = null, lineObj = null, lineGeo = null, bobberGrp = null;
  var linePts = 14, castDist = 8.5, targetX = 0, targetZ = 0, lastP = null;
  var tipWorld = new THREE.Vector3();

  function build3D() {
    if (rodGrp || !window.World || !World.scene || !World.camera || !window.THREE) return;

    // Joran pancing first-person menempel di kamera
    rodGrp = new THREE.Group();
    var woodMat = new THREE.MeshStandardMaterial({ color: 0x7b522c, roughness: 0.65, metalness: 0.1 });
    var gripMat = new THREE.MeshStandardMaterial({ color: 0x262626, roughness: 0.9, metalness: 0.05 });
    var reelMat = new THREE.MeshStandardMaterial({ color: 0xd8b24c, roughness: 0.35, metalness: 0.75 });

    var grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.32, 10), gripMat);
    grip.position.set(0, -0.05, 0.12);
    grip.rotation.x = Math.PI / 2;
    rodGrp.add(grip);

    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.019, 1.85, 10), woodMat);
    pole.position.set(0, 0.0, -0.92);
    pole.rotation.x = Math.PI / 2;
    rodGrp.add(pole);

    var reel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 12), reelMat);
    reel.position.set(0, -0.045, -0.18);
    reel.rotation.z = Math.PI / 2;
    rodGrp.add(reel);

    rodTip = new THREE.Object3D();
    rodTip.position.set(0, 0.0, -1.85);
    rodGrp.add(rodTip);

    rodGrp.position.set(0.36, -0.32, -0.28);
    rodGrp.rotation.set(0.32, -0.16, 0);
    rodGrp.visible = false;
    World.camera.add(rodGrp);
    if (!World.camera.parent) World.scene.add(World.camera);

    // Tali pancing 3D (kurva melengkung halus dari ujung joran ke pelampung)
    lineGeo = new THREE.BufferGeometry();
    var arr = new Float32Array((linePts + 1) * 3);
    lineGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    var lineMat = new THREE.LineBasicMaterial({ color: 0xf4f7fa, transparent: true, opacity: 0.92 });
    lineObj = new THREE.Line(lineGeo, lineMat);
    lineObj.frustumCulled = false;
    lineObj.visible = false;
    World.scene.add(lineObj);

    // Pelampung merah-putih di permukaan laut
    bobberGrp = new THREE.Group();
    var topBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xff3b30 })
    );
    var botBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    var pin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.24, 6),
      new THREE.MeshBasicMaterial({ color: 0xffea00 })
    );
    pin.position.y = 0.14;
    bobberGrp.add(topBall, botBall, pin);
    bobberGrp.visible = false;
    World.scene.add(bobberGrp);
  }

  function hide3D() {
    if (rodGrp) rodGrp.visible = false;
    if (lineObj) lineObj.visible = false;
    if (bobberGrp) bobberGrp.visible = false;
  }

  // Cek titik air laut asli (tinggi permukaan laut sekitar y = 0, jadi tanah < -0.05 = pasti air laut)
  function findSeaPoint(p) {
    if (!window.World || !World.height) return null;
    var fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    var ds = [3.5, 5.5, 7.5, 9.5, 11.5];
    for (var i = 0; i < ds.length; i++) {
      var tx = p.x + fx * ds[i], tz = p.z + fz * ds[i];
      if (World.height(tx, tz) < -0.08) {
        return { x: tx, z: tz, d: ds[i] };
      }
    }
    return null;
  }

  function canFish(p) {
    if (!window.Net || !Net.active() || Net.role() !== 'p3') return false;
    if (!window.World || !window.Chunks) return false;
    // Wajib ada air laut tepat di depan pemain (radius dekat, bukan di daratan rumah)
    return !!findSeaPoint(p);
  }

  function update(p, dt, t) {
    lastP = p;
    if (!active) {
      hide3D();
      return;
    }
    build3D();
    if (!rodGrp || !lineObj || !bobberGrp || !rodTip) return;

    rodGrp.visible = true;
    var now = t || performance.now() * 0.001;

    // Animasi kemiringan joran sesuai fase
    var rx = 0.32, ry = -0.16;
    if (phase === 'cast') {
      rx = 0.55 + Math.sin(now * 3.5) * 0.04;
    } else if (phase === 'wait') {
      rx = 0.24 + Math.sin(now * 1.8) * 0.02;
    } else if (phase === 'reel') {
      rx = 0.42 + Math.sin(now * 22) * 0.065;
      ry = -0.14 + Math.cos(now * 14) * 0.03;
    }
    rodGrp.rotation.x += (rx - rodGrp.rotation.x) * Math.min(1, dt * 12);
    rodGrp.rotation.y += (ry - rodGrp.rotation.y) * Math.min(1, dt * 12);

    // Hitung posisi ujung joran di dunia 3D
    World.camera.updateMatrixWorld(true);
    rodTip.getWorldPosition(tipWorld);

    if (phase === 'cast') {
      // Saat bersiap lempar, tali menggantung pendek di depan ujung joran
      bobberGrp.visible = true;
      bobberGrp.position.set(tipWorld.x, tipWorld.y - 0.55, tipWorld.z);
    } else {
      // Saat menunggu / menarik ikan, pelampung mengapung di atas laut
      var pull = phase === 'reel' ? (prog / 100) * 0.55 : 0;
      var fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
      var bx = p.x + (targetX - p.x) * (1 - pull);
      var bz = p.z + (targetZ - p.z) * (1 - pull);
      if (phase === 'reel') {
        bx += Math.sin(now * 18) * 0.35;
        bz += Math.cos(now * 15) * 0.35;
      } else {
        bx += Math.sin(now * 1.4) * 0.12;
        bz += Math.cos(now * 1.1) * 0.12;
      }
      var wy = World.waveY ? World.waveY(bx, bz, now) : 0;
      var dunk = phase === 'reel' ? (Math.sin(now * 20) * 0.14 - 0.06) : Math.sin(now * 3.0) * 0.04;
      bobberGrp.visible = true;
      bobberGrp.position.set(bx, wy + dunk, bz);
      void fx; void fz;
    }

    // Update kurva tali pancing dari ujung joran -> pelampung
    lineObj.visible = true;
    var pos = lineGeo.attributes.position.array;
    var end = bobberGrp.position;
    var sag = phase === 'reel' ? 0.08 : (phase === 'cast' ? 0.12 : 0.72);
    for (var i = 0; i <= linePts; i++) {
      var u = i / linePts;
      var lx = tipWorld.x + (end.x - tipWorld.x) * u;
      var ly = tipWorld.y + (end.y - tipWorld.y) * u - Math.sin(u * Math.PI) * sag;
      var lz = tipWorld.z + (end.z - tipWorld.z) * u;
      pos[i * 3] = lx;
      pos[i * 3 + 1] = ly;
      pos[i * 3 + 2] = lz;
    }
    lineGeo.attributes.position.needsUpdate = true;
  }

  function renderUI() {
    var ttl = $('forgeTitle'), desc = $('forgeDesc'), zone = $('forgeZone');
    var fill = $('forgeFill'), stat = $('forgeStat'), btn = $('forgeBtn');
    $('forgeCursor').style.left = (cur * 100).toFixed(1) + '%';
    fill.style.width = Math.max(0, Math.min(100, prog)).toFixed(0) + '%';
    if (phase === 'cast') {
      ttl.textContent = '\uD83C\uDFA3 Pancingan Kakek';
      desc.textContent = 'Tekan LEMPAR saat garis putih berada di zona hijau!';
      zone.className = 'forge-zone good';
      zone.style.left = '36%'; zone.style.width = '28%';
      fill.className = 'good';
      stat.textContent = 'Siap melempar kail ke laut...';
      btn.textContent = 'LEMPAR';
    } else if (phase === 'wait') {
      ttl.textContent = '\uD83C\uDFA3 Menunggu Gigitan';
      desc.textContent = 'Tenang... tunggu pelampung ditarik ikan.';
      zone.className = 'forge-zone cool';
      zone.style.left = '44%'; zone.style.width = '12%';
      fill.className = 'good';
      stat.textContent = 'Hoki lemparan: ' + Math.round(luck * 100) + '%';
      btn.textContent = 'MENUNGGU...';
    } else if (phase === 'reel') {
      ttl.textContent = '\u26A1 IKAN MENYAMBAR!';
      desc.textContent = 'Tap cepat TARIK! sebelum ikan kabur!';
      zone.className = 'forge-zone hot';
      zone.style.left = '0%'; zone.style.width = '100%';
      fill.className = 'hot';
      stat.textContent = 'Tarikan: ' + Math.round(prog) + '%';
      btn.textContent = 'TARIK!';
    }
  }

  function rollFish() {
    var pool = FISH_LIST.filter(function (f) { return f.minLuck <= luck + Math.random() * 0.28; });
    if (!pool.length) pool = [FISH_LIST[0]];
    var idx = Math.min(pool.length - 1, Math.floor(Math.pow(Math.random(), 1.35 - luck * 0.55) * pool.length));
    var f = pool[idx];
    var kg = (f.w[0] + Math.random() * (f.w[1] - f.w[0])).toFixed(1);
    return { name: f.name, rarity: f.rarity, color: f.color, kg: kg };
  }

  function finishCatch() {
    var caught = rollFish();
    if (window.Sfx && Sfx.tone) {
      Sfx.tone(520, 880, 0.16, 0.16, 'triangle');
      setTimeout(function () { Sfx.tone(880, 1180, 0.22, 0.14, 'triangle'); }, 120);
    }
    var msg = 'Dapat ' + caught.name + ' (' + caught.kg + ' kg) [' + caught.rarity + ']! +15 HP';
    if (ctx && ctx.note) ctx.note(msg);
    if (ctx && ctx.heal) ctx.heal(15);
    if (window.Net && Net.sendEvent) {
      Net.sendEvent({ t: 'fish', name: caught.name, kg: caught.kg, rarity: caught.rarity });
    }
    close();
  }

  function tick(ts) {
    if (!active) return;
    var dt = Math.min(0.05, (ts - lastT) * 0.001 || 0.016);
    lastT = ts;
    if (phase === 'cast') {
      cur += dir * dt * 1.45;
      if (cur >= 1) { cur = 1; dir = -1; }
      if (cur <= 0) { cur = 0; dir = 1; }
    } else if (phase === 'wait') {
      waitT -= dt;
      cur = 0.5 + Math.sin(ts * 0.005) * 0.08;
      if (waitT <= 0) {
        phase = 'reel';
        prog = 32;
        decay = 6 + luck * 5;
        if (window.Sfx && Sfx.tone) Sfx.tone(760, 420, 0.14, 0.18, 'square');
      }
    } else if (phase === 'reel') {
      prog -= decay * dt;
      cur = 0.5 + Math.sin(ts * 0.025) * 0.38;
      if (prog <= 0) {
        if (ctx && ctx.note) ctx.note('Ikannya lepas! Coba lempar lagi.');
        close();
        return;
      }
      if (prog >= 100) {
        finishCatch();
        return;
      }
    }
    renderUI();
    raf = requestAnimationFrame(tick);
  }

  function onTap() {
    if (!active) return;
    if (phase === 'cast') {
      var dist = Math.abs(cur - 0.5);
      luck = Math.max(0.15, Math.min(1, 1 - dist * 2.1));
      phase = 'wait';
      waitT = 1.4 + Math.random() * 2.6;
      prog = 0;
      if (lastP) {
        var sp = findSeaPoint(lastP);
        castDist = sp ? Math.max(5.5, sp.d + luck * 5.0) : 8.5;
        targetX = lastP.x - Math.sin(lastP.yaw) * castDist;
        targetZ = lastP.z - Math.cos(lastP.yaw) * castDist;
      }
      if (window.Sfx && Sfx.tone) Sfx.tone(300, 180, 0.12, 0.12, 'sine');
      renderUI();
    } else if (phase === 'reel') {
      prog = Math.min(100, prog + 5);
      if (window.Sfx && Sfx.tone) Sfx.tone(420 + prog * 3, 520 + prog * 3, 0.06, 0.08, 'triangle');
      renderUI();
      if (prog >= 100) {
        finishCatch();
      }
    }
  }

  function open() {
    if (active) return;
    if (lastP && !canFish(lastP)) {
      if (ctx && ctx.note) ctx.note('Harus dekat laut atau dermaga menghadap air untuk memancing!');
      return;
    }
    active = true;
    phase = 'cast';
    cur = 0.1; dir = 1; luck = 0.5; prog = 0;
    build3D();
    $('forgeUI').hidden = false;
    $('hud').classList.add('forging');
    $('forgeBtn').onclick = onTap;
    $('forgeClose').onclick = close;
    lastT = performance.now();
    renderUI();
    raf = requestAnimationFrame(tick);
  }

  function close() {
    if (!active) return;
    active = false;
    phase = 'idle';
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    hide3D();
    var ui = $('forgeUI'), hud = $('hud');
    if (ui) ui.hidden = true;
    if (hud) hud.classList.remove('forging');
  }

  window.Fishing = {
    init: function (c) { ctx = c; },
    canFish: canFish,
    update: update,
    open: open,
    close: close,
    busy: function () { return active; }
  };
})();
