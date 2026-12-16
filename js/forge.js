// Mini-game menempa beliung di belakang rumah Kakek: Melelehkan -> Mencetak -> Mendinginkan
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var step = 0; // 0: lelehkan, 1: cetak, 2: dinginkan, 3: selesai
  var active = false, mode = '', prog = 0, pos = 50, dir = 1, hits = 0, raf = null, lastT = 0;

  var ui = $('forgeUI'), title = $('forgeTitle'), desc = $('forgeDesc'),
      zone = $('forgeZone'), cursor = $('forgeCursor'), fill = $('forgeFill'),
      btn = $('forgeBtn'), btnClose = $('forgeClose'), stat = $('forgeStat');

  function setBusy(v) {
    active = v;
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
    if (mode === 'furnace') {
      pos += dir * 92 * dt;
      if (pos >= 98) { pos = 98; dir = -1; }
      if (pos <= 2) { pos = 2; dir = 1; }
    } else if (mode === 'mold') {
      pos += dir * 115 * dt;
      if (pos >= 98) { pos = 98; dir = -1; }
      if (pos <= 2) { pos = 2; dir = 1; }
    } else if (mode === 'water') {
      // Suhu naik pelan kalau tidak ditekan
      prog = Math.min(100, prog + 6 * dt);
      stat.textContent = 'Suhu besi: ' + Math.round(prog) + '%';
    }
    render();
    raf = requestAnimationFrame(loop);
  }

  function open(kind) {
    if (!ui) return;
    if (NPC.hasPick()) { step = 3; return; }
    if (kind === 'furnace') {
      if (step > 0) { if (window.Game && Game.note) Game.note('Besi sudah dilelehkan. Lanjut ke Meja Cetakan!'); return; }
      if (NPC.count('iron') < 2 || NPC.count('log') < 2) {
        if (window.Game && Game.note) Game.note('Butuh 2 besi dan 2 gelondong kayu untuk menempa!');
        return;
      }
      mode = 'furnace'; prog = 0; pos = 10; dir = 1;
      title.textContent = '1. Lelehkan Besi';
      desc.textContent = 'Tekan POMPA API saat garis berada di area oranye!';
      zone.style.left = '38%'; zone.style.width = '28%';
      zone.className = 'forge-zone hot';
      fill.className = 'hot';
      btn.textContent = '🔥 POMPA API';
      stat.textContent = 'Pelelehan: 0%';
    } else if (kind === 'mold') {
      if (step === 0) { if (window.Game && Game.note) Game.note('Lelehkan besi di Tungku terlebih dahulu!'); return; }
      if (step > 1) { if (window.Game && Game.note) Game.note('Sudah dicetak! Dinginkan di Bak Air.'); return; }
      mode = 'mold'; prog = 0; hits = 0; pos = 8; dir = 1;
      title.textContent = '2. Tuang & Cetak Beliung';
      desc.textContent = 'Tekan TEMPA tepat di area hijau (3 kali)!';
      zone.style.left = '36%'; zone.style.width = '28%';
      zone.className = 'forge-zone good';
      fill.className = 'good';
      btn.textContent = '⚒️ TUANG & TEMPA';
      stat.textContent = 'Cetakan: 0 / 3';
    } else if (kind === 'water') {
      if (step < 2) { if (window.Game && Game.note) Game.note('Cetak beliung di Meja Cetakan dulu!'); return; }
      mode = 'water'; prog = 100; pos = 50; dir = 1;
      title.textContent = '3. Dinginkan Beliung';
      desc.textContent = 'Tekan CELUPKAN berkali-kali sampai suhu 0%!';
      zone.style.left = '0%'; zone.style.width = '100%';
      zone.className = 'forge-zone cool';
      fill.className = 'hot';
      btn.textContent = '💧 CELUPKAN';
      stat.textContent = 'Suhu besi: 100%';
    }
    setBusy(true);
    lastT = performance.now();
    render();
    raf = requestAnimationFrame(loop);
  }

  if (btn) {
    btn.addEventListener('click', function () {
      if (!active) return;
      if (mode === 'furnace') {
        var inZone = pos >= 38 && pos <= 66;
        prog = Math.min(100, prog + (inZone ? 34 : 10));
        if (window.Sfx) Sfx.tone(inZone ? 260 : 140, inZone ? 420 : 120, 0.12, 0.12, 'sawtooth');
        stat.textContent = 'Pelelehan: ' + Math.round(prog) + '%';
        if (prog >= 100) {
          step = 1;
          stopLoop();
          if (window.Game && Game.note) Game.note('Besi meleleh! Bawa ke Meja Cetakan di tengah.');
        }
      } else if (mode === 'mold') {
        var hit = pos >= 36 && pos <= 64;
        if (hit) {
          hits++;
          prog = (hits / 3) * 100;
          if (window.Sfx) Sfx.tone(720, 220, 0.14, 0.18, 'triangle');
        } else {
          if (window.Sfx) Sfx.tone(180, 90, 0.1, 0.1, 'sine');
        }
        stat.textContent = 'Cetakan: ' + hits + ' / 3';
        if (hits >= 3) {
          step = 2;
          stopLoop();
          if (window.Game && Game.note) Game.note('Kepala beliung tercetak! Dinginkan di Bak Air.');
        }
      } else if (mode === 'water') {
        prog = Math.max(0, prog - 22);
        if (window.Sfx) Sfx.tone(900, 320, 0.15, 0.1, 'sine');
        stat.textContent = 'Suhu besi: ' + Math.round(prog) + '%';
        if (prog <= 0) {
          step = 3;
          stopLoop();
          NPC.take('iron', 2);
          NPC.take('log', 2);
          NPC.givePick();
          if (window.Game && Game.note) Game.note('Beliung selesai ditempa! Gunakan untuk membuka tambang.');
        }
      }
      render();
    });
  }
  if (btnClose) btnClose.addEventListener('click', stopLoop);

  function target(px, pz, yaw) {
    if (NPC.hasPick() || NPC.stage() < 5) return null;
    var sp = window.Places && Places.forgeSpot ? Places.forgeSpot() : null;
    if (!sp) return null;
    var fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    var list = [
      { k: 'furnace', x: sp.furnace.x, z: sp.furnace.z, icon: '\uD83D\uDD25', lbl: 'Lelehkan' },
      { k: 'mold', x: sp.mold.x, z: sp.mold.z, icon: '\u2692\uFE0F', lbl: 'Cetak' },
      { k: 'water', x: sp.water.x, z: sp.water.z, icon: '\uD83D\uDCA7', lbl: 'Dinginkan' }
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
    syncPick: function (hasPick) { step = hasPick ? 3 : 0; stopLoop(); },
    reset: function () { step = 0; stopLoop(); }
  };
})();
