// Scene latar menu: pulau 3D, laut, pohon, kamera berputar pelan
(function () {
  var Q = {
    rendah: { seg: 60,  trees: 250,  pr: 1,   far: 260 },
    sedang: { seg: 100, trees: 700,  pr: 1.5, far: 360 },
    tinggi: { seg: 150, trees: 1500, pr: 2,   far: 480 },
    ultra:  { seg: 150, trees: 1500, pr: 1.75, far: 520 }
  };
  var M = {
    siang: { sky: 0x8ed6ff, fog: 0xbfe6ff, sun: 0xfff2d0, sunI: 1.0, amb: 0xcfe8ff, ambI: 0.65, water: 0x2aa6c9 },
    senja: { sky: 0x4a3f5c, fog: 0x8a6f7a, sun: 0xff9a5a, sunI: 0.85, amb: 0x8a7a9a, ambI: 0.5, water: 0x2d5a73 },
    mendung: { sky: 0x7d8790, fog: 0x98a2a8, sun: 0xdfe6ea, sunI: 0.35, amb: 0xb8c4cc, ambI: 0.85, water: 0x3b6470, fogK: 0.75 }
  };

  var canvas = document.getElementById('scene');
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(60, 1, 0.5, 600);
  var sun = new THREE.DirectionalLight(0xffffff, 1);
  sun.position.set(-80, 60, 40);
  var amb = new THREE.AmbientLight(0xffffff, 0.6);
  var cineLight = new THREE.PointLight(0xfff0cc, 0, 14, 2);
  scene.add(sun, amb, sun.target, cineLight);
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sun.shadow.mapSize.set(2048, 2048);
  (function () { var c = sun.shadow.camera; c.left = -80; c.right = 80; c.top = 80; c.bottom = -80; c.near = 1; c.far = 500; })();
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.35;

  var terrain, leaves, trunks, water, waterBase;
  var prMax = 1, prCur = 1, menuMode = true, underwater = false, interior = false, treeGrid = {}, fogFar = 0, menuObjs = true;

  // Tinggi pulau: bentuk bulat + gundukan acak
  function height(x, z) {
    var r = Math.sqrt(x * x + z * z) / 90;
    var f = Math.max(0, 1 - r * r);
    var n = Math.sin(x * 0.07) * Math.cos(z * 0.06) * 2.2 +
            Math.sin(x * 0.19 + z * 0.13) * 0.8 +
            Math.sin(z * 0.11 - x * 0.05) * 1.4;
    return f * (10 + n) - 4 - Math.max(0, r - 0.8) * 20;
  }

  function seeded(seed) {
    return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  }

  function buildTerrain(seg) {
    if (terrain) { scene.remove(terrain); terrain.geometry.dispose(); }
    var g = new THREE.PlaneGeometry(200, 200, seg, seg);
    g.rotateX(-Math.PI / 2);
    var p = g.attributes.position, cols = [], c = new THREE.Color(), rnd = seeded(7);
    for (var i = 0; i < p.count; i++) {
      var h = height(p.getX(i), p.getZ(i));
      p.setY(i, h);
      if (h < -3) c.set(0x7d7656);
      else if (h < -0.5) c.set(0xb9a877);
      else if (h < 0.7) c.set(0xe3d3a0);
      else if (h < 5.5) c.set(0x4f8f3a).offsetHSL(0, 0, (rnd() - 0.5) * 0.08);
      else c.set(0x8a8a80);
      cols.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    terrain = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
    scene.add(terrain);
  }

  function buildTrees(count) {
    if (trunks) { scene.remove(trunks, leaves); trunks.geometry.dispose(); leaves.geometry.dispose(); }
    var tg = new THREE.CylinderGeometry(0.25, 0.35, 2, 5); tg.translate(0, 1, 0);
    var lg = new THREE.ConeGeometry(1.6, 4.5, 6); lg.translate(0, 4.2, 0);
    trunks = new THREE.InstancedMesh(tg, new THREE.MeshLambertMaterial({ color: 0x6b4a2b }), count);
    leaves = new THREE.InstancedMesh(lg, new THREE.MeshLambertMaterial({ color: 0x2f6b2a }), count);
    treeGrid = {};
    var rnd = seeded(42), m = new THREE.Matrix4(), q = new THREE.Quaternion(),
        e = new THREE.Euler(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), n = 0, tries = 0;
    while (n < count && tries < count * 20) {
      tries++;
      var x = (rnd() - 0.5) * 150, z = (rnd() - 0.5) * 150, h = height(x, z);
      if (h < 1.2 || h > 5.8) continue;
      var s = 0.7 + rnd() * 0.8;
      pos.set(x, h - 0.1, z); sc.set(s, s, s);
      q.setFromEuler(e.set(0, rnd() * 6.28, 0));
      m.compose(pos, q, sc);
      trunks.setMatrixAt(n, m); leaves.setMatrixAt(n, m); n++;
      var key = Math.floor(x / 4) + ',' + Math.floor(z / 4);
      (treeGrid[key] = treeGrid[key] || []).push(x, z, s);
    }
    trunks.count = leaves.count = n;
    scene.add(trunks, leaves);
  }

  function buildWater() {
    var g = new THREE.PlaneGeometry(500, 500, 64, 64);
    g.rotateX(-Math.PI / 2);
    waterBase = g.attributes.position.array.slice();
    water = new THREE.Mesh(g, new THREE.MeshPhongMaterial({
      color: 0x2aa6c9, transparent: true, opacity: 0.86, shininess: 90, flatShading: true, side: THREE.DoubleSide
    }));
    scene.add(water);
  }

  function applyMenuObjs() {
    if (terrain) terrain.visible = menuObjs;
    if (trunks) trunks.visible = leaves.visible = menuObjs;
  }

  // ---------- Ultra: bayangan, matahari, awan bergerak ----------
  var SUN_DIR = new THREE.Vector3(-80, 60, 40).normalize(), shadowsOn = false, skyOn = false;
  var CLOUD = { siang: [0xffffff, 0.88], senja: [0xffb9a0, 0.85], mendung: [0x9aa3a9, 0.97] };
  var SUNL = { siang: ['255,244,214', 1, 0xfff3c8], senja: ['255,170,110', 0.9, 0xff9a5a], mendung: ['230,236,240', 0.18, 0xe8eef2] };
  var skyG = new THREE.Group(), cloudList = [], sunDisc;
  function cloudTex(seed) {
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
    var x = cv.getContext('2d'), r = seeded(seed), i;
    for (i = 0; i < 14; i++) {
      var cx = 40 + r() * 176, cy = 50 + r() * 34, rad = 22 + r() * 30, g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rad, 0, 6.283); x.fill();
    }
    x.globalCompositeOperation = 'source-atop';
    var lg = x.createLinearGradient(0, 40, 0, 110); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(150,160,175,.55)');
    x.fillStyle = lg; x.fillRect(0, 0, 256, 128);
    return new THREE.CanvasTexture(cv);
  }
  function buildSky() {
    var tex = [cloudTex(3), cloudTex(11), cloudTex(29)], r = seeded(5), i;
    for (i = 0; i < 18; i++) {
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex[i % 3], transparent: true, depthWrite: false, fog: false, opacity: 0.9 }));
      sp.scale.set(260 + r() * 220, 110 + r() * 80, 1);
      var an = r() * 6.283, d = 250 + r() * 650;
      cloudList.push({ sp: sp, ox: Math.cos(an) * d, oz: Math.sin(an) * d, y: 170 + r() * 130 });
      skyG.add(sp);
    }
    var dc = document.createElement('canvas'); dc.width = dc.height = 128;
    var dx = dc.getContext('2d'), dg = dx.createRadialGradient(64, 64, 0, 64, 64, 64);
    dg.addColorStop(0, 'rgba(255,255,255,1)'); dg.addColorStop(0.2, 'rgba(255,255,255,.9)'); dg.addColorStop(0.5, 'rgba(255,255,255,.25)'); dg.addColorStop(1, 'rgba(255,255,255,0)');
    dx.fillStyle = dg; dx.fillRect(0, 0, 128, 128);
    sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(dc), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    sunDisc.scale.set(150, 150, 1);
    skyG.add(sunDisc);
    skyG.visible = false;
    scene.add(skyG);
  }
  buildSky();

  function markMaterials() {
    scene.traverse(function (o) {
      var m = o.material;
      if (m) (Array.isArray(m) ? m : [m]).forEach(function (mm) { mm.needsUpdate = true; });
    });
  }
  // Ultra aktif hanya saat bermain (bukan di menu)
  function syncUltra() {
    var ultra = Settings.data.quality === 'ultra', on = ultra && !menuMode;
    if (on !== shadowsOn) {
      shadowsOn = on;
      renderer.shadowMap.enabled = on; sun.castShadow = on;
      if (!on) { sun.position.set(-80, 60, 40); sun.target.position.set(0, 0, 0); }
      markMaterials();
    }
    camera.far = on ? 1800 : 600; camera.updateProjectionMatrix();
  }
  function skyUpdate(m) {
    var key = Settings.data.mood;
    skyOn = shadowsOn && !interior && !underwater;
    skyG.visible = skyOn;
    if (!skyOn) return;
    var c = CLOUD[key], s = SUNL[key];
    for (var i = 0; i < cloudList.length; i++) { cloudList[i].sp.material.color.set(c[0]); cloudList[i].sp.material.opacity = c[1]; }
    sunDisc.material.color.set(s[2]); sunDisc.material.opacity = s[1];
  }
  function follow(px, py, pz, dt) {
    if (shadowsOn) {
      var sx = Math.round(px), sz = Math.round(pz);
      sun.target.position.set(sx, py, sz); sun.target.updateMatrixWorld();
      sun.position.set(sx + SUN_DIR.x * 220, py + SUN_DIR.y * 220, sz + SUN_DIR.z * 220);
    }
    if (!skyOn) return;
    for (var i = 0; i < cloudList.length; i++) {
      var c = cloudList[i];
      c.ox += 5 * dt; if (c.ox > 1000) c.ox -= 2000;
      c.sp.position.set(px + c.ox, c.y, pz + c.oz);
    }
    sunDisc.position.copy(camera.position).addScaledVector(SUN_DIR, 900);
  }

  function applyMood() {
    var m = M[Settings.data.mood];
    skyUpdate(m);
    if (interior) {
      scene.background = new THREE.Color(0x040506);
      scene.fog = new THREE.Fog(0x040506, 1, 38);
      sun.intensity = 0; amb.color.set(0x8892a0); amb.intensity = 0.3;
      return;
    }
    if (underwater) {
      scene.background = new THREE.Color(0x0b5a7a);
      scene.fog = new THREE.Fog(0x0b5a7a, 0.5, 32);
    } else {
      scene.background = new THREE.Color(m.sky);
      scene.fog = new THREE.Fog(m.fog, 40 * (m.fogK || 1), (fogFar || Q[Settings.data.quality].far) * (m.fogK || 1));
    }
    sun.color.set(m.sun); sun.intensity = m.sunI;
    amb.color.set(m.amb); amb.intensity = m.ambI;
    water.material.color.set(m.water);
  }

  function applyQuality() {
    var q = Q[Settings.data.quality];
    prMax = prCur = Math.min(window.devicePixelRatio || 1, q.pr);
    renderer.setPixelRatio(prCur);
    buildTerrain(q.seg);
    buildTrees(q.trees);
    applyMenuObjs();
    syncUltra();
    applyMood();
    resize();
  }

  function resize() {
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
  }

  window.addEventListener('resize', resize);
  buildWater();
  applyQuality();
  Settings.onChange(function (k) { if (k === 'quality') applyQuality(); else applyMood(); });

  function waveY(x, z, t) {
    return Math.sin(x * 0.12 + t * 1.2) * 0.22 + Math.cos(z * 0.1 + t * 0.9) * 0.18;
  }
  function collide(p) {
    var cx = Math.floor(p.x / 4), cz = Math.floor(p.z / 4);
    for (var i = cx - 1; i <= cx + 1; i++) {
      for (var k = cz - 1; k <= cz + 1; k++) {
        var a = treeGrid[i + ',' + k];
        if (!a) continue;
        for (var j = 0; j < a.length; j += 3) {
          var dx = p.x - a[j], dz = p.z - a[j + 1], d = Math.sqrt(dx * dx + dz * dz), mn = a[j + 2] * 0.35 + 0.5;
          if (d < mn && d > 0.0001) { p.x = a[j] + dx / d * mn; p.z = a[j + 1] + dz / d * mn; }
        }
      }
    }
  }
  window.World = {
    collide: collide, scene: scene,
    setFar: function (v) { fogFar = v; applyMood(); },
    setMenuVisible: function (v) { menuObjs = v; applyMenuObjs(); }, camera: camera, height: height, waveY: waveY, frame: null,
    setMenuMode: function (v) { menuMode = v; syncUltra(); applyMood(); },
    follow: follow,
    sunInfo: function () { var s = SUNL[Settings.data.mood]; return { on: skyOn, dir: SUN_DIR, c: s[0], k: s[1] }; },
    setUnderwater: function (v) { if (v !== underwater) { underwater = v; applyMood(); } },
    setInterior: function (v) { if (v !== interior) { interior = v; applyMood(); } },
    cineLight: cineLight
  };

  var t0 = performance.now(), last = t0, fpsAvg = 1 / 60, adaptT = 0, frameN = 0;
  (function loop(now) {
    var raw = (now - last) / 1000, t = (now - t0) / 1000, dt = Math.min(raw, 0.1);
    last = now;
    // Penyesuaian otomatis: kalau HP kewalahan, turunkan ketajaman sedikit supaya gerakan tetap halus; naikkan lagi bila lega
    fpsAvg += (Math.min(raw, 0.25) - fpsAvg) * 0.05; adaptT += dt;
    if (adaptT > 2) {
      adaptT = 0;
      if (fpsAvg > 0.028 && prCur > 0.7) { prCur = Math.max(0.7, prCur - 0.15); renderer.setPixelRatio(prCur); }
      else if (fpsAvg < 0.02 && prCur < prMax) { prCur = Math.min(prMax, prCur + 0.1); renderer.setPixelRatio(prCur); }
    }
    if (menuMode) {
      var a = t * 0.06;
      camera.position.set(Math.cos(a) * 100, 26 + Math.sin(t * 0.2) * 3, Math.sin(a) * 100);
      camera.lookAt(0, 2, 0);
    } else if (window.World.frame) {
      window.World.frame(dt, t);
    }
    var p = water.geometry.attributes.position;
    var st = 500 / 64;
    if (menuMode) water.position.set(0, 0, 0);
    else water.position.set(Math.round(camera.position.x / st) * st, 0, Math.round(camera.position.z / st) * st);
    var wx = water.position.x, wz = water.position.z;
    for (var i = 0; i < p.count; i++) p.setY(i, waveY(waterBase[i * 3] + wx, waterBase[i * 3 + 2] + wz, t));
    p.needsUpdate = true;
    if ((frameN++ & 1) === 0) water.geometry.computeVertexNormals();   // bayangan ombak cukup dihitung tiap 2 frame
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  })(t0);
})();
