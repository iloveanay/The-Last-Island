// Mini-game menempa alat 4 tahap di belakang rumah Kakek:
// 1. Masukkan seng ke tabung besi pelebur (crucible) -> pompa api sampai cair
// 2. Tuang seng cair ke cetakan (bentuk berbeda tiap peran: Beliung untuk MC/default, Palu untuk p2)
// 3. Dinginkan di bak air (warna oranye -> merah -> abu-abu perak + uap)
// 4. Tempa bagian-bagian alat secara interaktif (ketuk 4 titik pada beliung / palu)
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var step = 0; // 0: lebur, 1: tuang, 2: dinginkan, 3: tempa, 4: selesai
  var active = false, mode = '', prog = 0, pos = 50, dir = 1, raf = null, lastT = 0;
  var stageAnimT = 0;
  var partHits = [0, 0, 0, 0];
  var PARTS_NEED = 2;

  var ui = $('forgeUI'), title = $('forgeTitle'), desc = $('forgeDesc'),
      zone = $('forgeZone'), cursor = $('forgeCursor'), fill = $('forgeFill'),
      btn = $('forgeBtn'), btnClose = $('forgeClose'), stat = $('forgeStat');
  var barEl = document.querySelector('#forgeUI .forge-bar');
  var stageEl = null, styleAdded = false;

  function toolType() {
    if (window.Net && Net.active && Net.active() && Net.role() === 'p2') return 'hammer';
    return 'pick';
  }
  function toolName() {
    return toolType() === 'hammer' ? 'Palu' : 'Beliung';
  }

  function ensureUI() {
    if (!ui) return;
    if (!styleAdded) {
      styleAdded = true;
      var st = document.createElement('style');
      st.textContent = [
        '#forgeStage{position:relative;width:100%;height:150px;margin:0 0 12px;border-radius:8px;overflow:hidden;',
        'background:radial-gradient(circle at 50% 85%,#3a2416 0%,#181a1f 68%,#101216 100%);border:2px solid #3c4149;}',
        '#forgeStage svg{width:100%;height:100%;display:block;}',
        '.fg-steam{position:absolute;bottom:48px;width:18px;height:18px;border-radius:50%;background:rgba(235,245,255,.55);',
        'filter:blur(2px);pointer-events:none;animation:fgRise 1.2s ease-out infinite;}',
        '@keyframes fgRise{0%{transform:translateY(0) scale(.6);opacity:.75}100%{transform:translateY(-78px) scale(2.1);opacity:0}}',
        '.fg-spark{position:absolute;width:6px;height:6px;border-radius:50%;background:#ffe07d;box-shadow:0 0 8px #ff9b26;',
        'pointer-events:none;animation:fgPop .42s ease-out forwards;}',
        '@keyframes fgPop{0%{transform:translate(0,0) scale(1);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}}',
        '.fg-spot{position:absolute;width:42px;height:42px;margin:-21px 0 0 -21px;border-radius:50%;',
        'border:3px solid #ffd27d;background:radial-gradient(circle,#fff2b2 0%,#ff6a1a 60%,rgba(255,106,26,.25) 100%);',
        'box-shadow:0 0 14px rgba(255,120,30,.85);color:#231409;font-weight:800;font-size:12px;',
        'display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;touch-action:manipulation;',
        'transition:transform .1s,background .2s,border-color .2s;}',
        '.fg-spot:active{transform:scale(.86);}',
        '.fg-spot.half{border-color:#ffa94d;background:radial-gradient(circle,#ffe4b5 0%,#c9511b 65%,rgba(120,50,20,.35) 100%);}',
        '.fg-spot.done{border-color:#8bc34a;background:radial-gradient(circle,#eef7e2 0%,#6ea847 70%,rgba(70,120,40,.4) 100%);box-shadow:0 0 10px rgba(139,195,74,.6);}',
        '.fg-drop{animation:fgDrop 1.1s ease-in forwards;}',
        '@keyframes fgDrop{0%{transform:translateY(-38px) rotate(-18deg);opacity:0}25%{opacity:1}100%{transform:translateY(0) rotate(0deg);opacity:1}}'
      ].join('');
      document.head.appendChild(st);
    }
    if (!stageEl) {
      stageEl = document.createElement('div');
      stageEl.id = 'forgeStage';
      if (desc && desc.parentNode) desc.parentNode.insertBefore(stageEl, desc.nextSibling);
    }
  }

  function tempColor(heat01) {
    // heat01: 1 = oranye terang pijar, 0.5 = merah gelap, 0 = perak metalik dingin
    var h = Math.max(0, Math.min(1, heat01));
    var r, g, b;
    if (h >= 0.5) {
      var u = (h - 0.5) * 2;
      r = Math.round(178 + (255 - 178) * u);
      g = Math.round(52 + (178 - 52) * u);
      b = Math.round(30 + (48 - 30) * u);
    } else {
      var v = h * 2;
      r = Math.round(138 + (178 - 138) * v);
      g = Math.round(148 + (52 - 148) * v);
      b = Math.round(162 + (30 - 162) * v);
    }
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function toolPath(type) {
    if (type === 'hammer') {
      // Siluet kepala palu berat (muka rata + ujung runcing/pencabut paku)
      return 'M85,54 L235,54 L245,76 L235,98 L178,98 L172,110 L148,110 L142,98 L95,98 L72,82 Z';
    }
    // Siluet kepala beliung melengkung dua ujung
    return 'M42,96 Q110,44 160,52 Q210,44 278,96 Q242,76 176,76 L176,92 L144,92 L144,76 Q78,76 42,96 Z';
  }

  function hammerSpots(type) {
    if (type === 'hammer') {
      return [
        { x: 31, y: 51, lbl: '1' },
        { x: 46, y: 51, lbl: '2' },
        { x: 60, y: 51, lbl: '3' },
        { x: 73, y: 51, lbl: '4' }
      ];
    }
    return [
      { x: 22, y: 54, lbl: '1' },
      { x: 41, y: 46, lbl: '2' },
      { x: 59, y: 46, lbl: '3' },
      { x: 78, y: 54, lbl: '4' }
    ];
  }

  function spawnSparks(px, py) {
    if (!stageEl) return;
    for (var i = 0; i < 6; i++) {
      var sp = document.createElement('div');
      sp.className = 'fg-spark';
      var ang = Math.random() * Math.PI * 2;
      var dist = 18 + Math.random() * 28;
      sp.style.left = px + '%';
      sp.style.top = py + '%';
      sp.style.setProperty('--dx', Math.round(Math.cos(ang) * dist) + 'px');
      sp.style.setProperty('--dy', Math.round(Math.sin(ang) * dist - 10) + 'px');
      stageEl.appendChild(sp);
      setTimeout(function (el) { if (el.parentNode) el.parentNode.removeChild(el); }, 440, sp);
    }
  }

  function renderStage() {
    if (!stageEl) return;
    var type = toolType();
    var html = '';
    if (mode === 'furnace') {
      var p = Math.max(0, Math.min(1, prog / 100));
      var liqH = Math.round(12 + p * 44);
      var liqY = 104 - liqH;
      var glow = (0.35 + p * 0.65).toFixed(2);
      var sheetVis = p < 0.45 ? '' : 'opacity="0.25"';
      html = '<svg viewBox="0 0 320 150">' +
        // Bara api di bawah tabung
        '<ellipse cx="160" cy="126" rx="74" ry="14" fill="#ff5a14" opacity="' + glow + '"/>' +
        '<path d="M116,124 Q132,96 146,124 Q160,86 174,124 Q190,94 204,124 Z" fill="#ffb126" opacity="' + glow + '"/>' +
        // Tabung besi pelebur (crucible)
        '<path d="M118,46 L202,46 L192,108 Q160,118 128,108 Z" fill="#3a4048" stroke="#68727f" stroke-width="3"/>' +
        '<rect x="128" y="' + liqY + '" width="64" height="' + liqH + '" rx="4" fill="' + tempColor(0.55 + p * 0.45) + '"/>' +
        // Lembaran seng masuk ke tabung pelebur
        '<g class="fg-drop" ' + sheetVis + '><polygon points="138,24 176,18 184,48 146,54" fill="#9ea8b6" stroke="#dce4ef" stroke-width="2"/></g>' +
        // Bibir tabung
        '<ellipse cx="160" cy="46" rx="42" ry="8" fill="#23282e" stroke="#7c8796" stroke-width="2.5"/>' +
        '</svg>';
      stageEl.innerHTML = html;
    } else if (mode === 'mold') {
      var u = Math.max(0, Math.min(1, prog / 100));
      var tilt = -12 - u * 44;
      var streamOn = u > 0.02 && u < 0.99;
      var fillCol = tempColor(0.85 + u * 0.15);
      html = '<svg viewBox="0 0 320 150">' +
        // Cetakan batu di bawah
        '<rect x="28" y="64" width="264" height="68" rx="10" fill="#2a2d33" stroke="#575d68" stroke-width="3"/>' +
        '<path d="' + toolPath(type) + '" fill="#15171b" stroke="#464b54" stroke-width="2.5"/>' +
        '<clipPath id="fgMoldClip"><path d="' + toolPath(type) + '"/></clipPath>' +
        '<rect x="28" y="' + (120 - u * 72) + '" width="264" height="' + (u * 78) + '" fill="' + fillCol + '" clip-path="url(#fgMoldClip)"/>' +
        // Tabung besi miring menuangkan seng cair
        '<g transform="translate(115,26) rotate(' + tilt.toFixed(1) + ')">' +
        '<rect x="-22" y="-14" width="44" height="30" rx="5" fill="#464d57" stroke="#8590a0" stroke-width="2.5"/>' +
        '<rect x="-18" y="-10" width="36" height="10" rx="2" fill="#ff9f1c"/>' +
        '</g>' +
        (streamOn ? '<path d="M126,34 Q146,56 156,78" stroke="#ffb732" stroke-width="9" stroke-linecap="round" fill="none"/>' : '') +
        '</svg>';
      stageEl.innerHTML = html;
    } else if (mode === 'water') {
      var heat = Math.max(0, Math.min(1, prog / 100));
      var col = tempColor(heat);
      var steamCount = Math.max(0, Math.round(heat * 5));
      var steamHtml = '';
      for (var s = 0; s < steamCount; s++) {
        steamHtml += '<div class="fg-steam" style="left:' + (26 + s * 12) + '%;animation-delay:' + (s * 0.22).toFixed(2) + 's"></div>';
      }
      html = '<svg viewBox="0 0 320 150">' +
        // Bak air pendingin
        '<rect x="36" y="72" width="248" height="62" rx="8" fill="#1e242c" stroke="#535c68" stroke-width="3"/>' +
        '<rect x="42" y="84" width="236" height="44" rx="4" fill="#1b6b8f" opacity="0.82"/>' +
        // Kepala beliung / palu dicelupkan
        '<g transform="translate(0,18)"><path d="' + toolPath(type) + '" fill="' + col + '" stroke="#22262c" stroke-width="2.5"/></g>' +
        '<path d="M44,86 Q95,80 140,86 T235,86 T276,86" stroke="#7dd8ff" stroke-width="3" fill="none" opacity="0.85"/>' +
        '</svg>' + steamHtml;
      stageEl.innerHTML = html;
    } else if (mode === 'hammer') {
      // Hanya render ulang SVG kalau belum ada spot tombol
      var doneAll = partHits.reduce(function (a, b) { return a + b; }, 0);
      var avg = doneAll / (4 * PARTS_NEED);
      var metal = tempColor(0.38 * (1 - avg));
      if (!stageEl.querySelector('.fg-spot')) {
        html = '<svg viewBox="0 0 320 150">' +
          '<rect x="24" y="102" width="272" height="32" rx="6" fill="#2d3138" stroke="#545b66" stroke-width="2.5"/>' +
          '<path id="fgHammerMetal" d="' + toolPath(type) + '" fill="' + metal + '" stroke="#d5dde6" stroke-width="2"/>' +
          '</svg>';
        stageEl.innerHTML = html;
        var spots = hammerSpots(type);
        spots.forEach(function (sp, idx) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'fg-spot';
          b.style.left = sp.x + '%';
          b.style.top = sp.y + '%';
          b.textContent = sp.lbl;
          b.addEventListener('click', function () { hitPart(idx, b, sp.x, sp.y); });
          stageEl.appendChild(b);
        });
      } else {
        var mEl = document.getElementById('fgHammerMetal');
        if (mEl) mEl.setAttribute('fill', metal);
      }
    }
  }

  function updateHammerStat() {
    var total = partHits.reduce(function (a, b) { return a + b; }, 0);
    var need = 4 * PARTS_NEED;
    prog = (total / need) * 100;
    stat.textContent = 'Tempa ' + toolName() + ': ' + total + ' / ' + need;
    render();
    renderStage();
  }

  function hitPart(idx, el, sx, sy) {
    if (!active || mode !== 'hammer') return;
    if (partHits[idx] >= PARTS_NEED) return;
    partHits[idx]++;
    spawnSparks(sx, sy);
    if (window.Sfx) Sfx.tone(560 + partHits[idx] * 140 + idx * 45, 190, 0.12, 0.18, 'triangle');
    if (partHits[idx] >= PARTS_NEED) {
      el.classList.remove('half');
      el.classList.add('done');
      el.textContent = '\u2713';
    } else {
      el.classList.add('half');
    }
    updateHammerStat();
    var allDone = partHits.every(function (v) { return v >= PARTS_NEED; });
    if (allDone) {
      step = 4;
      setTimeout(function () {
        if (!active || mode !== 'hammer') return;
        stopLoop();
        completeTool();
      }, 280);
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
    if (stageEl) stageEl.style.display = v ? '' : 'none';
    if (ui) ui.hidden = !v;
    var hud = $('hud');
    if (hud) hud.classList.toggle('forging', v);
  }

  function stopLoop() {
    if (raf) { cancelAnimationFrame(raf); raf = null; }
    setBusy(false);
  }

  function render() {
    if (cursor) cursor.style.left = pos + '%';
    if (fill) fill.style.width = Math.max(0, Math.min(100, prog)) + '%';
  }

  function loop(now) {
    if (!active) return;
    var dt = Math.min(0.05, (now - lastT) / 1000 || 0.016);
    lastT = now;
    stageAnimT += dt;
    if (mode === 'furnace') {
      pos += dir * 92 * dt;
      if (pos >= 98) { pos = 98; dir = -1; }
      if (pos <= 2) { pos = 2; dir = 1; }
    } else if (mode === 'mold') {
      pos += dir * 105 * dt;
      if (pos >= 98) { pos = 98; dir = -1; }
      if (pos <= 2) { pos = 2; dir = 1; }
    } else if (mode === 'water') {
      prog = Math.min(100, prog + 5 * dt);
      stat.textContent = 'Suhu ' + toolName() + ': ' + Math.round(prog) + '%';
      renderStage();
    }
    render();
    raf = requestAnimationFrame(loop);
  }

  function startMode(m) {
    ensureUI();
    mode = m;
    stageAnimT = 0;
    if (barEl) barEl.style.display = (m === 'hammer') ? 'none' : '';
    if (btn) btn.style.display = (m === 'hammer') ? 'none' : '';

    if (m === 'furnace') {
      prog = 0; pos = 10; dir = 1;
      title.textContent = '1. Tabung Pelebur Seng';
      desc.textContent = 'Seng masuk ke tabung besi! Pompa api saat garis di area oranye.';
      zone.style.left = '38%'; zone.style.width = '28%';
      zone.className = 'forge-zone hot';
      fill.className = 'hot';
      btn.textContent = '\uD83D\uDD25 POMPA API';
      stat.textContent = 'Pelelehan: 0%';
    } else if (m === 'mold') {
      prog = 0; pos = 8; dir = 1;
      title.textContent = '2. Tuang ke Cetakan ' + toolName();
      desc.textContent = 'Tekan TUANG saat garis di area hijau untuk mengisi cetakan ' + toolName().toLowerCase() + '!';
      zone.style.left = '34%'; zone.style.width = '32%';
      zone.className = 'forge-zone good';
      fill.className = 'good';
      btn.textContent = '\uD83E\uDED7 TUANG SENG CAIR';
      stat.textContent = 'Cetakan ' + toolName() + ': 0%';
    } else if (m === 'water') {
      prog = 100; pos = 50; dir = 1;
      title.textContent = '3. Dinginkan ' + toolName();
      desc.textContent = 'Tekan CELUPKAN sampai besi berubah dingin & perak!';
      zone.style.left = '0%'; zone.style.width = '100%';
      zone.className = 'forge-zone cool';
      fill.className = 'hot';
      btn.textContent = '\uD83D\uDCA7 CELUPKAN';
      stat.textContent = 'Suhu ' + toolName() + ': 100%';
    } else if (m === 'hammer') {
      partHits = [0, 0, 0, 0];
      prog = 0;
      title.textContent = '4. Tempa Bagian ' + toolName();
      desc.textContent = 'Ketuk ke-4 titik menyala di atas ' + toolName().toLowerCase() + ' (masing-masing 2x)!';
      fill.className = 'good';
      if (stageEl) stageEl.innerHTML = '';
      updateHammerStat();
    }
    renderStage();
    render();
    setBusy(true);
    lastT = performance.now();
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function open(kind) {
    if (!ui) return;
    var isP2Hammer = toolType() === 'hammer';
    if (!isP2Hammer && NPC.hasPick()) { step = 4; return; }
    if (isP2Hammer && window.MpStory && MpStory.hasHammer()) { step = 4; return; }

    if (kind === 'furnace') {
      if (step > 0) { if (window.Game && Game.note) Game.note('Seng sudah dilebur. Lanjut ke Meja Cetakan!'); return; }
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
      if (step === 2) { if (window.Game && Game.note) Game.note('Sudah dituang! Dinginkan di Bak Air.'); return; }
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
        prog = Math.min(100, prog + (inZone ? 34 : 12));
        if (window.Sfx) Sfx.tone(inZone ? 260 : 140, inZone ? 420 : 120, 0.12, 0.12, 'sawtooth');
        stat.textContent = 'Pelelehan: ' + Math.round(prog) + '%';
        renderStage();
        if (prog >= 100) {
          step = 1;
          stopLoop();
          if (window.Game && Game.note) Game.note('Seng cair siap! Lanjut ke Meja Cetakan.');
        }
      } else if (mode === 'mold') {
        var hit = pos >= 34 && pos <= 66;
        prog = Math.min(100, prog + (hit ? 34 : 12));
        if (window.Sfx) Sfx.tone(hit ? 380 : 170, hit ? 210 : 100, 0.14, 0.15, 'triangle');
        stat.textContent = 'Cetakan ' + toolName() + ': ' + Math.round(prog) + '%';
        renderStage();
        if (prog >= 100) {
          step = 2;
          stopLoop();
          if (window.Game && Game.note) Game.note('Cetakan ' + toolName() + ' penuh! Dinginkan di Bak Air.');
        }
      } else if (mode === 'water') {
        prog = Math.max(0, prog - 24);
        if (window.Sfx) Sfx.tone(920, 320, 0.15, 0.1, 'sine');
        stat.textContent = 'Suhu ' + toolName() + ': ' + Math.round(prog) + '%';
        renderStage();
        if (prog <= 0) {
          step = 3;
          // Langsung masuk tahap 4: Tempa bagian-bagian alat!
          startMode('hammer');
        }
      }
      render();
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
      { k: 'furnace', x: sp.furnace.x, z: sp.furnace.z, icon: '\uD83D\uDD25', lbl: 'Lebur' },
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
    busy: function () { return active; },
    syncPick: function (hasPick) { step = hasPick ? 4 : 0; stopLoop(); },
    reset: function () { step = 0; partHits = [0, 0, 0, 0]; stopLoop(); }
  };
})();
