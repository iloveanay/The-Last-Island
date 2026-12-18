// Adegan sinematik: pembuka tambang, klimaks portal ungu, serta Ending 1 & Ending 2 dalam sudut pandang orang pertama (FPP).
(function () {
  var W = window.World, M = null, B = null, R = null, TH = null, P = null, ox = 0, fy = 0, bz = 0, oz = 0, lastStep = -1, lastBeep = -1;
  var sm = function (a, b, x) { var u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  var lerp = function (a, b, u) { return a + (b - a) * u; };

  function part(parent, w, h, d, x, y, z, c, basic) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), basic ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c }));
    m.position.set(x, y, z); parent.add(m); return m;
  }
  function grp(parent, x, y, z) { var g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

  function buildUltraAdapter(role) {
    var av = window.Net.buildAvatarModel(role, '', false);
    if (!av) return null;
    var root = new THREE.Group();
    av.grp.rotation.y = Math.PI; // balik supaya menghadap +Z seperti buildMiner asli
    root.add(av.grp);
    var hA = new THREE.Group(); hA.position.set(0, -0.59, -0.01); av.armR.add(hA);
    var hB = new THREE.Group(); hB.position.set(0, -0.59, -0.01); av.armL.add(hB);
    return {
      root: root,
      hips: av.bodyGrp,
      torso: new THREE.Group(),
      head: av.headGrp,
      sA: av.armR, eA: new THREE.Group(), hA: hA,
      sB: av.armL, eB: new THREE.Group(), hB: hB,
      lA: av.legR, kA: new THREE.Group(),
      lB: av.legL, kB: new THREE.Group(),
      shotgun: new THREE.Group()
    };
  }

  function buildMiner(oldHair) {
    if (window.Net && Net.active && Net.active() && Net.buildAvatarModel) {
      var u = buildUltraAdapter(oldHair ? 'p3' : 'mc');
      if (u) { u.root.rotation.y = Math.PI; return u; }
    }
    var m = { root: new THREE.Group() }, skin = oldHair ? 0xd2a98a : 0xd9b08c, pant = 0x3f4a5a;
    m.hips = grp(m.root, 0, 0.92, 0);
    part(m.hips, 0.34, 0.16, 0.2, 0, 0, 0, pant);
    m.torso = grp(m.hips, 0, 0.08, 0);
    part(m.torso, 0.4, 0.52, 0.22, 0, 0.26, 0, oldHair ? 0xcfc6a8 : 0x3f5a7a);
    part(m.torso, 0.42, 0.34, 0.24, 0, 0.32, 0, oldHair ? 0x6a5a45 : 0xd9822b);
    if (!oldHair) part(m.torso, 0.3, 0.4, 0.14, 0, 0.28, -0.18, 0x4a3d30);
    m.head = grp(m.torso, 0, 0.56, 0);
    part(m.head, 0.08, 0.1, 0.08, 0, 0.03, 0, skin);
    part(m.head, 0.21, 0.25, 0.22, 0, 0.2, 0, skin);
    part(m.head, 0.04, 0.03, 0.02, -0.05, 0.23, 0.115, 0x1a1512); part(m.head, 0.04, 0.03, 0.02, 0.05, 0.23, 0.115, 0x1a1512);
    if (oldHair) {
      part(m.head, 0.2, 0.1, 0.06, 0, 0.1, 0.12, 0xe8e8e0);   // jenggot beruban
      part(m.head, 0.23, 0.09, 0.23, 0, 0.33, -0.01, 0xe8e8e0); // rambut beruban
    } else {
      part(m.head, 0.09, 0.025, 0.02, 0, 0.14, 0.115, 0x6a3a2a);
      part(m.head, 0.26, 0.09, 0.27, 0, 0.35, 0, 0xf2c230); part(m.head, 0.3, 0.03, 0.12, 0, 0.31, 0.17, 0xf2c230);
      part(m.head, 0.07, 0.05, 0.04, 0, 0.37, 0.14, 0xfff2b0, true);
    }
    m.sA = grp(m.torso, 0.27, 0.46, 0); m.sB = grp(m.torso, -0.27, 0.46, 0);
    [m.sA, m.sB].forEach(function (s, i) {
      part(s, 0.1, 0.32, 0.1, 0, -0.16, 0, oldHair ? 0xcfc6a8 : 0xd9822b);
      var el = grp(s, 0, -0.32, 0); part(el, 0.085, 0.3, 0.085, 0, -0.15, 0, skin);
      var hd = grp(el, 0, -0.3, 0); part(hd, 0.09, 0.1, 0.09, 0, -0.05, 0, skin);
      if (i === 0) { m.eA = el; m.hA = hd; } else { m.eB = el; m.hB = hd; }
    });
    m.lA = grp(m.hips, 0.1, 0, 0); m.lB = grp(m.hips, -0.1, 0, 0);
    [m.lA, m.lB].forEach(function (l, i) {
      part(l, 0.15, 0.42, 0.16, 0, -0.21, 0, pant);
      var k = grp(l, 0, -0.42, 0); part(k, 0.12, 0.42, 0.13, 0, -0.21, 0, pant); part(k, 0.12, 0.07, 0.26, 0, -0.455, 0.06, 0x2b2420);
      if (i === 0) m.kA = k; else m.kB = k;
    });
    m.root.rotation.y = Math.PI;
    return m;
  }

  function buildPerson(shirtCol, hairCol, sc, hasCup) {
    var m = { root: new THREE.Group() }, skin = 0xd9b08c;
    m.hips = grp(m.root, 0, 0.92, 0);
    part(m.hips, 0.32, 0.16, 0.2, 0, 0, 0, 0x3b4859);
    m.torso = grp(m.hips, 0, 0.08, 0);
    part(m.torso, 0.36, 0.5, 0.2, 0, 0.25, 0, shirtCol);
    m.head = grp(m.torso, 0, 0.52, 0);
    part(m.head, 0.2, 0.24, 0.2, 0, 0.18, 0, skin);
    part(m.head, 0.22, 0.12, 0.22, 0, 0.28, -0.01, hairCol);
    part(m.head, 0.035, 0.025, 0.02, -0.045, 0.2, 0.105, 0x1a1512);
    part(m.head, 0.035, 0.025, 0.02, 0.045, 0.2, 0.105, 0x1a1512);
    m.sA = grp(m.torso, 0.24, 0.44, 0); m.sB = grp(m.torso, -0.24, 0.44, 0);
    [m.sA, m.sB].forEach(function (s, i) {
      part(s, 0.09, 0.28, 0.09, 0, -0.14, 0, shirtCol);
      var hd = grp(s, 0, -0.3, 0); part(hd, 0.08, 0.09, 0.08, 0, -0.04, 0, skin);
      if (i === 0) m.hA = hd;
    });
    if (hasCup) part(m.hA, 0.09, 0.16, 0.09, 0, -0.06, 0.08, 0x72d8ff, true);
    m.lA = grp(m.hips, 0.09, 0, 0); m.lB = grp(m.hips, -0.09, 0, 0);
    [m.lA, m.lB].forEach(function (l) { part(l, 0.13, 0.85, 0.14, 0, -0.42, 0, 0x3b4859); });
    if (sc) m.root.scale.set(sc, sc, sc);
    return m;
  }

  // ---------- Adegan Pembuka ----------
  function start() {
    var b = window.Places.battery();
    ox = b.x; bz = b.z; fy = b.y - 1.4; oz = window.Chunks.mine.z;
    M = buildMiner(false); W.scene.add(M.root);
    B = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.12), new THREE.MeshBasicMaterial({ color: 0x62f5ff }));
    B.position.set(ox, fy + 1.17, bz); W.scene.add(B);
    R = new THREE.Group(); R.position.set(ox + 0.42, fy + 1.0175, bz + 0.15); R.rotation.y = 0.5; W.scene.add(R);
    part(R, 0.16, 0.035, 0.38, 0, 0, 0, 0x2a2d30);
    R.btn = part(R, 0.05, 0.03, 0.05, 0, 0.03, -0.08, 0xff2a2a, true);
    R.led = part(R, 0.025, 0.02, 0.025, 0.05, 0.022, -0.15, 0x400000, true);
    TH = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.08), new THREE.MeshLambertMaterial({ color: 0xd9b08c })); TH.visible = false; W.scene.add(TH);
    P = { v: new THREE.Vector3(), w: new THREE.Vector3() };
    lastStep = -1; lastBeep = -1;
    W.cineLight.intensity = 1.3;
  }

  function end() {
    [M && M.root, B, R, TH].forEach(function (o) { if (o && o.parent) o.parent.remove(o); });
    M = B = R = TH = null;
    W.cineLight.intensity = 0;
  }

  function beep(f, v) { if (window.Sfx) Sfx.tone(f, f, 0.04, v, 'square'); }

  function update(t) {
    if (!M) return null;
    var HOLD = { x: ox, y: fy + 1.3, z: bz + 0.75 }, tau = t - 12.2, mz, amt, ph = t * 5.4;
    if (t < 8.9) { mz = oz - 4 - 2.4 * Math.min(t, 8.4); amt = 1; }
    else { mz = Math.max(bz + 1.0, bz + 7 - 2.14 * Math.max(0, t - 9.4)); amt = 1 - sm(11.9, 12.4, t); }
    var swing = Math.sin(ph) * 0.55 * amt, k1 = Math.max(0, Math.sin(ph + 1.3)) * 0.7 * amt, k2 = Math.max(0, Math.sin(ph + 1.3 + Math.PI)) * 0.7 * amt;
    M.lA.rotation.x = -swing; M.kA.rotation.x = k1; M.lB.rotation.x = swing; M.kB.rotation.x = k2;
    var step = Math.floor(ph / Math.PI);
    if (amt > 0.5 && step !== lastStep) { lastStep = step; if (window.Sfx) Sfx.tone(110, 55, 0.06, 0.05, 'square'); }
    var aw = Math.sin(ph + Math.PI) * 0.4 * amt, aA = aw, aB = -aw, eA = -0.15 * amt, eB = -0.15 * amt, lean = 0.05 * amt, hp = 0;
    if (tau > 0) {
      var rA = sm(1.0, 1.9, tau), bA = sm(2.3, 3.6, tau), rB = sm(2.0, 2.9, tau), bB = sm(3.3, 4.5, tau), w0 = 1 - sm(0.2, 0.8, tau);
      aA = aw * w0 - 1.15 * rA + 0.45 * bA; eA = -0.35 * rA - 0.9 * bA;
      aB = -aw * w0 - 1.0 * rB + 0.25 * bB; eB = -0.35 * rB - 0.95 * bB;
      lean = 0.28 * sm(0.8, 1.6, tau) * (1 - 0.4 * sm(4.4, 5.2, tau));
      hp = 0.25 * sm(0.3, 1.0, tau) * (1 - sm(5.2, 5.8, tau));
    }
    M.sA.rotation.x = aA; M.eA.rotation.x = eA; M.sB.rotation.x = aB; M.eB.rotation.x = eB;
    M.torso.rotation.x = lean; M.head.rotation.x = hp + Math.sin(ph * 2) * 0.03 * amt;
    M.root.position.set(ox, fy + Math.abs(Math.sin(ph)) * 0.03 * amt, mz);
    M.root.updateMatrixWorld(true);

    var blink = Math.sin(t * 9) > 0;
    if (tau < 5.0) { B.material.color.setHex(blink ? 0x62f5ff : 0x0e3a40); if (blink && lastBeep !== Math.floor(t * 3)) { lastBeep = Math.floor(t * 3); beep(1400, 0.03); } }
    else B.material.color.setHex(0x62f5ff);
    if (tau < 2.0) B.position.set(ox, fy + 1.17, bz);
    else if (tau < 4.4) {
      M.hA.getWorldPosition(P.v);
      if (tau < 2.3) { var u = sm(2.0, 2.3, tau); B.position.set(lerp(ox, P.v.x, u), lerp(fy + 1.17, P.v.y, u), lerp(bz, P.v.z, u)); }
      else B.position.set(P.v.x, P.v.y, P.v.z);
    } else if (tau < 5.0) {
      M.hA.getWorldPosition(P.v); var u2 = sm(4.4, 5.0, tau);
      B.position.set(lerp(P.v.x, HOLD.x, u2), lerp(P.v.y, HOLD.y + 0.03, u2), lerp(P.v.z, HOLD.z + 0.29, u2));
    } else {
      if (B.parent !== R) R.add(B);
      B.position.set(0, 0.02, 0.28); B.rotation.x = Math.PI / 2;
    }
    var tilt = -0.35 * sm(4.4, 5.2, tau);
    if (tau < 3.0) R.position.set(ox + 0.42, fy + 1.0175, bz + 0.15);
    else if (tau < 4.4) {
      M.hB.getWorldPosition(P.w);
      if (tau < 3.3) { var u3 = sm(3.0, 3.3, tau); R.position.set(lerp(ox + 0.42, P.w.x, u3), lerp(fy + 1.0175, P.w.y, u3), lerp(bz + 0.15, P.w.z, u3)); }
      else R.position.set(P.w.x, P.w.y, P.w.z);
    } else {
      M.hB.getWorldPosition(P.w); var u4 = sm(4.4, 5.2, tau);
      R.position.set(lerp(P.w.x, HOLD.x, u4), lerp(P.w.y, HOLD.y, u4), lerp(P.w.z, HOLD.z, u4));
    }
    R.rotation.y = 0.5 * (1 - sm(4.4, 5.2, tau)); R.rotation.x = tilt;
    var press = sm(20.6, 20.9, t);
    R.led.material.color.setHex(press > 0.5 ? 0xff4040 : (tau > 5.0 && Math.sin(t * 16) > 0) ? 0xff2020 : 0x400000);
    R.btn.position.y = 0.03 - 0.02 * press; R.btn.scale.y = 1 - 0.5 * press;
    TH.visible = t > 17.6;
    if (TH.visible) {
      var by = HOLD.y + 0.045, bzz = HOLD.z - 0.08 * Math.cos(0.35);
      TH.position.set(HOLD.x, by + 0.07 + 0.22 * (1 - sm(17.8, 20.3, t)) - 0.045 * press, bzz + 0.02);
    }
    if (t > 20.6 && lastBeep !== -2) { lastBeep = -2; beep(600, 0.12); }

    var c;
    if (t < 8.9) c = [ox + 0.9, fy + 1.9, mz + 3.6, ox, fy + 1.2, mz - 1.5];
    else if (t < 12.2) c = [ox + 4.8, fy + 1.6, mz + 0.8, ox, fy + 1.1, mz - 0.5];
    else if (t < 17.4) { var dl = (t - 12.2) / 5.2; c = [ox + 2.9 - 0.4 * dl, fy + 1.55, bz + 1.6, ox - 0.1, fy + 1.15, bz + 0.55]; }
    else c = [ox + 0.5, fy + 1.75, bz - 0.8, ox, fy + 1.3, bz + 0.75];
    W.cineLight.position.set(c[0], c[1] + 0.3, c[2]);
    return c;
  }

  // ---------- Properti Altar (baterai biru berkedip) ----------
  var altarG = null, altarB = null;
  function showAltar(v) {
    if (v && !altarG) {
      var b = window.Places.battery();
      if (!b) return;
      altarG = new THREE.Group();
      altarB = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.14), new THREE.MeshBasicMaterial({ color: 0x62f5ff }));
      altarB.position.set(b.x, b.y - 1.4 + 1.18, b.z);
      altarG.add(altarB);
    }
    if (altarG) {
      if (v && !altarG.parent) W.scene.add(altarG);
      else if (!v && altarG.parent) altarG.parent.remove(altarG);
    }
  }
  function updateAltar(t) {
    if (!altarG || !altarG.parent || !altarB) return;
    altarB.material.color.setHex(Math.sin(t * 7) > 0 ? 0x62f5ff : 0x16535c);
  }

  // ---------- Klimaks Gua + Portal Oval Ungu ----------
  var clx = 0, cly = 0, clz = 0, cK = null, cM = null, cB = null, cR = null, portal = null, portalLight = null, portalOpened = false;
  function makePortal(x, y, z) {
    var g = new THREE.Group();
    g.position.set(x, y, z);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.11, 10, 32), new THREE.MeshBasicMaterial({ color: 0xe38aff }));
    ring.scale.set(0.72, 1.35, 1);
    var core = new THREE.Mesh(new THREE.CircleGeometry(1.1, 28), new THREE.MeshBasicMaterial({ color: 0x9b2cff, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    core.scale.set(0.72, 1.35, 1);
    var glow = new THREE.Mesh(new THREE.CircleGeometry(0.75, 24), new THREE.MeshBasicMaterial({ color: 0xf4c7ff, transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
    glow.scale.set(0.72, 1.35, 1); glow.position.z = 0.02;
    g.add(ring, core, glow);
    g.scale.set(0.01, 0.01, 0.01);
    W.scene.add(g);
    portalLight = new THREE.PointLight(0xc952ff, 0, 20, 2);
    portalLight.position.set(x, y, z + 0.6);
    W.scene.add(portalLight);
    return g;
  }

  function startClimax() {
    showAltar(false);
    var b = window.Places.battery();
    clx = b.x; cly = b.y - 1.4; clz = b.z;
    portalOpened = false;
    cM = buildMiner(false); W.scene.add(cM.root);
    if (window.Net && Net.active && Net.active() && Net.buildAvatarModel) {
      cK = buildUltraAdapter('p3');
    }
    if (!cK) cK = window.NPC.buildKakek();
    cK.shotgun.visible = true; W.scene.add(cK.root);
    cB = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.3, 0.14), new THREE.MeshBasicMaterial({ color: 0x62f5ff }));
    cB.position.set(clx, cly + 1.16, clz); W.scene.add(cB);
    cR = new THREE.Group();
    part(cR, 0.14, 0.03, 0.34, 0, 0, 0, 0x2a2d30);
    part(cR, 0.04, 0.03, 0.04, 0, 0.025, -0.08, 0xff2a2a, true);
    W.scene.add(cR);
    portal = makePortal(clx, cly + 2.0, clz - 2.3);
    W.cineLight.intensity = 1.4;
  }

  function updateClimax(t) {
    if (!cM || !cK) return null;
    // Pemain melihat baterai biru lalu mundur sedikit karena takut
    var mStep = sm(0.6, 3.6, t);
    cM.root.position.set(clx - 0.6, cly, clz + 2.0 + mStep * 0.7);
    cM.root.rotation.y = Math.PI;
    cM.sB.rotation.x = -0.8;
    cM.root.updateMatrixWorld(true);
    var remPos = new THREE.Vector3();
    cM.hB.getWorldPosition(remPos);
    cR.position.copy(remPos); cR.rotation.set(-0.3, Math.PI, 0);

    // Kakek maju mengambil baterai dan memasangkannya ke remot
    var kMove = sm(3.8, 6.0, t), kBack = sm(8.5, 9.8, t);
    var kx = lerp(clx + 1.1, clx + 0.2, kMove) + kBack * 0.8;
    var kz = lerp(clz + 2.6, clz + 0.9, kMove) + kBack * 1.4;
    cK.root.position.set(kx, cly, kz);
    cK.root.rotation.y = t < 8.4 ? Math.PI : Math.atan2((clx - 0.6) - kx, (clz + 2.7) - kz);
    cK.sA.rotation.x = -0.6; cK.sB.rotation.x = (t > 4.4 && t < 8.5) ? -1.1 : -0.3;
    cK.root.updateMatrixWorld(true);

    if (t < 6.0) {
      cB.position.set(clx, cly + 1.16, clz);
      cB.material.color.setHex(Math.sin(t * 9) > 0 ? 0x62f5ff : 0x16535c);
    } else if (t < 8.2) {
      var pu = sm(6.0, 8.0, t);
      cB.position.set(lerp(clx, remPos.x, pu), lerp(cly + 1.16, remPos.y + 0.04, pu), lerp(clz, remPos.z, pu));
    } else {
      cB.position.set(remPos.x, remPos.y + 0.04, remPos.z);
      cB.scale.set(0.6, 0.6, 0.6);
    }

    // Portal oval ungu menyala di t >= 9.0 + guncangan gua
    var shake = 0;
    if (t >= 9.0) {
      if (!portalOpened) { portalOpened = true; if (window.Sfx) Sfx.tone(95, 220, 1.5, 0.25, 'sine'); }
      var ps = Math.min(1, (t - 9.0) / 1.4);
      var pulse = 1 + Math.sin(t * 6) * 0.05;
      portal.scale.set(ps * pulse, ps * pulse, ps);
      portalLight.intensity = 2.6 * ps + Math.sin(t * 9) * 0.4;
      shake = 0.065;
    }
    var sx = shake ? (Math.sin(t * 47) * shake) : 0, sy = shake ? (Math.cos(t * 53) * shake * 0.8) : 0;
    var cam = [clx + 2.6 + sx, cly + 1.85 + sy, clz + 4.4, clx + sx, cly + 1.5, clz - 0.6];
    W.cineLight.position.set(clx, cly + 2.3, clz + 2.0);
    return cam;
  }

  function endClimax() {
    [cM && cM.root, cK && cK.root, cB, cR, portal, portalLight].forEach(function (o) { if (o && o.parent) o.parent.remove(o); });
    cM = cK = cB = cR = portal = portalLight = null;
    W.cineLight.intensity = 0;
  }

  // ---------- Ending 1 (FPP): Masuk Portal -> Bangun Mata Buram di Pantai -> Wanita Beri Minum & Anak-anak Kejar-kejaran ----------
  var e1Phase = 0, e1W = null, e1Kids = [], e1Portal = null, e1PL = null, e1Sp = null;
  function startEnding1() {
    e1Phase = 0;
    var b = window.Places.battery();
    ox = b.x; fy = b.y - 1.4; bz = b.z;
    e1Portal = makePortal(ox, fy + 2.0, bz - 2.3);
    e1Portal.scale.set(1, 1, 1);
    e1PL = portalLight; portalLight = null;
    e1PL.intensity = 2.6;
    W.cineLight.intensity = 1.3;
  }
  function setupBeachEnding1() {
    e1Phase = 1;
    [e1Portal, e1PL].forEach(function (o) { if (o && o.parent) o.parent.remove(o); });
    e1Portal = e1PL = null;
    var sp = window.Chunks.spawn(), bx = sp[0], bz2 = sp[1], by = W.height(bx, bz2);
    e1Sp = { x: bx, y: by, z: bz2 };
    e1W = buildPerson(0xe8947a, 0x2d2118, 0.96, true);
    W.scene.add(e1W.root);
    e1Kids = [
      buildPerson(0x52b2cf, 0x2a1f16, 0.62, false),
      buildPerson(0xf2c249, 0x3a2a1d, 0.58, false),
      buildPerson(0x7ac76c, 0x211913, 0.60, false)
    ];
    e1Kids.forEach(function (k) { W.scene.add(k.root); });
  }
  function updateEnding1(t) {
    if (t < 4.5) {
      var u = sm(0.3, 4.0, t), pz = lerp(bz + 1.8, bz - 2.2, u);
      var bob = Math.sin(t * 8) * 0.05 * (1 - sm(3.6, 4.3, t));
      if (e1PL) e1PL.intensity = 2.6 + u * 3.5;
      return [ox, fy + 1.65 + bob, pz, ox, fy + 1.75, bz - 2.4];
    }
    if (e1Phase === 0) setupBeachEnding1();
    var bx = e1Sp.x, by = e1Sp.y, bz2 = e1Sp.z, bt = t - 4.5;
    // Wanita berjalan mendekat dari depan lalu mengulurkan air minum
    var wu = sm(2.0, 8.0, bt);
    var wx = lerp(bx + 3.2, bx + 0.3, wu), wz = lerp(bz2 - 6.0, bz2 - 1.45, wu), wy = W.height(wx, wz);
    e1W.root.position.set(wx, wy, wz);
    e1W.root.rotation.y = Math.atan2(bx - wx, bz2 - wz);
    e1W.sA.rotation.x = wu >= 1 ? -1.15 : Math.sin(bt * 5) * 0.38;
    var wWalk = wu < 1 ? Math.sin(bt * 5) * 0.42 : 0;
    e1W.lA.rotation.x = wWalk; e1W.lB.rotation.x = -wWalk;

    // Anak-anak bermain kejar-kejaran melingkar di pantai (di depan pandangan pemain)
    e1Kids.forEach(function (k, idx) {
      var ang = bt * 1.15 - idx * 0.72, radX = 5.5, radZ = 3.8;
      var kx = bx - 2.2 + Math.cos(ang) * radX, kz = bz2 - 7.5 + Math.sin(ang) * radZ, ky = W.height(kx, kz);
      k.root.position.set(kx, ky, kz);
      k.root.rotation.y = Math.atan2(-Math.sin(ang) * radX, Math.cos(ang) * radZ);
      var lp = bt * 9.5 + idx * 2;
      k.lA.rotation.x = Math.sin(lp) * 0.65; k.lB.rotation.x = -Math.sin(lp) * 0.65;
      k.sA.rotation.x = -Math.sin(lp) * 0.55; k.sB.rotation.x = Math.sin(lp) * 0.55;
    });

    // FPP bangun dari pasir (mata rendah lalu berdiri) -> melihat wanita -> melihat anak-anak bermain
    var stand = sm(0.2, 4.2, bt);
    var lookKids = sm(12.5, 16.0, bt);
    var eyeY = by + lerp(0.55, 1.7, stand);
    var lookX = lerp(wx, bx - 2.2 + Math.sin(bt * 0.6) * 2.5, lookKids);
    var lookY = lerp(by + 1.35, by + 1.15, lookKids);
    var lookZ = lerp(wz, bz2 - 7.5, lookKids);
    return [bx, eyeY, bz2, lookX, lookY, lookZ];
  }
  function endEnding1() {
    [e1W && e1W.root, e1Portal, e1PL].forEach(function (o) { if (o && o.parent) o.parent.remove(o); });
    e1Kids.forEach(function (k) { if (k && k.root && k.root.parent) k.root.parent.remove(k.root); });
    e1W = e1Portal = e1PL = null; e1Kids = [];
    W.cineLight.intensity = 0;
  }

  // ---------- Ending 2 (FPP): Tolak Meninggalkan -> Lari -> Menoleh & Longsor -> Memancing (Pantulan Tua) -> Rumah (Anak Kostum Penambang) ----------
  var e2Phase = 0, e2K = null, e2Refl = null, e2Kid = null, e2Gun = null, e2Rod = null, e2Rocks = [], e2Boom = false;
  function startEnding2() {
    e2Phase = 0; e2Boom = false;
    var b = window.Places.battery();
    ox = b.x; fy = b.y - 1.4; bz = b.z; oz = window.Chunks.mine.z;
    e2K = window.NPC.buildKakek(); e2K.shotgun.visible = true; W.scene.add(e2K.root);
    e2Gun = window.NPC.makeShotgun(); e2Gun.visible = false; W.scene.add(e2Gun);
    e2Rocks = [];
    for (var i = 0; i < 12; i++) {
      var r = new THREE.Mesh(new THREE.BoxGeometry(1.1 + (i % 3) * 0.4, 0.9 + (i % 2) * 0.4, 1.1), new THREE.MeshLambertMaterial({ color: i % 2 ? 0x5c432c : 0x55524a }));
      r.position.set(ox + ((i % 4) - 1.5) * 1.3, fy + 8 + (i % 3) * 1.5, oz - 12 + (i % 3) * 1.4);
      r.visible = false; W.scene.add(r); e2Rocks.push(r);
    }
    W.cineLight.intensity = 1.4;
  }
  function setupDockEnding2() {
    e2Phase = 1;
    [e2K && e2K.root, e2Gun].forEach(function (o) { if (o && o.parent) o.parent.remove(o); });
    e2Rocks.forEach(function (r) { if (r.parent) r.parent.remove(r); });
    e2Rocks = [];
    var dk = window.Chunks.at.dock, gz = dk.z + dk.len - 2, gy = 1.55;
    // Joran pancing di tangan orang pertama
    e2Rod = new THREE.Group();
    part(e2Rod, 0.035, 0.035, 2.5, 0.35, -0.35, 1.35, 0x6b4a2b);
    e2Rod.position.set(dk.x, gy + 1.5, gz);
    e2Rod.rotation.x = 0.25;
    W.scene.add(e2Rod);
    // Pantulan diri yang sudah tua & beruban di permukaan air
    e2Refl = buildMiner(true);
    e2Refl.root.position.set(dk.x, -0.25, gz + 1.4);
    e2Refl.root.rotation.set(-Math.PI / 2, Math.PI, 0);
    W.scene.add(e2Refl.root);
  }
  function setupHouseEnding2() {
    e2Phase = 2;
    [e2Rod, e2Refl && e2Refl.root].forEach(function (o) { if (o && o.parent) o.parent.remove(o); });
    e2Rod = e2Refl = null;
    // Anak kecil berkostum penambang (diri kita dari masa lalu!)
    e2Kid = buildMiner(false);
    e2Kid.root.scale.set(0.72, 0.72, 0.72);
    W.scene.add(e2Kid.root);
  }
  function updateEnding2(t) {
    if (t < 17.5) {
      if (t < 3.0) {
        e2K.root.position.set(ox + 0.9, fy, bz + 1.8); e2K.root.rotation.y = -0.35;
        return [ox - 0.3, fy + 1.65, bz + 2.8, ox + 0.7, fy + 1.45, bz + 1.8];
      }
      if (t < 8.5) {
        var ru = sm(3.0, 8.5, t), mz = lerp(bz + 2.8, oz - 5.2, ru), kz = lerp(bz + 1.8, oz - 11.5, ru);
        e2K.root.position.set(ox + 0.7, fy, kz); e2K.root.rotation.y = 0;
        var ph = t * 10;
        e2K.lA.rotation.x = Math.sin(ph) * 0.6; e2K.lB.rotation.x = -Math.sin(ph) * 0.6;
        var bob = Math.sin(t * 11) * 0.06;
        return [ox - 0.3, fy + 1.65 + bob, mz, ox + 0.4, fy + 1.45, kz + 2.5];
      }
      // t 8.5..17.5: FPP menoleh ke belakang, longsor menimpa Kakek, shotgun terlempar ke kaki, lalu menunduk menangis
      if (!e2Boom && t >= 9.0) { e2Boom = true; if (window.Sfx) { Sfx.tone(80, 22, 1.8, 0.35, 'sawtooth'); Sfx.tone(55, 18, 2.2, 0.3, 'sine'); } }
      var lu = sm(9.0, 10.8, t);
      e2Rocks.forEach(function (r, idx) {
        r.visible = t >= 8.8;
        var ty = fy + 0.45 + Math.floor(idx / 4) * 0.75;
        r.position.y = lerp(fy + 8 + (idx % 3) * 1.5, ty, lu);
      });
      e2K.root.position.set(ox + 0.7, fy - lu * 0.9, oz - 11.5);
      if (t >= 9.6) {
        e2K.shotgun.visible = false;
        e2Gun.visible = true;
        var gu = sm(9.6, 11.2, t);
        e2Gun.position.set(lerp(ox + 0.7, ox - 0.2, gu), fy + 0.25 + Math.sin(gu * Math.PI) * 1.5, lerp(oz - 11.5, oz - 6.6, gu));
        e2Gun.rotation.set(0.1, 0.6 + gu * 2, gu * 0.4);
      }
      var turn = sm(8.5, 9.5, t), cry = sm(12.2, 15.0, t);
      var shk = (t >= 9.0 && t < 11.2) ? Math.sin(t * 48) * 0.13 * (1 - lu) : cry * Math.sin(t * 14) * 0.015;
      var lookZ = lerp(oz - 1.5, lerp(oz - 11.5, oz - 6.8, cry), turn);
      var lookY = lerp(fy + 1.5, lerp(fy + 1.2, fy + 0.15, cry), turn);
      return [ox - 0.3 + shk, fy + lerp(1.65, 1.25, cry) + shk, oz - 5.2, ox, lookY, lookZ];
    }
    if (t < 29.0) {
      if (e2Phase < 1) setupDockEnding2();
      var dk = window.Chunks.at.dock, gz = dk.z + dk.len - 2, gy = 1.55, dt2 = t - 17.5;
      var lookDown = sm(3.5, 7.5, dt2);
      if (e2Refl) e2Refl.root.position.y = -0.22 + Math.sin(t * 2.5) * 0.025;
      return [
        dk.x, gy + 1.65, gz,
        dk.x, lerp(gy + 1.45, -0.35, lookDown), lerp(gz + 8.0, gz + 1.9, lookDown)
      ];
    }
    if (e2Phase < 2) setupHouseEnding2();
    var a = window.Chunks.at.house, hy = window.Places.floor(a.x, a.z, 1000);
    if (hy < -1e8) hy = W.height(a.x, a.z);
    var ht = t - 29.0, ku = sm(1.0, 6.2, ht);
    e2Kid.root.position.set(a.x, hy, lerp(a.z + 6.8, a.z + 1.4, ku));
    e2Kid.root.rotation.y = Math.PI;
    var kph = ku < 1 ? ht * 7.5 : 0;
    e2Kid.lA.rotation.x = Math.sin(kph) * 0.55; e2Kid.lB.rotation.x = -Math.sin(kph) * 0.55;
    return [a.x, hy + 1.62, a.z - 1.5, a.x, hy + 1.15, e2Kid.root.position.z];
  }
  function endEnding2() {
    [e2K && e2K.root, e2Refl && e2Refl.root, e2Kid && e2Kid.root, e2Gun, e2Rod].forEach(function (o) { if (o && o.parent) o.parent.remove(o); });
    e2Rocks.forEach(function (r) { if (r.parent) r.parent.remove(r); });
    e2K = e2Refl = e2Kid = e2Gun = e2Rod = null; e2Rocks = [];
    W.cineLight.intensity = 0;
  }

  window.Story = {
    start: start, update: update, end: end,
    showAltar: showAltar, updateAltar: updateAltar,
    startClimax: startClimax, updateClimax: updateClimax, endClimax: endClimax,
    startEnding1: startEnding1, updateEnding1: updateEnding1, endEnding1: endEnding1,
    startEnding2: startEnding2, updateEnding2: updateEnding2, endEnding2: endEnding2
  };
})();
