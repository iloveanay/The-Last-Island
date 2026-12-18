// Full-screen 3D Forge Cutscene & Interactive Mini-game (ala The Forge)
// 1. Lebur: seng jatuh ke tabung besi pelebur di atas bara api -> pompa api
// 2. Tuang: tabung miring menuangkan seng cair ke cetakan 3D (Beliung / Palu)
// 3. Dinginkan: celupkan kepala alat ke bak air -> uap & perubahan warna oranye ke perak
// 4. Tempa: ketuk 4 titik pijar di atas paron 3D -> palu raksasa menghantam + percikan api + getar kamera
// 5. Selesai: putaran sinematik alat jadi dengan gagang kayu
(function () {
  var W = window.World, $ = function (id) { return document.getElementById(id); };
  var OX = 0, OY = 260, OZ = 0; // Studio 3D terisolasi di atas awan (tidak tertutup pohon/rumput)

  var step = 0; // 0: lebur, 1: tuang, 2: dinginkan, 3: tempa, 4: selesai
  var active = false, mode = '', prog = 0, pos = 50, dir = 1, raf = null, lastT = 0;
  var stageT = 0, shake = 0, pulse = 0, doneT = 0;
  var partHits = [0, 0, 0, 0];
  var PARTS_NEED = 2;
  var spotEls = [];

  var ui = $('forgeUI'), title = $('forgeTitle'), desc = $('forgeDesc'),
      zone = $('forgeZone'), cursor = $('forgeCursor'), fill = $('forgeFill'),
      btn = $('forgeBtn'), btnClose = $('forgeClose'), stat = $('forgeStat');
  var barEl = document.querySelector('#forgeUI .forge-bar');
  var progEl = document.querySelector('#forgeUI .forge-prog');
  var styleAdded = false, spotLayer = null;

  // Three.js studio refs
  var studio = null, fireLight = null, rimLight = null, spotLight = null;
  var gFurnace = null, gMold = null, gWater = null, gAnvil = null, gHero = null;
  var flames = [], sheetMeshes = [], moltenCyl = null;
  var pourCrucible = null, pourStream = null, moldFillGroup = null, moldFillMat = null;
  var quenchTool = null, quenchMat = null, quenchArm = null, waterSurf = null;
  var anvilTool = null, anvilMat = null, bigHammer = null, hammerAnim = { t: 0, on: false, tx: 0, tz: 0 };
  var heroTool = null;
  var particles = []; // { m, vx, vy, vz, life, max, kind }
  var steamTimer = 0, emberTimer = 0;
  var curType = 'pick';

  function toolType() {
    if (window.Net && Net.active && Net.active() && Net.role() === 'p2') return 'hammer';
    return 'pick';
  }
  function toolName() {
    return toolType() === 'hammer' ? 'Palu' : 'Beliung';
  }

  function injectCSS() {
    if (styleAdded) return;
    styleAdded = true;
    var st = document.createElement('style');
    st.textContent = [
      // Sembunyikan HUD permainan saat cutscene forge full-screen
      '#hud.forge-fs .rb,#hud.forge-fs #joy,#hud.forge-fs #crosshair,',
      '#hud.forge-fs #inv,#hud.forge-fs #hpWrap,#hud.forge-fs #compass,',
      '#hud.forge-fs #quest,#hud.forge-fs #btnMenuToggle,#hud.forge-fs #hudMenuDrop{display:none!important;}',

      // Mode full-screen transparan (tanpa kotak popup gelap)
      '#forgeUI.fs{background:transparent!important;padding:0!important;align-items:stretch!important;justify-content:stretch!important;}',
      '#forgeUI.fs .forge-card{',
      '  width:100%!important;height:100%!important;max-width:none!important;',
      '  background:linear-gradient(180deg,rgba(8,6,5,.72) 0%,rgba(0,0,0,0) 22%,rgba(0,0,0,0) 72%,rgba(8,6,5,.82) 100%)!important;',
      '  border:none!important;border-radius:0!important;box-shadow:none!important;',
      '  padding:max(10px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left))!important;',
      '  display:flex!important;flex-direction:column!important;justify-content:space-between!important;align-items:center!important;',
      '}',
      '#forgeUI.fs .forge-top{text-align:center;width:100%;max-width:560px;pointer-events:none;}',
      '#forgeUI.fs #forgeTitle{font-size:clamp(20px,4.5vh,28px)!important;margin:0 0 2px!important;text-shadow:0 2px 10px #000;}',
      '#forgeUI.fs #forgeDesc{font-size:clamp(12px,2.4vh,14px)!important;margin:0!important;opacity:.92;text-shadow:0 1px 6px #000;}',
      '#forgeUI.fs .forge-bot{width:min(480px,90vw);display:flex;flex-direction:column;gap:8px;align-items:center;}',
      '#forgeUI.fs .forge-bar{height:18px!important;margin:0!important;background:rgba(12,10,10,.78)!important;border:2px solid rgba(255,190,110,.55)!important;}',
      '#forgeUI.fs .forge-prog{height:7px!important;margin:0!important;background:rgba(12,10,10,.7)!important;}',
      '#forgeUI.fs #forgeStat{margin:0!important;font-size:13px!important;text-shadow:0 1px 6px #000;color:#ffe6bf!important;}',
      '#forgeUI.fs .forge-actions{width:100%;gap:10px;}',
      '#forgeUI.fs #forgeBtn{min-height:46px;font-size:16px!important;padding:.55em 1.2em!important;box-shadow:0 4px 18px rgba(255,110,20,.35)!important;}',
      '#forgeUI.fs #forgeClose{position:fixed;top:max(10px,env(safe-area-inset-top));right:max(12px,env(safe-area-inset-right));z-index:12;min-height:36px;padding:4px 14px!important;font-size:13px!important;background:rgba(24,20,18,.78)!important;}',

      // Layer titik ketuk 3D di atas kanvas
      '#fgSpotLayer{position:fixed;inset:0;pointer-events:none;z-index:9;}',
      '.fg-spot3d{position:absolute;width:48px;height:48px;margin:-24px 0 0 -24px;border-radius:50%;pointer-events:auto;',
      '  border:3px solid #ffe08a;background:radial-gradient(circle,rgba(255,250,210,.95) 0%,rgba(255,105,20,.88) 62%,rgba(255,80,10,.2) 100%);',
      '  box-shadow:0 0 18px rgba(255,130,30,.95),0 0 36px rgba(255,90,10,.45);',
      '  color:#241104;font-weight:900;font-size:15px;display:flex;align-items:center;justify-content:center;',
      '  cursor:pointer;touch-action:manipulation;padding:0;transition:transform .08s,background .15s,border-color .15s;',
      '  animation:fgPulse 0.9s ease-in-out infinite alternate;}',
      '.fg-spot3d:active{transform:scale(.82)!important;}',
      '.fg-spot3d.half{border-color:#ffb347;background:radial-gradient(circle,#fff2d0 0%,#d9531e 68%,rgba(120,40,10,.3) 100%);}',
      '.fg-spot3d.done{border-color:#8bc34a;background:radial-gradient(circle,#eefae0 0%,#5fa13c 72%,rgba(40,90,20,.3) 100%);box-shadow:0 0 14px rgba(139,195,74,.75);animation:none;opacity:.65;}',
      '@keyframes fgPulse{from{transform:scale(.93)}to{transform:scale(1.08)}}'
    ].join('');
    document.head.appendChild(st);
  }

  function wrapCardLayout() {
    if (!ui || ui.querySelector('.forge-top')) return;
    var card = ui.querySelector('.forge-card');
    if (!card) return;
    var top = document.createElement('div');
    top.className = 'forge-top';
    var bot = document.createElement('div');
    bot.className = 'forge-bot';
    if (title) top.appendChild(title);
    if (desc) top.appendChild(desc);
    if (barEl) bot.appendChild(barEl);
    if (progEl) bot.appendChild(progEl);
    if (stat) bot.appendChild(stat);
    var actions = ui.querySelector('.forge-actions');
    if (actions) bot.appendChild(actions);
    card.appendChild(top);
    card.appendChild(bot);
    spotLayer = document.createElement('div');
    spotLayer.id = 'fgSpotLayer';
    spotLayer.hidden = true;
    ui.appendChild(spotLayer);
  }

  function tempColorObj(heat01) {
    var h = Math.max(0, Math.min(1, heat01));
    var r, g, b;
    if (h >= 0.65) {
      var u = (h - 0.65) / 0.35;
      r = 1; g = 0.62 + 0.32 * u; b = 0.14 + 0.48 * u;
    } else if (h >= 0.3) {
      var v = (h - 0.3) / 0.35;
      r = 0.72 + 0.28 * v; g = 0.18 + 0.44 * v; b = 0.08 + 0.06 * v;
    } else {
      var w = h / 0.3;
      r = 0.62 + 0.1 * w; g = 0.66 - 0.48 * w; b = 0.72 - 0.64 * w;
    }
    return new THREE.Color(r, g, b);
  }

  function matL(col, extra) {
    var o = { color: col, fog: false };
    if (extra) for (var k in extra) o[k] = extra[k];
    return new THREE.MeshLambertMaterial(o);
  }
  function matB(col, extra) {
    var o = { color: col, fog: false };
    if (extra) for (var k in extra) o[k] = extra[k];
    return new THREE.MeshBasicMaterial(o);
  }

  // Bangun kepala alat 3D (Beliung atau Palu)
  function buildToolHead(type, mat) {
    var g = new THREE.Group();
    if (type === 'hammer') {
      var main = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.46, 0.56), mat);
      g.add(main);
      var faceL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 12), mat);
      faceL.rotation.z = Math.PI / 2; faceL.position.x = -0.84; g.add(faceL);
      var claw1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.18), mat);
      claw1.position.set(0.95, -0.06, 0.14); claw1.rotation.z = -0.35; g.add(claw1);
      var claw2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.18), mat);
      claw2.position.set(0.95, -0.06, -0.14); claw2.rotation.z = -0.35; g.add(claw2);
    } else {
      var mid = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.4), mat);
      g.add(mid);
      var l1 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.24, 0.24), mat);
      l1.position.set(-0.62, -0.06, 0); l1.rotation.z = 0.22; g.add(l1);
      var l2 = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.65, 6), mat);
      l2.position.set(-1.18, -0.24, 0); l2.rotation.z = 1.92; g.add(l2);
      var r1 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.24, 0.24), mat);
      r1.position.set(0.62, -0.06, 0); r1.rotation.z = -0.22; g.add(r1);
      var r2 = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.65, 6), mat);
      r2.position.set(1.18, -0.24, 0); r2.rotation.z = -1.92; g.add(r2);
    }
    return g;
  }

  function buildHeroTool(type) {
    var g = new THREE.Group();
    var hMat = matL(0x7c502b);
    var handle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 2.2, 10), hMat);
    handle.position.y = -0.7;
    g.add(handle);
    var steelMat = new THREE.MeshStandardMaterial({ color: 0xc2ccd8, metalness: 0.78, roughness: 0.28, fog: false });
    var head = buildToolHead(type, steelMat);
    head.position.y = 0.35;
    g.add(head);
    return g;
  }

  function hammerSpotWorld(type) {
    if (type === 'hammer') {
      return [
        new THREE.Vector3(OX - 0.78, OY + 1.48, OZ),
        new THREE.Vector3(OX - 0.22, OY + 1.48, OZ),
        new THREE.Vector3(OX + 0.32, OY + 1.48, OZ),
        new THREE.Vector3(OX + 0.85, OY + 1.44, OZ)
      ];
    }
    return [
      new THREE.Vector3(OX - 1.05, OY + 1.28, OZ),
      new THREE.Vector3(OX - 0.38, OY + 1.46, OZ),
      new THREE.Vector3(OX + 0.38, OY + 1.46, OZ),
      new THREE.Vector3(OX + 1.05, OY + 1.28, OZ)
    ];
  }

  function ensureStudio() {
    if (studio) return;
    studio = new THREE.Group();
    studio.position.set(OX, OY, OZ);

    var room = new THREE.Mesh(
      new THREE.SphereGeometry(12, 16, 12),
      matB(0x160f0b, { side: THREE.BackSide })
    );
    studio.add(room);

    var floor = new THREE.Mesh(
      new THREE.CylinderGeometry(8, 8, 0.3, 24),
      matL(0x2a2421)
    );
    floor.position.y = -0.15;
    studio.add(floor);

    var backGlow = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 20),
      matB(0x6e2408, { transparent: true, opacity: 0.35 })
    );
    backGlow.position.set(0, 2.2, -5.5);
    studio.add(backGlow);

    studio.add(new THREE.AmbientLight(0x4a3b34, 0.9));
    fireLight = new THREE.PointLight(0xff7b1c, 2.8, 16, 1.4);
    fireLight.position.set(0, 1.6, 1.6);
    studio.add(fireLight);

    rimLight = new THREE.DirectionalLight(0xaad4ff, 0.95);
    rimLight.position.set(-4, 6, -4);
    studio.add(rimLight);

    spotLight = new THREE.PointLight(0xffcf88, 1.2, 12, 1.4);
    spotLight.position.set(2.5, 4.2, 2.8);
    studio.add(spotLight);

    // ---------- 1. FURNACE (Tabung Pelebur Seng) ----------
    gFurnace = new THREE.Group();
    var hearth = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.65, 0.45, 14), matL(0x3a3736));
    hearth.position.y = 0.22; gFurnace.add(hearth);
    var coalBed = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.2, 0.14, 14), matB(0xff4a0a));
    coalBed.position.y = 0.46; gFurnace.add(coalBed);

    flames = [];
    for (var fi = 0; fi < 7; fi++) {
      var ang = (fi / 7) * Math.PI * 2;
      var fl = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 0.72, 6),
        matB(fi % 2 ? 0xffaa1c : 0xff5a12, { transparent: true, opacity: 0.9 })
      );
      fl.position.set(Math.cos(ang) * 0.78, 0.8, Math.sin(ang) * 0.78);
      fl.userData = { ang: ang, ph: fi * 0.9 };
      gFurnace.add(fl);
      flames.push(fl);
    }

    var cruOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.56, 1.28, 16, 1, true), matL(0x454c54, { side: THREE.DoubleSide }));
    cruOuter.position.y = 1.18; gFurnace.add(cruOuter);
    var cruRim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.075, 8, 20), matL(0x6c7682));
    cruRim.rotation.x = Math.PI / 2; cruRim.position.y = 1.82; gFurnace.add(cruRim);
    var cruBase = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.12, 16), matL(0x30353b));
    cruBase.position.y = 0.56; gFurnace.add(cruBase);

    moltenCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.54, 1.0, 16), matB(0xff8c1a));
    moltenCyl.position.y = 0.7; moltenCyl.scale.y = 0.08;
    gFurnace.add(moltenCyl);

    sheetMeshes = [];
    for (var si = 0; si < 2; si++) {
      var sh = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.86), matL(0xadb8c6));
      sh.position.set(si === 0 ? -0.14 : 0.14, 3.2 + si * 0.65, 0);
      sh.rotation.set(0.5, 0.3 * (si ? -1 : 1), 0.35);
      gFurnace.add(sh);
      sheetMeshes.push(sh);
    }
    studio.add(gFurnace);

    // ---------- 2. MOLD (Tuang ke Cetakan) ----------
    gMold = new THREE.Group();
    var mTable = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.8, 2.2), matL(0x473324));
    mTable.position.y = 0.4; gMold.add(mTable);
    var mStone = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.44, 1.45), matL(0x34383f));
    mStone.position.y = 1.02; gMold.add(mStone);
    var mRim = new THREE.Mesh(new THREE.BoxGeometry(3.08, 0.08, 1.52), matL(0x565d68));
    mRim.position.y = 1.24; gMold.add(mRim);

    moldFillMat = matB(0xff9b1a);
    moldFillGroup = new THREE.Group();
    gMold.add(moldFillGroup);

    pourCrucible = new THREE.Group();
    pourCrucible.position.set(-1.3, 2.65, 0);
    var pcBody = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.95, 14), matL(0x4c545e));
    pourCrucible.add(pcBody);
    var pcGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.12, 14), matB(0xffb429));
    pcGlow.position.y = 0.44; pourCrucible.add(pcGlow);
    gMold.add(pourCrucible);

    pourStream = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 1.55, 10), matB(0xffc336));
    pourStream.position.set(-0.62, 1.9, 0);
    pourStream.rotation.z = -0.45;
    gMold.add(pourStream);
    studio.add(gMold);

    // ---------- 3. WATER (Bak Pendingin) ----------
    gWater = new THREE.Group();
    var tub = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 1.95), matL(0x4a3525));
    tub.position.y = 0.52; gWater.add(tub);
    var band1 = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.12, 2.03), matL(0x2d3238));
    band1.position.y = 0.35; gWater.add(band1);
    var band2 = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.12, 2.03), matL(0x2d3238));
    band2.position.y = 0.85; gWater.add(band2);

    waterSurf = new THREE.Mesh(
      new THREE.PlaneGeometry(3.16, 1.7),
      matB(0x1f8cc0, { transparent: true, opacity: 0.78 })
    );
    waterSurf.rotation.x = -Math.PI / 2; waterSurf.position.y = 1.04;
    gWater.add(waterSurf);

    quenchArm = new THREE.Group();
    var tong = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 8), matL(0x3a3f46));
    tong.position.y = 1.25; quenchArm.add(tong);
    quenchMat = matL(0xff7a18, { emissive: 0xff5a0a, emissiveIntensity: 0.9 });
    quenchArm.add(new THREE.Group());
    gWater.add(quenchArm);
    studio.add(gWater);

    // ---------- 4. ANVIL (Tempa Interaktif) ----------
    gAnvil = new THREE.Group();
    var stump = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.75, 14), matL(0x523722));
    stump.position.y = 0.37; gAnvil.add(stump);
    var aBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.28, 1.15), matL(0x343940));
    aBase.position.y = 0.88; gAnvil.add(aBase);
    var aTop = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.34, 0.96), matL(0x4b525c));
    aTop.position.y = 1.16; gAnvil.add(aTop);
    var horn = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 10), matL(0x434952));
    horn.rotation.z = -Math.PI / 2; horn.position.set(1.75, 1.14, 0); gAnvil.add(horn);

    anvilMat = matL(0xd4dde8, { emissive: 0x6e2408, emissiveIntensity: 0.5 });

    bigHammer = new THREE.Group();
    var bhPivot = new THREE.Group();
    var bhHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.8, 8), matL(0x6e4422));
    bhHandle.position.set(0, 0.9, 0); bhPivot.add(bhHandle);
    var bhHead = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.42), matL(0x5a626e));
    bhHead.position.set(0, 1.75, 0); bhPivot.add(bhHead);
    bigHammer.add(bhPivot);
    bigHammer.position.set(0, 1.5, 1.6);
    bigHammer.visible = false;
    gAnvil.add(bigHammer);
    studio.add(gAnvil);

    // ---------- 5. HERO SPIN (Alat Selesai) ----------
    gHero = new THREE.Group();
    studio.add(gHero);

    W.scene.add(studio);
    syncToolGeometry(toolType());
  }

  function syncToolGeometry(type) {
    if (!studio) return;
    curType = type;

    while (moldFillGroup.children.length) moldFillGroup.remove(moldFillGroup.children[0]);
    var mf = buildToolHead(type, moldFillMat);
    mf.position.y = 1.2;
    mf.scale.set(0.95, 0.5, 0.95);
    moldFillGroup.add(mf);

    if (quenchTool && quenchArm) quenchArm.remove(quenchTool);
    quenchTool = buildToolHead(type, quenchMat);
    quenchTool.scale.set(0.95, 0.95, 0.95);
    quenchArm.add(quenchTool);

    if (anvilTool && gAnvil) gAnvil.remove(anvilTool);
    anvilTool = buildToolHead(type, anvilMat);
    anvilTool.position.set(0, 1.46, 0);
    anvilTool.rotation.x = Math.PI / 2;
    anvilTool.scale.set(0.95, 0.95, 0.95);
    gAnvil.add(anvilTool);

    while (gHero.children.length) gHero.remove(gHero.children[0]);
    heroTool = buildHeroTool(type);
    heroTool.position.y = 1.85;
    gHero.add(heroTool);
  }

  function spawnParticles(x, y, z, count, col, kind) {
    if (!studio) return;
    var geo = kind === 'steam'
      ? new THREE.SphereGeometry(0.16, 6, 5)
      : new THREE.BoxGeometry(0.07, 0.07, 0.07);
    var mat = matB(col, { transparent: true, opacity: kind === 'steam' ? 0.55 : 0.95 });
    for (var i = 0; i < count; i++) {
      var m = new THREE.Mesh(geo, mat.clone());
      m.position.set(x + (Math.random() - 0.5) * 0.6, y, z + (Math.random() - 0.5) * 0.4);
      studio.add(m);
      particles.push({
        m: m,
        vx: (Math.random() - 0.5) * (kind === 'spark' ? 4.8 : 0.8),
        vy: kind === 'spark' ? (1.8 + Math.random() * 3.8) : (0.9 + Math.random() * 1.4),
        vz: (Math.random() - 0.5) * (kind === 'spark' ? 4.8 : 0.8),
        life: 0,
        max: kind === 'steam' ? (0.9 + Math.random() * 0.5) : (0.35 + Math.random() * 0.35),
        kind: kind
      });
    }
  }

  function updateParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life += dt;
      if (p.life >= p.max) {
        studio.remove(p.m);
        p.m.material.dispose();
        particles.splice(i, 1);
        continue;
      }
      var u = p.life / p.max;
      p.m.position.x += p.vx * dt;
      p.m.position.y += p.vy * dt;
      p.m.position.z += p.vz * dt;
      if (p.kind === 'spark') {
        p.vy -= 9.5 * dt;
        p.m.material.opacity = 1 - u;
        p.m.scale.setScalar(1 - u * 0.6);
      } else {
        p.m.scale.setScalar(0.8 + u * 2.2);
        p.m.material.opacity = 0.55 * (1 - u);
      }
    }
  }

  function showOnlyStage(m) {
    if (!studio) return;
    gFurnace.visible = (m === 'furnace');
    gMold.visible = (m === 'mold');
    gWater.visible = (m === 'water');
    gAnvil.visible = (m === 'hammer');
    gHero.visible = (m === 'done');
  }

  function clearSpots() {
    if (!spotLayer) return;
    spotLayer.innerHTML = '';
    spotEls = [];
  }

  function buildSpots() {
    clearSpots();
    if (!spotLayer) return;
    var pts = hammerSpotWorld(curType);
    pts.forEach(function (wp, idx) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'fg-spot3d';
      b.textContent = String(idx + 1);
      b.addEventListener('click', function () { hitPart(idx, b, wp); });
      spotLayer.appendChild(b);
      spotEls.push({ el: b, wp: wp });
    });
  }

  function projectSpots() {
    if (!active || mode !== 'hammer' || !spotLayer || spotLayer.hidden) return;
    var cam = W.camera, w = window.innerWidth, h = window.innerHeight;
    var v = new THREE.Vector3();
    for (var i = 0; i < spotEls.length; i++) {
      var s = spotEls[i];
      v.copy(s.wp).project(cam);
      s.el.style.left = ((v.x * 0.5 + 0.5) * w).toFixed(1) + 'px';
      s.el.style.top = ((-v.y * 0.5 + 0.5) * h).toFixed(1) + 'px';
    }
  }

  function updateHammerStat() {
    var total = partHits.reduce(function (a, b) { return a + b; }, 0);
    var need = 4 * PARTS_NEED;
    prog = (total / need) * 100;
    if (stat) stat.textContent = 'Tempa ' + toolName() + ': ' + total + ' / ' + need;
    if (anvilMat) {
      var avg = total / need;
      var c = tempColorObj(0.45 * (1 - avg));
      anvilMat.color.copy(c);
      anvilMat.emissive.copy(tempColorObj(0.55 * (1 - avg)));
      anvilMat.emissiveIntensity = 0.65 * (1 - avg);
    }
    renderBar();
  }

  function hitPart(idx, el, wp) {
    if (!active || mode !== 'hammer') return;
    if (partHits[idx] >= PARTS_NEED) return;
    partHits[idx]++;
    shake = 0.22;
    hammerAnim = { t: 0, on: true, tx: wp.x - OX, tz: wp.z - OZ };
    spawnParticles(wp.x - OX, wp.y - OY + 0.1, wp.z - OZ, 16, 0xffd25a, 'spark');
    if (window.Sfx) {
      Sfx.tone(620 + partHits[idx] * 140 + idx * 40, 180, 0.14, 0.22, 'triangle');
      Sfx.tone(180, 90, 0.08, 0.16, 'square');
    }
    if (partHits[idx] >= PARTS_NEED) {
      el.classList.remove('half');
      el.classList.add('done');
      el.textContent = '\u2713';
    } else {
      el.classList.add('half');
    }
    updateHammerStat();
    if (partHits.every(function (v) { return v >= PARTS_NEED; })) {
      step = 4;
      setTimeout(function () {
        if (!active || mode !== 'hammer') return;
        startMode('done');
      }, 360);
    }
  }

  function completeTool() {
    if (toolType() === 'hammer' && window.Net && Net.active && Net.active()) {
      if (window.NPC && NPC.take) NPC.take('iron', 1);
      if (window.MpStory) MpStory.giveHammer();
      Net.sendEvent({ t: 'hammer', name: Net.myName() });
      if (window.Game && Game.note) Game.note('Palu selesai ditempa! Siap dipakai memperbaiki perahu.');
    } else {
      NPC.take('iron', 2);
      NPC.take('log', 2);
      NPC.givePick();
      if (window.Game && Game.note) Game.note('Beliung selesai ditempa! Gunakan untuk membuka tambang.');
    }
  }

  function setBusy(v) {
    active = v;
    if (studio) studio.visible = v;
    if (ui) {
      ui.hidden = !v;
      ui.classList.toggle('fs', v);
    }
    if (spotLayer) spotLayer.hidden = !(v && mode === 'hammer');
    var hud = $('hud');
    if (hud) {
      hud.classList.toggle('forging', v);
      hud.classList.toggle('forge-fs', v);
    }
  }

  function stopLoop() {
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    clearSpots();
    setBusy(false);
  }

  function renderBar() {
    if (cursor) cursor.style.left = pos + '%';
    if (fill) fill.style.width = Math.max(0, Math.min(100, prog)) + '%';
  }

  function startMode(m) {
    injectCSS();
    wrapCardLayout();
    ensureStudio();
    var wantType = toolType();
    if (wantType !== curType) syncToolGeometry(wantType);

    mode = m;
    stageT = 0;
    shake = 0;
    pulse = 0;
    showOnlyStage(m);
    clearSpots();
    if (spotLayer) spotLayer.hidden = (m !== 'hammer');
    if (barEl) barEl.style.display = (m === 'hammer' || m === 'done') ? 'none' : '';
    if (progEl) progEl.style.display = (m === 'done') ? 'none' : '';
    if (btn) btn.style.display = (m === 'hammer' || m === 'done') ? 'none' : '';
    if (btnClose) btnClose.style.display = (m === 'done') ? 'none' : '';

    if (m === 'furnace') {
      prog = 0; pos = 10; dir = 1;
      title.textContent = '1 / 4  •  Tabung Pelebur Seng';
      desc.textContent = 'Tekan POMPA API saat garis di area oranye sampai seng cair penuh!';
      zone.style.left = '38%'; zone.style.width = '28%';
      zone.className = 'forge-zone hot';
      fill.className = 'hot';
      btn.textContent = '\uD83D\uDD25 POMPA API';
      stat.textContent = 'Pelelehan: 0%';
      sheetMeshes.forEach(function (sh, idx) {
        sh.visible = true;
        sh.position.y = 3.6 + idx * 0.7;
      });
    } else if (m === 'mold') {
      prog = 0; pos = 8; dir = 1;
      title.textContent = '2 / 4  •  Tuang Cetakan ' + toolName();
      desc.textContent = 'Tekan TUANG saat garis di area hijau untuk mengisi cetakan ' + toolName().toLowerCase() + '!';
      zone.style.left = '34%'; zone.style.width = '32%';
      zone.className = 'forge-zone good';
      fill.className = 'good';
      btn.textContent = '\uD83E\uDED7 TUANG SENG CAIR';
      stat.textContent = 'Cetakan ' + toolName() + ': 0%';
    } else if (m === 'water') {
      prog = 100; pos = 50; dir = 1;
      title.textContent = '3 / 4  •  Pendinginan ' + toolName();
      desc.textContent = 'Tekan CELUPKAN terus sampai logam berubah perak & dingin!';
      zone.style.left = '0%'; zone.style.width = '100%';
      zone.className = 'forge-zone cool';
      fill.className = 'hot';
      btn.textContent = '\uD83D\uDCA7 CELUPKAN';
      stat.textContent = 'Suhu ' + toolName() + ': 100%';
    } else if (m === 'hammer') {
      partHits = [0, 0, 0, 0];
      prog = 0;
      title.textContent = '4 / 4  •  Tempa ' + toolName();
      desc.textContent = 'Ketuk 4 titik pijar langsung di atas ' + toolName().toLowerCase() + ' (masing-masing 2x)!';
      fill.className = 'good';
      buildSpots();
      updateHammerStat();
    } else if (m === 'done') {
      doneT = 0;
      title.textContent = toolName() + ' Selesai Ditempa!';
      desc.textContent = 'Senjata baru siap digunakan.';
      stat.textContent = '';
      spawnParticles(0, 1.9, 0, 28, 0xffe488, 'spark');
      if (window.Sfx) Sfx.tone(520, 880, 0.35, 0.2, 'triangle');
    }
    renderBar();
    setBusy(true);
    lastT = performance.now();
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function cam(dt) {
    if (!active || !studio) return null;
    stageT += dt;
    shake = Math.max(0, shake - dt * 1.4);
    pulse = Math.max(0, pulse - dt * 3.0);
    var sx = (Math.random() - 0.5) * shake * 0.45;
    var sy = (Math.random() - 0.5) * shake * 0.45;

    if (mode === 'furnace') {
      var ang = Math.sin(stageT * 0.45) * 0.45;
      var dist = 4.25 - pulse * 0.32;
      return [OX + Math.sin(ang) * dist + sx, OY + 2.35 + sy, OZ + Math.cos(ang) * dist, OX, OY + 1.25, OZ];
    }
    if (mode === 'mold') {
      var ang2 = 0.28 + Math.sin(stageT * 0.5) * 0.18;
      return [OX + Math.sin(ang2) * 4.4 + sx, OY + 2.65 + sy, OZ + Math.cos(ang2) * 4.3, OX, OY + 1.35, OZ];
    }
    if (mode === 'water') {
      var ang3 = Math.sin(stageT * 0.4) * 0.32;
      return [OX + Math.sin(ang3) * 4.3 + sx, OY + 2.3 + sy, OZ + Math.cos(ang3) * 4.1, OX, OY + 1.0, OZ];
    }
    if (mode === 'hammer') {
      return [OX + sx, OY + 3.45 + sy, OZ + 2.95, OX, OY + 1.35, OZ - 0.05];
    }
    if (mode === 'done') {
      var da = stageT * 1.35;
      return [OX + Math.sin(da) * 3.6, OY + 2.3, OZ + Math.cos(da) * 3.6, OX, OY + 1.8, OZ];
    }
    return null;
  }

  function updateStudio(dt) {
    if (!active || !studio) return;
    updateParticles(dt);

    if (mode === 'furnace') {
      var p = Math.max(0, Math.min(1, prog / 100));
      fireLight.intensity = 2.4 + p * 3.2 + Math.sin(stageT * 14) * 0.45 + pulse * 1.6;
      flames.forEach(function (fl) {
        var ph = stageT * (7 + p * 6) + fl.userData.ph;
        fl.scale.y = 0.65 + p * 0.95 + Math.sin(ph) * 0.25 + pulse * 0.5;
      });
      moltenCyl.scale.y = 0.12 + p * 1.05;
      moltenCyl.position.y = 0.6 + moltenCyl.scale.y * 0.48;
      moltenCyl.material.color.copy(tempColorObj(0.65 + p * 0.35));
      sheetMeshes.forEach(function (sh, idx) {
        if (sh.position.y > 1.25) {
          sh.position.y = Math.max(1.2, sh.position.y - dt * 2.8);
          sh.rotation.z += dt * 0.8;
        }
        sh.visible = p < (0.45 + idx * 0.25);
      });
      emberTimer += dt;
      if (emberTimer > 0.22) {
        emberTimer = 0;
        spawnParticles(0, 1.5, 0, 2, 0xffaa2b, 'spark');
      }
    } else if (mode === 'mold') {
      var u = Math.max(0, Math.min(1, prog / 100));
      fireLight.intensity = 2.8 + u * 2.0 + Math.sin(stageT * 10) * 0.3;
      pourCrucible.rotation.z = -0.55 - u * 0.68;
      pourStream.visible = u > 0.02 && u < 0.99;
      pourStream.scale.x = 0.6 + (pulse * 0.65);
      moldFillGroup.scale.y = Math.max(0.08, u);
      moldFillGroup.position.y = 1.2 * (1 - Math.max(0.08, u));
      moldFillMat.color.copy(tempColorObj(0.85 + u * 0.15));
      emberTimer += dt;
      if (pourStream.visible && emberTimer > 0.16) {
        emberTimer = 0;
        spawnParticles(-0.1, 1.4, 0, 2, 0xffc63a, 'spark');
      }
    } else if (mode === 'water') {
      var heat = Math.max(0, Math.min(1, prog / 100));
      fireLight.intensity = 0.8 + heat * 2.5;
      var col = tempColorObj(heat);
      quenchMat.color.copy(col);
      quenchMat.emissive.copy(col);
      quenchMat.emissiveIntensity = heat * 0.95;
      quenchArm.position.y = 0.45 + (heat * 0.85) - pulse * 0.38;
      steamTimer += dt;
      if (steamTimer > (0.12 + (1 - heat) * 0.25)) {
        steamTimer = 0;
        if (heat > 0.08) spawnParticles(0, 1.05, 0, 2, 0xe8f4ff, 'steam');
      }
    } else if (mode === 'hammer') {
      fireLight.intensity = 1.5 + pulse * 1.5;
      if (hammerAnim.on) {
        hammerAnim.t += dt * 7.5;
        var ht = hammerAnim.t;
        bigHammer.visible = true;
        bigHammer.position.set(hammerAnim.tx, 1.5, hammerAnim.tz + 1.45);
        if (ht < 1) {
          bigHammer.rotation.x = -0.9 + ht * 1.35;
        } else if (ht < 2) {
          bigHammer.rotation.x = 0.45 - (ht - 1) * 1.35;
        } else {
          hammerAnim.on = false;
          bigHammer.visible = false;
        }
      }
      projectSpots();
    } else if (mode === 'done') {
      doneT += dt;
      fireLight.intensity = 2.6;
      if (heroTool) {
        heroTool.rotation.y = doneT * 2.1;
        heroTool.rotation.z = Math.sin(doneT * 2.0) * 0.16;
        heroTool.position.y = 1.7 + Math.sin(doneT * 2.5) * 0.14;
      }
      if (doneT >= 2.15) {
        stopLoop();
        completeTool();
      }
    }
  }

  function loop(now) {
    if (!active) return;
    var dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
    lastT = now;
    if (mode === 'furnace') {
      pos += dir * 92 * dt;
      if (pos >= 98) { pos = 98; dir = -1; }
      if (pos <= 2) { pos = 2; dir = 1; }
    } else if (mode === 'mold') {
      pos += dir * 105 * dt;
      if (pos >= 98) { pos = 98; dir = -1; }
      if (pos <= 2) { pos = 2; dir = 1; }
    } else if (mode === 'water') {
      prog = Math.min(100, prog + 4 * dt);
      if (stat) stat.textContent = 'Suhu ' + toolName() + ': ' + Math.round(prog) + '%';
    }
    updateStudio(dt);
    renderBar();
    raf = requestAnimationFrame(loop);
  }

  function open(kind) {
    if (!ui) return;
    var isP2Hammer = toolType() === 'hammer';
    if (!isP2Hammer && NPC.hasPick()) { step = 4; return; }
    if (isP2Hammer && window.MpStory && MpStory.hasHammer()) { step = 4; return; }

    if (kind === 'furnace') {
      if (step === 1) { startMode('mold'); return; }
      if (step === 2) { startMode('water'); return; }
      if (step === 3) { startMode('hammer'); return; }
      if (isP2Hammer && NPC.count('iron') < 1) {
        if (window.Game && Game.note) Game.note('Butuh 1 seng untuk menempa Palu!');
        return;
      }
      if (!isP2Hammer && (NPC.count('iron') < 2 || NPC.count('log') < 2)) {
        if (window.Game && Game.note) Game.note('Butuh 2 seng/besi dan 2 gelondong kayu untuk menempa!');
        return;
      }
      startMode('furnace');
    } else if (kind === 'mold') {
      if (step === 0) { if (window.Game && Game.note) Game.note('Lebur seng di Tabung Pelebur dulu!'); return; }
      if (step === 2) { startMode('water'); return; }
      if (step === 3) { startMode('hammer'); return; }
      startMode('mold');
    } else if (kind === 'water') {
      if (step < 2) { if (window.Game && Game.note) Game.note('Tuang seng cair ke Cetakan dulu!'); return; }
      if (step === 3) { startMode('hammer'); return; }
      startMode('water');
    }
  }

  if (btn) {
    btn.addEventListener('click', function () {
      if (!active) return;
      if (mode === 'furnace') {
        var inZone = pos >= 38 && pos <= 66;
        prog = Math.min(100, prog + (inZone ? 34 : 14));
        pulse = 1;
        shake = inZone ? 0.14 : 0.05;
        spawnParticles(0, 1.55, 0, inZone ? 14 : 5, 0xffc13b, 'spark');
        if (window.Sfx) Sfx.tone(inZone ? 260 : 140, inZone ? 420 : 120, 0.12, 0.14, 'sawtooth');
        stat.textContent = 'Pelelehan: ' + Math.round(prog) + '%';
        if (prog >= 100) {
          step = 1;
          setTimeout(function () { if (active && mode === 'furnace') startMode('mold'); }, 320);
        }
      } else if (mode === 'mold') {
        var hit = pos >= 34 && pos <= 66;
        prog = Math.min(100, prog + (hit ? 34 : 14));
        pulse = 1;
        shake = hit ? 0.1 : 0.04;
        spawnParticles(-0.1, 1.35, 0, hit ? 10 : 4, 0xffaa22, 'spark');
        if (window.Sfx) Sfx.tone(hit ? 380 : 170, hit ? 210 : 100, 0.14, 0.15, 'triangle');
        stat.textContent = 'Cetakan ' + toolName() + ': ' + Math.round(prog) + '%';
        if (prog >= 100) {
          step = 2;
          setTimeout(function () { if (active && mode === 'mold') startMode('water'); }, 360);
        }
      } else if (mode === 'water') {
        prog = Math.max(0, prog - 24);
        pulse = 1;
        shake = 0.08;
        spawnParticles(0, 1.05, 0, 8, 0xe8f6ff, 'steam');
        if (window.Sfx) Sfx.tone(920, 320, 0.16, 0.12, 'sine');
        stat.textContent = 'Suhu ' + toolName() + ': ' + Math.round(prog) + '%';
        if (prog <= 0) {
          step = 3;
          setTimeout(function () { if (active && mode === 'water') startMode('hammer'); }, 380);
        }
      }
      renderBar();
    });
  }
  if (btnClose) btnClose.addEventListener('click', stopLoop);

  function target(px, pz, yaw) {
    var isP2Hammer = toolType() === 'hammer';
    if (!isP2Hammer && (NPC.hasPick() || NPC.stage() < 5)) return null;
    if (isP2Hammer && window.MpStory && MpStory.hasHammer()) return null;
    var sp = window.Places && Places.forgeSpot ? Places.forgeSpot() : null;
    if (!sp) return null;
    var fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    var list = [
      { k: 'furnace', x: sp.furnace.x, z: sp.furnace.z, icon: '\uD83D\uDD25', lbl: step === 0 ? 'Lebur' : 'Lanjut' },
      { k: 'mold', x: sp.mold.x, z: sp.mold.z, icon: '\u2692\uFE0F', lbl: step === 3 ? 'Tempa' : 'Tuang' },
      { k: 'water', x: sp.water.x, z: sp.water.z, icon: '\uD83D\uDCA7', lbl: step === 3 ? 'Tempa' : 'Dinginkan' }
    ];
    var best = null, bd = 99;
    for (var i = 0; i < list.length; i++) {
      var o = list[i], dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz);
      if (d < 3.4 && d < bd) {
        var dot = (dx * fx + dz * fz) / (d || 1);
        if (dot > 0.55) { bd = d; best = o; }
      }
    }
    return best;
  }

  window.Forge = {
    target: target,
    open: open,
    cam: cam,
    busy: function () { return active; },
    syncPick: function (hasPick) { step = hasPick ? 4 : 0; stopLoop(); },
    reset: function () { step = 0; partHits = [0, 0, 0, 0]; stopLoop(); }
  };
})();
