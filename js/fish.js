// Ikan: bergerombol, berenang di laut dalam, menjauh saat pemain mendekat
(function () {
  var W = window.World;
  var QN = { rendah: [5, 8], sedang: [9, 10], tinggi: [12, 15], ultra: [14, 16] }; // [gerombolan, ikan per gerombolan]
  var COL = [0xffa43a, 0x4aa8ff, 0xffe14a, 0x9be85a, 0xe85a7a];
  var gu = { value: 0 }, mesh = null, S = [], F = [], vis = false, ax = 0, az = 0;
  var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0),
      v3 = new THREE.Vector3(), s3 = new THREE.Vector3();

  var mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  mat.onBeforeCompile = function (s) {
    s.uniforms.uTime = gu;
    s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>',
      'vec3 transformed = vec3(position);' +
      'float sw = max(0.0, -position.z) * 0.45;' +
      'transformed.x += sin(uTime * 9.0 + instanceMatrix[3].x * 2.0 + instanceMatrix[3].z) * sw;');
  };

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function geo() {
    var v = { n: [0, 0, 0.5], t: [0, 0.15, 0.1], b: [0, -0.12, 0.1], l: [-0.1, 0, 0.1], r: [0.1, 0, 0.1],
              k: [0, 0, -0.35], a: [0, 0.2, -0.6], c: [0, -0.2, -0.6] };
    var tris = ['ntr', 'nrb', 'nbl', 'nlt', 'tlk', 'lbk', 'brk', 'rtk', 'kac'], P = [];
    tris.forEach(function (t) { t.split('').forEach(function (k) { P.push.apply(P, v[k]); }); });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.computeVertexNormals();
    return g;
  }

  // Titik laut dalam di sekitar pemain
  function center(px, pz) {
    for (var i = 0; i < 40; i++) {
      var a = rnd(0, 6.28), r = rnd(30, 140), x = px + Math.cos(a) * r, z = pz + Math.sin(a) * r;
      if (W.height(x, z) < -2) return [x, z];
    }
    return null;
  }

  function build() {
    if (mesh) { W.scene.remove(mesh); mesh.geometry.dispose(); }
    var cfg = QN[Settings.data.quality], c = new THREE.Color();
    mesh = new THREE.InstancedMesh(geo(), mat, cfg[0] * cfg[1]);
    mesh.frustumCulled = false; mesh.visible = vis;
    S = []; F = [];
    for (var i = 0; i < cfg[0]; i++) {
      var p = center(ax, az) || [ax + 200, az + 200];
      S.push({ i0: F.length, n: cfg[1], x: p[0], z: p[1], th: rnd(0, 6.28), tr: 0, tt: 0, sp: rnd(1.2, 2.2), fr: Math.random(), dir: Math.random() < 0.5 ? -1 : 1 });
      var col = COL[i % COL.length];
      for (var j = 0; j < cfg[1]; j++) {
        var f = { s: i, ox: rnd(-2.5, 2.5), oz: rnd(-2.5, 2.5), sc: rnd(0.7, 1.2), th: rnd(0, 6.28) };
        f.x = p[0] + f.ox; f.z = p[1] + f.oz; f.y = -2;
        F.push(f);
        c.set(col).offsetHSL(rnd(-0.03, 0.03), 0, rnd(-0.08, 0.08));
        mesh.setColorAt(F.length - 1, c);
      }
    }
    W.scene.add(mesh);
  }

  function update(px, py, pz, t, dt) {
    if (!mesh || !vis) return;
    gu.value = t;
    var i, s, f;
    for (i = 0; i < S.length; i++) {
      s = S[i];
      if (Math.hypot(s.x - px, s.z - pz) > 170) {
        var c2 = center(px, pz);
        if (c2) {
          s.x = c2[0]; s.z = c2[1];
          for (var q2 = s.i0; q2 < s.i0 + s.n; q2++) { F[q2].x = s.x + F[q2].ox; F[q2].z = s.z + F[q2].oz; }
        }
      }
      s.tt -= dt;
      if (s.tt <= 0) { s.tr = rnd(-0.5, 0.5); s.tt = rnd(2, 5); }
      s.th += s.tr * dt;
      var nx = s.x + Math.sin(s.th) * s.sp * dt, nz = s.z + Math.cos(s.th) * s.sp * dt;
      if (W.height(nx, nz) < -1.5) { s.x = nx; s.z = nz; }
      else s.th += s.dir * 2.5 * dt;
    }
    for (i = 0; i < F.length; i++) {
      f = F[i]; s = S[f.s];
      var g = W.height(f.x, f.z), wy = W.waveY(f.x, f.z, t);
      var ty = Math.max(g + 0.5, Math.min(wy - 0.7, g + 0.6 + s.fr * (wy - g - 1.3)));
      var dx = s.x + f.ox - f.x, dy = ty - f.y, dz = s.z + f.oz - f.z;
      var ax = f.x - px, ay = f.y - py, az = f.z - pz, ad = Math.sqrt(ax * ax + ay * ay + az * az), flee = ad < 5 && ad > 0.01;
      if (flee) { var k = (5 - ad) * 2 / ad; dx += ax * k; dy += ay * k * 0.3; dz += az * k; }
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.0001;
      var sp = Math.min(3.5, s.sp * 1.1 + d * 0.8) * (flee ? 1.8 : 1);
      var fx = f.x + dx / d * sp * dt, fz = f.z + dz / d * sp * dt;
      if (W.height(fx, fz) < wy - 1.0) { f.x = fx; f.z = fz; }
      f.y += dy / d * sp * dt;
      f.y = Math.max(g + 0.4, Math.min(wy - 0.5, f.y));
      var df = Math.atan2(dx, dz) - f.th;
      f.th += Math.atan2(Math.sin(df), Math.cos(df)) * Math.min(1, dt * 5);
      q.setFromAxisAngle(up, f.th); v3.set(f.x, f.y, f.z); s3.set(f.sc, f.sc, f.sc);
      m4.compose(v3, q, s3); mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  Settings.onChange(function (k) { if (k === 'quality' && mesh) build(); });
  window.Fish = {
    show: function (v, x, z) { vis = v; if (v) { ax = x || 0; az = z || 0; if (!mesh) build(); } if (mesh) mesh.visible = v; },
    update: update
  };
})();
