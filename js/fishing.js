// Mini-game pancingan ala Fish It khusus Kakek (Player 3) saat mabar
// Menggunakan ulang overlay #forgeUI supaya ringan & tidak mengubah struktur HTML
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
  var cur = 0.5, dir = 1, luck = 0.5, waitT = 0, prog = 0, decay = 15, hookCd = 0;
  var ctx = null;

  function canFish(p) {
    if (!window.Net || !Net.active() || Net.role() !== 'p3') return false;
    if (!window.World || !window.Chunks) return false;
    var dk = Chunks.at.dock;
    if (dk && Math.hypot(p.x - dk.x, p.z - dk.z) < 28) return true;
    // Cek air dangkal/pantai di depan pemain
    var fx = p.x - Math.sin(p.yaw) * 4.5, fz = p.z - Math.cos(p.yaw) * 4.5;
    return World.height(fx, fz) < 1.35 || World.height(p.x, p.z) < 1.65;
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
      stat.textContent = 'Siap melempar kail...';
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
    // Lebih condong ke ikan bagus saat hoki tinggi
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
        decay = 14 + luck * 10;
        if (window.Sfx && Sfx.tone) Sfx.tone(760, 420, 0.14, 0.18, 'square');
      }
    } else if (phase === 'reel') {
      hookCd = Math.max(0, hookCd - dt);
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
      if (window.Sfx && Sfx.tone) Sfx.tone(300, 180, 0.12, 0.12, 'sine');
      renderUI();
    } else if (phase === 'reel') {
      prog = Math.min(100, prog + 13.5);
      if (window.Sfx && Sfx.tone) Sfx.tone(420 + prog * 3, 520 + prog * 3, 0.06, 0.08, 'triangle');
      renderUI();
    }
  }

  function open() {
    if (active) return;
    active = true;
    phase = 'cast';
    cur = 0.1; dir = 1; luck = 0.5; prog = 0;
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
    var ui = $('forgeUI'), hud = $('hud');
    if (ui) ui.hidden = true;
    if (hud) hud.classList.remove('forging');
  }

  window.Fishing = {
    init: function (c) { ctx = c; },
    canFish: canFish,
    open: open,
    close: close,
    busy: function () { return active; }
  };
})();
